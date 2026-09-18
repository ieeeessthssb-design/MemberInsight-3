import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

// The backend owns the band thresholds (backend/app/attrition.py RISK_BANDS)
// and sends risk_level; only presentation lives here.
const LEVEL_STYLES = {
  high: { label: "High risk", className: "bg-destructive-soft text-destructive hover:bg-destructive-soft" },
  medium: { label: "Medium risk", className: "bg-warning-soft text-warning hover:bg-warning-soft" },
  low: { label: "Low risk", className: "bg-success-soft text-success hover:bg-success-soft" },
};

const FACTOR_LABELS = {
  events_attended: "events attended",
  committee_roles: "committee roles",
  n_certifications: "certifications",
  n_skills: "skills",
  travel_grant_applications: "Travel Grant applications",
  tenure_days: "time in the branch",
};

const CATEGORY_LABELS = { year: "Year", specialty: "Specialty" };

// One-hot factors arrive as "specialty=Telecom"; unknown keys still render raw
// so a new feature shows up instead of vanishing.
function describeFactor({ feature, direction }) {
  const [column, category] = feature.split("=");
  if (category !== undefined) {
    return `${CATEGORY_LABELS[column] ?? column}: ${category}`;
  }
  const label = FACTOR_LABELS[feature] ?? feature;
  if (direction === "above_average") return `More ${label} than average`;
  if (direction === "below_average") return `Fewer ${label} than average`;
  return label;
}

const pct = (value) => `${Math.round(value * 100)}%`;

function StatusMessage({ data }) {
  const messages = {
    already_inactive:
      "No recorded activity in over 90 days: this member is already inactive, so there is nothing to predict.",
    insufficient_history:
      "Joined less than 90 days before the reference date: too new to assess.",
    insufficient_data:
      "Not enough active and inactive members to train the model yet.",
  };
  return (
    <p className="text-sm text-muted-foreground">
      {messages[data.status] ?? "No prediction available."}
    </p>
  );
}

function Prediction({ data }) {
  const level = LEVEL_STYLES[data.risk_level];
  const { model } = data;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3">
        <Badge className={`rounded-full px-3 py-1 text-sm ${level?.className ?? ""}`}>
          {level?.label ?? data.risk_level}
        </Badge>
        <span className="text-sm text-muted-foreground">
          {pct(data.risk_probability)} resemblance to members who went inactive
        </span>
      </div>

      {data.warning && (
        <Alert role="status">
          <AlertDescription>{data.warning}</AlertDescription>
        </Alert>
      )}

      {data.top_factors.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium">What pushes this estimate up</p>
          <ul className="space-y-1 text-sm">
            {data.top_factors.map((factor) => (
              <li key={factor.feature} className="border-l-2 border-primary pl-3">
                {describeFactor(factor)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Compares this profile with members who went inactive: an indicator, not a
        forecast. Model trained on {model.n_train} members ({model.n_inactive} inactive),
        cross-validated AUC {model.cv_roc_auc.toFixed(2)} (0.50 = chance), accuracy{" "}
        {pct(model.cv_accuracy)} vs {pct(model.majority_baseline_accuracy)} for always
        guessing the majority class. As of {data.reference_date}.
      </p>
    </div>
  );
}

export default function AttritionRiskCard({ data }) {
  return (
    <Card aria-labelledby="attrition-heading">
      <CardHeader>
        <CardTitle id="attrition-heading" className="text-lg">Attrition risk</CardTitle>
      </CardHeader>
      <CardContent>
        {data.status === "predicted" ? <Prediction data={data} /> : <StatusMessage data={data} />}
      </CardContent>
    </Card>
  );
}
