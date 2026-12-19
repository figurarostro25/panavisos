"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const services = [
  { title: "Secretaria personal", image: "secretaria", alt: "Secretaria personal en su oficina", href: "/publicar?categoria=empleos&titulo=Secretaria%20personal&operacion=Servicio" },
  { title: "Ayudante doméstica", image: "hogar", alt: "Ayudante doméstica preparando una taza de café para el hogar", href: "/publicar?categoria=limpieza-del-hogar&titulo=Ayudante%20dom%C3%A9stica&operacion=Servicio" },
  { title: "¿Buscas niñera?", image: "ninera", alt: "Cuidadora jugando con un niño", href: "/yo-busco", search: true },
  { title: "Cuidado de adultos", image: "mayores", alt: "Cuidadora acompañando a una señora mayor", href: "/publicar?categoria=servicios&titulo=Cuidado%20de%20adultos%20mayores&operacion=Servicio" },
  { title: "Terapeuta personal", image: "terapeuta", alt: "Terapeuta realizando un masaje de bienestar a un adulto", href: "/publicar?categoria=servicios&titulo=Terapeuta%20personal&operacion=Servicio" },
  { title: "Chofer privado", image: "chofer", alt: "Chofer privado al volante con una pasajera", href: "/publicar?categoria=servicios&titulo=Chofer%20privado&operacion=Servicio" }
];

export default function ServiceCarousel({ variant = "desktop", initialIndex = 0 }) {
  const [active, setActive] = useState(initialIndex % services.length);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const rail = useRef(null);
  function move(direction) {
    setActive((current) => (current + direction + services.length) % services.length);
  }
  useEffect(() => {
    if (variant !== "desktop" || !rail.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .15 });
    observer.observe(rail.current);
    return () => observer.disconnect();
  }, [variant]);
  useEffect(() => {
    if (variant !== "desktop" || paused || hovered || focused || !visible) return;
    const mq = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
    let timer;
    const update = () => {
      window.clearInterval(timer);
      if (mq.matches && !document.hidden) timer = window.setInterval(() => setActive((current) => (current + 1) % services.length), 9000);
    };
    update(); mq.addEventListener("change", update); document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); mq.removeEventListener("change", update); document.removeEventListener("visibilitychange", update); };
  }, [variant, paused, hovered, focused, visible]);
  const service = services[active];
  return (
    <section className={`opportunity-carousel opportunity-${variant}`} aria-label="Servicios y oportunidades" ref={rail} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <Link className="opportunity-card" href={service.href}>
        <img key={service.image} src={`/media/services/${service.image}.webp`} alt={service.alt} width="480" height="320" loading="lazy" decoding="async" />
        <div className="opportunity-copy"><span>Oportunidad</span><h2>{service.title}</h2><span className={`opportunity-cta ${service.search ? "seek-cta" : ""}`}>{service.search ? "Yo busco" : "Anúnciate gratis"}</span></div>
      </Link>
      <div className="opportunity-controls" aria-label="Cambiar oportunidad">
        <button type="button" className="campaign-arrow" aria-label="Oportunidad anterior" onClick={() => move(-1)}>‹</button>
        <div className="campaign-dots">{services.map((item, index) => <button type="button" className={active === index ? "active" : ""} key={item.image} onClick={() => setActive(index)} aria-label={`Ver ${item.title}`} aria-current={active === index ? "true" : undefined} />)}</div>
        <button type="button" className="campaign-arrow" aria-label="Siguiente oportunidad" onClick={() => move(1)}>›</button>
        {variant === "desktop" && <button type="button" className="opportunity-pause" onClick={() => setPaused((current) => !current)} aria-label={paused ? "Reanudar carrusel" : "Pausar carrusel"}>{paused ? "▶" : "Ⅱ"}</button>}
      </div>
    </section>
  );
}
