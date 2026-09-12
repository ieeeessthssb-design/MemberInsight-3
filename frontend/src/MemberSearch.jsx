import { useState, useMemo } from "react";
import {
  searchMembers,
  getUniqueFieldValues,
  ENGAGEMENT_LEVELS,
} from "./memberSearch.js";

export default function MemberSearch({ members }) {
  const [text, setText] = useState("");
  const [engagementLevel, setEngagementLevel] = useState(null);
  const [year, setYear] = useState(null);
  const [specialty, setSpecialty] = useState(null);
  const [scoreMin, setScoreMin] = useState("");
  const [scoreMax, setScoreMax] = useState("");

  // Options are read from whichever members are actually loaded, not
  // hardcoded — the DB Schema doc never gives a closed list for
  // either field ("1st/2nd/3rd year etc.", "CS, EE, etc.").
  const yearOptions = useMemo(() => getUniqueFieldValues(members, "year"), [members]);
  const specialtyOptions = useMemo(
    () => getUniqueFieldValues(members, "specialty"),
    [members]
  );

  const results = useMemo(
    () =>
      searchMembers(members, {
        text,
        engagementLevel,
        year,
        specialty,
        scoreMin,
        scoreMax,
      }),
    [members, text, engagementLevel, year, specialty, scoreMin, scoreMax]
  );

  // A min above a max can never match anything. Rather than let the
  // officer stare at a silent zero-result list, say so directly.
  const scoreRangeInvalid =
    scoreMin !== "" && scoreMax !== "" && Number(scoreMin) > Number(scoreMax);

  const hasActiveFilters =
    text !== "" ||
    engagementLevel !== null ||
    year !== null ||
    specialty !== null ||
    scoreMin !== "" ||
    scoreMax !== "";

  function clearAllFilters() {
    setText("");
    setEngagementLevel(null);
    setYear(null);
    setSpecialty(null);
    setScoreMin("");
    setScoreMax("");
  }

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

      <select aria-label="Year" value={year ?? ""} onChange={(e) => setYear(e.target.value || null)}>
        <option value="">All years</option>
        {yearOptions.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>

      <select
        aria-label="Specialty"
        value={specialty ?? ""}
        onChange={(e) => setSpecialty(e.target.value || null)}
      >
        <option value="">All specialties</option>
        {specialtyOptions.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>

      <label>
        Min score
        <input
          type="number"
          aria-label="Minimum score"
          min={0}
          max={10}
          step={0.5}
          value={scoreMin}
          onChange={(e) => setScoreMin(e.target.value)}
        />
      </label>

      <label>
        Max score
        <input
          type="number"
          aria-label="Maximum score"
          min={0}
          max={10}
          step={0.5}
          value={scoreMax}
          onChange={(e) => setScoreMax(e.target.value)}
        />
      </label>

      {hasActiveFilters && (
        <button type="button" onClick={clearAllFilters}>
          Clear filters
        </button>
      )}

      {scoreRangeInvalid && (
        <p role="alert">Min score is greater than max score — no members can match.</p>
      )}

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
