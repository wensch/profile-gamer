"use client";

import { useEffect, useState } from "react";

import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatHours, PILLARS, PILLAR_ORDER, type Dossier } from "@app/core/steam";

const BAND_COLORS: Record<string, string> = {
  free: "#22c55e",
  upTo50: "#66c0f4",
  "50to150": "#1a9fff",
  aaa: "#f59e0b",
  unreleased: "#475569",
};

const tooltipStyle = {
  background: "#171a21",
  border: "1px solid #2a475e",
  borderRadius: 8,
  color: "#c7d5e0",
  fontSize: 12,
};

export function HoursByPillarChart({ dossier }: { dossier: Dossier }) {
  const data = dossier.playedPillars
    .filter((p) => p.minutes >= 60)
    .map((p) => ({ name: PILLARS[p.id].short, hours: Math.round(p.minutes / 60), color: p.color, minutes: p.minutes }));
  if (!data.length) return <Empty text="Sem horas registradas para distribuir." />;
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
          <XAxis type="number" dataKey="hours" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fill: "#8f98a0", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgb(102 192 244 / 0.06)" }}
            contentStyle={tooltipStyle}
            formatter={(_v, _n, item) => [formatHours((item.payload as { minutes: number }).minutes), "Horas"]}
          />
          <Bar dataKey="hours" radius={[0, 4, 4, 0]} isAnimationActive={false} minPointSize={2}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PriceBandChart({ dossier }: { dossier: Dossier }) {
  const data = dossier.priceBands.filter((b) => b.count > 0);
  if (!data.length) return <Empty text="Wishlist vazia ou privada." />;
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[180px_1fr]">
      <div className="mx-auto h-[180px] w-[180px]">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              innerRadius={52}
              outerRadius={84}
              paddingAngle={2}
              stroke="none"
              animationDuration={900}
            >
              {data.map((b) => (
                <Cell key={b.id} fill={BAND_COLORS[b.id]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} jogos`, ""]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-2">
        {dossier.priceBands.map((b) => (
          <li key={b.id} className="flex items-center gap-3 text-sm">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: BAND_COLORS[b.id] }} />
            <span className="flex-1 text-ink">{b.label}</span>
            <span className="font-mono text-mute">{b.count}</span>
            <span className="w-10 text-right font-mono text-xs text-mute">{Math.round(b.share * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-10 text-center text-sm text-mute">{text}</p>;
}

/** "DNA gamer": % das horas vs % da wishlist por pilar. */
function useNarrow(max = 480) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${max}px)`);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [max]);
  return narrow;
}

export function PillarRadar({ dossier }: { dossier: Dossier }) {
  const narrow = useNarrow();
  const wishedTotal = dossier.wishedPillars.filter((p) => p.id !== "other").reduce((s, p) => s + p.count, 0);
  const playedTotal = dossier.playedPillars.filter((p) => p.id !== "other").reduce((s, p) => s + p.minutes, 0);
  const data = PILLAR_ORDER.filter((id) => id !== "other" && id !== "tools").map((id) => ({
    // No celular, só a primeira palavra (ex.: "Co-op/Tático" → "Co-op") para não cortar.
    pillar: narrow ? PILLARS[id].short.split(/[\s/]/)[0] : PILLARS[id].short,
    jogado: playedTotal
      ? Math.round(((dossier.playedPillars.find((p) => p.id === id)?.minutes ?? 0) / playedTotal) * 100)
      : 0,
    desejado: wishedTotal
      ? Math.round(((dossier.wishedPillars.find((p) => p.id === id)?.count ?? 0) / wishedTotal) * 100)
      : 0,
  }));
  return (
    <div className="h-[320px] w-full sm:h-[340px]">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius={narrow ? "62%" : "72%"}>
          <PolarGrid stroke="#2a475e" />
          <PolarAngleAxis dataKey="pillar" tick={{ fill: "#8f98a0", fontSize: narrow ? 10 : 11 }} />
          <Radar
            name="Horas jogadas"
            dataKey="jogado"
            stroke="#66c0f4"
            fill="#66c0f4"
            fillOpacity={0.35}
            isAnimationActive={false}
          />
          <Radar
            name="Wishlist"
            dataKey="desejado"
            stroke="#f59e0b"
            fill="#f59e0b"
            fillOpacity={0.2}
            isAnimationActive={false}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: "#c7d5e0" }} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, ""]} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
