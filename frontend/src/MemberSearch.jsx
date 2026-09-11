import { useState, useMemo } from "react";
import { searchMembers, ENGAGEMENT_LEVELS } from "./memberSearch.js";

export default function MemberSearch({ members }) {
  const [text, setText] = useState("");
  const [engagementLevel, setEngagementLevel] = useState(null);

  const results = useMemo(
    () => searchMembers(members, { text, engagementLevel }),
    [members, text, engagementLevel]
  );

  return (
    <div>
      <input
        type="text"
        placeholder="Search by name, specialty, year, or skill"
        aria-label="Member search"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <select
        aria-label="Engagement level"
        value={engagementLevel ?? ""}
        onChange={(e) => setEngagementLevel(e.target.value || null)}
      >
        <option value="">All engagement levels</option>
        {ENGAGEMENT_LEVELS.map((level) => (
          <option key={level.id} value={level.id}>
            {level.label}
          </option>
        ))}
      </select>
      <p>{results.length} member(s) found</p>
      <ul>
        {results.map((member) => (
          <li key={member.member_id}>
            {member.name} — {member.specialty}, {member.year}
          </li>
        ))}
      </ul>
    </div>
  );
}