import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";

const PALETTE_SIZE = 5;
const chartColor = (index) => `var(--chart-${(index % PALETTE_SIZE) + 1})`;

// data: [{ label, count, percentage }] — the shared shape returned by
// /stats/by-year, /stats/by-specialty and /stats/skills. One component covers
// all three.
//
// `horizontal` runs the bars left-to-right instead of bottom-to-top, which is
// what you want when labels are long or numerous. Defaults to false so existing
// callers are unaffected.
export default function CategoryChart({
  data,
  type = "bar",
  horizontal = false,
  valueLabel = "Count",
  labelAxisWidth = 150,
  className,
}) {
  // Keyed by category label so the legend and tooltip can resolve names.
  const config = {
    count: { label: valueLabel, color: chartColor(0) },
    ...Object.fromEntries(data.map((entry) => [entry.label, { label: entry.label }])),
  };

  const tooltip = (
    <ChartTooltip
      content={
        <ChartTooltipContent
          nameKey={type === "pie" ? "label" : undefined}
          hideLabel={type === "pie"}
          formatter={(value, _name, item) => (
            <div className="flex w-full items-center justify-between gap-4">
              <span className="text-muted-foreground">
                {type === "pie" ? item.payload.label : valueLabel}
              </span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {item.payload.percentage != null
                  ? `${value} (${item.payload.percentage}%)`
                  : value}
              </span>
            </div>
          )}
        />
      }
    />
  );

  return (
    <ChartContainer config={config} className={cn("aspect-auto h-72 w-full", className)}>
      {type === "pie" ? (
        <PieChart>
          {tooltip}
          <Pie
            data={data}
            dataKey="count"
            nameKey="label"
            innerRadius="55%"
            outerRadius="85%"
            paddingAngle={2}
            isAnimationActive={false}
          >
            {data.map((entry, index) => (
              <Cell key={entry.label} fill={chartColor(index)} />
            ))}
          </Pie>
          <ChartLegend content={<ChartLegendContent nameKey="label" className="flex-wrap" />} />
        </PieChart>
      ) : (
        // Recharts' `layout="vertical"` means the CATEGORY axis is vertical,
        // i.e. the bars run horizontally. The naming reads backwards; this is
        // the horizontal-bar case.
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"}>
          <CartesianGrid vertical={horizontal} horizontal={!horizontal} strokeDasharray="3 3" />
          {horizontal ? (
            <>
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="label"
                width={labelAxisWidth}
                interval={0}
                tickLine={false}
                axisLine={false}
              />
            </>
          ) : (
            <>
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={60}
              />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
            </>
          )}
          {tooltip}
          <Bar
            dataKey="count"
            fill="var(--color-count)"
            radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      )}
    </ChartContainer>
  );
}
