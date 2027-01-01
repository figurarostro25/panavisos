"use client";

import Link from "next/link";
import ListingSocialLinks from "@/app/ListingSocialLinks";
import { useMemo, useRef, useState } from "react";
import PhotoLightbox from "@/app/PhotoLightbox";
import { listingConditionLabel } from "@/lib/catalogPresentation.mjs";
import { listingPriceLabel, money, whatsappDialNumber } from "@/lib/format";
import { optimizeImageUrl } from "@/lib/images";
import { DiscoveryCards } from "@/app/SellerDiscovery";
import DirectContact from "@/app/DirectContact";
import { sellerName as displaySellerName } from "@/lib/sellerPresentation.mjs";

export default function PublicListingPage({ initialPayload }) {
  const [payload] = useState(initialPayload || { listing: null, sellerListings: [] });

  return (
    <>
      <PublicHeader title={payload.listing?.title} />
      <main className="public-detail-page">
        {payload.listing ? (
          <>
            <ListingMiniWeb listing={payload.listing} />
            <SellerMore listing={payload.listing} sellerListings={payload.sellerListings} />
            <DiscoveryCards title="También te puede interesar" listings={payload.relatedListings || []}/>
            <Link className="secondary compact-link" href="/">Explorar todos los anuncios</Link>
          </>
        ) : null}
      </main>
    </>
  );
}

function PublicHeader({ title }) {
  const [shared, setShared] = useState(false);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: title || "PanAvisos", url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setShared(true); window.setTimeout(() => setShared(false), 1600); }
    } catch (error) { if (error?.name !== "AbortError") setShared(false); }
  }
  return (
    <header className="topbar public-listing-topbar">
      <Link className="public-listing-back" href="/" aria-label="Volver al catálogo">
        <span aria-hidden="true" />
      </Link>
      <Link className="brand" href="/">
        <img className="brand-logo" src="/brand/panavisos-logo.svg" alt="PanAvisos" />
      </Link>
      <strong className="public-listing-header-title">{title || "Anuncio"}</strong>
      <button className="public-mobile-share" type="button" onClick={share} aria-label="Compartir anuncio">{shared ? "Copiado" : "Compartir"}</button>
      <nav className="admin-actions">
        <Link className="nav-link" href="/">
          Catálogo
        </Link>
        <Link className="primary small-action" href="/publicar">
          Publicar
        </Link>
      </nav>
    </header>
  );
}

