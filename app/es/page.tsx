import { Landing } from "@/components/marketing/Landing";
import { landingMetadata } from "@/lib/i18n/seo";

export const metadata = landingMetadata("es");

export default function Home() {
  return <Landing locale="es" />;
}
