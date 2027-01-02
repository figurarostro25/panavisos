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
  const [available,setAvailable] = useState(false);
  const [uploading,setUploading] = useState("");
  useEffect(() => {
    if (!session?.access_token) return;
    let live = true;
    setLoading(true);
    setAvailable(false);
    setError("");
    fetch("/api/account/company", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw Error(data.error);
        if (live) {setForm({ ...empty, ...Object.fromEntries(Object.entries(data.company || {}).map(([key,value]) => [key,value ?? ""])) });setAvailable(true);}
      }).catch(err => { if (live) setError(err.message); }).finally(() => { if (live) setLoading(false); });
    return () => {live = false;};
  }, [session?.access_token]);
  async function save(event) {
    event.preventDefault(); if(!available||uploading)return;setSaving(true); setError(""); setNotice("");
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
  async function upload(key,files){
    const file=files?.[0];if(!file)return;if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>8*1024*1024){setError('Selecciona una imagen JPG, PNG, WebP o GIF de hasta 8 MB.');return;}
    setUploading(key);setError('');setNotice('');
    try{const response=await fetch('/api/cloudinary/sign',{method:'POST',headers:{Authorization:`Bearer ${session.access_token}`}});const signed=await response.json();if(!response.ok)throw Error(signed.error||'No pudimos preparar la imagen.');const body=new FormData();body.append('file',file);for(const k of ['timestamp','signature','folder'])body.append(k,signed[k]);body.append('api_key',signed.apiKey);const uploaded=await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,{method:'POST',body}).then(r=>r.json());if(!uploaded.secure_url)throw Error('No pudimos subir la imagen.');setForm(f=>({...f,[key]:uploaded.secure_url}));setNotice('Imagen cargada. Guarda el perfil comercial para publicarla.');}catch(e){setError(e.message);}finally{setUploading('');}
  }
  const set = key => event => setForm(current => ({ ...current, [key]: event.target.value }));
  return <section className="company-editor">
    <h2>Perfil de empresa</h2>
    <p className="muted">Convierte tu cuenta en un catálogo comercial sin perder tus anuncios. Tu perfil aparecerá cuando tengas anuncios activos.</p>
    {loading ? <p>Cargando perfil comercial...</p> : available ? <form className="profile-editor email-login" onSubmit={save}>
      <label className="company-toggle"><input type="checkbox" checked={form.enabled} onChange={event => setForm(current => ({...current,enabled:event.target.checked}))}/> Mostrar como empresa</label>
      {form.enabled && <>
        <label className="field"><span>Nombre comercial</span><input required maxLength={100} value={form.name} onChange={set("name")}/></label>
        <label className="field"><span>Rubro</span><input maxLength={100} value={form.industry} onChange={set("industry")}/></label>
        <label className="field"><span>Ubicación comercial</span><input maxLength={120} value={form.location} onChange={set("location")}/></label>
        <label className="field"><span>Descripción</span><textarea rows={3} maxLength={700} value={form.description} onChange={set("description")}/></label>
        <label className="field"><span>Logotipo (URL)</span><input type="url" value={form.logo_url} onChange={set("logo_url")}/></label>
        <label className="field"><span>Subir logotipo</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={!!uploading||saving} onChange={e=>upload('logo_url',e.target.files)}/></label>
        {avatar && <button type="button" className="secondary" onClick={() => setForm(current => ({...current,logo_url:avatar}))}>Usar mi foto de perfil como logotipo</button>}
        <label className="field"><span>Portada (URL)</span><input type="url" value={form.cover_url} onChange={set("cover_url")}/></label>
        <label className="field"><span>Subir portada</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={!!uploading||saving} onChange={e=>upload('cover_url',e.target.files)}/></label>
        <label className="field"><span>Sitio web</span><input type="url" value={form.website_url} onChange={set("website_url")}/></label>
      </>}
      <button className="primary" disabled={saving||!!uploading} type="submit">{uploading?"Cargando imagen...":saving ? "Guardando..." : "Guardar perfil comercial"}</button>
      <Link href={`/vendedor/${session.user.id}`} className="secondary">Ver mi catálogo público</Link>
    </form> : <p className="muted">El perfil empresarial no está disponible todavía. Tus anuncios y tu perfil personal no se modifican.</p>}
    {notice && <p role="status" className="notice">{notice}</p>}
    {error && <p role="alert" className="error">{error}</p>}
  </section>;
}
