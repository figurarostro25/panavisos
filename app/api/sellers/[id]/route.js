import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { CARD_SELECT, PUBLIC_PROFILE_SELECT, sanitizePublicProfile } from "@/lib/publicListings";
import { getCompanies } from "@/lib/companies";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: "No encontramos este anunciante." }, { status: 404 });
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const [{ data: profile, error: profileError }, { data: listings, error: listingError }] = await Promise.all([
    supabase
      .from("profiles")
      .select(PUBLIC_PROFILE_SELECT)
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("listings")
      .select(CARD_SELECT)
      .eq("user_id", id)
      .eq("status", "active")
      .or(`expires_at.is.null,expires_at.gte.${now}`)
      .order("created_at", { ascending: false })
  ]);

  if (profileError || listingError) {
    return NextResponse.json({ error: "No pudimos cargar este anunciante." }, { status: 500 });
  }

  // A public seller page should not expose a registered user's profile with no active ads.
  if (!listings?.length) return NextResponse.json({ error: "Este anunciante no tiene publicaciones activas." }, { status: 404 });
  const companies = await getCompanies([id], supabase);
  const { data: related } = await supabase.from("listings").select(CARD_SELECT)
    .eq("status", "active").neq("user_id", id).or(`expires_at.is.null,expires_at.gte.${now}`)
    .order("created_at", { ascending: false }).limit(8);
  return NextResponse.json({ profile: sanitizePublicProfile(profile), company: companies.get(id) || null, listings: listings || [], relatedListings: related || [] });
}
