// src/components/RecommendationsList.jsx
// Presentational only. It receives a finished array and renders it.
// No fetching, no rule logic -- that lives in src/lib/recommendations.js.

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function RecommendationsList({ recommendations }) {
  const items = Array.isArray(recommendations) ? recommendations : [];
  return (
    <Card aria-labelledby="recommendations-heading">
      <CardHeader>
        <CardTitle id="recommendations-heading" className="text-lg">Suggested next steps</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            This member is active across every tracked area. No suggestions right now.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="border-l-2 border-primary pl-3">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">{item.kind}</span>
                <p className="font-semibold">{item.title}</p>
                <p className="text-sm text-muted-foreground">{item.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
