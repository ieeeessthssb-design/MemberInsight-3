// Fetches and displays overview statistics, including total members, active members, inactive members, and active rate. Also displays charts for members by year and by specialty.
import MemberSearch from "../MemberSearch.jsx";
import { getOverview, getByYear, getBySpecialty, getMembers } from "../lib/api.js";
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "../components/AsyncSection.jsx";
import StatCard from "../components/StatCard.jsx";
import CategoryChart from "../components/CategoryChart.jsx";
import MemberTrendSection from "../components/MemberTrendSection.jsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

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
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total members" value={data.total_members} />
          <StatCard label="Active members" value={data.active_members} />
          <StatCard label="Inactive members" value={data.inactive_members} />
          <StatCard label="Active rate" value={`${data.active_rate}%`} />
        </div>
      )}
    </AsyncSection>
  );
}

function MemberSearchSection() {
  const state = useApi(({ signal }) => getMembers({ signal }), []);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Member search</CardTitle>
      </CardHeader>
      <CardContent>
        <AsyncSection state={state} emptyMessage="No members recorded yet.">
          {(data) => <MemberSearch members={data} />}
        </AsyncSection>
      </CardContent>
    </Card>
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
    <section aria-labelledby="overview-heading" className="space-y-6">
      <h2 id="overview-heading" className="text-2xl font-bold">Overview</h2>
      <Totals />
      <MemberSearchSection />
      <MemberTrendSection />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ByYearChart />
        <BySpecialtyChart />
      </div>
    </section>
  );
}