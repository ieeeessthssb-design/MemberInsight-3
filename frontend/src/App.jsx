// src/App.jsx
import { useApi } from "./hooks/useApi.js";
import AsyncSection from "./components/AsyncSection.jsx";
import { getHealth, getOverview } from "./lib/api.js";

function HealthCheck() {
  const state = useApi(({ signal }) => getHealth({ signal }), []);
  return (
    <AsyncSection state={state} loadingMessage="Checking the API…">
      {(data) => <p>API says: {data.status}</p>}
    </AsyncSection>
  );
}

function OverviewCounts() {
  const state = useApi(({ signal }) => getOverview({ signal }), []);
  return (
    <AsyncSection state={state}>
      {(data) => (
        <ul>
          <li>Total members: {data.total_members}</li>
          <li>Active members: {data.active_members}</li>
          <li>Inactive members: {data.inactive_members}</li>
          <li>Active rate: {data.active_rate}%</li>
        </ul>
      )}
    </AsyncSection>
  );
}

export default function App() {
  return (
    <main>
      <h1>MemberInsight</h1>
      <section>
        <h2>Connection check</h2>
        <HealthCheck />
      </section>
      <section>
        <h2>Overview</h2>
        <OverviewCounts />
      </section>
    </main>
  );
}S