"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PulsePoint } from "@/server/goals-queries";
import { PALETTE } from "@/lib/palette";

interface Props {
  points: PulsePoint[];
  targetValue: number;
  unit: string;
  label: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtTick(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

export function PulseChart({ points, targetValue, unit, label }: Props) {
  const values = [...points.map((p) => p.value), targetValue];
  const lo = Math.max(0, Math.floor((Math.min(...values) - 8) / 10) * 10);
  const hi = Math.min(100, Math.ceil((Math.max(...values) + 4) / 10) * 10);

  return (
    <figure aria-label={`${label} over time; target ${targetValue}${unit}`}>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart
          data={points}
          margin={{ top: 12, right: 76, bottom: 0, left: -6 }}
        >
          <CartesianGrid stroke={PALETTE.hairline} strokeWidth={1} vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={fmtTick}
            tick={{ fill: PALETTE.inkFaint, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: PALETTE.hairlineStrong }}
          />
          <YAxis
            domain={[lo, hi]}
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fill: PALETTE.inkFaint, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={54}
          />
          <Tooltip
            formatter={(value) => [`${value}${unit}`, label]}
            labelFormatter={(d) => fmtTick(String(d))}
            cursor={{ stroke: PALETTE.hairlineStrong, strokeWidth: 1 }}
            contentStyle={{
              backgroundColor: PALETTE.paper,
              border: `1px solid ${PALETTE.hairline}`,
              borderRadius: 8,
              boxShadow: "var(--shadow-lift)",
              fontSize: 13,
              color: PALETTE.ink,
            }}
            labelStyle={{ color: PALETTE.inkMuted, marginBottom: 2 }}
          />
          <ReferenceLine
            y={targetValue}
            stroke={PALETTE.inkFaint}
            strokeDasharray="5 4"
            label={{
              value: `target ${targetValue}${unit}`,
              position: "right",
              fill: PALETTE.inkMuted,
              fontSize: 11,
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={PALETTE.accent}
            strokeWidth={2.5}
            dot={{ r: 4.5, fill: PALETTE.accent, stroke: PALETTE.paper, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: PALETTE.accentDeep, stroke: PALETTE.paper, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
