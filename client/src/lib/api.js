import { useCallback, useEffect, useRef, useState } from 'react';
import { tasteForRequest } from './library.js';
import { occasionFor } from './insights.js';

const memory = new Map();

/** Read an NDJSON stream of {source, title} / {song} / {error} lines, calling `onPartial` as songs arrive. */
async function readSongStream(res, onPartial) {
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let data = { songs: [] };
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines.filter(Boolean)) {
      const msg = JSON.parse(line);
      if (msg.error) throw new Error(msg.error);
      if (msg.song) data = { ...data, songs: [...data.songs, msg.song] };
      else data = { ...msg, songs: [] }; // a new {source, title} starts the list again
      onPartial?.(data);
    }
  }
  return data;
}

export async function post(path, body, signal, onPartial) {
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
  if (res.ok && res.headers.get('content-type')?.includes('ndjson')) return readSongStream(res, onPartial);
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
        // Streamed answers show as they arrive; `streaming` stays on until the last song.
        const onPartial = (partial) => !ctrl.signal.aborted && setState({ data: partial, loading: !partial.songs?.length, error: null, streaming: true });
        const data = await post(path, { ...body, ...extra }, ctrl.signal, onPartial);
        memory.set(key, data);
        setState({ data, loading: false, error: null, streaming: false });
      } catch (err) {
        if (err.name !== 'AbortError') setState((s) => ({ ...s, loading: false, streaming: false, error: err.message }));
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
