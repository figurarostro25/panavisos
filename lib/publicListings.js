import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getCompanies } from "@/lib/companies";
import { publicName, recommendations } from "@/lib/sellerPresentation.mjs";

export const PUBLIC_PROFILE_SELECT = "id,full_name,avatar_url,profession,website_url,bio,interests";
export const CARD_SELECT = "id,user_id,category_id,title,slug,operation,price,budget_min,budget_max,province,district,status,expires_at,category:categories(id,name,slug),images:listing_images(id,url,position)";
export const PUBLIC_LISTING_SELECT =
  `id,user_id,category_id,title,slug,operation,price,budget_min,budget_max,original_price,discount_percent,province,district,address_reference,property_type,bedrooms,bathrooms,area_m2,land_area_ha,item_condition,requested_category,description,public_contact_consent,website_url,instagram_url,facebook_url,advertiser_name,lat,lng,status,featured,expires_at,created_at,updated_at,video_url,category:categories(id,name,slug),images:listing_images(id,url,position),profile:profiles(${PUBLIC_PROFILE_SELECT})`;

export function sanitizePublicProfile(profile) {
  if (!profile) return null;
  const { id, full_name, avatar_url, profession, website_url, bio, interests } = profile;
  return { id, full_name: publicName(full_name, null), avatar_url, profession, website_url, bio, interests };
}

export async function decoratePublicListings(items, client = getSupabaseAdmin()) {
  const companies = await getCompanies(items.map(item => item.user_id), client);
  return items.map(item => {
    const { email, whatsapp, advertiser_phone, advertiser_email, advertiser_age, ...publicFields } = item;
    return {
      ...publicFields, advertiser_name: publicName(item.advertiser_name, null),
      profile: sanitizePublicProfile(item.profile),
      company: companies.get(item.user_id) || null
    };
  });
}

export async function getPublicListingBySlug(slug) {
  const now = new Date().toISOString();
  const client = getSupabaseAdmin();
  const result = await client
    .from("listings")
    .select(PUBLIC_LISTING_SELECT)
    .eq("slug", slug)
    .in("status", ["active", "sold", "rented"])
    .or(`expires_at.is.null,expires_at.gte.${now}`)
    .maybeSingle();
  if (result.error || !result.data) return result;
  const [data] = await decoratePublicListings([result.data], client);
  return { ...result, data };
}

export async function getListingRecommendations(listing, client = getSupabaseAdmin()) {
  const now = new Date().toISOString();
  const base = () => client.from("listings").select(CARD_SELECT).eq("status", "active")
    .neq("id", listing.id).or(`expires_at.is.null,expires_at.gte.${now}`)
    .order("created_at", { ascending: false });
  const [seller, matching, recent] = await Promise.all([
    listing.user_id ? base().eq("user_id", listing.user_id).limit(8) : Promise.resolve({data: []}),
    listing.category_id ? base().eq("category_id", listing.category_id).limit(24) : Promise.resolve({data: []}),
    base().limit(30)
  ]);
  const unique = [...new Map([...(seller.data || []), ...(matching.data || []), ...(recent.data || [])].map(item => [item.id,item])).values()];
  return recommendations(listing, unique, 8);
}
