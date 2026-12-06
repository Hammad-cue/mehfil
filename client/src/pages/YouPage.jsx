import { X } from 'lucide-react';
import ArchPoster from '../components/ArchPoster.jsx';
import SongRow from '../components/SongRow.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import { MOODS } from '../theme/moods.js';

function VibeDNA({ history }) {
  const total = history.length;
  if (!total) {
    return <p className="fine-print">Pick a mood and open Watch or Listen. Your mood mix will show up here.</p>;
  }
  const rows = MOODS.map((m) => ({ ...m, n: history.filter((h) => h.mood === m.id).length }))
    .filter((m) => m.n > 0)
    .sort((a, b) => b.n - a.n);
  return (
    <ul className="dna">
      {rows.map((m) => {
        const pct = Math.round((m.n / total) * 100);
        return (
          <li key={m.id}>
            <span className="dna-label">{m.label}</span>
            <span className="dna-bar" aria-hidden="true">
              <span style={{ width: `${pct}%`, background: m.accent }} />
            </span>
            <span className="dna-pct">{pct}%</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function YouPage() {
  const { history } = useMood();
  const { saved, toggleSave } = useSaved();
  const top = MOODS.map((m) => ({ ...m, n: history.filter((h) => h.mood === m.id).length })).sort((a, b) => b.n - a.n)[0];

  return (
    <main className="page page-you">
      <div className="wordmark">Mehfil</div>
      <h1 className="display display-xl">
        Your
        <br />
        vibe
      </h1>

      <section className="card surface" aria-labelledby="dna-head">
        <div className="card-head">
          <h2 id="dna-head" className="meta accent">
            Your mood mix
          </h2>
          {history.length > 0 && <span className="meta">{history.length} {history.length === 1 ? 'session' : 'sessions'}</span>}
        </div>
        {history.length > 0 && top?.n > 0 && (
          <p className="reason">
            Mostly <strong>{top.label.toLowerCase()}</strong> lately.
          </p>
        )}
        <VibeDNA history={history} />
      </section>

      <section aria-labelledby="saved-watch">
        <div className="list-head">
          <h2 id="saved-watch" className="meta">
            Saved to watch
          </h2>
          <span className="meta">{saved.watch.length}</span>
        </div>
        {saved.watch.length === 0 ? (
          <p className="fine-print">Tap the heart on a film or drama to keep it here.</p>
        ) : (
          <div className="more-grid">
            {saved.watch.map((w) => (
              <div key={`${w.title}-${w.year}`} className="more-item saved-item">
                <ArchPoster src={w.poster} title={w.title} size="sm" />
                <span className="more-title">{w.title}</span>
                <span className="more-sub">
                  {w.year} · {w.region}
                </span>
                <button type="button" className="remove-btn" aria-label={`Remove ${w.title}`} onClick={() => toggleSave('watch', w)}>
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="saved-songs">
        <div className="list-head">
          <h2 id="saved-songs" className="meta">
            Saved songs
          </h2>
          <span className="meta">{saved.songs.length}</span>
        </div>
        {saved.songs.length === 0 ? (
          <p className="fine-print">Tap the heart on a song to keep it here.</p>
        ) : (
          <ul className="song-list">
            {saved.songs.map((s) => (
              <SongRow key={s.id + s.title} song={s} list={saved.songs} />
            ))}
          </ul>
        )}
      </section>
      <p className="fine-print">Saved on this device. Accounts and sync are coming later.</p>
    </main>
  );
}