function ListingMiniWeb({ listing }) {
  const [activeImage, setActiveImage] = useState(0);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStart = useRef(null);
  const images = useMemo(() => [...(listing.images || [])].sort((a, b) => a.position - b.position), [listing.images]);
  const image = optimizeImageUrl(images[activeImage]?.url, 1200);
  const whatsapp = whatsappDialNumber(listing.whatsapp || listing.advertiser_phone || listing.profile?.phone || "");
  const whatsappMessage = encodeURIComponent(listing.operation === "Busco"
    ? `Hola, vi tu búsqueda en PanAvisos: ${listing.title}. Tengo una opción que puede interesarte.`
    : `Hola, vi este anuncio en PanAvisos: ${listing.title}. Sigue disponible?`);
  const sellerName = displaySellerName(listing);
  const showRealEstateFacts = listing.category?.slug === "bienes-raices";
  const closed = closedStatus(listing.status, listing.operation);

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function shareLink() {
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, text: `Mira este anuncio en PanAvisos: ${listing.title}`, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
      }
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch (shareError) {
      if (shareError?.name !== "AbortError") await copyLink();
    }
  }

  function moveImage(direction) {
    if (!images.length) return;
    setActiveImage((current) => (current + direction + images.length) % images.length);
  }

  return (
    <section className="miniweb-layout">
      <div className="miniweb-gallery">
        <div className="miniweb-stage" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => { const delta = event.changedTouches[0].clientX - touchStart.current; if (Math.abs(delta) > 45) moveImage(delta < 0 ? 1 : -1); }}>
          {image ? <button type="button" className="listing-photo-open" onClick={() => setLightboxOpen(true)} aria-label="Ver fotografía completa"><img src={image} alt={listing.title} width="1200" height="900" fetchPriority="high" /></button> : <span className={`empty-image gallery-empty ${listing.operation === "Busco" ? "search-card-image" : ""}`}>{listing.operation === "Busco" ? "BUSCO" : "A"}</span>}
          {closed ? <div className={`listing-status-ribbon ${listing.status}`}>{closed.ribbon}</div> : null}
          {images.length > 0 && <span className="gallery-photo-count">{activeImage + 1} / {images.length}</span>}
          {images.length > 1 ? (
            <>
              <button className="gallery-arrow prev" type="button" onClick={() => moveImage(-1)} aria-label="Imagen anterior">
                {"<"}
              </button>
              <button className="gallery-arrow next" type="button" onClick={() => moveImage(1)} aria-label="Imagen siguiente">
                {">"}
              </button>
            </>
          ) : null}
        </div>
        {images.length > 1 ? (
          <div className="gallery-thumbs">
            {images.map((item, index) => (
              <button
                className={index === activeImage ? "active" : ""}
                type="button"
                key={item.id || item.url}
                onClick={() => setActiveImage(index)}
                aria-label={`Ver imagen ${index + 1}`}
              >
                <img src={optimizeImageUrl(item.url, 180)} alt="" width="180" height="180" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {lightboxOpen && <PhotoLightbox images={images} index={activeImage} title={listing.title} onMove={moveImage} onClose={() => setLightboxOpen(false)} />}
      <aside className="miniweb-info">
        <h1>{listing.title}</h1>
        <PriceBlock listing={listing} />
        {closed ? (
          <div className={`closed-listing-note ${listing.status}`}>
            <strong>{closed.title}</strong>
            <span>{closed.copy}</span>
          </div>
        ) : null}
        <span className="eyebrow">{listing.operation === "Busco" ? "Yo busco" : listing.category?.name || "Anuncio"}</span>
        <p className="muted listing-detail-location">⌖ {[listing.district, listing.province].filter(Boolean).join(", ") || "Panamá"} <span className="detail-condition">{listingConditionLabel(listing)}</span></p>

        {!closed ? <><a className="primary mobile-detail-contact" href="#seller-contact">{listing.operation === "Busco" ? "Ofrecer una opción" : "Contactar vendedor"}</a><ListingInquiryForm listing={listing} sellerName={sellerName} /></> : null}

        <div className="share-actions">
          {!closed && whatsapp ? (
            <a className="primary whatsapp-contact-action" href={`https://wa.me/${whatsapp}?text=${whatsappMessage}`} target="_blank" rel="noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3 20l.9-4.7A8.5 8.5 0 1 1 20.5 11.7Z" />
                <path d="M8.4 7.8c-.3-.5-.6-.5-.9-.5h-.7c-.3 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.5 1.5 3.8c.2.2 2.6 4.1 6.4 5.5 3.2 1.2 3.9 1 4.6.9.7-.1 2.2-.9 2.5-1.8.3-.9.3-1.6.2-1.8-.1-.2-.3-.3-.7-.5l-2.5-1.2c-.3-.1-.6-.2-.8.2-.2.4-.9 1.2-1.1 1.5-.2.2-.4.3-.8.1-.4-.2-1.7-.6-3.2-2-.1-.1-.9-.8-1.1-1.1-.2-.3 0-.5.2-.7l.6-.7c.2-.2.2-.4.3-.6.1-.2 0-.5 0-.7L8.4 7.8Z" />
              </svg>
              Contactar por WhatsApp
            </a>
          ) : null}
          <ListingSocialLinks listing={listing} />
          <DirectContact listing={listing}/>
          <button className="secondary" type="button" onClick={copyLink}>
            {copied ? "Link copiado" : "Copiar link"}
          </button>
          <button className="secondary" type="button" onClick={shareLink}>
            {shared ? "Enlace listo" : "Compartir"}
          </button>
          {listing.video_url ? (
            <a className="secondary" href={listing.video_url} target="_blank" rel="ugc nofollow noreferrer">
              Video
            </a>
          ) : null}
        </div>

        <h2>Detalles</h2>
        <dl className="detail-list">
          <div>
            <dt>Tipo</dt>
            <dd>{listing.operation}</dd>
          </div>
          {showRealEstateFacts && Number(listing.bedrooms) > 0 ? (
            <div>
              <dt>Recámaras</dt>
              <dd>{listing.bedrooms}</dd>
            </div>
          ) : null}
          {showRealEstateFacts && Number(listing.bathrooms) > 0 ? (
            <div>
              <dt>Baños</dt>
              <dd>{listing.bathrooms}</dd>
            </div>
          ) : null}
          {showRealEstateFacts && Number(listing.area_m2) > 0 ? (
            <div>
              <dt>Área</dt>
              <dd>{listing.area_m2} m2</dd>
            </div>
          ) : null}
        </dl>

        <h2>Descripción</h2>
        <p>{listing.description}</p>

        <h2>Ubicación</h2>
        {listing.lat && listing.lng ? (
          <a
            className="listing-location-card"
            href={`https://www.google.com/maps?q=${listing.lat},${listing.lng}`}
            target="_blank"
            rel="noreferrer"
          >
            <span className="listing-location-pin" aria-hidden="true" />
            <span>
              <strong>Ver ubicación en el mapa</strong>
              <small>{listing.address_reference || `${listing.district}, ${listing.province}`}</small>
            </span>
          </a>
        ) : (
          <p className="muted">{listing.address_reference || `${listing.district}, ${listing.province}`}</p>
        )}

        <div className="seller-panel">
          {listing.profile?.avatar_url ? (
            <img className="profile-photo seller-profile-photo" src={optimizeImageUrl(listing.profile.avatar_url, 160)} alt="" width="160" height="160" loading="lazy" decoding="async" />
          ) : (
            <span className="avatar-badge">{initials(sellerName)}</span>
          )}
          <div>
            <h2>{sellerName}</h2>
            {listing.company ? <p className="muted">Empresa</p> : null}
            {listing.profile?.profession ? <p className="profile-profession">{listing.profile.profession}</p> : null}
            <p className="muted">{listing.profile?.phone || listing.advertiser_phone || "Contacto disponible en el anuncio"}</p>
            {listing.profile?.bio ? <p className="seller-panel-bio">{listing.profile.bio}</p> : null}
            {listing.user_id ? (
              <Link className="secondary compact-link" href={`/vendedor/${listing.user_id}`}>
                {listing.operation === "Busco" ? "Ver más publicaciones" : "Ver más anuncios"}
              </Link>
            ) : null}
          </div>
        </div>

      </aside>
    </section>
  );
}

function ListingInquiryForm({ listing, sellerName }) {
  const sellerDial = whatsappDialNumber(listing.whatsapp || listing.advertiser_phone || listing.profile?.phone || "");
  const defaultMessage = listing.operation === "Busco"
    ? `Vi tu búsqueda "${listing.title}" en PanAvisos y tengo una opción que puede interesarte.`
    : `Me interesa el anuncio "${listing.title}" que tienes publicado en PanAvisos.`;
  const [form, setForm] = useState({
    sender_name: "",
    sender_email: "",
    sender_phone: "",
    message: defaultMessage
  });
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const whatsappText = encodeURIComponent(form.message || defaultMessage);

  async function submit(event) {
    event.preventDefault();
    setStatus("");
    setError("");
    setSending(true);

    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "inquiry",
        subject: `Consulta sobre: ${listing.title}`,
        message: form.message,
        sender_name: form.sender_name,
        sender_email: form.sender_email,
        sender_phone: form.sender_phone,
        listing_id: listing.id,
        listing_title: listing.title
      })
    });

    const payload = await response.json().catch(() => ({}));
    setSending(false);

    if (!response.ok) {
      setError(payload.error || "No pudimos enviar tu consulta.");
      return;
    }

    setStatus("Consulta enviada. El anunciante la recibirá en su cuenta de PanAvisos.");
    setForm((current) => ({ ...current, message: defaultMessage }));
  }

  return (
    <section id="seller-contact" className="seller-contact-card">
      <div>
        <span className="eyebrow">{sellerName}</span>
          <h2>{listing.operation === "Busco" ? "Ofrecer una opción" : "Enviar mensaje"}</h2>
      </div>
      <form onSubmit={submit}>
        <label className="field contact-identity-field">
          <span>Nombre</span>
          <input required value={form.sender_name} onChange={(event) => setForm({ ...form, sender_name: event.target.value })} placeholder="Tu nombre" />
        </label>
        <label className="field contact-identity-field">
          <span>Correo (opcional si dejas WhatsApp)</span>
          <input
            type="email"
            value={form.sender_email}
            onChange={(event) => setForm({ ...form, sender_email: event.target.value })}
            placeholder="correo@email.com"
          />
        </label>
        <div className="contact-phone-row">
          <span className="country-code">+507</span>
          <label className="field">
            <span>Teléfono</span>
          <input type="tel" inputMode="tel" value={form.sender_phone} onChange={(event) => setForm({ ...form, sender_phone: event.target.value })} placeholder="6000-0000" />
        </label>
      </div>
      <p className="contact-required-note">Deja al menos un medio de contacto para que el anunciante pueda responderte.</p>
        <p className="contact-privacy-note">
          PanAvisos guarda tu consulta y comparte tu nombre, mensaje y los medios de contacto que proporciones con el anunciante.
          {" "}<Link href="/privacidad">Ver privacidad</Link>.
        </p>
        <label className="field">
          <span>Mensaje</span>
          <textarea required rows={5} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
        </label>
        <button className="primary inquiry-submit" type="submit" disabled={sending}>
          {sending ? "Enviando..." : listing.operation === "Busco" ? "Enviar propuesta" : "Enviar mensaje"}
        </button>
        <div className="contact-shortcuts">
          {sellerDial ? <a className="phone-action" href={`tel:+${sellerDial}`}>Llamar</a> : <span className="disabled-contact-action">Llamar</span>}
          {sellerDial ? (
            <a className="whatsapp-action" href={`https://wa.me/${sellerDial}?text=${whatsappText}`} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          ) : (
            <span className="disabled-contact-action">WhatsApp</span>
          )}
        </div>
        {status ? <p className="notice inline-auth-message">{status}</p> : null}
        {error ? <p className="error inline-auth-message">{error}</p> : null}
      </form>
    </section>
  );
}

