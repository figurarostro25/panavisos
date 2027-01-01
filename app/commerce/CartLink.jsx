"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {readCart} from './client';
export default function CartLink(){const [count,setCount]=useState(0);useEffect(()=>{const update=()=>setCount(readCart().reduce((n,r)=>n+r.quantity,0));update();window.addEventListener('panavisos-cart-change',update);window.addEventListener('storage',update);return()=>{window.removeEventListener('panavisos-cart-change',update);window.removeEventListener('storage',update);};},[]);return count>0?<Link href="/carrito" className="commerce-cart-link" aria-label={`Carrito, ${count} unidades`}><span aria-hidden="true">🛒</span><b>{count}</b></Link>:null;}
