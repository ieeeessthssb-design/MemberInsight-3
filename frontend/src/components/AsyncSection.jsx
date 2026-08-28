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
            <p role="status" aria-live="polite" className="async-loading">
                {loadingMessage}
            </p>
        );
    }

    if (state.error) {
        return (
        <div role="alert" className="async-error">
            <p>{state.error.message}</p>
            <button type="button" onClick={state.refetch}>
            Retry
            </button>
        </div>
        );
    }

    if (isEmpty(state.data)) {
        return <p className="async-empty">{emptyMessage}</p>;
    }

    return children(state.data);
}