import { useState, useMemo } from "react";
import {
  searchMembers,
  getUniqueFieldValues,
  ENGAGEMENT_LEVELS,
} from "./memberSearch.js";
import { buildCsvContent, buildExportFilename, downloadCsv } from "./csvExport.js";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

const fieldClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm";

export default function MemberSearch({ members, onSelectMember }) {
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
    <div className="space-y-4">
      <input
        type="text"
        placeholder="Search by name, specialty, year, or skill"
        aria-label="Member search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={cn(fieldClass, "w-full")}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <select
          aria-label="Engagement level"
          value={engagementLevel ?? ""}
          onChange={(e) => setEngagementLevel(e.target.value || null)}
          className={fieldClass}
        >
          <option value="">All engagement levels</option>
          {ENGAGEMENT_LEVELS.map((level) => (
            <option key={level.id} value={level.id}>
              {level.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Year"
          value={year ?? ""}
          onChange={(e) => setYear(e.target.value || null)}
          className={fieldClass}
        >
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
          className={fieldClass}
        >
          <option value="">All specialties</option>
          {specialtyOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 md:w-72">
        <label className="text-sm">
          <span className="mb-1 block text-muted-foreground">Min score</span>
          <input
            type="number"
            aria-label="Minimum score"
            min={0}
            max={10}
            step={0.5}
            value={scoreMin}
            onChange={(e) => setScoreMin(e.target.value)}
            className={fieldClass}
          />
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-muted-foreground">Max score</span>
          <input
            type="number"
            aria-label="Maximum score"
            min={0}
            max={10}
            step={0.5}
            value={scoreMax}
            onChange={(e) => setScoreMax(e.target.value)}
            className={fieldClass}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {hasActiveFilters && (
          <Button type="button" variant="outline" size="sm" onClick={clearAllFilters}>
            Clear filters
          </Button>
        )}

        <Button type="button" size="sm" onClick={handleExportCsv} disabled={results.length === 0}>
          Export CSV
        </Button>

        <p className="text-sm text-muted-foreground">{results.length} member(s) found</p>
      </div>

      {scoreRangeInvalid && (
        <p role="alert" className="text-sm text-destructive">
          Min score is greater than max score, no members can match.
        </p>
      )}

      <ul className="divide-y divide-border text-sm">
        {results.map((member) => (
          <li key={member.member_id} className="py-2">
            {onSelectMember ? (
              <button
                type="button"
                className="text-left hover:underline"
                onClick={() => onSelectMember(member.member_id)}
              >
                {member.name}, {member.specialty}, {member.year}
              </button>
            ) : (
              <>
                {member.name}, {member.specialty}, {member.year}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
