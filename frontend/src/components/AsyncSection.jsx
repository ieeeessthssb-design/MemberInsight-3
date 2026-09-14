import { AlertCircle, RotateCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function defaultIsEmpty(data) {
  return Array.isArray(data) && data.length === 0;
}

export default function AsyncSection({
  state,
  isEmpty = defaultIsEmpty,
  emptyMessage = "No data yet",
  loadingMessage = "Loading…",
  children,
}) {
  if (state.loading) {
    return (
      <div role="status" aria-live="polite" className="space-y-3">
        <span className="sr-only">{loadingMessage}</span>
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    );
  }

  if (state.error) {
    // Alert carries role="alert".
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Something went wrong</AlertTitle>
        <AlertDescription>
          <p>{state.error.message}</p>
          <Button type="button" variant="outline" size="sm" onClick={state.refetch}>
            <RotateCw />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (isEmpty(state.data)) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return children(state.data);
}
