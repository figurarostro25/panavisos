import { getSupabaseBrowser, hasSupabaseBrowserConfig } from '@/lib/supabaseBrowser';
import { CART_KEY, normalizeCart } from '@/lib/commerce/cart.mjs';
export async function commerceSession(){return hasSupabaseBrowserConfig()?(await getSupabaseBrowser().auth.getSession()).data.session:null;}
export async function commerceFetch(query='',token='',body){
 const response=await fetch('/api/commerce'+query,{cache:'no-store',method:body?'POST':'GET',headers:{...(token?{Authorization:`Bearer ${token}`}:{ }),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const payload=await response.json();if(!response.ok)throw Object.assign(new Error(payload.error||'No pudimos completar la solicitud.'),{code:payload.code,status:response.status});return payload;
}
export function readCart(){try{return normalizeCart(JSON.parse(localStorage.getItem(CART_KEY)||'[]'));}catch{return [];}}
export function writeCart(cart){localStorage.setItem(CART_KEY,JSON.stringify(normalizeCart(cart)));window.dispatchEvent(new Event('panavisos-cart-change'));}
