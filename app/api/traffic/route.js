import { createHmac } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
const sources = new Set(["directo","facebook","instagram","google","whatsapp","otro"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slugPattern = /^[a-z0-9][a-z0-9-]{0,199}$/;
const publicPages = new Set(["marketplace","propiedades","yo-busco","publicar","contacto","planes","invertir-en-panama","asesoria-financiera","asesoria-migratoria-legal","propiedades-de-playa","propiedades-en-panama","solicitar-prestamo","privacidad","terminos"]);
const empty = () => new Response(null, { status: 204 });

export async function POST(request) {
  try {
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).host !== request.headers.get("host")) return empty();
    if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return empty();
    const ua = request.headers.get("user-agent") || "";
    if (/bot|crawler|spider|slurp|headless|preview/i.test(ua)) return empty();
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 2048) return empty();
    const raw = await request.text();
    if (raw.length > 2048) return empty();
    const data = JSON.parse(raw);
    if (!["page_view","whatsapp_click"].includes(data.kind) || !uuid.test(data.session) || !sources.has(data.source)) return empty();
    const parts = String(data.path || "").split("/");
    let path = "/", slug = null;
    if (parts[1] === "anuncio" && parts.length === 3 && slugPattern.test(parts[2])) {
      slug = parts[2]; path = "/anuncio/" + slug;
    } else if (parts.length === 2 && publicPages.has(parts[1])) {
      path = "/" + parts[1];
    } else if (parts[1] === "vendedor" && parts.length === 3) {
      path = "/vendedor";
    } else if (data.path !== "/") return empty();
    if (data.kind === "whatsapp_click" && !slug && slugPattern.test(String(data.listingSlug || ""))) slug = data.listingSlug;
    const db = getSupabaseAdmin();
    if (process.env.VERCEL) {
      const ip = (request.headers.get("x-vercel-forwarded-for") || request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
      if (!ip) return empty();
      const hash = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY).update("panavisos:traffic:" + ip).digest("hex");
      const { data: limit, error } = await db.rpc("consume_api_rate_limit", { p_key_hash: hash, p_max_requests: 200, p_window_seconds: 60 });
      if (error || !limit?.[0]?.allowed) return empty();
    }
    const device = /ipad|tablet|android(?!.*mobile)/i.test(ua) ? "tablet" : /mobile|iphone|android/i.test(ua) ? "movil" : ua ? "computadora" : "otro";
    const countryHeader = (request.headers.get("x-vercel-ip-country") || "").toUpperCase();
    const country = /^[A-Z]{2}$/.test(countryHeader) ? countryHeader : "XX";
    await db.from("site_traffic_events").insert({
      session_id: data.session, kind: data.kind, path, listing_slug: slug,
      source: data.source, device, country
    });
  } catch {}
  return empty();
}
