import { Activity, Gauge, Users } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { getBySpecialty, getByYear, getOverview, getSkills } from '../lib/api';
import AsyncSection from '../components/AsyncSection';
import CategoryChart from '../components/CategoryChart';
import MemberSearchSection from '../components/MemberSearchSection';
import MemberTrendSection from '../components/MemberTrendSection';
import PageHeader from '../components/PageHeader';
import SectionCard from '../components/SectionCard';
import StatCard from '../components/StatCard';

const TOP_SKILLS = 8;

function Totals() {
  const state = useApi(({ signal }) => getOverview({ signal }), []);
  return (
    <AsyncSection
      state={state}
      isEmpty={(data) => data.total_members === 0}
      emptyMessage="No members recorded yet."
      loadingMessage="Loading branch totals…"
    >
      {(data) => (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            icon={Users}
            label="Total members"
            value={data.total_members}
            context={`${data.inactive_members} inactive`}
          />
          <StatCard
            icon={Activity}
            tone="success"
            label="Active in the last 90 days"
            value={data.active_members}
            context={`${data.active_rate}% of total`}
          />
          <StatCard
            icon={Gauge}
            tone="purple"
            label="Avg. engagement"
            value={data.average_engagement_score}
            context="branch-wide average, no upper cap"
          />
        </div>
      )}
    </AsyncSection>
  );
}

// One card per /stats/* category endpoint; the fetcher is stable per call site.
function CategorySection({ title, description, fetcher, emptyMessage, type }) {
  const state = useApi(fetcher, []);
  return (
    <SectionCard title={title} description={description}>
      <AsyncSection state={state} emptyMessage={emptyMessage}>
        {(data) => <CategoryChart data={data} type={type} valueLabel="Members" />}
      </AsyncSection>
    </SectionCard>
  );
}

function DashboardOverview() {
  return (
    <div className="space-y-6">
      <PageHeader title="Branch Overview" description="IEEE ESSTHS — member analytics" />

      <Totals />

      <div className="grid gap-4 md:grid-cols-2">
        <CategorySection
          title="Members by year"
          description="Class distribution"
          type="pie"
          fetcher={({ signal }) => getByYear({ signal })}
          emptyMessage="No year data recorded yet."
        />
        <CategorySection
          title="Members by specialty"
          description="Program distribution"
          type="pie"
          fetcher={({ signal }) => getBySpecialty({ signal })}
          emptyMessage="No specialty data recorded yet."
        />
      </div>

      <MemberSearchSection />

      <CategorySection
        title="Top skills across the branch"
        description="Most common member skills"
        type="bar"
        fetcher={({ signal }) => getSkills(TOP_SKILLS, { signal })}
        emptyMessage="No skills recorded yet."
      />

      <MemberTrendSection />
    </div>
  );
}

export default DashboardOverview;
