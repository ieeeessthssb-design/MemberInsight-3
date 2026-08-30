// src/components/TrendChart.jsx
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { formatMonth } from "../lib/months.js";

const JOINED_COLOR = "#12b886";
const CUMULATIVE_COLOR = "#4c6ef5";

// data: [{ month, joined, cumulative }] from /stats/monthly-trend.
// Two series on two axes: `joined` is a small per-month count, `cumulative` is
// a large running total. Sharing one axis would flatten `joined` into the
// baseline.
export default function TrendChart({ data, title }) {
  return (
    <figure className="trend-chart">
      {title && <figcaption>{title}</figcaption>}
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" tickFormatter={formatMonth} />
          <YAxis
            yAxisId="left"
            allowDecimals={false}
            label={{ value: "Total members", angle: -90, position: "insideLeft" }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            allowDecimals={false}
            label={{ value: "New joins", angle: 90, position: "insideRight" }}
          />
          <Tooltip labelFormatter={formatMonth} />
          <Legend />
          <Bar
            yAxisId="right"
            dataKey="joined"
            name="New joins"
            fill={JOINED_COLOR}
            isAnimationActive={false}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="cumulative"
            name="Total members"
            stroke={CUMULATIVE_COLOR}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </figure>
  );
}
