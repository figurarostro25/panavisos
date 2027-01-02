import { parseListingQuantity, quantityEligible } from "./listingQuantity.mjs";
export async function validateListingQuantity(supabase, body) {
  const parsed = parseListingQuantity(body.available_quantity);
  if (!parsed.valid) return {error:"Indica una cantidad entera entre 0 y 100000."};
  if (parsed.value != null) {
    const {data,error} = await supabase.from("categories").select("slug").eq("id", body.category_id).maybeSingle();
    if (error || !data || !quantityEligible(body.operation || "Venta", data.slug)) return {error:"La cantidad solo se permite en productos a la venta."};
  }
  return parsed;
}
