// worker.js — Cloudflare Worker
// Bindings needed (wrangler.toml):
//   KV namespace: QR_KV
//   Secret:       TURNSTILE_SECRET

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const RATE_LIMIT_WINDOW = 60; // seconds
const RATE_LIMIT_MAX = 10;    // requests per window per IP

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    // Router
    if (request.method === 'POST' && url.pathname === '/api/create') {
      return handleCreate(request, env);
    }

    if (request.method === 'GET' && url.pathname.startsWith('/r/')) {
      const id = url.pathname.slice(3);
      return handleRedirect(id, env);
    }

    return new Response('Not Found', { status: 404 });
  },
};

// ── POST /api/create ───────────────────────────────────────────────
async function handleCreate(request, env) {
  // Rate limiting by IP
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rateLimitKey = `rl:${ip}`;
  const rateData = await env.QR_KV.get(rateLimitKey);
  const count = rateData ? parseInt(rateData) : 0;

  if (count >= RATE_LIMIT_MAX) {
    return json({ error: 'Rate limit exceeded. Try again later.' }, 429);
  }

  // Increment counter
  await env.QR_KV.put(rateLimitKey, String(count + 1), {
    expirationTtl: RATE_LIMIT_WINDOW,
  });

  // Parse body
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const { url: targetUrl, token } = body;

  // Validate Turnstile token
  const turnstileOk = await verifyTurnstile(token, ip, env);
  if (!turnstileOk) {
    return json({ error: 'CAPTCHA verification failed.' }, 403);
  }

  // Validate URL
  const sanitized = sanitizeUrl(targetUrl);
  if (!sanitized) {
    return json({ error: 'Invalid URL.' }, 400);
  }

  // Generate short ID
  const id = generateId();

  // Store in KV: url + click stats
  const record = {
    url: sanitized,
    clicks: 0,
    created: Date.now(),
  };

  await env.QR_KV.put(`link:${id}`, JSON.stringify(record), {
    expirationTtl: 60 * 60 * 24 * 90, // 90 days
  });

  return json({ id }, 201);
}

// ── GET /r/{id} ────────────────────────────────────────────────────
async function handleRedirect(id, env) {
  if (!id || id.length > 12 || !/^[a-z0-9]+$/i.test(id)) {
    return new Response('Invalid link', { status: 400 });
  }

  const raw = await env.QR_KV.get(`link:${id}`);
  if (!raw) return new Response('Link not found', { status: 404 });

  const record = JSON.parse(raw);

  // Async increment clicks (fire-and-forget)
  record.clicks += 1;
  record.lastClick = Date.now();
  env.QR_KV.put(`link:${id}`, JSON.stringify(record), {
    expirationTtl: 60 * 60 * 24 * 90,
  }); // no await — don't block redirect

  return Response.redirect(record.url, 302);
}

// ── Helpers ────────────────────────────────────────────────────────
async function verifyTurnstile(token, ip, env) {
  if (!token) return false;

  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  form.append('remoteip', ip);

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });

  const data = await res.json();
  return data.success === true;
}

function sanitizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length > 2000) return null;

  // Must be http/https or plain text
  try {
    const u = new URL(trimmed);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    return u.href;
  } catch {
    // Allow plain text (not a URL) — still valid for QR
    if (trimmed.length > 0 && !trimmed.toLowerCase().startsWith('javascript:')) {
      return trimmed;
    }
    return null;
  }
}

function generateId(len = 7) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  arr.forEach(b => (id += chars[b % chars.length]));
  return id;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}
