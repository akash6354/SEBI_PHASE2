"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/** Single-series bar chart (one hue; the card title names the series, so no legend). */
export function AccuracyBars({ data, height = 220 }: { data: { label: string; value: number; n: number }[]; height?: number }) {
  if (!data.length) return <p className="py-8 text-center text-sm text-muted-foreground">No answers yet.</p>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: -16 }} barCategoryGap={6}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={0} angle={data.length > 6 ? -30 : 0} textAnchor={data.length > 6 ? "end" : "middle"} height={data.length > 6 ? 60 : 24} />
        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
        <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--foreground)" }}
          formatter={(v, _n, p) => [`${Number(v).toFixed(0)}% of ${(p.payload as { n: number }).n}`, "accuracy"]} />
        <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Score trend over time (single series). */
export function TrendLine({ data, unit = "%", height = 200, reference }: { data: { label: string; value: number }[]; unit?: string; height?: number; reference?: number }) {
  if (data.length < 2) return <p className="py-8 text-center text-sm text-muted-foreground">Needs at least two data points.</p>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -16 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
        <YAxis unit={unit} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} domain={reference !== undefined ? [0, "auto"] : ["auto", "auto"]} />
        <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--foreground)" }} formatter={(v) => [`${Number(v).toFixed(1)}${unit}`, ""]} />
        {reference !== undefined && <Line dataKey={() => reference} stroke="var(--muted-foreground)" strokeDasharray="4 4" dot={false} strokeWidth={1} isAnimationActive={false} />}
        <Line dataKey="value" stroke="var(--chart-2)" strokeWidth={2} dot={{ r: 4, fill: "var(--chart-2)", stroke: "var(--background)", strokeWidth: 2 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
