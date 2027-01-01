import { NextResponse } from "next/server";
import { getPublicListingBySlug, getListingRecommendations } from "@/lib/publicListings";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { slug } = await params;
  const { data: listing, error } = await getPublicListingBySlug(slug);

  if (error) return NextResponse.json({ error: "No pudimos cargar el anuncio." }, { status: 500 });
  if (!listing) return NextResponse.json({ error: "No encontramos este anuncio." }, { status: 404 });

  const suggestions = await getListingRecommendations(listing);
  return NextResponse.json({ listing, ...suggestions });
}
