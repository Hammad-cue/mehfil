import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { moodById, nearestMood } from '../theme/moods.js';
import { load, save } from '../lib/storage.js';
import { momentDefault } from '../lib/insights.js';

const STALE = 6 * 60 * 60 * 1000;

/** Start on the saved mood, or one that suits the moment if the saved one is hours old. */
function initialMood() {
  const saved = load('mood', 'romantic');
  if (Date.now() - load('moodAt', 0) < STALE) return { id: saved, note: null };
  const d = momentDefault();
  return d ? { id: d.mood, note: d.note } : { id: saved, note: null };
}

const MoodContext = createContext(null);

export function MoodProvider({ children }) {
  const [start] = useState(initialMood);
  const [moodId, setMoodId] = useState(start.id);
  const [note, setNote] = useState(start.note);
  const [pad, setPadState] = useState(() => {
    const m = moodById(start.id);
    return start.note ? { x: m.x, y: m.y } : load('pad', { x: m.x, y: m.y });
  });
  const [text, setText] = useState(() => load('text', ''));
  const [history, setHistory] = useState(() => load('history', []));

  const mood = moodById(moodId);

  const touched = () => {
    setNote(null);
    save('moodAt', Date.now());
  };

  const setMood = useCallback((id) => {
    const m = moodById(id);
    setMoodId(m.id);
    setPadState({ x: m.x, y: m.y });
    touched();
  }, []);

  const setPad = useCallback((x, y) => {
    const p = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
    setPadState(p);
    setMoodId(nearestMood(p.x, p.y).id);
    touched();
  }, []);

  /** Log the mood when the user actually goes to Watch or Listen. */
  const commitMood = useCallback(() => {
    save('moodAt', Date.now());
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
    () => ({ mood, setMood, pad, setPad, text, setText, history, commitMood, request, note }),
    [mood, setMood, pad, setPad, text, history, commitMood, request, note],
  );
  return <MoodContext.Provider value={value}>{children}</MoodContext.Provider>;
}

export const useMood = () => useContext(MoodContext);
