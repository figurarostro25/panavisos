"use client";
import Link from 'next/link';
import {useEffect,useState,useRef} from 'react';
import {cartPayload,currency,groups,total} from '@/lib/commerce/cart.mjs';
import {commerceFetch,commerceSession,readCart,writeCart} from '@/app/commerce/client';

export default function CartPage(){
 const [cart,setCart]=useState([]),[quotes,setQuotes]=useState({}),[session,setSession]=useState(null),[ready,setReady]=useState(false),[busy,setBusy]=useState(''),[error,setError]=useState(''),[created,setCreated]=useState('');const pending=useRef(new Map());
 useEffect(()=>{let live=true;const initial=readCart();setCart(initial);commerceSession().then(s=>{if(live)setSession(s);}).catch(()=>{}).finally(()=>{if(live)setReady(true);});return()=>{live=false;};},[]);
 useEffect(()=>{let live=true;Promise.all(cart.map(async r=>{try{const p=await commerceFetch(`?listing=${r.listing_id}`);return [r.listing_id,p.quote||null];}catch{return [r.listing_id,null];}})).then(rows=>{if(live)setQuotes(Object.fromEntries(rows));});return()=>{live=false;};},[cart]);
 function replace(next){writeCart(next);setCart(next);setError('');}
 function quantity(row,n){if(Number.isInteger(n)&&n>=1&&n<=100)replace(cart.map(r=>r.listing_id===row.listing_id?{...r,quantity:n}:r));}
 function valid(rows){return rows.every(r=>quotes[r.listing_id]&&quotes[r.listing_id].seller_id===r.seller_id&&Number(quotes[r.listing_id].price)===r.price&&quotes[r.listing_id].available>=r.quantity);}
 async function reserve(rows){
  if(!session||!valid(rows)||busy)return;setBusy(rows[0].seller_id);setError('');setCreated('');const items=cartPayload(rows);const key=JSON.stringify(items);
  try{let request=pending.current.get(key);if(!request){const storageKey='panavisos-reserve-'+key;request=sessionStorage.getItem(storageKey)||crypto.randomUUID();sessionStorage.setItem(storageKey,request);pending.current.set(key,request);}const p=await commerceFetch('',session.access_token,{action:'reserve',request_id:request,items});replace(cart.filter(r=>r.seller_id!==rows[0].seller_id));setCreated(p.result);sessionStorage.removeItem('panavisos-reserve-'+key);pending.current.delete(key);}
  catch(e){setError(e.message);if(e.code){setQuotes({});const refresh=await Promise.all(rows.map(async r=>{try{return [r.listing_id,(await commerceFetch(`?listing=${r.listing_id}`)).quote||null];}catch{return [r.listing_id,null];}}));setQuotes(q=>({...q,...Object.fromEntries(refresh)}));}}finally{setBusy('');}
 }
 return <><header className="topbar marketplace-topbar"><Link className="brand" href="/"><img className="brand-logo" src="/brand/panavisos-logo.svg" alt="PanAvisos"/></Link><nav className="top-actions"><Link href="/">Catálogo</Link><Link href="/cuenta?tab=pedidos">Mis pedidos</Link></nav></header><main className="commerce-page"><h1>Tu carrito</h1><p className="muted">Cada vendedor recibe un pedido independiente. El inventario se reserva únicamente al confirmar.</p>
  {created&&<div className="notice" role="status">Pedido reservado correctamente. Coordina el pago con el vendedor. <Link href={`/cuenta?tab=pedidos&pedido=${created}`}>Abrir pedido</Link></div>}
  {error&&<p className="error" role="alert">{error}</p>}
  {!cart.length?<section className="commerce-card"><h2>Tu carrito está vacío</h2><Link className="primary" href="/">Explorar anuncios</Link></section>:groups(cart).map(rows=><section key={rows[0].seller_id} className="commerce-card"><div className="commerce-card-heading"><h2>Pedido de <Link href={`/vendedor/${rows[0].seller_id}`}>este vendedor</Link></h2><span>{rows.length} productos</span></div>
  {rows.map(row=>{const q=quotes[row.listing_id];return <article key={row.listing_id} className="commerce-cart-item"><div><Link href={`/anuncio/${encodeURIComponent(row.slug)}`}><strong>{row.title}</strong></Link><p>{currency(row.price)} / unidad</p>{q===null&&<p className="error">Producto no disponible.</p>}{q&&q.available<row.quantity&&<p className="error">Solo quedan {q.available}.</p>}{q&&Number(q.price)!==row.price&&<button type="button" className="secondary" disabled={!!busy} onClick={()=>replace(cart.map(r=>r.listing_id===row.listing_id?{...r,price:Number(q.price)}:r))}>Actualizar precio a {currency(q.price)}</button>}</div><label className="field"><span>Unidades</span><input type="number" min="1" max="100" value={row.quantity} disabled={!!busy} onChange={e=>quantity(row,Number(e.target.value))}/></label><button type="button" className="secondary" disabled={!!busy} onClick={()=>replace(cart.filter(r=>r.listing_id!==row.listing_id))}>Quitar</button></article>;})}
  <div className="commerce-total"><div><span>Total de productos</span><strong>{currency(total(rows))}</strong></div><small>Reserva: {Math.min(...rows.map(r=>quotes[r.listing_id]?.reservation_hours||r.reservation_hours))} horas. El vendedor y tú coordinan pago y entrega; PanAvisos no recibe fondos.</small></div>
  {!ready?<p>Cargando sesión…</p>:session?<button type="button" className="primary" disabled={!valid(rows)||!!busy} onClick={()=>reserve(rows)}>{busy===rows[0].seller_id?'Reservando…':'Confirmar reserva'}</button>:<Link className="primary" href="/cuenta?next=%2Fcarrito">Iniciar sesión para reservar</Link>}
  </section>)}<Link className="secondary" href="/">Seguir explorando</Link></main></>;
}
