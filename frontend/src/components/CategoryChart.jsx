import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const COLORS = ["#4c6ef5", "#12b886", "#f59f00", "#e64980", "#7048e8", "#15aabf"];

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
  title,
  horizontal = false,
  height = 280,
  valueLabel = "Count",
  labelAxisWidth = 150,
}) {
  return (
    <Card className="flex-1">
      {title && (
        <CardHeader>
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent>
      <ResponsiveContainer width="100%" height={height}>
        {type === "pie" ? (
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              outerRadius={100}
              isAnimationActive={false}
              label={(entry) => `${entry.label} (${entry.percentage}%)`}
            >
              {data.map((entry, index) => (
                <Cell key={entry.label} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, _name, props) => [
                `${value} (${props.payload.percentage}%)`,
                props.payload.label,
              ]}
            />
          </PieChart>
        ) : (
          // Recharts' `layout="vertical"` means the CATEGORY axis is vertical,
          // i.e. the bars run horizontally. The naming reads backwards; this is
          // the horizontal-bar case.
          <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"}>
            {horizontal ? (
              <>
                <XAxis type="number" allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={labelAxisWidth}
                  interval={0}
                />
              </>
            ) : (
              <>
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
              </>
            )}
            <Tooltip
              formatter={(value, _name, props) => [
                `${value} (${props.payload.percentage}%)`,
                valueLabel,
              ]}
            />
            <Bar dataKey="count" fill={COLORS[0]} isAnimationActive={false} />
          </BarChart>
        )}
      </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
