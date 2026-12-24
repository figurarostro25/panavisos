"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./traffic.module.css";

const number = new Intl.NumberFormat("es-PA");
const names = { directo:"Directo", facebook:"Facebook", instagram:"Instagram", google:"Google", whatsapp:"WhatsApp", otro:"Otro", movil:"Móvil", tablet:"Tablet", computadora:"Computadora", XX:"Sin país" };
const countryNames = new Intl.DisplayNames(["es"], { type:"region" });
function label(value) {
  if (names[value]) return names[value];
  if (/^[A-Z]{2}$/.test(value)) { try { return countryNames.of(value); } catch {} }
  return value;
}
function Breakdown({ title, rows = [] }) {
  return <section className={styles.panel}><h2>{title}</h2>
    {rows.length ? <table><thead><tr><th>Detalle</th><th>Vistas</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.name}><td>{label(row.name)}</td><td>{number.format(row.views)}</td></tr>)}</tbody></table>
      : <p>Sin datos en este periodo.</p>}
  </section>;
}
export default function TrafficDashboard() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState("");
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    setData(null); setError("");
    async function load() {
      try {
        const response = await fetch("/api/admin/traffic?days=" + days, { cache:"no-store", signal:controller.signal });
        if (!response.ok) throw new Error(response.status === 401 ? "Inicia sesión como propietario." : "No se pudieron cargar las estadísticas.");
        const result = await response.json();
        if (live) {
          setData(result); setError("");
          setUpdated(new Intl.DateTimeFormat("es-PA",{ timeZone:"America/Panama",hour:"2-digit",minute:"2-digit" }).format(new Date()));
        }
      } catch (e) { if (live) setError(e.message); }
    }
    load();
    const timer = setInterval(load, 30000);
    return () => { live = false; controller.abort(); clearInterval(timer); };
  }, [days]);
  const peak = Math.max(1, ...(data?.daily || []).map(d => d.views));
  const today = data?.daily?.[data.daily.length - 1];
  return <main className={styles.page}>
    <Link href="/admin">← Volver a administración</Link>
    <header><div><h1>Estadísticas de PanAvisos</h1><p>Actividad de la web · Hora de Panamá</p></div>
      <label>Periodo <select value={days} onChange={e => setDays(Number(e.target.value))}>
        <option value={1}>Hoy</option><option value={7}>7 días</option><option value={30}>30 días</option><option value={90}>90 días</option>
      </select></label>
    </header>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p>Cargando estadísticas…</p>}
    {data && <>
      <div className={styles.cards}>
        {[["Vistas de páginas",data.views],["Sesiones estimadas",data.sessions],["Clics en WhatsApp",data.clicks],["Vistas hoy",today?.views || 0]].map(([name,value]) =>
          <article key={name}><span>{name}</span><strong>{number.format(value)}</strong></article>)}
      </div>
      <section className={styles.panel}><h2>Vistas por día</h2>
        <div className={styles.chart} aria-label="Vistas diarias">
          {data.daily.map(d => <div className={styles.column} key={d.day} title={d.day + " · " + d.views + " vistas"}>
            <span style={{height:Math.max(d.views ? 3 : 0, d.views / peak * 100) + "%"}} />
          </div>)}
        </div>
        <p>{data.daily[0]?.day} — {today?.day}</p>
      </section>
      <section className={styles.panel}><h2>Anuncios más visitados</h2>
        {data.listings.length ? <table><thead><tr><th>Anuncio</th><th>Vistas</th><th>WhatsApp</th></tr></thead>
          <tbody>{data.listings.map(row => <tr key={row.slug}><td><Link href={"/anuncio/" + row.slug}>{row.title}</Link></td><td>{number.format(row.views)}</td><td>{number.format(row.clicks)}</td></tr>)}</tbody></table>
          : <p>Sin actividad de anuncios en este periodo.</p>}
      </section>
      <div className={styles.grid}>
        <Breakdown title="Procedencia" rows={data.sources} />
        <Breakdown title="Dispositivos" rows={data.devices} />
        <Breakdown title="Países" rows={data.countries} />
        <Breakdown title="Páginas" rows={data.pages} />
      </div>
      <p>Actualizado a las {updated}. Se refresca cada 30 segundos. Las sesiones son estimaciones por navegador y pestaña.</p>
    </>}
  </main>;
}
