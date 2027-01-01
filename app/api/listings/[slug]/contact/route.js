import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getRequestUser } from "@/lib/requestUser";
import { whatsappDialNumber } from "@/lib/format";
import { isPropertyCategory } from "@/lib/catalogSections";

export const runtime = "nodejs";
const reply = (value,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store","Vary":"Authorization"}});
export async function GET(request,{params}) {
  const {slug}=await params;
  if (!/^[a-z0-9][a-z0-9-]{0,199}$/i.test(slug)) return reply({error:"Anuncio no disponible."},404);
  const {data,error}=await getSupabaseAdmin().from("listings")
    .select("public_contact_consent,whatsapp,advertiser_phone,email,category:categories(name,slug)")
    .eq("slug",slug).eq("status","active").or(`expires_at.is.null,expires_at.gte.${new Date().toISOString()}`).maybeSingle();
  if (error || !data) return reply({error:"Anuncio no disponible."},404);
  // Direct contacts for properties require sign-in; other classifieds require explicit consent or sign-in.
  if (isPropertyCategory(data.category) || !data.public_contact_consent) {
    const {user}=await getRequestUser(request);
    if (!user || user.is_anonymous) return reply({error:"Inicia sesión para ver los datos de contacto."},401);
  }
  const phone=whatsappDialNumber(data.whatsapp || data.advertiser_phone || "");
  return reply({phone: /^\d{7,15}$/.test(phone) ? phone : "",email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "") ? data.email : ""});
}