function SellerMore({ listing, sellerListings }) {
  if (!sellerListings.length) return null;

  return (
    <section className="seller-more">
      <div className="section-heading">
        <h2>{listing.operation === "Busco" ? "Más publicaciones de esta persona" : "Más anuncios de este vendedor"}</h2>
        <Link className="secondary compact-link" href={`/vendedor/${listing.user_id}`}>
          Ver todos
        </Link>
      </div>
      <div className="public-card-grid">
        {sellerListings.map((item) => (
          <PublicListingCard listing={item} key={item.id} />
        ))}
      </div>
    </section>
  );
}

function PublicListingCard({ listing }) {
  const image = [...(listing.images || [])].sort((a, b) => a.position - b.position)[0]?.url;
  const closed = closedStatus(listing.status, listing.operation);

  return (
    <Link className="public-listing-card" href={`/anuncio/${listing.slug}`}>
      <span className="public-card-media">
        {image ? <img src={image} alt="" /> : <span className={`mini-image-placeholder ${listing.operation === "Busco" ? "search-card-image" : ""}`}>{listing.operation === "Busco" ? "BUSCO" : "A"}</span>}
        {closed ? <span className={`small-status-ribbon ${listing.status}`}>{closed.short}</span> : null}
      </span>
      <strong>{listingPriceLabel(listing)}</strong>
      <span>{listing.title}</span>
      <small>{listing.district}, {listing.province}</small>
    </Link>
  );
}

function PriceBlock({ listing }) {
  if (listing.operation === "Busco") {
    return <div className="price-block large"><strong>{listingPriceLabel(listing)}</strong><span className="search-budget-caption">Presupuesto</span></div>;
  }
  return (
    <div className="price-block large">
      <strong>{money(listing.price)}</strong>
    </div>
  );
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

function closedStatus(status, operation = "") {
  if (status === "sold") {
    return {
      title: operation === "Busco" ? "Búsqueda cerrada" : "Vendido en PanAvisos",
      ribbon: operation === "Busco" ? "Encontrado" : "Vendido",
      short: operation === "Busco" ? "Encontrado" : "Vendido",
      copy: operation === "Busco" ? "El anunciante indicó que ya encontró una opción." : "Este anuncio queda visible como referencia para mostrar actividad real en la página."
    };
  }
  if (status === "rented") {
    return {
      title: "Alquilado en PanAvisos",
      ribbon: "Alquilado",
      short: "Alquilado",
      copy: "Este anuncio queda visible como referencia para mostrar que las oportunidades se concretan."
    };
  }
  return null;
}
