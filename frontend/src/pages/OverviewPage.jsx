// Fetches and displays overview statistics, including total members, active members, inactive members, and active rate. Also displays charts for members by year and by specialty.
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "../components/AsyncSection.jsx";
import StatCard from "../components/StatCard.jsx";
import CategoryChart from "../components/CategoryChart.jsx";
import MemberTrendSection from "../components/MemberTrendSection.jsx";
import { getOverview, getByYear, getBySpecialty } from "../lib/api.js";

function isOverviewEmpty(data) {
  return data.total_members === 0;
}

function Totals() {
  const state = useApi(({ signal }) => getOverview({ signal }), []);
  return (
    <AsyncSection
      state={state}
      isEmpty={isOverviewEmpty}
      emptyMessage="No members recorded yet."
    >
      {(data) => (
        <div className="stat-row">
          <StatCard label="Total members" value={data.total_members} />
          <StatCard label="Active members" value={data.active_members} />
          <StatCard label="Inactive members" value={data.inactive_members} />
          <StatCard label="Active rate" value={`${data.active_rate}%`} />
        </div>
      )}
    </AsyncSection>
  );
}

function ByYearChart() {
  const state = useApi(({ signal }) => getByYear({ signal }), []);
  return (
    <AsyncSection state={state} emptyMessage="No year data recorded yet.">
      {(data) => <CategoryChart data={data} type="pie" title="Members by year" />}
    </AsyncSection>
  );
}

function BySpecialtyChart() {
  const state = useApi(({ signal }) => getBySpecialty({ signal }), []);
  return (
    <AsyncSection state={state} emptyMessage="No specialty data recorded yet.">
      {(data) => (
        <CategoryChart data={data} type="bar" title="Members by specialty" />
      )}
    </AsyncSection>
  );
}

export default function OverviewPage() {
  return (
    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading">Overview</h2>
      <Totals />
      <MemberTrendSection />
      <div className="chart-row">
        <ByYearChart />
        <BySpecialtyChart />
      </div>
    </section>
  );
}