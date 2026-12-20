import { catalogGroupFor } from "./catalogSections.js";

const vehicleSlugs = new Set(["autos", "vehiculos", "autopartes"]);
const workSlugs = new Set([
  "empleos", "hojas-de-vida", "hoja-de-vida", "secretarias-asistentes",
  "saloneras-meseros", "azafatas-eventos", "nineras-cuidado-infantil",
  "cuidado-adultos-mayores", "limpieza-del-hogar"
]);

export function getPublishCategoryGroups(categories = []) {
  const byGroup = { properties: [], marketplace: [], services: [] };
  for (const category of categories) byGroup[catalogGroupFor(category)].push(category);
  const sections = (items) => items.filter((section) => section.categories.length);
  return [
    { key: "properties", label: "Propiedades", description: "Casas, apartamentos, terrenos y locales.", operation: "Venta",
      sections: sections([{ label: "Inmuebles", categories: byGroup.properties }]) },
    { key: "marketplace", label: "Marketplace", description: "Artículos y vehículos.", operation: "Venta",
      sections: sections([
        { label: "Artículos", categories: byGroup.marketplace.filter((category) => !vehicleSlugs.has(category.slug)) },
        { label: "Vehículos", categories: byGroup.marketplace.filter((category) => vehicleSlugs.has(category.slug)) }
      ]) },
    { key: "services", label: "Empleos y servicios", description: "Empleo, talento y servicios profesionales.", operation: "Servicio",
      sections: sections([
        { label: "Empleos y talento", categories: byGroup.services.filter((category) => workSlugs.has(category.slug)) },
        { label: "Servicios", categories: byGroup.services.filter((category) => !workSlugs.has(category.slug)) }
      ]) }
  ].filter((group) => group.sections.length);
}

export function findPublishCategoryGroup(groups = [], categoryId = "") {
  return groups.find((group) =>
    group.sections.some((section) => section.categories.some((category) => category.id === categoryId))
  ) || null;
}
