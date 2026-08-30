import MemberTrendSection from "../components/MemberTrendSection.jsx";
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import members from '../data/members';
import {
  getMemberTotals,
  getBreakdownByYear,
  getBreakdownBySpecialty,
  getTopSkills,
  getMemberGrowthOverTime,
  getAverageEngagementScore,
} from '../utils/aggregations';
<MemberTrendSection />
<div className="chart-row">
  <ByYearChart />
  <BySpecialtyChart />
</div>const CHART_COLORS = ['#465FFF', '#12B76A', '#F79009', '#7A5AF8', '#F04438', '#667085'];

function StatCard({ badgeClass, icon, label, value, context }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon-badge ${badgeClass}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {context && <div className="stat-context">{context}</div>}
    </div>
  );
}

function DashboardOverview() {
  const { total, active } = getMemberTotals(members);
  const byYear = getBreakdownByYear(members);
  const bySpecialty = getBreakdownBySpecialty(members);
  const topSkills = getTopSkills(members, 8);
  const growth = getMemberGrowthOverTime(members);
  const avgScore = getAverageEngagementScore(members);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">Member<span>Insight</span></div>
        <div className="sidebar-section-label">Menu</div>
        <nav className="sidebar-nav">
          <div className="sidebar-item active">📊 Overview</div>
          <div className="sidebar-item">👥 Members</div>
          <div className="sidebar-item">🔍 Search</div>
        </nav>
      </aside>

      <div className="main-area">
        <div className="topbar">
          <input className="topbar-search" placeholder="Search members..." disabled />
          <span className="officer-pill">Officer view</span>
        </div>

        <div className="main-content">
          <div className="page-title">Branch Overview</div>
          <div className="page-subtitle">IEEE ESSTHS — member analytics</div>

          <div className="stat-row">
            <StatCard badgeClass="brand" icon="👥" label="Total members" value={total} context={`${byYear.length} class years`} />
            <StatCard badgeClass="success" icon="" label="Active this quarter" value={active} context={`${Math.round((active / total) * 100)}% of total`} />
            <StatCard badgeClass="purple" icon="" label="Avg. engagement" value={`${avgScore}/10`} context="branch-wide average" />
          </div>

          <div className="chart-grid">
            <div className="chart-panel">
              <h3>Members by year</h3>
              <p className="chart-panel-subtitle">Class distribution</p>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={byYear} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {byYear.map((entry, i) => <Cell key={entry.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-panel">
              <h3>Members by specialty</h3>
              <p className="chart-panel-subtitle">Program distribution</p>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={bySpecialty} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {bySpecialty.map((entry, i) => <Cell key={entry.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="chart-panel">
            <h3>Top skills across the branch</h3>
            <p className="chart-panel-subtitle">Most common member skills</p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={topSkills}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-25} textAnchor="end" interval={0} height={60} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#465FFF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-panel">
            <h3>Member growth over time</h3>
            <p className="chart-panel-subtitle">Cumulative members by join month</p>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={growth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="members" stroke="#12B76A" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardOverview;
