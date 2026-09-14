// src/pages/MemberProfilePage.jsx
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "../components/AsyncSection.jsx";
import MemberProfileCard from "../components/MemberProfileCard.jsx";
import ScoreDisplay from "../components/ScoreDisplay.jsx";
import RecommendationsList from "../components/RecommendationsList.jsx";
import { getRecommendations } from "../lib/recommendations.js";
import { getMember, getMemberScore } from "../lib/api.js";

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

export default function MemberProfilePage() {
  const { id: memberId } = useParams();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/members">
          <ArrowLeft />
          Back to members
        </Link>
      </Button>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MemberDetails memberId={memberId} />
        </div>
        <MemberScore memberId={memberId} />
      </div>
    </div>
  );
}
