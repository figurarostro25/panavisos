import test from 'node:test';
import assert from 'node:assert/strict';
import {addToCart,normalizeCart,groups,total,cartPayload,eligible,effectiveStatus} from '../lib/commerce/cart.mjs';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const q=(n,seller,price=0.1)=>({listing_id:id(n),seller_id:id(seller),slug:`item-${n}`,title:`Producto ${n}`,price,available:4,reservation_hours:48});
test('cart is deduplicated, grouped per seller and totals use cents',()=>{let c=addToCart([],q(1,10),1);c=addToCart(c,q(1,10),2);c=addToCart(c,q(2,11,1.99));assert.equal(c.length,2);assert.equal(groups(c).length,2);assert.equal(total(c),2.29);assert.deepEqual(cartPayload(groups(c)[0]),[{listing_id:id(1),quantity:3,unit_price:.1}]);assert.throws(()=>addToCart(c,q(1,10),2),/suficientes/);assert.equal(normalizeCart([{listing_id:'bad'}]).length,0);});
test('only positive-price physical-goods sale categories are eligible',()=>{assert(eligible({operation:'Venta',price:3,category:{slug:'marketplace'}}));for(const slug of ['bienes-raices','servicios','autos','mascotas','otros','empleos'])assert(!eligible({operation:'Venta',price:3,category:{slug}}));assert(!eligible({operation:'Alquiler',price:3,category:{slug:'marketplace'}}));});
test('expired pending orders release availability without modifying paid status',()=>{const past='2026-01-01T00:00:00Z';assert.equal(effectiveStatus({status:'pending',expires_at:past},Date.parse('2026-01-02')),'expired');assert.equal(effectiveStatus({status:'paid',expires_at:past},Date.parse('2026-01-02')),'paid');});
