import { Activity, Gauge, Users } from 'lucide-react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import members from '../data/members';
import {
  getMemberTotals,
  getBreakdownByYear,
  getBreakdownBySpecialty,
  getTopSkills,
  getMemberGrowthOverTime,
  getAverageEngagementScore,
} from '../utils/aggregations';
import CategoryChart from '../components/CategoryChart';
import MemberSearchSection from '../components/MemberSearchSection';
import MemberTrendSection from '../components/MemberTrendSection';
import PageHeader from '../components/PageHeader';
import SectionCard from '../components/SectionCard';
import StatCard from '../components/StatCard';

const growthConfig = {
  members: { label: 'Members', color: 'var(--chart-2)' },
};

// The aggregations return [{ name, value }]; CategoryChart takes the API's
// [{ label, count, percentage }] shape.
function toCategoryData(rows) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return rows.map(({ name, value }) => ({
    label: name,
    count: value,
    percentage: total ? Math.round((value / total) * 100) : 0,
  }));
}

function DashboardOverview() {
  const { total, active } = getMemberTotals(members);
  const byYear = getBreakdownByYear(members);
  const bySpecialty = getBreakdownBySpecialty(members);
  const topSkills = getTopSkills(members, 8);
  const growth = getMemberGrowthOverTime(members);
  const avgScore = getAverageEngagementScore(members);
  const activeShare = total ? Math.round((active / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Branch Overview" description="IEEE ESSTHS — member analytics" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={Users}
          label="Total members"
          value={total}
          context={`${byYear.length} class years`}
        />
        <StatCard
          icon={Activity}
          tone="success"
          label="Active in the last 90 days"
          value={active}
          context={`${activeShare}% of total`}
        />
        <StatCard
          icon={Gauge}
          tone="purple"
          label="Avg. engagement"
          value={avgScore}
          context="branch-wide average"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title="Members by year" description="Class distribution">
          <CategoryChart data={toCategoryData(byYear)} type="pie" valueLabel="Members" />
        </SectionCard>
        <SectionCard title="Members by specialty" description="Program distribution">
          <CategoryChart data={toCategoryData(bySpecialty)} type="pie" valueLabel="Members" />
        </SectionCard>
      </div>

      <MemberSearchSection />

      <SectionCard title="Top skills across the branch" description="Most common member skills">
        <CategoryChart data={toCategoryData(topSkills)} valueLabel="Members" />
      </SectionCard>

      <SectionCard title="Member growth over time" description="Cumulative members by join month">
        <ChartContainer config={growthConfig} className="aspect-auto h-64 w-full">
          <LineChart data={growth}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
            <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
            <Line
              type="monotone"
              dataKey="members"
              stroke="var(--color-members)"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </SectionCard>

      <MemberTrendSection />
    </div>
  );
}

export default DashboardOverview;
