// src/pages/MemberProfilePage.jsx
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "../components/AsyncSection.jsx";
import MemberProfileCard from "../components/MemberProfileCard.jsx";
import ScoreDisplay from "../components/ScoreDisplay.jsx";
import { getMember, getMemberScore } from "../lib/api.js";

function MemberDetails({ memberId }) {
  const state = useApi(
    ({ signal }) => getMember(memberId, { signal }),
    [memberId]
  );
  return (
    <AsyncSection state={state} loadingMessage="Loading member…">
      {(member) => <MemberProfileCard member={member} />}
    </AsyncSection>
  );
}

function MemberScore({ memberId }) {
  const state = useApi(
    ({ signal }) => getMemberScore(memberId, { signal }),
    [memberId]
  );
  return (
    <AsyncSection state={state} loadingMessage="Calculating score…">
      {(data) => (
        <ScoreDisplay score={data.score} breakdown={data.breakdown} />
      )}
    </AsyncSection>
  );
}

export default function MemberProfilePage({ memberId }) {
  return (
    <div className="member-profile-page">
      <MemberDetails memberId={memberId} />
      <MemberScore memberId={memberId} />
    </div>
  );
}