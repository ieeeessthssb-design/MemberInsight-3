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
    <section className="score-display" aria-labelledby="score-heading">
      <h3 id="score-heading">Engagement score</h3>

      {/* Deliberately NOT rendered as "x / 10" or a percentage bar: the score
          has no upper bound. See the tutorial's scope notes. */}
      <p className="score-value">{score}</p>

      <table className="score-breakdown">
        <caption>How this score was reached</caption>
        <thead>
          <tr>
            <th scope="col">Criterion</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([key, points]) => (
            <tr key={key}>
              <th scope="row">{CRITERION_LABELS[key] ?? key}</th>
              <td className={points < 0 ? "points-negative" : "points-positive"}>
                {formatPoints(points)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}