# CodeGuard-AI responsive + Supabase config fix

## 1. Replace `phase2-client.js`

The replacement accepts both repository config shapes:
- `window.PUBLIC_CONFIG` with `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`
- `window.CODEGUARD_CONFIG` with lowercase property names

Never place provider secrets here.

## 2. Add `phase2-responsive-fix.css`

This stylesheet is loaded after the existing CSS on every HTML page.

## 3. Backend URL

Set `API_BASE_URL` in `public-config.js` to the exact HTTPS Render service URL when the API is hosted separately:

```js
API_BASE_URL: "https://YOUR-RENDER-SERVICE.onrender.com"
```

If left empty, API calls target the current frontend origin.

## 4. Security

- Keep the Supabase publishable key only in `public-config.js`.
- Never commit the service-role key, provider keys, or encryption key.
