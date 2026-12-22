(() => {
  const raw = window.CODEGUARD_CONFIG || window.PUBLIC_CONFIG || {};
  const config = {
    supabaseUrl: raw.supabaseUrl || raw.SUPABASE_URL || "",
    supabasePublishableKey: raw.supabasePublishableKey || raw.SUPABASE_PUBLISHABLE_KEY || "",
    apiBaseUrl: raw.apiBaseUrl || raw.API_BASE_URL || ""
  };
  if (!config?.supabaseUrl || !config?.supabasePublishableKey ||
      config.supabasePublishableKey.includes("PASTE_")) {
    alert("Configure public-config.js with your Supabase publishable key.");
    return;
  }
  const supabase = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
  const apiBase = config.apiBaseUrl || "";
  const $ = (id) => document.getElementById(id);
  let session = null;

  async function requireSession() {
    const {data, error} = await supabase.auth.getSession();
    if (error || !data.session) {
      location.replace("auth.html");
      throw new Error("Please sign in.");
    }
    session = data.session;
  }

  async function api(path, options = {}) {
    const {data} = await supabase.auth.getSession();
    if (!data.session) throw new Error("Your session expired. Sign in again.");
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${data.session.access_token}`,
        ...(options.headers || {})
      }
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.success === false) throw new Error(body.message || `Request failed (${response.status}).`);
    return body;
  }

  function status(provider, message, kind = "") {
    const el = $(`${provider}Status`);
    el.textContent = message;
    el.className = `status ${kind}`;
  }

  async function load() {
    await requireSession();
    const data = await api("/api/settings");
    $("preferredProvider").value = data.settings.preferred_provider || "openai";
    $("openaiModel").value = data.settings.openai_model || "gpt-4o-mini";
    $("geminiModel").value = data.settings.gemini_model || "gemini-2.5-flash";
    for (const provider of ["openai", "gemini"]) {
      const connected = Boolean(data.providers[provider]);
      status(provider, connected ? "API key saved. Secret is not readable from this page." : "Not connected");
    }
  }

  document.querySelectorAll("[data-save]").forEach((button) => {
    button.addEventListener("click", async () => {
      const provider = button.dataset.save;
      const key = $(`${provider}Key`).value.trim();
      if (!key) return status(provider, "Paste a key before saving.", "bad");
      button.disabled = true;
      try {
        const model = $(`${provider}Model`).value;
        await api("/api/credentials", {method:"PUT", body:JSON.stringify({provider, apiKey:key, model})});
        $(`${provider}Key`).value = "";
        status(provider, "Key encrypted and saved.", "ok");
      } catch (error) {
        status(provider, error.message, "bad");
      } finally { button.disabled = false; }
    });
  });

  document.querySelectorAll("[data-test]").forEach((button) => {
    button.addEventListener("click", async () => {
      const provider = button.dataset.test;
      button.disabled = true;
      status(provider, "Testing provider…");
      try {
        const result = await api("/api/credentials/test", {method:"POST", body:JSON.stringify({provider})});
        status(provider, result.message || "Connection successful.", "ok");
      } catch (error) { status(provider, error.message, "bad"); }
      finally { button.disabled = false; }
    });
  });

  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", async () => {
      const provider = button.dataset.remove;
      if (!confirm(`Remove your ${provider} API key?`)) return;
      try {
        await api(`/api/credentials/${provider}`, {method:"DELETE"});
        status(provider, "Provider key removed.");
      } catch (error) { status(provider, error.message, "bad"); }
    });
  });

  $("savePreference").addEventListener("click", async () => {
    try {
      await api("/api/settings", {method:"PUT", body:JSON.stringify({
        preferred_provider:$("preferredProvider").value,
        openai_model:$("openaiModel").value,
        gemini_model:$("geminiModel").value
      })});
      $("preferenceStatus").textContent = "Preferences saved.";
      $("preferenceStatus").className = "status ok";
    } catch (error) {
      $("preferenceStatus").textContent = error.message;
      $("preferenceStatus").className = "status bad";
    }
  });

  $("signOutButton").addEventListener("click", async () => {
    await supabase.auth.signOut();
    location.replace("auth.html");
  });

  load().catch((error) => {
    console.error(error);
    if (!session) location.replace("auth.html");
  });
})();
