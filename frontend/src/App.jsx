// src/App.jsx
import OverviewPage from "./pages/OverviewPage.jsx";
import CategoryChart from "./components/CategoryChart.jsx";

const sample = [
  { label: "1CS", count: 20, percentage: 44.4 },
  { label: "2CS", count: 25, percentage: 55.6 },
];

export default function App() {
  return (
    <main>
      <h1>MemberInsight</h1>
      <CategoryChart data={sample} type="bar" title="Bar test" />
      <CategoryChart data={sample} type="pie" title="Pie test" />
      <OverviewPage />
    </main>
  );
}