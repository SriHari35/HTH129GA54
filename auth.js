(() => {
  const config = window.CODEGUARD_CONFIG;
  const message = document.getElementById("authMessage");
  if (!config || !config.supabasePublishableKey ||
      config.supabasePublishableKey.includes("PASTE_")) {
    message.textContent = "Add your Supabase publishable key in public-config.js first.";
    return;
  }
  const client = window.supabase.createClient(
    config.supabaseUrl, config.supabasePublishableKey
  );
  const email = document.getElementById("email");
  const password = document.getElementById("password");
  const say = (text) => { message.textContent = text; };

  client.auth.getSession().then(({data}) => {
    if (data.session) location.replace("index.html");
  });

  document.getElementById("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = document.getElementById("signInButton");
    button.disabled = true;
    say("Signing in…");
    const {error} = await client.auth.signInWithPassword({
      email: email.value.trim(), password: password.value
    });
    button.disabled = false;
    if (error) return say(error.message);
    location.replace("index.html");
  });

  document.getElementById("signUpButton").addEventListener("click", async () => {
    say("Creating account…");
    const {data, error} = await client.auth.signUp({
      email: email.value.trim(), password: password.value
    });
    if (error) return say(error.message);
    say(data.session
      ? "Account created. Opening workspace…"
      : "Account created. Check your email to confirm, then sign in.");
    if (data.session) location.replace("index.html");
  });
})();
