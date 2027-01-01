import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { getRequestUser } from '@/lib/requestUser';
import { uuid, effectiveStatus } from '@/lib/commerce/cart.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(payload,status=200)=>NextResponse.json(payload,{status,headers:{'Cache-Control':'private, no-store'}});
const enabled=()=>process.env.PANAVISOS_COMMERCE_ENABLED==='1';
const errors={invalid_inventory:'Revisa las cantidades y el plazo.',listing_not_eligible:'Este anuncio no admite compras con inventario.',stock_below_reserved:'El inventario no puede ser menor a las unidades reservadas.',invalid_cart:'Carrito inválido.',duplicate_item:'Hay un artículo repetido.',own_listing:'No puedes comprar tu propio anuncio.',mixed_sellers:'Confirma un pedido por vendedor.',unavailable:'Algún producto ya no está disponible.',insufficient_stock:'El inventario cambió. Revisa las cantidades.',price_changed:'El precio cambió. Actualiza el carrito antes de reservar.',too_many_pending:'Tienes cinco pedidos pendientes. Completa o cancela alguno.',request_mismatch:'La solicitud anterior cambió. Revisa tus pedidos.',closed_order:'El pedido ya está cerrado.',expired_order:'La reserva venció. No se puede confirmar el pago.',forbidden:'No tienes permiso para realizar esta acción.',invalid_action:'Acción inválida.',invalid_message:'Escribe un mensaje de hasta 1000 caracteres.',too_many_messages:'Espera un momento antes de enviar otro mensaje.'};
function failure(error){const code=Object.keys(errors).find(k=>error?.message===k);return code?reply({error:errors[code],code},code==='forbidden'?403:409):reply({error:'La tienda no está disponible temporalmente.'},503);}
const fields='id,buyer_id,seller_id,status,created_at,expires_at,paid_at,cancelled_at,items:pa_order_items(listing_id,title,slug,quantity,unit_price)';
function safeOrder(order,actor){const {buyer_id,seller_id,...rest}=order; return {...rest,status:effectiveStatus(order),side:buyer_id===actor?'buyer':'seller'};}
async function actorFor(request,db){
  const {user}=await getRequestUser(request);
  if(!user||user.is_anonymous)return null;
  const lookup=()=>db.from('profiles').select('status').eq('id',user.id).maybeSingle();
  let {data,error}=await lookup();
  if(error)return null;
  if(!data){
    // A confirmed new buyer may not have published an ad or saved a profile yet.
    // Ignore a concurrent insert; never modify an existing suspended user's status.
    if(!user.email_confirmed_at&&!user.phone_confirmed_at)return null;
    const name=String(user.user_metadata?.full_name||user.user_metadata?.name||'').trim().slice(0,120);
    const created=await db.from('profiles').upsert({id:user.id,full_name:name||null},{onConflict:'id',ignoreDuplicates:true});
    if(created.error)return null;
    ({data,error}=await lookup());
  }
  return !error&&data?.status==='active'?user:null;
}

export async function GET(request){
  if(!enabled())return reply({enabled:false});
  try{
    const db=getSupabaseAdmin(); const url=new URL(request.url);const listing=url.searchParams.get('listing');
    if(url.searchParams.get('availability')==='1')return reply({enabled:true});
    if(listing){if(!uuid(listing))return reply({error:'Anuncio inválido.'},400);const {data,error}=await db.rpc('pa_public_stock',{p_listing:listing});return error?failure(error):reply({enabled:true,quote:data||null});}
    const actor=await actorFor(request,db);if(!actor)return reply({error:'Inicia sesión.'},401);
    const orderId=url.searchParams.get('order');
    if(orderId){
      if(!uuid(orderId))return reply({error:'Pedido inválido.'},400);
      const {data:order,error}=await db.from('pa_orders').select(fields).eq('id',orderId).or(`buyer_id.eq.${actor.id},seller_id.eq.${actor.id}`).maybeSingle();
      if(error)return failure(error);if(!order)return reply({error:'No encontramos ese pedido.'},404);
      const {data:messages,error:messageError}=await db.from('pa_order_messages').select('id,sender_id,body,created_at').eq('order_id',orderId).order('created_at',{ascending:false}).limit(100);
      if(messageError)return failure(messageError);
      return reply({enabled:true,order:safeOrder(order,actor.id),messages:(messages||[]).reverse().map(({sender_id,...m})=>({...m,mine:sender_id===actor.id}))});
    }
    const [inventory,orders]=await Promise.all([db.rpc('pa_my_inventory',{p_actor:actor.id}),db.from('pa_orders').select(fields).or(`buyer_id.eq.${actor.id},seller_id.eq.${actor.id}`).order('created_at',{ascending:false}).limit(100)]);
    if(inventory.error||orders.error)return failure(inventory.error||orders.error);
    return reply({enabled:true,inventory:inventory.data||[],orders:(orders.data||[]).map(o=>safeOrder(o,actor.id))});
  }catch{return reply({error:'La tienda no está disponible temporalmente.'},503);}
}

export async function POST(request){
  if(!enabled())return reply({error:'La tienda aún no está habilitada.'},503);
  try{
    const db=getSupabaseAdmin();const actor=await actorFor(request,db);if(!actor)return reply({error:'Inicia sesión.'},401);
    const raw=await request.text();if(raw.length>16000)return reply({error:'Solicitud demasiado extensa.'},413);
    let body;try{body=JSON.parse(raw);}catch{return reply({error:'Solicitud inválida.'},400);}
    const invalid=()=>reply({error:'Revisa los datos de la solicitud.'},400);
    let result;
    if(body?.action==='inventory'){
      if(!uuid(body.listing_id)||typeof body.enabled!=='boolean'||!Number.isInteger(body.stock)||body.stock<0||body.stock>100000||!Number.isInteger(body.reservation_hours)||body.reservation_hours<1||body.reservation_hours>168)return invalid();
      result=await db.rpc('pa_save_inventory',{p_actor:actor.id,p_listing:body.listing_id,p_enabled:body.enabled,p_stock:body.stock,p_hours:body.reservation_hours});
    }else if(body?.action==='reserve'){
      if(!uuid(body.request_id)||!Array.isArray(body.items)||body.items.length<1||body.items.length>20||body.items.some(i=>!uuid(i?.listing_id)||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>100||typeof i.unit_price!=='number'||!Number.isFinite(i.unit_price)||i.unit_price<=0||i.unit_price>9999999999.99||Math.abs(i.unit_price*100-Math.round(i.unit_price*100))>0.0001))return invalid();
      result=await db.rpc('pa_create_order',{p_actor:actor.id,p_request:body.request_id,p_items:body.items.map(({listing_id,quantity,unit_price})=>({listing_id,quantity,unit_price}))});
    }else if(['paid','cancelled'].includes(body?.action)){
      if(!uuid(body.order_id))return invalid();result=await db.rpc('pa_order_action',{p_actor:actor.id,p_order:body.order_id,p_action:body.action});
    }else if(body?.action==='message'){
      if(!uuid(body.order_id)||typeof body.message!=='string'||!body.message.trim()||body.message.trim().length>1000)return invalid();result=await db.rpc('pa_send_order_message',{p_actor:actor.id,p_order:body.order_id,p_body:body.message.trim()});
    }else return invalid();
    return result.error?failure(result.error):reply({result:result.data});
  }catch{return reply({error:'No pudimos completar la solicitud. Revisa tus pedidos antes de reintentarlo.'},503);}
}
