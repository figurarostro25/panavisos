import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/requestUser";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { COMPANY_SELECT, companyInput } from "@/lib/companies";

export const runtime = "nodejs";
const reply = (data, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET(request) {
  const { user } = await getRequestUser(request);
  if (!user) return reply({ error: "Inicia sesión." }, 401);
  const { data, error } = await getSupabaseAdmin().from("company_profiles")
    .select(COMPANY_SELECT).eq("user_id", user.id).maybeSingle();
  if (error) return reply({ error: "El perfil comercial aún no está disponible." }, 503);
  return reply({ company: data || null });
}

export async function PUT(request) {
  const { user } = await getRequestUser(request);
  if (!user) return reply({ error: "Inicia sesión." }, 401);
  const supabase = getSupabaseAdmin();
  const { data: account, error: accountError } = await supabase.from("profiles").select("status").eq("id", user.id).maybeSingle();
  if (accountError || account?.status === "blocked") return reply({ error: "No se puede modificar este perfil." }, 403);
  let company;
  try { company = companyInput(await request.json()); }
  catch (error) { return reply({ error: error.message }, 400); }
  const { data, error } = await supabase.from("company_profiles")
    .upsert({ ...company, user_id: user.id, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
    .select(COMPANY_SELECT).single();
  if (error) return reply({ error: "No pudimos guardar el perfil comercial. Intenta nuevamente." }, 503);
  return reply({ company: data });
}
