/* POST /api/evaluate  { text }  ->  { status: "ok", pass, criteria }  |  503 { status: "unavailable" }
   Needs the secret ANTHROPIC_API_KEY (Cloudflare Pages > Settings > Variables and secrets).
   Optional: ANTHROPIC_MODEL (default claude-sonnet-5-5). The key never reaches the browser. */
import { evaluate, MAX_CHARS } from "../_rubric.js";

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY) return json({ status: "unavailable" }, 503);
  let text;
  try { ({ text } = await request.json()); } catch { return json({ status: "bad_request" }, 400); }
  if (typeof text !== "string" || text.length < 20 || text.length > MAX_CHARS) return json({ status: "bad_request" }, 400);
  const cyr = (text.match(/[А-Яа-яЁё]/g) || []).length, letters = (text.match(/\p{L}/gu) || []).length;
  if (!letters || cyr / letters < 0.6) return json({ status: "bad_request" }, 400);
  try {
    const result = await evaluate(text, { apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL || "claude-sonnet-5-5" });
    return json({ status: "ok", ...result });
  } catch {
    return json({ status: "unavailable" }, 503);
  }
}
export const onRequest = () => json({ status: "method_not_allowed" }, 405);
