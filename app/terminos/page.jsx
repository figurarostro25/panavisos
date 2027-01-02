import Link from "next/link";

export const metadata = {
  title: "Términos | PanAvisos",
  description: "Términos de uso de PanAvisos"
};

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link className="brand legal-brand" href="/">
        <img className="brand-logo" src="/brand/panavisos-logo.svg" alt="PanAvisos" />
      </Link>

      <article className="legal-card">
        <h1>Términos de uso</h1>
        <p>
          PanAvisos es una plataforma para publicar y encontrar anuncios locales. Cada anunciante es responsable por la
          informacion, precio, imágenes, disponibilidad y condiciones de su publicación.
        </p>

        <h2>Servicio gratuito y beneficios Premium</h2>
        <p>PanAvisos es un proyecto de apoyo a la comunidad. Durante esta etapa no cobramos por publicar anuncios, crear perfiles ni acceder a los beneficios Premium habilitados. Los destacados se ofrecen de cortesía, por tiempo limitado y sujetos a disponibilidad y revisión.</p>
        <p>La etapa gratuita puede cambiar mediante comunicación previa. Cualquier servicio de pago futuro será opcional y requerirá aceptación expresa; no se aplicarán cobros retroactivos ni automáticos. PanAvisos no procesa compras ni pagos entre usuarios y no cobra comisiones por sus transacciones. Los precios y condiciones publicados son responsabilidad de cada anunciante.</p>
        <h2>Uso de la plataforma</h2>
        <p>
          No se permiten publicaciones falsas, contenido ilegal, ofensivo, engañoso o que infrinja derechos de terceros.
          PanAvisos puede editar, pausar o eliminar publicaciones que no cumplan estas reglas.
        </p>

        <h2>Contacto entre usuarios</h2>
        <p>
          Los interesados pueden contactar al anunciante por los medios disponibles en cada anuncio. Recomendamos verificar
          la informacion antes de realizar pagos, reservas o entregas.
        </p>

        <h2>Vigencia de anuncios y banners</h2>
        <p>
          Las publicaciones y promociones pueden tener fechas de inicio y finalización. Al vencer, pueden dejar de mostrarse
          automaticamente en las areas publicas del sitio.
        </p>
      </article>
    </main>
  );
}
