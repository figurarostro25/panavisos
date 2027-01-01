import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isSafeHttpUrl } from "@/lib/sellerPresentation.mjs";

export const COMPANY_SELECT = "user_id,name,description,industry,location,logo_url,cover_url,website_url,enabled";
const fields = { name: 100, description: 700, industry: 100, location: 120, logo_url: 1000, cover_url: 1000, website_url: 1000 };

export function companyInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Formato inválido.");
  const result = { enabled: input.enabled === true };
  for (const [key, limit] of Object.entries(fields)) {
    const value = String(input[key] || "").trim();
    if (value.length > limit) throw new Error("Revisa la longitud de los campos.");
    if (key.endsWith("_url") && value && !isSafeHttpUrl(value)) throw new Error("Utiliza enlaces HTTP o HTTPS válidos.");
    result[key] = value || null;
  }
  if (result.enabled && (!result.name || result.name.includes("@"))) throw new Error("Indica un nombre comercial válido.");
  return result;
}

// Keep the existing catalog working until the additive migration is installed.
export async function getCompanies(ids, client = getSupabaseAdmin()) {
  const map = new Map();
  const unique = [...new Set(ids.filter(Boolean))];
  for (let start = 0; start < unique.length; start += 100) {
    const { data, error } = await client.from("company_profiles").select(COMPANY_SELECT)
      .eq("enabled", true).in("user_id", unique.slice(start, start + 100));
    if (error) return map;
    for (const company of data || []) map.set(company.user_id, company);
  }
  return map;
}
