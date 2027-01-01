import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { PUBLIC_LISTING_SELECT, decoratePublicListings } from "@/lib/publicListings";

export const runtime = "nodejs";

export async function GET() {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();
  const [
    { data: categories, error: categoryError },
    { data: listings, error: listingError },
    { data: banners, error: bannerError }
  ] =
    await Promise.all([
      supabase.from("categories").select("*").order("sort_order").order("name"),
      supabase
        .from("listings")
        .select(PUBLIC_LISTING_SELECT)
        .eq("status", "active")
        .or(`expires_at.is.null,expires_at.gte.${now}`)
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("banners")
        .select("*")
        .eq("status", "active")
        .or(`starts_at.is.null,starts_at.lte.${now}`)
        .or(`ends_at.is.null,ends_at.gte.${now}`)
        .order("sort_order")
        .order("created_at", { ascending: false })
    ]);

  if (categoryError && listingError && bannerError) {
    return NextResponse.json(
      { error: categoryError?.message || listingError?.message || bannerError?.message },
      {
        status: 503,
        headers: { "Cache-Control": "public, s-maxage=10, stale-while-revalidate=600" }
      }
    );
  }

  if (categoryError || listingError || bannerError) {
    console.error("Catalogo cargado parcialmente", {
      categories: categoryError?.message || null,
      listings: listingError?.message || null,
      banners: bannerError?.message || null
    });
  }

  return NextResponse.json(
    {
      ...(categoryError ? {} : { categories: categories || [] }),
      ...(listingError ? {} : { listings: await decoratePublicListings(listings || [], supabase) }),
      ...(bannerError ? {} : { banners: banners || [] }),
      partial: Boolean(categoryError || listingError || bannerError)
    },
    {
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}
