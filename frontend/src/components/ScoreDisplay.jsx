import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Human labels for the breakdown keys GET /members/{id}/score returns. Anything
// the API sends that isn't listed here still renders, using its raw key — so a
// new scoring criterion appears in the UI instead of vanishing silently.
const CRITERION_LABELS = {
  events_points: "Event participation",
  committee_points: "Committee roles",
  certification_points: "Certifications",
  travel_grant_points: "Travel Grant applications",
  seniority_points: "Tenure in the branch",
  inactivity_penalty: "Inactivity penalty",
};

// Totals, not criteria: shown as the score itself, never as table rows.
const TOTAL_KEYS = new Set(["raw_total", "final_score"]);

function formatPoints(points) {
  return points > 0 ? `+${points}` : `${points}`;
}

function badgeVariant(points) {
  if (points < 0) return "destructive";
  return points > 0 ? "success" : "secondary";
}

export default function ScoreDisplay({ score, breakdown }) {
  const entries = Object.entries(breakdown).filter(([key]) => !TOTAL_KEYS.has(key));
  // The score is floored at 0; say so when the floor changed the result.
  const floored = typeof breakdown.raw_total === "number" && breakdown.raw_total < score;

  return (
    <section aria-labelledby="score-heading">
      <Card>
        <CardHeader>
          <CardTitle>
            <h3 id="score-heading">Engagement score</h3>
          </CardTitle>
          <CardDescription>Higher means more involved in the branch</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Deliberately NOT rendered as "x / 10" or a percentage bar: the score
              has no upper bound. See the tutorial's scope notes. */}
          <p className="text-4xl font-semibold tracking-tight tabular-nums">{score}</p>
          {floored && (
            <p className="text-xs text-muted-foreground">
              Criteria add up to {breakdown.raw_total}; scores never go below 0.
            </p>
          )}

          <Table>
            <TableCaption>How this score was reached</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Criterion</TableHead>
                <TableHead scope="col" className="text-right">
                  Points
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map(([key, points]) => (
                <TableRow key={key}>
                  <TableHead scope="row" className="font-normal text-foreground">
                    {CRITERION_LABELS[key] ?? key}
                  </TableHead>
                  <TableCell className="text-right">
                    <Badge variant={badgeVariant(points)}>
                      {formatPoints(points)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}
