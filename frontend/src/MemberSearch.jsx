import { useState, useMemo } from "react";
import {
  searchMembers,
  getUniqueFieldValues,
  ENGAGEMENT_LEVELS,
} from "./memberSearch.js";
import { buildCsvContent, buildExportFilename, downloadCsv } from "./csvExport.js";

export default function MemberSearch({ members }) {
  const [text, setText] = useState("");
  const [engagementLevel, setEngagementLevel] = useState(null);
  const [year, setYear] = useState(null);
  const [specialty, setSpecialty] = useState(null);
  const [scoreMin, setScoreMin] = useState("");
  const [scoreMax, setScoreMax] = useState("");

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

  function handleExportCsv() {
    const csvContent = buildCsvContent(results);
    downloadCsv(buildExportFilename(), csvContent);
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
        <p role="alert">Min score is greater than max score, no members can match.</p>
      )}

      <p>{results.length} member(s) found</p>

      <button type="button" onClick={handleExportCsv} disabled={results.length === 0}>
        Export CSV
      </button>

      <ul>
        {results.map((member) => (
          <li key={member.member_id}>
            {member.name}, {member.specialty}, {member.year}
          </li>
        ))}
      </ul>
    </div>
  );
}
