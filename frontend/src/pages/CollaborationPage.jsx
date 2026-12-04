// Officer-only view of the member-to-member collaboration graph
// (GET /analytics/collaboration-graph). The graph is projected from shared
// events and project groups — see docs/analytics/collaboration-graph.md.
import { useEffect, useState } from "react";
import { getCollaborationGraph } from "../lib/api.js";
import { useApi } from "../hooks/useApi.js";
import AsyncSection from "../components/AsyncSection.jsx";
import StatCard from "../components/StatCard.jsx";
import CollaborationGraph from "../components/CollaborationGraph.jsx";
import { communityColor } from "../lib/graphColors.js";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Mirrors DEFAULT_MIN_WEIGHT in backend/app/collaboration_graph.py. The slider
// needs a starting position before the first response arrives, so the value is
// repeated here; the backend remains the authority and echoes the threshold it
// actually applied back in `summary.min_weight`.
const DEFAULT_MIN_WEIGHT = 0.25;
const SLIDER_MAX = 2;
const TOP_N = 5;

function isGraphEmpty(data) {
  return !data || data.nodes.length === 0;
}

function MemberRankTable({ title, caption, rows, valueLabel, valueOf, onSelectMember }) {
  return (
    <Card className="flex-1">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-xs text-muted-foreground">{caption}</p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="text-right">{valueLabel}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((node) => (
              <TableRow
                key={node.id}
                className="cursor-pointer"
                onClick={() => onSelectMember?.(node.id)}
              >
                <TableCell className="flex items-center gap-2">
                  <span
                    className="inline-block size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: communityColor(node.community) }}
                  />
                  <span>
                    {node.name}
                    <span className="ml-2 text-xs text-muted-foreground">
                      {node.specialty}
                    </span>
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {valueOf(node)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default function CollaborationPage({ onSelectMember }) {
  // Two pieces of state for one slider: `minWeight` follows the thumb so the
  // control stays responsive, `appliedMinWeight` lags behind it and is what
  // actually triggers a request. Without the split, dragging across the track
  // would fire a request per step.
  const [minWeight, setMinWeight] = useState(DEFAULT_MIN_WEIGHT);
  const [appliedMinWeight, setAppliedMinWeight] = useState(DEFAULT_MIN_WEIGHT);

  useEffect(() => {
    const timer = setTimeout(() => setAppliedMinWeight(minWeight), 250);
    return () => clearTimeout(timer);
  }, [minWeight]);

  const state = useApi(
    ({ signal }) => getCollaborationGraph(appliedMinWeight, { signal }),
    [appliedMinWeight]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Collaboration graph</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Who works with whom, inferred from shared events and project groups.
          Two members are linked when they took part in the same activity; a
          smaller activity counts for more per pair than a large one, and a
          shared project counts for more than a shared room. These are inferred
          ties, not declared friendships.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 py-4">
          <label
            htmlFor="min-weight"
            className="text-sm font-medium whitespace-nowrap"
          >
            Minimum tie strength
          </label>
          <input
            id="min-weight"
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={0.05}
            value={minWeight}
            onChange={(e) => setMinWeight(Number(e.target.value))}
            className="h-2 w-64 cursor-pointer accent-primary"
          />
          <span className="w-10 text-sm tabular-nums">
            {minWeight.toFixed(2)}
          </span>
          <p className="text-xs text-muted-foreground">
            Ties weaker than this are hidden. Raise it to see only the closest
            working relationships; lower it to include occasional contact.
          </p>
        </CardContent>
      </Card>

      <AsyncSection
        state={state}
        isEmpty={isGraphEmpty}
        loadingMessage="Loading collaboration graph..."
        emptyMessage="No collaboration data recorded yet."
      >
        {(data) => {
          const byStrength = [...data.nodes]
            .sort((a, b) => b.strength - a.strength)
            .slice(0, TOP_N);
          // Betweenness is computed on distance, not weight: a high score means
          // the member sits on the paths between groups that would otherwise
          // not be connected. Members scoring zero are not bridges at all, so
          // padding the table out to TOP_N with them would be misleading.
          const byBetweenness = [...data.nodes]
            .filter((n) => n.betweenness > 0)
            .sort((a, b) => b.betweenness - a.betweenness)
            .slice(0, TOP_N);

          return (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Members" value={data.summary.member_count} />
                <StatCard label="Ties shown" value={data.summary.edge_count} />
                <StatCard
                  label="Without a community"
                  value={data.summary.isolated_count}
                />
                <StatCard
                  label="Threshold applied"
                  value={data.summary.min_weight}
                />
              </div>

              {data.summary.warning && (
                <Alert role="status">
                  <AlertDescription>{data.summary.warning}</AlertDescription>
                </Alert>
              )}

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">
                    Branch network
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CollaborationGraph
                    nodes={data.nodes}
                    edges={data.edges}
                    onSelectMember={onSelectMember}
                  />
                </CardContent>
              </Card>

              <div className="flex flex-col gap-4 lg:flex-row">
                <MemberRankTable
                  title="Most connected"
                  caption="Highest total tie strength — the members most involved in shared activity."
                  rows={byStrength}
                  valueLabel="Strength"
                  valueOf={(n) => n.strength.toFixed(2)}
                  onSelectMember={onSelectMember}
                />
                <MemberRankTable
                  title="Bridges between groups"
                  caption="Highest betweenness — members who connect groups that would otherwise be separate. This can be high even when total strength is modest."
                  rows={byBetweenness}
                  valueLabel="Betweenness"
                  valueOf={(n) => n.betweenness.toFixed(3)}
                  onSelectMember={onSelectMember}
                />
              </div>

              {data.summary.isolated_count > 0 && (
                <p className="text-xs text-muted-foreground">
                  {data.summary.isolated_count} member
                  {data.summary.isolated_count === 1 ? " has" : "s have"} no tie
                  strong enough to place them in a community at this threshold.
                  They are shown in grey rather than hidden — that absence is
                  itself worth acting on.
                </p>
              )}
            </div>
          );
        }}
      </AsyncSection>
    </div>
  );
}
