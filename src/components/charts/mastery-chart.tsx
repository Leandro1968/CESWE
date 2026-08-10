"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useActiveTheme } from "@/components/theme/theme-provider";

export interface MasteryDatum {
  name: string;
  value: number;
}

export function MasteryChart({ data, threshold }: { data: MasteryDatum[]; threshold?: number }) {
  const theme = useActiveTheme();

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "rgb(var(--muted-foreground))", fontSize: 11 }}
            interval={0}
            angle={-12}
            textAnchor="end"
            height={60}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "rgb(var(--muted-foreground))", fontSize: 11 }}
            tickFormatter={(value: number) => `${value}%`}
          />
          <Tooltip
            cursor={{ fill: "rgb(var(--border) / 0.25)" }}
            contentStyle={{
              background: "rgb(var(--surface))",
              border: "1px solid rgb(var(--border))",
              borderRadius: 12,
              color: "rgb(var(--foreground))",
            }}
            formatter={(value) => [`${Number(value)}%`, "Score"]}
          />
          <Bar dataKey="value" radius={[8, 8, 0, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={entry.name}
                fill={
                  threshold !== undefined && entry.value < threshold
                    ? "#ef4444"
                    : theme.chartColors[index % theme.chartColors.length]
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
