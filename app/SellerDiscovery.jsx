"use client";

import Link from "next/link";
import { listingQuantityLabel } from "@/lib/listingQuantity.mjs";
import { useMemo } from "react";
import { listingPriceLabel } from "@/lib/format";
import { optimizeImageUrl } from "@/lib/images";
import { recommendations, sellerName } from "@/lib/sellerPresentation.mjs";

export function DiscoveryCards({ title, listings = [], compact = false, sellerId }) {
  if (!listings.length) return null;
  return <section className={`seller-discovery ${compact ? "compact-discovery" : ""}`}>
    <div className="section-heading">
      <h2>{title}</h2>
      {sellerId && <Link className="secondary compact-link" href={`/vendedor/${sellerId}`}>Ver todos</Link>}
    </div>
    <div className={compact ? "discovery-list" : "public-card-grid"}>
      {listings.map(item => {
        const image = optimizeImageUrl([...(item.images || [])].sort((a,b) => a.position - b.position)[0]?.url, 320);
        return <Link className={compact ? "discovery-mini-card" : "public-listing-card"} href={`/anuncio/${item.slug}`} key={item.id}>
          <span className="public-card-media">{image ? <img src={image} alt="" loading="lazy" /> : <span className="mini-image-placeholder">A</span>}</span>
          <span className="discovery-card-copy"><strong>{listingPriceLabel(item)}</strong><span>{item.title}</span>{listingQuantityLabel(item) && <small>{listingQuantityLabel(item)}</small>}<small>{[item.district,item.province].filter(Boolean).join(", ")}</small></span>
        </Link>;
      })}
    </div>
  </section>;
}

export function ModalDiscovery({ listing, listings }) {
  const {sellerListings, relatedListings} = useMemo(() => recommendations(listing, listings, 4), [listing,listings]);
  if (listing.is_placeholder) return null;
  return <div className="modal-discovery">
    {listing.user_id && <Link className="seller-quick-link" href={`/vendedor/${listing.user_id}`}>
      <span>{listing.company ? "Empresa" : "Anunciante"}<strong>{sellerName(listing)}</strong></span><span>Ver perfil →</span>
    </Link>}
    <DiscoveryCards title="Más anuncios del anunciante" listings={sellerListings} compact sellerId={listing.user_id}/>
    <DiscoveryCards title="También te puede interesar" listings={relatedListings} compact/>
    {!sellerListings.length && !relatedListings.length && <Link className="secondary compact-link" href="/">Explorar todos los anuncios</Link>}
  </div>;
}
