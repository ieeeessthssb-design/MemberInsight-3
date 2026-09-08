import { useState } from "react";
import OverviewPage from "./pages/OverviewPage.jsx";
import MemberProfilePage from "./pages/MemberProfilePage.jsx";

export default function App() {
  // TEMPORARY member switcher — stands in for real routing/selection,
  // which belongs to a different ticket.
  const [memberId, setMemberId] = useState(1);

  return (
    <main>
      <h1>MemberInsight</h1>
      <OverviewPage />
      <hr />
      <div>
        <button onClick={() => setMemberId(1)}>Member 1</button>
        <button onClick={() => setMemberId(2)}>Member 2</button>
        <button onClick={() => setMemberId(51)}>No certifications</button>
        <button onClick={() => setMemberId(999)}>Missing member</button>
      </div>
      <MemberProfilePage memberId={memberId} />
    </main>
  );
}