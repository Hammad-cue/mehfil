import { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import TopBar from '../components/TopBar.jsx';
import SongRow from '../components/SongRow.jsx';
import { ErrorBox, SongSkeleton, CuratedNote } from '../components/Status.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import { useRecommendation } from '../lib/api.js';
import { LANGUAGES, MOODS, moodById } from '../theme/moods.js';

function MoodPicker({ label, value, disabled, onChange }) {
  return (
    <div className="picker">
      <span className="meta">{label}</span>
      <div className="chips chips-small" role="group" aria-label={label}>
        {MOODS.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`chip small${m.id === value ? ' is-active' : ''}`}
            aria-pressed={m.id === value}
            disabled={m.id === disabled}
            onClick={() => onChange(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Curve({ count, fromColor, toColor }) {
  const w = 340;
  const h = 100;
  const pts = Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 1 : i / (count - 1);
    return { x: 40 + t * (w - 56), y: 80 - (1 - (1 - t) ** 2) * 64 };
  });
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return (
    <svg className="curve" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="The mood rises gradually from the first song to the last">
      <defs>
        <linearGradient id="curve-grad" x1="0" x2="1">
          <stop offset="0" stopColor={fromColor} />
          <stop offset="1" stopColor={toColor} />
        </linearGradient>
      </defs>
      <line x1="0" y1="92" x2={w} y2="92" stroke="currentColor" strokeOpacity=".25" />
      <path d={d} fill="none" stroke="url(#curve-grad)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={i === pts.length - 1 ? 7 : 5.5} fill={i === pts.length - 1 ? toColor : fromColor} stroke="currentColor" strokeWidth={i === pts.length - 1 ? 2 : 0} />
      ))}
    </svg>
  );
}

export default function JourneyPage() {
  const { mood } = useMood();
  const { play } = usePlayer();
  const [from, setFrom] = useState(mood.id);
  const [to, setTo] = useState(mood.id === 'chill' ? 'romantic' : 'chill');

  const body = useMemo(() => ({ from, to, languages: LANGUAGES }), [from, to]);
  const { data, loading, error, refresh } = useRecommendation('/journey', body);
  const songs = data?.songs ?? [];
  const firstPlayable = songs.find((s) => s.previewUrl);

  const changeFrom = (id) => {
    setFrom(id);
    if (id === to) setTo(MOODS.find((m) => m.id !== id).id);
  };

  return (
    <main className="page page-journey">
      <TopBar back="/listen" backLabel="Back to Listen">
        <span className="tag surface">Mood journey</span>
      </TopBar>

      <h1 className="display display-lg">
        From {moodById(from).label.toLowerCase()}
        <br />
        <span className="accent">to {moodById(to).label.toLowerCase()}</span>
      </h1>

      <MoodPicker label="Start where you are" value={from} onChange={changeFrom} />
      <MoodPicker label="End where you want to be" value={to} disabled={from} onChange={setTo} />

      {error && !loading && <ErrorBox message={error} onRetry={refresh} />}
      {loading && <SongSkeleton rows={6} />}
      {!loading && !error && songs.length > 0 && (
        <>
          <Curve count={songs.length} fromColor={moodById(from).accent} toColor={moodById(to).accent} />
          <ul className="song-list">
            {songs.map((s, i) => (
              <SongRow key={s.id} song={s} list={songs} number={i + 1} tag={s.step} />
            ))}
          </ul>
          <button type="button" className="big-btn" disabled={!firstPlayable} onClick={() => play(firstPlayable, songs)}>
            Play the journey <Play size={20} fill="currentColor" aria-hidden="true" />
          </button>
          <CuratedNote source={data?.source} />
        </>
      )}
    </main>
  );
}
