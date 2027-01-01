import { notFound } from "next/navigation";
import PublicListingClient from "./PublicListingClient";
import { getPublicListingBySlug, getListingRecommendations } from "@/lib/publicListings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PublicListingPage({ params }) {
  const { slug } = await params;
  const { data: listing, error } = await getPublicListingBySlug(slug);

  if (error) throw error;
  if (!listing) notFound();

  const suggestions = await getListingRecommendations(listing);
  return <PublicListingClient initialPayload={{ listing, ...suggestions }} />;
}
