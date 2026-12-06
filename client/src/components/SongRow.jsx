import { Heart, Pause, Play, ExternalLink } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';

const initials = (title) =>
  title
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export default function SongRow({ song, list, number, tag }) {
  const { track, playing, toggle } = usePlayer();
  const { isSaved, toggleSave } = useSaved();
  const isCurrent = track?.id === song.id;
  const isPlaying = isCurrent && playing;
  const saved = isSaved('songs', song);
  const hasPreview = Boolean(song.previewUrl);

  return (
    <li className={`song-row${isCurrent ? ' is-current' : ''}`}>
      {number !== undefined && <span className="song-num">{String(number).padStart(2, '0')}</span>}
      <div className="song-art" aria-hidden="true">
        {song.artwork ? <img src={song.artwork} alt="" loading="lazy" /> : <span>{initials(song.title)}</span>}
      </div>
      <div className="song-text">
        {tag && <div className="song-tag">{tag}</div>}
        <div className="song-title">{song.title}</div>
        <div className="song-artist">{song.artist}</div>
      </div>
      <button
        type="button"
        className={`icon-btn ghost${saved ? ' is-on' : ''}`}
        aria-label={saved ? `Remove ${song.title} from saved` : `Save ${song.title}`}
        aria-pressed={saved}
        onClick={() => toggleSave('songs', song)}
      >
        <Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      {hasPreview ? (
        <button
          type="button"
          className={`icon-btn play${isPlaying ? ' is-on' : ''}`}
          aria-label={isPlaying ? `Pause ${song.title}` : `Play preview of ${song.title}`}
          onClick={() => toggle(song, list)}
        >
          {isPlaying ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
        </button>
      ) : (
        <a
          className="icon-btn play"
          href={song.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Listen to ${song.title} on YouTube`}
        >
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      )}
    </li>
  );
}
