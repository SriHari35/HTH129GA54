/* CodeGuard-AI Phase 2 client bootstrap.
 * Supports both public-config.js shapes used by this repository.
 * Never place provider secrets here.
 */
window.CodeGuardAPI = (() => {
  const raw = window.CODEGUARD_CONFIG || window.PUBLIC_CONFIG || {};
  const config = {
    supabaseUrl: raw.supabaseUrl || raw.SUPABASE_URL || "",
    supabasePublishableKey:
      raw.supabasePublishableKey || raw.SUPABASE_PUBLISHABLE_KEY || "",
    apiBaseUrl: raw.apiBaseUrl || raw.API_BASE_URL || ""
  };

  if (!config.supabaseUrl || !config.supabasePublishableKey) {
    throw new Error(
      "Supabase configuration missing. Check public-config.js: SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY."
    );
  }
  if (!window.supabase?.createClient) {
    throw new Error("Supabase SDK did not load. Check the Supabase CDN script.");
  }

  const auth = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey
  );
  const base = config.apiBaseUrl.replace(/\/+$/, "");

  async function session() {
    const {data,error} = await auth.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      location.replace("auth.html");
      throw new Error("Sign in required.");
    }
    return data.session;
  }

  async function request(path, options = {}) {
    const current = await session();
    const response = await fetch(`${base}${path}`, {
      ...options,
      headers: {
        "Content-Type":"application/json",
        Authorization:`Bearer ${current.access_token}`,
        ...(options.headers || {})
      }
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.message || `Request failed (${response.status})`);
    }
    return response;
  }

  async function json(path, options = {}) {
    const body = await (await request(path, options)).json();
    if (body.success === false) throw new Error(body.message || "Request failed.");
    return body;
  }

  async function download(path, filename) {
    const blob = await (await request(path)).blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return {auth,session,request,json,download};
})();
