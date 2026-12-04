// src/pages/MemberProfilePage.jsx
import { useMemo, useState } from "react";
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "../components/AsyncSection.jsx";
import MemberProfileCard from "../components/MemberProfileCard.jsx";
import ScoreDisplay from "../components/ScoreDisplay.jsx";
import AttritionRiskCard from "../components/AttritionRiskCard.jsx";
import RecommendationsList from "../components/RecommendationsList.jsx";
import MemberActivitySection from "../components/MemberActivitySection.jsx";
import MemberFormDialog from "../components/MemberFormDialog.jsx";
import { getRecommendations } from "../lib/recommendations.js";
import {
  getMember,
  getMemberScore,
  getMemberAttritionRisk,
  addMemberSkills,
  removeMemberSkill,
  addMemberCertifications,
  removeMemberCertification,
} from "../lib/api.js";
import { Button } from "@/components/ui/button";

function MemberDetails({ state, onEdit, onChanged }) {
  const recommendations = useMemo(
    () => getRecommendations(state.data),
    [state.data]
  );

  return (
    <AsyncSection state={state} loadingMessage="Loading member…">
      {(member) => (
        <div className="space-y-6">
          <MemberProfileCard
            member={member}
            onEdit={onEdit}
            onAddSkill={async (skill) => {
              await addMemberSkills(member.member_id, [skill]);
              onChanged();
            }}
            onRemoveSkill={async (skill) => {
              await removeMemberSkill(member.member_id, skill);
              onChanged();
            }}
            onAddCertification={async (certification) => {
              await addMemberCertifications(member.member_id, [certification]);
              onChanged();
            }}
            onRemoveCertification={async (certification) => {
              await removeMemberCertification(member.member_id, certification);
              onChanged();
            }}
          />
          <RecommendationsList recommendations={recommendations} />
        </div>
      )}
    </AsyncSection>
  );
}

function MemberScore({ state }) {
  return (
    <AsyncSection state={state} loadingMessage="Calculating score…">
      {(data) => (
        <ScoreDisplay score={data.score} breakdown={data.breakdown} />
      )}
    </AsyncSection>
  );
}

function MemberAttritionRisk({ state }) {
  return (
    <AsyncSection state={state} loadingMessage="Estimating risk…">
      {(data) => <AttritionRiskCard data={data} />}
    </AsyncSection>
  );
}

export default function MemberProfilePage({ memberId, onBack }) {
  // The requests stay independent so none blocks the others, but they live
  // here rather than inside each section: adding a skill or logging an
  // activity changes the member, the score AND the risk, so all must reload.
  const memberState = useApi(
    ({ signal }) => getMember(memberId, { signal }),
    [memberId]
  );
  const scoreState = useApi(
    ({ signal }) => getMemberScore(memberId, { signal }),
    [memberId]
  );
  const riskState = useApi(
    ({ signal }) => getMemberAttritionRisk(memberId, { signal }),
    [memberId]
  );
  const [editing, setEditing] = useState(false);

  function reloadMember() {
    memberState.refetch();
    scoreState.refetch();
    riskState.refetch();
  }

  return (
    <div className="space-y-6">
      {onBack && (
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          ← Back
        </Button>
      )}
      <MemberDetails
        state={memberState}
        onEdit={() => setEditing(true)}
        onChanged={reloadMember}
      />
      <MemberScore state={scoreState} />
      <MemberAttritionRisk state={riskState} />
      <MemberActivitySection memberId={memberId} onChanged={reloadMember} />

      <MemberFormDialog
        open={editing}
        onOpenChange={setEditing}
        member={memberState.data}
        onSaved={reloadMember}
      />
    </div>
  );
}
