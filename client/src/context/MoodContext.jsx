import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { moodById, nearestMood } from '../theme/moods.js';
import { load, save } from '../lib/storage.js';

const MoodContext = createContext(null);

export function MoodProvider({ children }) {
  const [moodId, setMoodId] = useState(() => load('mood', 'romantic'));
  const [pad, setPadState] = useState(() => {
    const m = moodById(load('mood', 'romantic'));
    return load('pad', { x: m.x, y: m.y });
  });
  const [text, setText] = useState(() => load('text', ''));
  const [history, setHistory] = useState(() => load('history', []));

  const mood = moodById(moodId);

  const setMood = useCallback((id) => {
    const m = moodById(id);
    setMoodId(m.id);
    setPadState({ x: m.x, y: m.y });
  }, []);

  const setPad = useCallback((x, y) => {
    const p = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
    setPadState(p);
    setMoodId(nearestMood(p.x, p.y).id);
  }, []);

  /** Log the mood when the user actually goes to Watch or Listen. */
  const commitMood = useCallback(() => {
    setHistory((h) => {
      const last = h[0];
      if (last && last.mood === moodId && Date.now() - last.at < 30 * 60 * 1000) return h;
      return [{ mood: moodId, at: Date.now() }, ...h].slice(0, 100);
    });
  }, [moodId]);

  useEffect(() => {
    save('mood', moodId);
  }, [moodId]);
  useEffect(() => {
    save('pad', pad);
  }, [pad]);
  useEffect(() => {
    save('text', text);
  }, [text]);
  useEffect(() => {
    save('history', history);
  }, [history]);

  // Recolour the whole app.
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--bg', mood.bg);
    root.setProperty('--deep', mood.deep);
    root.setProperty('--accent', mood.accent);
    root.setProperty('--ink', mood.ink);
    root.setProperty('--soft', mood.soft);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mood.bg);
  }, [mood]);

  // What the API needs to know about the mood.
  const request = useMemo(
    () => ({ mood: moodId, energy: pad.y, valence: pad.x, text: text.trim() }),
    [moodId, pad, text],
  );

  const value = useMemo(
    () => ({ mood, setMood, pad, setPad, text, setText, history, commitMood, request }),
    [mood, setMood, pad, setPad, text, history, commitMood, request],
  );
  return <MoodContext.Provider value={value}>{children}</MoodContext.Provider>;
}

export const useMood = () => useContext(MoodContext);
