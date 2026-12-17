import type { Metadata } from "next";

import { StartLanding } from "../../components/StartLanding";
import { shareMetadata } from "../../lib/seo";

/** Landing /start (preparación Instagram/ManyChat, 2026-12-17):
 * puerta corta para el tráfico que llega desde Instagram (enlace en
 * bio, respuestas de ManyChat). Estática como /planes: pinta sin
 * depender de la API, con un solo CTA principal a /registro y los
 * UTM de llegada propagados al registro. */
export const dynamic = "force-static";

export async function generateMetadata(): Promise<Metadata> {
  const { dictEs } = await import("../../lib/i18n/es");
  return shareMetadata({
    title: dictEs.start.metaTitle,
    description: dictEs.start.metaDesc,
    path: "/start",
  });
}

export default function StartPage() {
  return <StartLanding />;
}
