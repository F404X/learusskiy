/* POST /api/evaluate  { text }  ->  { status: "ok", pass, criteria }
   Other answers: 400 bad_request, 413 too_large, 429 rate_limited, 503 unavailable (the page keeps the evaluation pending).

   Setup (Cloudflare Pages > Settings):
     secret   ANTHROPIC_API_KEY       the key never reaches the browser
     binding  RATE_KV                 a KV namespace; WITHOUT it the endpoint refuses to run (fail closed)
     optional ANTHROPIC_MODEL         default claude-sonnet-5-5
     optional PER_IP_HOUR (default 5), PER_IP_DAY (20), DAILY_LIMIT (300 evaluations for the whole site)
   Student texts are never logged: this file has no console calls, and errors carry no text.
   See README "Controlling the cost" before opening the site to the public. */
import { evaluate, MAX_CHARS } from "../_rubric.js";

const MAX_BODY = 16 * 1024;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/* Fixed-window counters in KV (not atomic, so a burst can overshoot slightly; the Anthropic spend cap is the hard stop). */
async function allow(kv, key, limit, ttl) {
  const n = parseInt(await kv.get(key) || "0", 10);
  if (n >= limit) return false;
  await kv.put(key, String(n + 1), { expirationTtl: ttl });
  return true;
}

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY || !env.RATE_KV) return json({ status: "unavailable" }, 503);

  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ status: "bad_request" }, 400);

  const len = parseInt(request.headers.get("content-length") || "0", 10);
  if (len > MAX_BODY) return json({ status: "too_large" }, 413);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ status: "too_large" }, 413);
  let text;
  try { ({ text } = JSON.parse(raw)); } catch { return json({ status: "bad_request" }, 400); }
  if (typeof text !== "string" || text.length < 20) return json({ status: "bad_request" }, 400);
  if (text.length > MAX_CHARS || text.split("\n").length > 60) return json({ status: "too_large" }, 413);
  const cyr = (text.match(/[А-Яа-яЁё]/g) || []).length, letters = (text.match(/\p{L}/gu) || []).length;
  if (!letters || cyr / letters < 0.6) return json({ status: "bad_request" }, 400);

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const day = new Date().toISOString().slice(0, 10), hour = new Date().toISOString().slice(0, 13);
  const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? +v : d);
  const okSite = await allow(env.RATE_KV, `site:${day}`, num(env.DAILY_LIMIT, 300), 86400 + 3600);
  const okHour = await allow(env.RATE_KV, `ip:${ip}:${hour}`, num(env.PER_IP_HOUR, 5), 3600 + 60);
  const okDay = await allow(env.RATE_KV, `ipd:${ip}:${day}`, num(env.PER_IP_DAY, 20), 86400 + 3600);
  if (!okSite || !okHour || !okDay) return json({ status: "rate_limited" }, 429);

  try {
    const result = await evaluate(text, { apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL || "claude-sonnet-5-5", timeoutMs: 20000 });
    return json({ status: "ok", ...result });
  } catch {
    return json({ status: "unavailable" }, 503);
  }
}
export const onRequest = () => json({ status: "method_not_allowed" }, 405);
