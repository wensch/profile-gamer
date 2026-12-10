// Tela de demonstração: o mesmo motor de análise do web (@app/core/steam)
// rodando localmente com o perfil de exemplo "Aceitavel".
import { useMemo, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { analyzeProfile, formatBRL, formatHours } from "@app/core/steam";
import { buildAceitavelDemo } from "@app/core/steam/demo";

const C = {
  bg: "#12171f",
  panel: "#1b2838",
  line: "#2a475e",
  accent: "#66c0f4",
  gold: "#f59e0b",
  ink: "#c7d5e0",
  mute: "#8f98a0",
};

function Card({ children }: { children: ReactNode }) {
  return (
    <View style={{ backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 10, padding: 16, gap: 8 }}>
      {children}
    </View>
  );
}

export default function Home() {
  const d = useMemo(() => analyzeProfile(buildAceitavelDemo()), []);
  const m = d.metrics;
  const stats: [string, string][] = [
    ["Jogos", String(m.totalGames)],
    ["Horas", `${Math.round(m.totalMinutes / 60)}h`],
    ["Wishlist", String(m.wishlistCount)],
    ["Ativação", `${Math.round(m.activationRate * 100)}%`],
    ["Top 7", `${Math.round(m.top7Share * 100)}%`],
    ["Ticket médio", formatBRL(m.avgTicketCents)],
  ];

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={{ color: C.accent, fontSize: 11, letterSpacing: 3 }}>DOSSIÊ DEMO · {d.profile.steamId}</Text>
      <Text style={{ color: "#fff", fontSize: 30, fontWeight: "700" }}>{d.profile.personaName}</Text>

      <View style={{ borderColor: C.gold, borderWidth: 1, borderRadius: 10, padding: 14, backgroundColor: "#f59e0b14" }}>
        <Text style={{ color: C.gold, fontSize: 10, letterSpacing: 3 }}>ARQUÉTIPO GAMER</Text>
        <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700", marginTop: 4 }}>“{d.archetype.title}”</Text>
        <Text style={{ color: C.mute, marginTop: 6 }}>{d.archetype.traits.join(" · ")}</Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {stats.map(([label, value]) => (
          <View
            key={label}
            style={{ width: "31%", backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 8, padding: 10 }}
          >
            <Text style={{ color: C.mute, fontSize: 11 }}>{label}</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>{value}</Text>
          </View>
        ))}
      </View>

      <Card>
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>Pilares do jogador</Text>
        {d.playedPillars
          .filter((p) => p.id !== "other")
          .slice(0, 5)
          .map((p) => (
            <View key={p.id} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: C.ink, flex: 1 }}>{p.name}</Text>
                <Text style={{ color: C.mute }}>{formatHours(p.minutes)}</Text>
              </View>
              <View style={{ height: 6, backgroundColor: "#171a21", borderRadius: 3 }}>
                <View style={{ height: 6, width: `${Math.round(p.share * 100)}%`, backgroundColor: p.color, borderRadius: 3 }} />
              </View>
            </View>
          ))}
      </Card>

      <Card>
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>Padrão “8 ou 80”</Text>
        {d.insights.map((i) => (
          <View key={i.id}>
            <Text style={{ color: C.accent, fontWeight: "600" }}>
              {i.title} · {i.count}
            </Text>
            <Text style={{ color: C.ink }}>{i.summary}</Text>
          </View>
        ))}
      </Card>

      <Text style={{ color: C.mute, fontSize: 12, textAlign: "center" }}>
        Para gerar o dossiê de qualquer perfil, use a versão web.
      </Text>
    </ScrollView>
  );
}
