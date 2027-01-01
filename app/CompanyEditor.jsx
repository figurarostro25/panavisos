"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const empty = { enabled: false, name: "", industry: "", location: "", description: "", logo_url: "", cover_url: "", website_url: "" };
export default function CompanyEditor({ session, avatar }) {
  const [form, setForm] = useState(empty);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [notice,setNotice] = useState("");
  const [error,setError] = useState("");
  useEffect(() => {
    if (!session?.access_token) return;
    let live = true;
    setLoading(true);
    fetch("/api/account/company", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw Error(data.error);
        if (live) setForm({ ...empty, ...Object.fromEntries(Object.entries(data.company || {}).map(([key,value]) => [key,value ?? ""])) });
      }).catch(err => { if (live) setError(err.message); }).finally(() => { if (live) setLoading(false); });
    return () => {live = false;};
  }, [session?.access_token]);
  async function save(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/account/company", {
        method: "PUT", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" }, body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setNotice(form.enabled ? "Perfil comercial guardado. Mantienes la misma cuenta y tus anuncios." : "Perfil comercial oculto. Tus anuncios siguen activos.");
    } catch (err) { setError(err.message || "No pudimos guardar el perfil."); }
    finally { setSaving(false); }
  }
  const set = key => event => setForm(current => ({ ...current, [key]: event.target.value }));
  return <section className="company-editor">
    <h2>Perfil de empresa</h2>
    <p className="muted">Convierte tu cuenta en un catálogo comercial sin perder tus anuncios. Tu perfil aparecerá cuando tengas anuncios activos.</p>
    {loading ? <p>Cargando perfil comercial...</p> : <form className="profile-editor email-login" onSubmit={save}>
      <label className="company-toggle"><input type="checkbox" checked={form.enabled} onChange={event => setForm(current => ({...current,enabled:event.target.checked}))}/> Mostrar como empresa</label>
      {form.enabled && <>
        <label className="field"><span>Nombre comercial</span><input required maxLength={100} value={form.name} onChange={set("name")}/></label>
        <label className="field"><span>Rubro</span><input maxLength={100} value={form.industry} onChange={set("industry")}/></label>
        <label className="field"><span>Ubicación comercial</span><input maxLength={120} value={form.location} onChange={set("location")}/></label>
        <label className="field"><span>Descripción</span><textarea rows={3} maxLength={700} value={form.description} onChange={set("description")}/></label>
        <label className="field"><span>Logotipo (URL)</span><input type="url" value={form.logo_url} onChange={set("logo_url")}/></label>
        {avatar && <button type="button" className="secondary" onClick={() => setForm(current => ({...current,logo_url:avatar}))}>Usar mi foto de perfil como logotipo</button>}
        <label className="field"><span>Portada (URL)</span><input type="url" value={form.cover_url} onChange={set("cover_url")}/></label>
        <label className="field"><span>Sitio web</span><input type="url" value={form.website_url} onChange={set("website_url")}/></label>
      </>}
      <button className="primary" disabled={saving} type="submit">{saving ? "Guardando..." : "Guardar perfil comercial"}</button>
      <Link href={`/vendedor/${session.user.id}`} className="secondary">Ver mi catálogo público</Link>
    </form>}
    {notice && <p role="status" className="notice">{notice}</p>}
    {error && <p role="alert" className="error">{error}</p>}
  </section>;
}
