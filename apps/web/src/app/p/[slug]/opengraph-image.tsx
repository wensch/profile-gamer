import { ImageResponse } from "next/og";
import { formatHours, safeDecode } from "@app/core/steam";
import { getDossier } from "@/lib/steam";

// Imagem de compartilhamento (WhatsApp, X, Discord...) gerada por perfil.
export const alt = "Dossiê Gamer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await getDossier(safeDecode(slug)).catch(() => null);

  const top = d?.metrics.top7[0]?.name;
  const topGame = top ? d?.library.find((g) => g.name === top) : undefined;
  const banner = topGame?.art?.hero ?? null;
  const avatar = d?.profile.avatarUrl ?? null;

  const stats = d
    ? [
        ["JOGOS", d.metrics.totalGames.toLocaleString("pt-BR")],
        ["HORAS", Math.round(d.metrics.totalMinutes / 60).toLocaleString("pt-BR")],
        ["WISHLIST", d.metrics.wishlistCount.toLocaleString("pt-BR")],
        ["100%", String(d.metrics.perfectGames.length)],
      ]
    : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(135deg, #12171f 0%, #1b2838 60%, #12171f 100%)",
          color: "#c7d5e0",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {banner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={banner}
            alt=""
            width={1200}
            height={630}
            style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, objectFit: "cover", opacity: 0.35 }}
          />
        )}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            background: "linear-gradient(90deg, rgba(18,23,31,0.96) 0%, rgba(18,23,31,0.75) 60%, rgba(18,23,31,0.4) 100%)",
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, letterSpacing: 6 }}>
          <span style={{ color: "#66c0f4" }}>PROFILE//GAMER</span>
          <span style={{ color: "#8f98a0" }}>DOSSIÊ DE INTELIGÊNCIA</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            {avatar && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                alt=""
                width={120}
                height={120}
                style={{ borderRadius: 20, border: "4px solid #66c0f4" }}
              />
            )}
            <div style={{ fontSize: 76, fontWeight: 800, color: "#ffffff" }}>{d?.profile.personaName ?? "Perfil Steam"}</div>
          </div>
          <div
            style={{
              marginTop: 18,
              display: "flex",
              fontSize: 38,
              color: "#f59e0b",
              border: "2px solid rgba(245,158,11,0.6)",
              borderRadius: 14,
              padding: "14px 24px",
              background: "rgba(245,158,11,0.08)",
            }}
          >
            {d ? `“${d.archetype.title}”` : "Descubra o seu arquétipo gamer"}
          </div>
          {d?.metrics.top7[0] && (
            <div style={{ marginTop: 18, fontSize: 26, color: "#8f98a0" }}>
              {`Top 1: ${d.metrics.top7[0].name} · ${formatHours(d.metrics.top7[0].minutes)}`}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          {stats.map(([label, value]) => (
            <div
              key={label}
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "16px 28px",
                border: "1px solid #2a475e",
                borderRadius: 12,
                background: "rgba(23,26,33,0.8)",
              }}
            >
              <span style={{ fontSize: 18, color: "#8f98a0", letterSpacing: 3 }}>{label}</span>
              <span style={{ fontSize: 44, fontWeight: 700, color: label === "100%" ? "#f59e0b" : "#ffffff" }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
