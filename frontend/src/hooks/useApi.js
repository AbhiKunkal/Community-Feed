import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for API calls with loading and error states.
 * 
 * @param {Function} apiFunc - The API function to call
 * @param {Array} deps - Dependencies for refetching
 * @param {boolean} immediate - Whether to call immediately
 */
export function useApi(apiFunc, deps = [], immediate = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFunc(...args);
      setData(result);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiFunc]);

  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [...deps, immediate]);

  return { data, loading, error, execute, setData };
}

/**
 * Hook for paginated API calls.
 */
export function usePaginatedApi(apiFunc) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading) return;
    
    setLoading(true);
    try {
      const result = await apiFunc(page);
      setItems(prev => [...prev, ...result.results]);
      setHasMore(!!result.next);
      setPage(prev => prev + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFunc, page, hasMore, loading]);

  const refresh = useCallback(async () => {
    setPage(1);
    setItems([]);
    setHasMore(true);
    setLoading(true);
    try {
      const result = await apiFunc(1);
      setItems(result.results || result);
      setHasMore(!!result.next);
      setPage(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFunc]);

  useEffect(() => {
    refresh();
  }, []);

  return { items, loading, error, loadMore, hasMore, refresh, setItems };
}
