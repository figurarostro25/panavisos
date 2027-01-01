"use client";
import { useState } from "react";
import Link from "next/link";
import { getSupabaseBrowser, hasSupabaseBrowserConfig } from "@/lib/supabaseBrowser";

export default function DirectContact({ listing }) {
  const [contact,setContact]=useState(null);
  const [state,setState]=useState("");
  async function reveal() {
    setState("loading");
    try {
      const session=hasSupabaseBrowserConfig() ? (await getSupabaseBrowser().auth.getSession()).data.session : null;
      const result=await fetch(`/api/listings/${encodeURIComponent(listing.slug)}/contact`,{headers:session?.access_token ? {Authorization:`Bearer ${session.access_token}`} : {}});
      if(result.status===401){setState("login");return;}
      if(!result.ok)throw Error("Contacto no disponible");
      const payload=await result.json();setContact(payload);setState("");
    }catch{setState("error");}
  }
  if(listing.status!=="active" || listing.is_placeholder)return null;
  if(state==="login")return <Link className="secondary" href={`/cuenta?next=${encodeURIComponent("/anuncio/"+listing.slug)}`}>Iniciar sesión para ver contacto</Link>;
  if(contact) return <div className="direct-contact-links">
    {contact.phone && <a className="primary whatsapp-contact-action" data-listing-slug={listing.slug} href={`https://wa.me/${contact.phone}?text=${encodeURIComponent("Hola, vi tu anuncio en PanAvisos: "+listing.title)}`} target="_blank" rel="noreferrer">Contactar por WhatsApp</a>}
    {contact.phone && <a className="secondary" href={`tel:+${contact.phone}`}>Llamar</a>}
    {contact.email && <a className="secondary" href={`mailto:${contact.email}`}>Email</a>}
    {!contact.phone&&!contact.email&&<span className="muted">Usa el formulario de contacto para enviar un mensaje.</span>}
  </div>;
  return <button type="button" className="secondary" onClick={reveal} disabled={state==="loading"}>{state==="loading"?"Cargando contacto…":state==="error"?"Reintentar ver contacto":"Ver teléfono y WhatsApp"}</button>;
}
