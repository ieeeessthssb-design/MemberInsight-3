// Fetches and displays overview statistics, including total members, active members, inactive members, and active rate. Also displays charts for members by year, by specialty, and top skills.
import MemberSearch from "../MemberSearch.jsx";
import { getOverview, getByYear, getBySpecialty, getMembers, getSkills } from "../lib/api.js";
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
        <div className="mb-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total members" value={data.total_members} />
            <StatCard label="Active members" value={data.active_members} />
            <StatCard label="Inactive members" value={data.inactive_members} />
            <StatCard label="Active rate" value={`${data.active_rate}%`} />
          </div>
          {/* Activity and scores are measured against a fixed reference date,
              not today; without this, readers assume "active" means now. */}
          {data.reference_date && (
            <p className="mt-2 text-xs text-muted-foreground">
              Activity and engagement scores as of {data.reference_date}.
            </p>
          )}
        </div>
      )}
    </AsyncSection>
  );
}

function MemberSearchSection({ onSelectMember }) {
  const state = useApi(({ signal }) => getMembers({ signal }), []);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Member search</CardTitle>
      </CardHeader>
      <CardContent>
        <AsyncSection state={state} emptyMessage="No members recorded yet.">
          {(data) => <MemberSearch members={data} onSelectMember={onSelectMember} />}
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

const TOP_SKILLS_LIMIT = 10;

function TopSkillsChart() {
  const state = useApi(({ signal }) => getSkills(TOP_SKILLS_LIMIT, { signal }), []);
  return (
    <AsyncSection state={state} emptyMessage="No skills recorded yet.">
      {(data) => (
        <CategoryChart
          data={data}
          type="bar"
          horizontal
          title={`Top ${TOP_SKILLS_LIMIT} skills`}
          valueLabel="Members"
          height={Math.max(200, data.length * 32)}
        />
      )}
    </AsyncSection>
  );
}

export default function OverviewPage({ onSelectMember }) {
  return (
    <section aria-labelledby="overview-heading" className="space-y-6">
      <h2 id="overview-heading" className="text-2xl font-bold">Overview</h2>
      <Totals />
      <MemberSearchSection onSelectMember={onSelectMember} />
      <MemberTrendSection />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ByYearChart />
        <BySpecialtyChart />
      </div>
      <TopSkillsChart />
    </section>
  );
}