// Portable, browser-independent cart logic. The server still validates every quote and quantity.
export const CART_KEY = 'panavisos-cart-v1';
export const PRODUCT_CATEGORIES = new Set('marketplace antiguedades-coleccion arte-manualidades autopartes bebes-y-ninos bicicletas bocinas-y-audifonos bolsos-equipaje celulares-y-accesorios computadoras-y-tablets deportes-aire-libre electrodomesticos electronica-y-audio herramientas-y-construccion hogar-y-muebles instrumentos-musicales jardineria joyas-accesorios juguetes-juegos libros-peliculas-musica moda-y-accesorios ropa-calzado-hombre ropa-calzado-mujer venta-de-garaje videojuegos'.split(' '));
export const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export const eligible = item => item?.operation === 'Venta' && Number(item.price)>0 && PRODUCT_CATEGORIES.has(item.category?.slug);
export const currency = value => new Intl.NumberFormat('es-PA',{style:'currency',currency:'USD'}).format(value);
export function normalizeCart(value) {
  if (!Array.isArray(value)) return [];
  const result = new Map();
  for (const row of value.slice(0,100)) {
    if (!uuid(row?.listing_id) || !uuid(row?.seller_id) || !Number.isFinite(Number(row?.price)) || Number(row.price)<=0 || !Number.isInteger(row.quantity) || row.quantity<1 || row.quantity>100 || typeof row.slug!=='string') continue;
    result.set(row.listing_id,{listing_id:row.listing_id,seller_id:row.seller_id,slug:row.slug.slice(0,400),title:String(row.title||'Producto').slice(0,400),price:Number(row.price),quantity:row.quantity,reservation_hours:Math.min(168,Math.max(1,Number(row.reservation_hours)||48))});
  }
  return [...result.values()];
}
export function addToCart(cart,quote,quantity=1) {
  const prev=normalizeCart(cart); const existing=prev.find(r=>r.listing_id===quote.listing_id);
  const nextQuantity=(existing?.quantity||0)+quantity;
  if (!Number.isInteger(quantity)||quantity<1||nextQuantity>Math.min(100,quote.available)) throw Error('No hay suficientes unidades disponibles.');
  if (!existing && prev.filter(r=>r.seller_id===quote.seller_id).length>=20) throw Error('Máximo 20 productos diferentes por pedido.');
  return normalizeCart([...prev.filter(r=>r.listing_id!==quote.listing_id),{...quote,quantity:nextQuantity}]);
}
export const groups = cart => [...normalizeCart(cart).reduce((m,r)=>m.set(r.seller_id,[...(m.get(r.seller_id)||[]),r]),new Map()).values()];
export const total = rows => rows.reduce((sum,r)=>sum+Math.round(Number(r.price??r.unit_price)*100)*r.quantity,0)/100;
export const cartPayload = rows => rows.map(({listing_id,quantity,price})=>({listing_id,quantity,unit_price:price})).sort((a,b)=>a.listing_id.localeCompare(b.listing_id));
export const effectiveStatus = (order,at=Date.now()) => order.status==='pending' && Date.parse(order.expires_at)<=at?'expired':order.status;
