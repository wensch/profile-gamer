import { ImageResponse } from "next/og";
import { brandDataUri } from "@/lib/brand";

// Ícones do app instalado (manifest): /icons/192, /icons/512 e /icons/maskable-512.
const SIZES: Record<string, { px: number; maskable: boolean }> = {
  "192": { px: 192, maskable: false },
  "512": { px: 512, maskable: false },
  "maskable-512": { px: 512, maskable: true },
};

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const cfg = SIZES[size];
  if (!cfg) return new Response("Not found", { status: 404 });
  const src = brandDataUri(cfg.maskable ? { pad: 0.24, rounded: false } : { pad: 0.16, rounded: false });
  // eslint-disable-next-line @next/next/no-img-element
  return new ImageResponse(<img src={src} width={cfg.px} height={cfg.px} alt="" />, {
    width: cfg.px,
    height: cfg.px,
  });
}
