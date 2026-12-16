"use client";

import { useRef } from "react";
import Link from "next/link";

const services = [
  { title: "Secretaria personal", image: "secretaria", alt: "Secretaria personal en su oficina", href: "/publicar?categoria=empleos&titulo=Secretaria%20personal&operacion=Servicio" },
  { title: "Ayudante doméstica", image: "hogar", alt: "Ayudante doméstica preparando una taza de café para el hogar", href: "/publicar?categoria=limpieza-del-hogar&titulo=Ayudante%20dom%C3%A9stica&operacion=Servicio" },
  { title: "¿Buscas niñera?", image: "ninera", alt: "Cuidadora jugando con un niño", href: "/yo-busco", search: true },
  { title: "Cuidado de adultos", image: "mayores", alt: "Cuidadora acompañando a una señora mayor", href: "/publicar?categoria=servicios&titulo=Cuidado%20de%20adultos%20mayores&operacion=Servicio" },
  { title: "Terapeuta personal", image: "terapeuta", alt: "Terapeuta realizando un masaje de bienestar a un adulto", href: "/publicar?categoria=servicios&titulo=Terapeuta%20personal&operacion=Servicio" },
  { title: "Chofer privado", image: "chofer", alt: "Chofer privado al volante con una pasajera", href: "/publicar?categoria=servicios&titulo=Chofer%20privado&operacion=Servicio" }
];

export default function ServiceCarousel() {
  const rail = useRef(null);
  function move(direction) {
    const element = rail.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * .85, behavior: reduced ? "instant" : "smooth" });
  }
  return (
    <section className="home-band service-discovery" aria-label="Anuncia tus servicios o publica lo que buscas">
      <div className="service-carousel-shell">
        <button type="button" className="service-arrow service-prev" onClick={() => move(-1)} aria-label="Ver servicios anteriores">‹</button>
        <div className="service-carousel" ref={rail}>
          {services.map((service) => (
            <Link className="service-tile" href={service.href} key={service.image}>
              <img src={`/media/services/${service.image}.webp`} alt={service.alt} width="480" height="320" loading="lazy" />
              <div className="service-tile-copy">
                <h2>{service.title}</h2>
                <span className={`service-cta ${service.search ? "seek-cta" : ""}`}>{service.search ? "Yo busco" : "Anúnciate gratis"}</span>
              </div>
            </Link>
          ))}
        </div>
        <button type="button" className="service-arrow service-next" onClick={() => move(1)} aria-label="Ver más servicios">›</button>
      </div>
      <div className="mobile-discovery-actions">
        <Link href="/publicar">＋ Anunciarme</Link>
        <Link href="/yo-busco" className="seek-cta">⌕ Yo busco</Link>
      </div>
    </section>
  );
}
