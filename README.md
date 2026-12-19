# CodeGuard-AI integration patch

This integration adds Supabase email/password authentication, per-user AI-provider settings, encrypted provider key storage, and an authenticated review endpoint.

## Configure

1. Copy `Supabase Project Settings -> API Keys` publishable key into `public-config.js`.
2. Copy `.env.example` to `.env` and set:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CREDENTIAL_ENCRYPTION_KEY`
   - `ALLOWED_ORIGINS`
3. Generate an encryption key with:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
4. Run `npm install` and start with `npm start`.

Never expose the Supabase service-role key or encryption key in browser files or Git.
