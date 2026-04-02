# QR Pro — Deployment Guide

## File Structure

```
qr-pro/
├── public/
│   ├── index.html       # App UI
│   ├── _headers         # Security headers
│   └── _routes.json     # CF Pages routing
├── src/
│   ├── main.js          # App controller
│   ├── qr.js            # QR generation logic
│   ├── i18n.js          # EN/LT translations
│   └── worker.js        # Cloudflare Worker (API + redirects)
├── wrangler.toml        # CF config
└── package.json
```

---

## Step 1 — Install Wrangler

```bash
npm install
npx wrangler login
```

---

## Step 2 — Create KV Namespace

```bash
npx wrangler kv:namespace create QR_KV
```

Copy the `id` from the output and paste it into `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "QR_KV"
id = "YOUR_ACTUAL_ID_HERE"
```

For local dev, also create a preview namespace:

```bash
npx wrangler kv:namespace create QR_KV --preview
```

Add the preview ID too:
```toml
preview_id = "YOUR_PREVIEW_ID_HERE"
```

---

## Step 3 — Set Up Cloudflare Turnstile

1. Go to https://dash.cloudflare.com → **Turnstile**
2. Click **Add widget**
3. Name it `qr-pro`, set domain to your Pages domain
4. Copy the **Site Key** and **Secret Key**

**Add Site Key to HTML** (`public/index.html`):
```html
<!-- Find this line and replace the placeholder: -->
data-sitekey="YOUR_TURNSTILE_SITE_KEY"
```

**Add Secret Key as Worker secret** (never commit this!):
```bash
npx wrangler secret put TURNSTILE_SECRET
# Paste your secret key when prompted
```

---

## Step 4 — Deploy to Cloudflare Pages

### Option A: Git (recommended)

1. Push this folder to a GitHub repo
2. Go to https://dash.cloudflare.com → **Pages** → **Create application**
3. Connect your GitHub repo
4. Set build settings:
   - **Build command**: *(leave empty — static site)*
   - **Build output directory**: `public`
5. Click **Save and Deploy**

### Option B: Direct CLI deploy

```bash
npx wrangler pages deploy public --project-name=qr-pro
```

---

## Step 5 — Deploy the Worker

```bash
npx wrangler deploy src/worker.js
```

Then bind the Worker to your Pages project:

1. Go to Pages project → **Settings** → **Functions**
2. Under **KV namespace bindings**, add:
   - Variable: `QR_KV` → your namespace
3. Under **Worker route**, ensure `/api/*` and `/r/*` route to your Worker

Or use the Pages Functions approach — rename `worker.js` to `functions/api/create.js` and `functions/r/[id].js` (see below for split version).

---

## Step 6 — Local Development

```bash
npx wrangler pages dev public --compatibility-date=2024-01-01
```

This serves the static files and runs the Worker locally.

---

## How the App Works

### QR Generation
- Pure client-side using `qrcode.js` library
- Gradient applied by pixel-scanning the base QR canvas
- Styles (square/rounded/dots) re-render modules differently
- Logo is overlaid centered with white padding backing

### Short Links & Tracking
- User fills in URL → clicks "Create Short Link"
- Turnstile CAPTCHA must be solved first (anti-spam)
- Worker generates a 7-char random ID, stores `{ url, clicks, created }` in KV
- `/r/{id}` redirects via 302, increments click counter async (non-blocking)
- Rate limited to 10 requests/minute per IP

### Security
- Turnstile CAPTCHA on every link creation
- Input sanitized: strips `javascript:` / `data:text/html` protocols
- Rate limiting in Worker (IP-based, KV-backed)
- HTTP security headers via `_headers` file
- Max input length: 2000 chars
- Max logo file: 2MB, image/* only

### i18n
- Detects browser language on first load
- Stores preference in `localStorage`
- EN/LT toggle in header
- All UI strings translateable via data-i18n attributes

---

## Environment Variables Summary

| Variable | Where | How |
|----------|-------|-----|
| `TURNSTILE_SECRET` | Worker secret | `wrangler secret put TURNSTILE_SECRET` |
| Turnstile Site Key | `index.html` | Paste directly in `data-sitekey` |
| KV Namespace ID | `wrangler.toml` | From `wrangler kv:namespace create` |

---

## Costs (Cloudflare Free Tier)

| Resource | Free limit |
|----------|-----------|
| Pages requests | 500k/month |
| Worker requests | 100k/day |
| KV reads | 100k/day |
| KV writes | 1k/day |

More than enough for an MVP.
