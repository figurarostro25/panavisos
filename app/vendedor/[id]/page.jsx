"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { listingPriceLabel } from "@/lib/format";
import { optimizeImageUrl } from "@/lib/images";
import { DiscoveryCards } from "@/app/SellerDiscovery";
import { isSafeHttpUrl, publicName } from "@/lib/sellerPresentation.mjs";

export default function SellerPage() {
  const { id } = useParams();
  const [payload, setPayload] = useState({ profile: null, listings: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError("");
    const controller = new AbortController();
    fetch(`/api/sellers/${id}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "No pudimos cargar este vendedor.");
        setPayload(data);
      })
      .catch((sellerError) => { if (!controller.signal.aborted) setError(sellerError.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  const company = payload.company;
  const sellerName = publicName(company?.name || payload.profile?.full_name);
  const avatar = company?.logo_url || payload.profile?.avatar_url;
  const website = company?.website_url || payload.profile?.website_url;
  const categories = useMemo(() => [...new Map(payload.listings.filter(item=>item.category?.id).map(item=>[item.category.id,item.category.name])).entries()], [payload.listings]);
  const visible = payload.listings.filter(item => (!category || item.category?.id === category) && (!search || item.title.toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es"))));
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: sellerName, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setShared(true); setTimeout(()=>setShared(false),2000); }
    } catch (err) { if (err?.name !== "AbortError") setShared(false); }
  }

  return (
    <>
      <header className="topbar">
        <Link className="brand" href="/">
          <img className="brand-logo" src="/brand/panavisos-logo.svg" alt="PanAvisos" />
        </Link>
        <nav className="admin-actions">
          <Link className="nav-link" href="/">
            Catálogo
          </Link>
          <Link className="primary small-action" href="/publicar">
            Publicar
          </Link>
        </nav>
      </header>

      <main className="seller-public-page">
        {loading ? <p className="notice">Cargando vendedor...</p> : null}
        {error ? <div><p className="error">{error}</p><Link className="secondary" href="/">Explorar anuncios</Link></div> : null}
        {!loading && !error ? (
          <>
            {isSafeHttpUrl(company?.cover_url) && <img className="company-cover" src={company.cover_url} alt="" />}
            <section className="seller-hero">
              {isSafeHttpUrl(avatar) ? (
                <img className="profile-photo seller-profile-photo" src={optimizeImageUrl(avatar, 160)} alt="" width="160" height="160" loading="lazy" decoding="async" />
              ) : (
                <span className="avatar-badge large">{initials(sellerName)}</span>
              )}
              <div>
                <span className="eyebrow">{company ? "Empresa en PanAvisos" : "Anunciante PanAvisos"}</span>
                <h1>{sellerName}</h1>
                {company?.industry && <p className="profile-profession">{company.industry}</p>}
                {company?.location && <p className="muted">{company.location}</p>}
                {payload.profile?.profession ? <p className="profile-profession">{payload.profile.profession}</p> : null}
                <p className="muted">{payload.listings.length} publicaciones visibles en PanAvisos.</p>
                {company?.description || payload.profile?.bio ? <p className="profile-bio seller-profile-bio">{company?.description || payload.profile.bio}</p> : null}
                <div className="seller-profile-links">
                  {isSafeHttpUrl(website) ? (
                    <a className="secondary compact-link" href={website} target="_blank" rel="ugc nofollow noreferrer">
                      Sitio web
                    </a>
                  ) : null}
                  {payload.profile?.interests ? <span className="fact">{payload.profile.interests}</span> : null}
                  <button type="button" className="secondary compact-link" onClick={share}>{shared ? "Enlace copiado" : "Compartir catálogo"}</button>
                </div>
              </div>
            </section>

            <section className="seller-more">
              <div className="section-heading">
                <h2>Publicaciones visibles</h2>
                <Link className="secondary compact-link" href="/">
                  Ver catálogo
                </Link>
              </div>
              <div className="seller-filter">
                <input type="search" aria-label="Buscar en el catálogo" placeholder="Buscar en el catálogo" value={search} onChange={e=>setSearch(e.target.value)}/>
                {categories.length > 1 && <select aria-label="Categoría" value={category} onChange={e=>setCategory(e.target.value)}><option value="">Todas las categorías</option>{categories.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>}
              </div>
              <div className="public-card-grid">
                {visible.map((listing) => (
                  <PublicListingCard listing={listing} key={listing.id} />
                ))}
              </div>
              {!visible.length ? <p className="muted">No hay anuncios con estos filtros.</p> : null}
            </section>
            <DiscoveryCards title="Otros anuncios que te pueden interesar" listings={payload.relatedListings || []}/>
            <Link className="secondary compact-link" href="/">Explorar todo PanAvisos</Link>
          </>
        ) : null}
      </main>
    </>
  );
}

function PublicListingCard({ listing }) {
  const image = optimizeImageUrl([...(listing.images || [])].sort((a, b) => a.position - b.position)[0]?.url, 320);
  const closed = closedStatus(listing.status, listing.operation);

  return (
    <Link className="public-listing-card" href={`/anuncio/${listing.slug}`}>
      <span className="public-card-media">
        {image ? <img src={image} alt="" width="640" height="640" loading="lazy" decoding="async" /> : <span className="mini-image-placeholder">A</span>}
        {closed ? <span className={`small-status-ribbon ${listing.status}`}>{closed}</span> : null}
      </span>
      <strong>{listingPriceLabel(listing)}</strong>
      <span>{listing.title}</span>
      <small>{listing.district}, {listing.province}</small>
    </Link>
  );
}

function closedStatus(status, operation = "") {
  if (status === "sold") return operation === "Busco" ? "Encontrado" : "Vendido";
  if (status === "rented") return "Alquilado";
  return "";
}

function initials(value) {
  return String(value || "A")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
