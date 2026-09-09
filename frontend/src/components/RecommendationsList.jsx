// src/components/RecommendationsList.jsx
// Presentational only. It receives a finished array and renders it.
// No fetching, no rule logic -- that lives in src/lib/recommendations.js.

export default function RecommendationsList({ recommendations }) {
  const items = Array.isArray(recommendations) ? recommendations : [];
  return (
    <section className="recommendations" aria-labelledby="recommendations-heading">
      <h3 id="recommendations-heading">Suggested next steps</h3>
      {items.length === 0 ? (
        <p className="recommendations-empty">
          This member is active across every tracked area. No suggestions right now.
        </p>
      ) : (
        <ul className="recommendations-list">
          {items.map((item) => (
            <li key={item.id} className="recommendation">
              <span className="recommendation-kind">{item.kind}</span>
              <p className="recommendation-title">{item.title}</p>
              <p className="recommendation-reason">{item.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}