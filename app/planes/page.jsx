import Link from "next/link";
export const metadata = { title:"Publica gratis | PanAvisos", description:"Anuncios gratuitos y beneficios Premium de cortesía por tiempo limitado." };
const benefits = [
  { title:"Publica gratis", features:["Crea y edita tus anuncios","Recibe consultas directamente","Comparte el enlace de cada publicación"] },
  { title:"Tu perfil y catálogo", features:["Presenta tu negocio o perfil personal","Reúne tus publicaciones en un solo enlace","Administra disponibilidad desde tu cuenta"] },
  { title:"Beneficios Premium de cortesía", features:["Oportunidades de mayor visibilidad","Destacados sujetos a disponibilidad y revisión","Aprovecha esta etapa por tiempo limitado"] }
];
export default function PlanesPage() {
  return <>
    <header className="topbar marketplace-topbar simple-page-topbar">
      <Link className="brand" href="/"><img className="brand-logo" src="/brand/panavisos-logo.svg" alt="PanAvisos"/></Link>
      <nav className="top-actions"><Link href="/">Catálogo</Link><Link className="primary" href="/publicar">Publicar gratis</Link></nav>
    </header>
    <main className="pricing-page">
      <section className="pricing-hero">
        <h1>Anuncios gratis. Beneficios Premium por tiempo limitado.</h1>
        <p>PanAvisos es un proyecto de apoyo a la comunidad que facilita publicar, vender, ofrecer servicios y encontrar oportunidades. Aprovecha nuestra etapa gratuita.</p>
        <div className="pricing-actions"><Link className="primary" href="/publicar">Crear anuncio gratis</Link><Link className="secondary" href="/cuenta?mode=register">Crear cuenta gratis</Link></div>
      </section>
      <section className="pricing-grid" aria-label="Beneficios gratuitos">
        {benefits.map(benefit=><article className="pricing-card" key={benefit.title}><h2>{benefit.title}</h2><ul>{benefit.features.map(feature=><li key={feature}>{feature}</li>)}</ul></article>)}
      </section>
      <section className="founder-note"><h2>Sin cobros ni comisiones de PanAvisos</h2><p>Los interesados contactan directamente al anunciante. Las condiciones y precios de cada anuncio los decide su responsable. Si la etapa gratuita cambia en el futuro, lo comunicaremos previamente.</p><Link className="secondary" href="/terminos">Términos de uso</Link></section>
    </main>
  </>;
}
