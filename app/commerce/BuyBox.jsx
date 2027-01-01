"use client";
import Link from 'next/link';
import { useEffect,useState } from 'react';
import { addToCart,currency,eligible } from '@/lib/commerce/cart.mjs';
import { commerceFetch,readCart,writeCart } from './client';

export default function BuyBox({listing}){
 const [quote,setQuote]=useState(null),[qty,setQty]=useState(1),[notice,setNotice]=useState(''),[error,setError]=useState('');
 useEffect(()=>{let current=true;setQuote(null);setQty(1);setNotice('');setError('');if(eligible(listing)&&listing.status==='active'&&!listing.is_placeholder)commerceFetch(`?listing=${encodeURIComponent(listing.id)}`).then(p=>{if(current)setQuote(p.quote||null);}).catch(()=>{});return()=>{current=false;};},[listing.id,listing.status]);
 if(!quote||quote.listing_id!==listing.id)return null;
 function add(){setError('');setNotice('');try{writeCart(addToCart(readCart(),quote,Number(qty)));setNotice('Agregado a tu carrito.');}catch(e){setError(e.message);}}
 return <section className="commerce-buybox" aria-label="Comprar producto">
  <strong>{quote.available>0?`${quote.available} disponibles`:'Agotado'}</strong>
  <p className="muted">Reserva por {quote.reservation_hours} horas al confirmar el pedido. Pago directo al vendedor.</p>
  {quote.available>0&&<><label className="field"><span>Cantidad · {currency(quote.price)} por unidad</span><input type="number" min="1" max={Math.min(100,quote.available)} value={qty} onChange={e=>setQty(e.target.value)}/></label><button type="button" className="primary" onClick={add} disabled={!Number.isInteger(Number(qty))||Number(qty)<1||Number(qty)>Math.min(quote.available,100)}>Agregar al carrito</button></>}
  <Link className="secondary" href="/carrito">Ver carrito</Link>
  {notice&&<p role="status" className="notice">{notice}</p>}{error&&<p role="alert" className="error">{error}</p>}
 </section>;
}
