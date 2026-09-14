// Feeds MemberSearch from the live API: search needs member_id and
// engagement_score, which the mock dashboard dataset does not have.
import MemberSearch from "../MemberSearch.jsx";
import { getMembers } from "../lib/api.js";
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "./AsyncSection.jsx";
import SectionCard from "./SectionCard.jsx";

export default function MemberSearchSection() {
  const state = useApi(({ signal }) => getMembers({ signal }), []);
  return (
    <SectionCard title="Find members" description="Search and combine filters across the roster">
      <AsyncSection state={state} emptyMessage="No members recorded yet.">
        {(data) => <MemberSearch members={data} />}
      </AsyncSection>
    </SectionCard>
  );
}
