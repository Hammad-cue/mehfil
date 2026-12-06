import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { load, save } from '../lib/storage.js';

const SavedContext = createContext(null);

const keyOf = (item) => `${item.title}|${item.artist ?? item.year ?? ''}`.toLowerCase();

/** Saved films and songs, kept on this device until accounts arrive. */
export function SavedProvider({ children }) {
  const [saved, setSaved] = useState(() => load('saved', { watch: [], songs: [] }));

  useEffect(() => {
    save('saved', saved);
  }, [saved]);

  const isSaved = useCallback((kind, item) => saved[kind].some((s) => keyOf(s) === keyOf(item)), [saved]);

  const toggleSave = useCallback((kind, item) => {
    setSaved((prev) => {
      const exists = prev[kind].some((s) => keyOf(s) === keyOf(item));
      const list = exists
        ? prev[kind].filter((s) => keyOf(s) !== keyOf(item))
        : [{ ...item, savedAt: Date.now() }, ...prev[kind]];
      return { ...prev, [kind]: list };
    });
  }, []);

  const value = useMemo(() => ({ saved, isSaved, toggleSave }), [saved, isSaved, toggleSave]);
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export const useSaved = () => useContext(SavedContext);
