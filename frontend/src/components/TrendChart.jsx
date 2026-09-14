// src/components/TrendChart.jsx
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { formatMonth } from "../lib/months.js";

const chartConfig = {
  joined: { label: "New joins", color: "var(--chart-2)" },
  cumulative: { label: "Total members", color: "var(--chart-1)" },
};

// data: [{ month, joined, cumulative }] from /stats/monthly-trend.
// Two series on two axes: `joined` is a small per-month count, `cumulative` is
// a large running total. Sharing one axis would flatten `joined` into the
// baseline.
export default function TrendChart({ data }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-80 w-full">
      <ComposedChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="month" tickFormatter={formatMonth} tickLine={false} axisLine={false} />
        <YAxis
          yAxisId="left"
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          label={{ value: "Total members", angle: -90, position: "insideLeft" }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          label={{ value: "New joins", angle: 90, position: "insideRight" }}
        />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={formatMonth} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          yAxisId="right"
          dataKey="joined"
          fill="var(--color-joined)"
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="cumulative"
          stroke="var(--color-cumulative)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ChartContainer>
  );
}
