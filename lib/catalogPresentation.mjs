export const RECENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function isRecentListing(createdAt, now) {
  if (!createdAt || !Number.isFinite(now)) return false;
  const published = new Date(createdAt).getTime();
  const age = now - published;
  return Number.isFinite(published) && age >= 0 && age <= RECENT_WINDOW_MS;
}

export function listingConditionLabel(listing) {
  const condition = typeof listing?.item_condition === "string" ? listing.item_condition.trim() : "";
  return condition || "Disponible";
}

export function catalogPriceLabel(listing) {
  if (listing?.is_placeholder) return listing.price_label || "Espacio disponible";
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(Number(listing?.price || 0));
}

export function panamaTheme(date = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en", {
    timeZone: "America/Panama", hour: "numeric", hourCycle: "h23"
  }).format(date));
  return hour >= 17 || hour < 6 ? "dark" : "light";
}
