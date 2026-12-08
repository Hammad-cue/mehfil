import { useCallback, useEffect, useRef, useState } from 'react';
import { tasteForRequest } from './library.js';
import { occasionFor } from './insights.js';

const memory = new Map();

export async function post(path, body, signal) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Taste and the moment ride along with every request but stay out of the cache key.
      body: JSON.stringify({ ...tasteForRequest(), hour: new Date().getHours(), occasion: occasionFor(), ...body }),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error("Couldn't reach Mehfil. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

/**
 * Fetch recommendations and keep them for the session, so switching tabs
 * doesn't ask again. `refresh(extra)` forces a new request (e.g. with an
 * exclude list for "another pick").
 */
export function useRecommendation(path, body) {
  const key = `${path}:${JSON.stringify(body)}`;
  const [state, setState] = useState(() => ({ data: memory.get(key) ?? null, loading: !memory.has(key), error: null }));
  const controller = useRef(null);

  const run = useCallback(
    async (extra) => {
      controller.current?.abort();
      const ctrl = new AbortController();
      controller.current = ctrl;
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await post(path, { ...body, ...extra }, ctrl.signal);
        memory.set(key, data);
        setState({ data, loading: false, error: null });
      } catch (err) {
        if (err.name !== 'AbortError') setState((s) => ({ ...s, loading: false, error: err.message }));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  useEffect(() => {
    if (memory.has(key)) setState({ data: memory.get(key), loading: false, error: null });
    else run();
    return () => controller.current?.abort();
  }, [key, run]);

  return { ...state, refresh: run };
}
