"use client";

import { Analytics } from "@vercel/analytics/react";
import { usePathname } from "next/navigation";
import { anonymousPath, anonymousUrl } from "@/lib/analyticsPath";

/** Vercel Web Analytics (sem cookies). O perfil visto nunca é enviado: ver lib/analyticsPath. */
export function VisitCounter() {
  const path = anonymousPath(usePathname());
  // `route` e `path` explícitos (só a versão /react aceita): a /next mandaria o caminho real, com o apelido.
  return <Analytics framework="next" route={path} path={path} beforeSend={(e) => ({ ...e, url: anonymousUrl(e.url) })} />;
}
