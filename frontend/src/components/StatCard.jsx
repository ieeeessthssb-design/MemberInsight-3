import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TONES = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  purple: "bg-chart-4/10 text-chart-4",
};

// icon: a lucide-react component. context: optional muted line under the value.
export default function StatCard({ icon: Icon, tone = "primary", label, value, context }) {
  return (
    <Card className="py-5">
      <CardContent className="flex items-start gap-4 px-5">
        {Icon && (
          <div className={cn("grid size-10 shrink-0 place-items-center rounded-lg", TONES[tone])}>
            <Icon className="size-5" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
          {context && <p className="text-xs text-muted-foreground">{context}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
