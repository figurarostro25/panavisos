import "./styles.css";
import { getSiteUrl } from "@/lib/site";
import SeasonalDecor from "./SeasonalDecor";
import "./seasonal.css";
import "./contact-links.css";
import "./catalog-refresh.css";
import AppearanceClock from "./AppearanceClock";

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
    <html lang="es" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "(function(){var h=Number(new Intl.DateTimeFormat('en',{timeZone:'America/Panama',hour:'numeric',hourCycle:'h23'}).format(new Date()));document.documentElement.dataset.theme=h>=17||h<6?'dark':'light';})()" }} />
        <AppearanceClock />
        <SeasonalDecor />
        {children}
      </body>
    </html>
  );
}
