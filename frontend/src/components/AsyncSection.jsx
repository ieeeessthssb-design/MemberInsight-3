import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

function defaultIsEmpty(data) {
  return Array.isArray(data) && data.length === 0;
}

export default function AsyncSection({
    state,
    isEmpty = defaultIsEmpty,
    emptyMessage = "No data yet",
    loadingMessage = "loading...",
    children
}){
    if (state.loading){
        return (
            <div role="status" aria-live="polite" className="async-loading space-y-2">
                <span className="sr-only">{loadingMessage}</span>
                <Skeleton className="h-24 w-full" />
            </div>
        );
    }

    if (state.error) {
        return (
        <Alert role="alert" variant="destructive" className="async-error">
            <AlertDescription className="flex items-center justify-between gap-4">
              <p>{state.error.message}</p>
              <Button type="button" size="sm" variant="outline" onClick={state.refetch}>
                Retry
              </Button>
            </AlertDescription>
        </Alert>
        );
    }

    if (isEmpty(state.data)) {
        return <p className="async-empty text-sm text-muted-foreground">{emptyMessage}</p>;
    }

    return children(state.data);
}
