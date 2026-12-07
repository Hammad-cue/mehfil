import { Pause, Play, SkipForward, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.jsx';

export default function NowPlayingBar() {
  const { track, playing, progress, error, toggle, next, stop } = usePlayer();
  if (!track) return null;
  return (
    <div className="now-playing" role="region" aria-label="Now playing">
      <div className="np-art" aria-hidden="true">{track.artwork && <img src={track.artwork} alt="" />}</div>
      <div className="np-text">
        <div className="np-title">{track.title}</div>
        <div className="np-sub">{error || `${track.artist} · 30s preview`}</div>
      </div>
      <a className="pill-btn small" href={track.spotifyUrl} target="_blank" rel="noreferrer">
        Full song
      </a>
      <button type="button" className="icon-btn ghost" aria-label={playing ? 'Pause' : 'Play'} onClick={() => toggle()}>
        {playing ? <Pause size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
      </button>
      <button type="button" className="icon-btn ghost" aria-label="Next song" onClick={next}>
        <SkipForward size={18} fill="currentColor" aria-hidden="true" />
      </button>
      <button type="button" className="icon-btn ghost" aria-label="Close player" onClick={stop}>
        <X size={18} aria-hidden="true" />
      </button>
      <span className="np-progress" style={{ width: `${progress * 100}%` }} aria-hidden="true" />
    </div>
  );
}
