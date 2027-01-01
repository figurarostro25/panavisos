"use client";

import Link from "next/link";
import { useMemo } from "react";
import { listingPriceLabel } from "@/lib/format";
import { optimizeImageUrl } from "@/lib/images";
import { companiesFromListings, isSafeHttpUrl, recommendations, sellerName } from "@/lib/sellerPresentation.mjs";

export function CompanyRail({ listings }) {
  const companies = useMemo(() => companiesFromListings(listings), [listings]);
  if (!companies.length) return null;
  return <section className="company-discovery" aria-label="Empresas en PanAvisos">
    <h2>Empresas en PanAvisos</h2>
    <div className="company-rail">
      {companies.map(company => <Link className="company-tile" key={company.user_id} href={`/vendedor/${company.user_id}`}>
        {isSafeHttpUrl(company.logo_url) ? <img src={optimizeImageUrl(company.logo_url, 160)} alt="" loading="lazy" /> : <span className="company-initial">{company.name.slice(0,2).toUpperCase()}</span>}
        <strong>{company.name}</strong><small>{company.count} anuncios</small>
      </Link>)}
    </div>
  </section>;
}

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
          <span className="discovery-card-copy"><strong>{listingPriceLabel(item)}</strong><span>{item.title}</span><small>{[item.district,item.province].filter(Boolean).join(", ")}</small></span>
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
