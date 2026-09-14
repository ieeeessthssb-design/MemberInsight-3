import { useId, useMemo, useState } from "react";
import { Link, useInRouterContext } from "react-router-dom";
import { Search, TriangleAlert, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  searchMembers,
  getUniqueFieldValues,
  ENGAGEMENT_LEVELS,
} from "./memberSearch.js";

// Native <select>s styled to match shadcn's Input. Radix Select would break the
// fireEvent.change-based filter tests, and the native control is better on mobile.
const selectClasses =
  "h-9 w-full min-w-0 rounded-md border border-input bg-card px-3 py-1 text-base shadow-xs " +
  "transition-[color,box-shadow] outline-none md:text-sm " +
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export default function MemberSearch({ members }) {
  const [text, setText] = useState("");
  const [engagementLevel, setEngagementLevel] = useState(null);
  const [year, setYear] = useState(null);
  const [specialty, setSpecialty] = useState(null);
  const [scoreMin, setScoreMin] = useState("");
  const [scoreMax, setScoreMax] = useState("");
  const scoreMinId = useId();
  const scoreMaxId = useId();
  // MemberSearch is also rendered standalone (tests); only link rows when a router exists.
  const canLink = useInRouterContext();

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
    <div className="space-y-4">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="text"
          className="pl-9"
          placeholder="Search by name, specialty, year, or skill"
          aria-label="Member search"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <select
          aria-label="Engagement level"
          className={selectClasses}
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

        <select
          aria-label="Year"
          className={selectClasses}
          value={year ?? ""}
          onChange={(e) => setYear(e.target.value || null)}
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
          className={selectClasses}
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
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="grid w-32 gap-1.5">
          <Label htmlFor={scoreMinId}>Min score</Label>
          <Input
            id={scoreMinId}
            type="number"
            aria-label="Minimum score"
            min={0}
            step={0.5}
            value={scoreMin}
            onChange={(e) => setScoreMin(e.target.value)}
          />
        </div>

        <div className="grid w-32 gap-1.5">
          <Label htmlFor={scoreMaxId}>Max score</Label>
          <Input
            id={scoreMaxId}
            type="number"
            aria-label="Maximum score"
            min={0}
            step={0.5}
            value={scoreMax}
            onChange={(e) => setScoreMax(e.target.value)}
          />
        </div>

        {hasActiveFilters && (
          <Button type="button" variant="ghost" onClick={clearAllFilters}>
            <X />
            Clear filters
          </Button>
        )}
      </div>

      {scoreRangeInvalid && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertDescription>
            Min score is greater than max score — no members can match.
          </AlertDescription>
        </Alert>
      )}

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {results.length} member(s) found
      </p>

      {results.length > 0 && (
        <ScrollArea className="rounded-md border [&>[data-slot=scroll-area-viewport]]:max-h-96">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Specialty</TableHead>
                <TableHead>Year</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((member) => (
                <TableRow key={member.member_id}>
                  <TableCell className="font-medium">
                    {canLink ? (
                      <Link to={`/members/${member.member_id}`} className="hover:underline">
                        {member.name}
                      </Link>
                    ) : (
                      member.name
                    )}
                  </TableCell>
                  <TableCell>{member.specialty}</TableCell>
                  <TableCell>{member.year}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      )}
    </div>
  );
}
