import { ImageResponse } from "next/og";
import { brandDataUri } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // iOS arredonda sozinho: fundo cheio, sem cantos.
  // eslint-disable-next-line @next/next/no-img-element
  return new ImageResponse(<img src={brandDataUri({ pad: 0.18, rounded: false })} width={180} height={180} alt="" />, size);
}
