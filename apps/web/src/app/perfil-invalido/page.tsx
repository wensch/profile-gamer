import { notFound } from "next/navigation";

// Destino interno do proxy para /p/<texto que não é perfil Steam>. O notFound() roda antes de
// qualquer tela de carregamento, então a resposta sai com status 404 de verdade.
export default function InvalidProfile() {
  notFound();
}
