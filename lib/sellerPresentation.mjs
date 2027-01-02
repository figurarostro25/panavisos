export function activeListing(item, now = Date.now()) {
  return Boolean(item?.id && item?.slug && !item.is_placeholder && item.status === "active" &&
    (!item.expires_at || Date.parse(item.expires_at) >= now));
}

export function publicName(value, fallback = "Anunciante PanAvisos") {
  const name = String(value || "").trim();
  return name && !name.includes("@") ? name : fallback;
}

export function sellerName(item) {
  return publicName(item?.company?.name || item?.profile?.full_name || item?.advertiser_name);
}

export function recommendations(listing, pool, limit = 6, now = Date.now()) {
  const available = (pool || []).filter(item => activeListing(item, now) && item.id !== listing.id);
  const sameSeller = item => Boolean(listing.user_id && item.user_id === listing.user_id);
  const others = available.filter(item => !sameSeller(item));
  const rank = item => (listing.category_id && item.category_id === listing.category_id ? 4 : 0) +
    (listing.province && item.province === listing.province ? 2 : 0) +
    (listing.operation && item.operation === listing.operation ? 1 : 0);
  return {
    sellerListings: available.filter(sameSeller).slice(0, limit),
    relatedListings: others.sort((a,b) => rank(b) - rank(a)).slice(0, limit)
  };
}

export function companiesFromListings(items, now = Date.now()) {
  const companies = new Map();
  for (const item of items || []) {
    if (!activeListing(item, now) || !item.user_id || !item.company?.name) continue;
    const current = companies.get(item.user_id);
    if (current) current.count++;
    else companies.set(item.user_id, { ...item.company, user_id: item.user_id, count: 1 });
  }
  return [...companies.values()];
}

export function isSafeHttpUrl(value) {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch { return false; }
}
