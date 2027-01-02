const productCategories = new Set("marketplace antiguedades-coleccion arte-manualidades autopartes bebes-y-ninos bicicletas bocinas-y-audifonos bolsos-equipaje celulares-y-accesorios computadoras-y-tablets deportes-aire-libre electrodomesticos electronica-y-audio herramientas-y-construccion hogar-y-muebles instrumentos-musicales jardineria joyas-accesorios juguetes-juegos libros-peliculas-musica moda-y-accesorios ropa-calzado-hombre ropa-calzado-mujer venta-de-garaje videojuegos".split(" "));
export const quantityEligible = (operation, slug) => ["Venta", "Oferta"].includes(operation) && productCategories.has(slug);
export function parseListingQuantity(value) {
  if (value == null || value === "") return {valid:true,value:null};
  if (typeof value !== "number" && !(typeof value === "string" && /^\d+$/.test(value))) return {valid:false,value:null};
  const number = Number(value);
  return {valid:Number.isInteger(number) && number >= 0 && number <= 100000,value:number};
}
export function listingQuantityLabel(listing) {
  if (!quantityEligible(listing.operation, listing.category?.slug) || listing.available_quantity == null) return "";
  const {valid,value}=parseListingQuantity(listing.available_quantity);
  if (!valid) return "";
  return value === 0 ? "Agotado" : value === 1 ? "1 unidad disponible" : value + " unidades disponibles";
}
