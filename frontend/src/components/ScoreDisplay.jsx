import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

// Human labels for the breakdown keys the API returns. Anything the API sends
// that isn't listed here still renders, using its raw key — so a new scoring
// criterion appears in the UI instead of vanishing silently.
const CRITERION_LABELS = {
  events: "Event participation",
  committees: "Committee roles",
  certifications: "Certifications",
  travel_grants: "Travel Grant applications",
  tenure: "Tenure in the branch",
  inactivity: "Inactivity penalty",
};

function formatPoints(points) {
  return points > 0 ? `+${points}` : `${points}`;
}

export default function ScoreDisplay({ score, breakdown }) {
  const entries = Object.entries(breakdown);

  return (
    <Card aria-labelledby="score-heading">
      <CardHeader>
        <CardTitle id="score-heading" className="text-lg">Engagement score</CardTitle>
        {/* Deliberately NOT rendered as "x / 10" or a percentage bar: the score
            has no upper bound. See the tutorial's scope notes. */}
        <p className="text-3xl font-bold">{score}</p>
      </CardHeader>

      <CardContent>
        <Table>
          <caption className="mb-2 text-left text-xs text-muted-foreground">
            How this score was reached
          </caption>
          <TableHeader>
            <TableRow>
              <TableHead>Criterion</TableHead>
              <TableHead>Points</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map(([key, points]) => (
              <TableRow key={key}>
                <TableHead scope="row" className="font-medium text-foreground">
                  {CRITERION_LABELS[key] ?? key}
                </TableHead>
                <TableCell className={points < 0 ? 'text-destructive' : 'text-success'}>
                  {formatPoints(points)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
