import "./styles.css";
import { getSiteUrl } from "@/lib/site";
import SeasonalDecor from "./SeasonalDecor";
import "./seasonal.css";
import "./contact-links.css";
import "./catalog-refresh.css";
import "./panavisos-responsive.css";
import "./seller-discovery.css";
import AppearanceClock from "./AppearanceClock";
import TrafficTracker from "./TrafficTracker";

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "PanAvisos | Clasificados, empleos, vehículos y propiedades en Panamá",
  description: "Encuentra propiedades, vehículos, empleos, servicios y productos en Panamá. Publica gratis tu anuncio o lo que estás buscando.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "PanAvisos | Propiedades y clasificados de Panamá",
    description: "Propiedades, vehículos, empleos, servicios y productos en Panamá, además de búsquedas publicadas por la comunidad.",
    type: "website",
    locale: "es_PA",
    siteName: "PanAvisos",
    images: ["/brand/panavisos-logo.svg"]
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "(()=>{let p='auto';try{p=localStorage.getItem('panavisos-theme')||'auto'}catch{}document.documentElement.dataset.theme=p==='dark'||p==='light'?p:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()" }} />
        <TrafficTracker />
        <AppearanceClock />
        <SeasonalDecor />
        {children}
      </body>
    </html>
  );
}

