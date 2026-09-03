import { useCallback, useEffect, useState } from "react";

export function useApi(fetcher, deps=[]) {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [reloadCount, setReloadCount] = useState(0);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const stableFetcher = useCallback(fetcher, deps);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        setLoading(true);
        setError(null);

        stableFetcher({signal: controller.signal})
            .then((result) => {
                if (active){
                    setData(result);
                    setLoading(false);
                }
            })
            .catch((err) => {
                if (err.name === "AbortError") return; // we cancelled it on purpose
                if (active) {
                setError(err);
                setLoading(false);
                }
            });

        return () => {
            active = false;
            controller.abort();
            };
    }, [stableFetcher, reloadCount]);

    const refetch = useCallback(() => setReloadCount((n) => n + 1), []);

    return { data, error, loading, refetch };
}