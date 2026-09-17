// src/pages/MemberProfilePage.jsx
import { useMemo } from "react";
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "../components/AsyncSection.jsx";
import MemberProfileCard from "../components/MemberProfileCard.jsx";
import ScoreDisplay from "../components/ScoreDisplay.jsx";
import RecommendationsList from "../components/RecommendationsList.jsx";
import { getRecommendations } from "../lib/recommendations.js";
import { getMember, getMemberScore } from "../lib/api.js";
import { Button } from "@/components/ui/button";

function MemberDetails({ memberId }) {
  const state = useApi(
    ({ signal }) => getMember(memberId, { signal }),
    [memberId]
  );

  const recommendations = useMemo(
    () => getRecommendations(state.data),
    [state.data]
  );

  return (
    <AsyncSection state={state} loadingMessage="Loading member…">
      {(member) => (
        <div className="space-y-6">
          <MemberProfileCard member={member} />
          <RecommendationsList recommendations={recommendations} />
        </div>
      )}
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

export default function MemberProfilePage({ memberId, onBack }) {
  return (
    <div className="space-y-6">
      {onBack && (
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          ← Back
        </Button>
      )}
      <MemberDetails memberId={memberId} />
      <MemberScore memberId={memberId} />
    </div>
  );
}