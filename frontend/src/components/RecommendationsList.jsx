// src/components/RecommendationsList.jsx
// Presentational only. It receives a finished array and renders it.
// No fetching, no rule logic -- that lives in src/lib/recommendations.js.
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function RecommendationsList({ recommendations }) {
  const items = Array.isArray(recommendations) ? recommendations : [];
  return (
    <section aria-labelledby="recommendations-heading" className="space-y-3">
      <h3 id="recommendations-heading" className="text-lg font-semibold tracking-tight">
        Suggested next steps
      </h3>
      {items.length === 0 ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This member is active across every tracked area. No suggestions right now.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((item) => (
            <li key={item.id}>
              <Card className="h-full gap-2">
                <CardHeader>
                  <Badge variant="secondary" className="mb-1">
                    {item.kind}
                  </Badge>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription>{item.reason}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
