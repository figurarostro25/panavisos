import Link from "next/link";

export const metadata = {
  title: "Privacidad | PanAvisos",
  description: "Politica de privacidad de PanAvisos"
};

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <Link className="brand legal-brand" href="/">
        <img className="brand-logo" src="/brand/panavisos-logo.svg" alt="PanAvisos" />
      </Link>

      <article className="legal-card">
        <h1>Politica de privacidad</h1>
        <p>
          PanAvisos usa la informacion enviada por anunciantes para crear, mostrar, administrar y mejorar las
          publicaciones dentro de la plataforma.
        </p>

        <h2>Datos que podemos recibir</h2>
        <p>
          Podemos recibir nombre del anunciante, teléfono, WhatsApp, correo, ubicación aproximada, sitio web, imágenes y
          detalles del anuncio.
        </p>

        <h2>Uso de la informacion</h2>
        <p>
          La informacion se usa para mostrar anuncios, facilitar contacto entre interesados y anunciantes, revisar calidad
          del contenido y prevenir abuso.
        </p>

        <p>
          Para limitar envíos automatizados y proteger los formularios, el servidor puede usar temporalmente una huella
          criptográfica de la dirección IP. PanAvisos no guarda la dirección IP en texto claro ni muestra esta huella a
          otros visitantes.
        </p>

        <h2>Estadísticas de uso</h2>
        <p>
          Para conocer el uso del sitio, PanAvisos registra páginas vistas, clics en WhatsApp, procedencia general,
          tipo de dispositivo y país aproximado. Se utiliza un identificador temporal de sesión en el navegador.
          Las estadísticas no guardan nombres, teléfonos ni direcciones IP en el registro de visitas.
          Respetamos las señales de no rastreo y de privacidad global del navegador.
        </p>

        <h2>Consultas sobre anuncios</h2>
        <p>
          Cuando envías una consulta, PanAvisos guarda el mensaje en el historial de la plataforma y comparte con el
          anunciante el nombre, el mensaje y los medios de contacto que proporcionaste para que pueda responderte.
          Si eliges llamar o abrir WhatsApp, serás dirigido a ese servicio para contactar directamente al anunciante.
        </p>

        <h2>Perfiles públicos y disponibilidad</h2>
        <p>El nombre público, la identidad comercial elegida, las imágenes del perfil de empresa, los anuncios activos y las cantidades que el anunciante decida publicar pueden mostrarse en el catálogo y su perfil público. Los datos de contacto directo se habilitan según las autorizaciones y requisitos de acceso del sitio. PanAvisos no procesa pagos entre usuarios.</p>
        <h2>Control de publicaciones</h2>
        <p>
          Los anunciantes pueden solicitar ajustes o eliminacion de contenido. PanAvisos puede conservar registros
          necesarios para seguridad, soporte o cumplimiento operativo.
        </p>
      </article>
    </main>
  );
}
