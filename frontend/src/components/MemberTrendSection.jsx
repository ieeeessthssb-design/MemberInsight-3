// src/components/MemberTrendSection.jsx
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "./AsyncSection.jsx";
import SectionCard from "./SectionCard.jsx";
import TrendChart from "./TrendChart.jsx";
import { getMonthlyTrend } from "../lib/api.js";
import { findMissingMonths } from "../lib/months.js";

export default function MemberTrendSection() {
  const state = useApi(({ signal }) => getMonthlyTrend({ signal }), []);

  return (
    <SectionCard title="Membership over time" description="New joins per month and running total">
      <AsyncSection
        state={state}
        emptyMessage="No membership history recorded yet."
      >
        {(data) => {
          // A gap here means months with zero joins were dropped somewhere in
          // the query, which silently compresses the time axis. Surface it in dev
          // rather than shipping a chart that lies about its own x-axis.
          const missing = findMissingMonths(data);
          if (missing.length > 0 && import.meta.env.DEV) {
            console.warn(
              `[MemberTrendSection] /stats/monthly-trend skipped ${missing.length} ` +
                `month(s): ${missing.join(", ")}. The x-axis is not continuous.`
            );
          }

          return (
            <>
              <TrendChart data={data} />
              {missing.length > 0 && (
                <p className="mt-2 text-xs italic text-muted-foreground">
                  Some months might be missing from this chart.
                </p>
              )}
            </>
          );
        }}
      </AsyncSection>
    </SectionCard>
  );
}
