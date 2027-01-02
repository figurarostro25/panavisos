import {test} from "node:test";
import assert from "node:assert/strict";
import {parseListingQuantity,quantityEligible,listingQuantityLabel} from "../lib/listingQuantity.mjs";
test("quantity optional, integer, bounded; zero is valid",()=>{
  for(const value of [null,undefined,""]) assert.deepEqual(parseListingQuantity(value),{valid:true,value:null});
  for(const value of [0,"0",1,"100000"]) assert.equal(parseListingQuantity(value).valid,true);
  for(const value of [-1,1.2,"1.2",100001,true,[],{}," "]) assert.equal(parseListingQuantity(value).valid,false);
});
test("explicit product scope and clear stock label",()=>{
  for(const op of ["Venta","Oferta"]) assert.equal(quantityEligible(op,"marketplace"),true);
  assert.equal(quantityEligible("Busco","marketplace"),false);
  assert.equal(quantityEligible("Venta","propiedades"),false);
  const listing={operation:"Venta",category:{slug:"marketplace"}};
  assert.equal(listingQuantityLabel(listing),"");
  assert.equal(listingQuantityLabel({...listing,available_quantity:0}),"Agotado");
  assert.equal(listingQuantityLabel({...listing,available_quantity:1}),"1 unidad disponible");
  assert.equal(listingQuantityLabel({...listing,available_quantity:4}),"4 unidades disponibles");
});

import {listingConditionLabel} from "../lib/catalogPresentation.mjs";
test("catalog label matches zero stock and promotional spaces",()=>{
  assert.equal(listingConditionLabel({operation:"Venta",category:{slug:"marketplace"},available_quantity:0,item_condition:"Nuevo"}),"Agotado");
  assert.equal(listingConditionLabel({is_placeholder:true}),"Espacio para anunciar");
  assert.equal(listingConditionLabel({operation:"Venta",category:{slug:"marketplace"},available_quantity:2,item_condition:"Nuevo"}),"Nuevo");
});
