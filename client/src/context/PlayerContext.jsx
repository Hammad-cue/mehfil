import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const PlayerContext = createContext(null);

/** One shared audio element for 30-second previews, with an optional queue. */
export function PlayerProvider({ children }) {
  const audio = useRef(null);
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const track = index >= 0 ? queue[index] : null;

  if (!audio.current && typeof Audio !== 'undefined') audio.current = new Audio();

  const next = useCallback(() => {
    setIndex((i) => {
      // Skip songs that have no preview.
      for (let j = i + 1; j < queue.length; j++) if (queue[j].previewUrl) return j;
      setPlaying(false);
      return i;
    });
  }, [queue]);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const onTime = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    const onEnd = () => next();
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onError = () => {
      setPlaying(false);
      setError("This preview couldn't be played.");
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('ended', onEnd);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('error', onError);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('ended', onEnd);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('error', onError);
    };
  }, [next]);

  // Load and play whenever the current track changes.
  useEffect(() => {
    const a = audio.current;
    if (!a || !track?.previewUrl) return;
    if (a.src !== track.previewUrl) {
      a.src = track.previewUrl;
      setProgress(0);
    }
    setError(null);
    a.play().catch(() => setPlaying(false));
  }, [track]);

  /** Play `song`; pass the whole list as `list` to keep playing through it. */
  const play = useCallback((song, list) => {
    const q = list?.length ? list : [song];
    const i = q.findIndex((s) => s.id === song.id);
    setQueue(q);
    setIndex(i < 0 ? 0 : i);
  }, []);

  const toggle = useCallback((song, list) => {
    const a = audio.current;
    if (song && track?.id !== song.id) return play(song, list);
    if (!a || !track) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  }, [track, play]);

  const stop = useCallback(() => {
    audio.current?.pause();
    setIndex(-1);
    setQueue([]);
  }, []);

  const value = useMemo(
    () => ({ track, playing, progress, error, play, toggle, next, stop }),
    [track, playing, progress, error, play, toggle, next, stop],
  );
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export const usePlayer = () => useContext(PlayerContext);
