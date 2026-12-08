import { useRef, useState } from 'react';
import { Download, Eye, Flame, ThumbsDown, ThumbsUp, Upload, X } from 'lucide-react';
import Segmented from '../components/Segmented.jsx';
import ArchPoster from '../components/ArchPoster.jsx';
import SongRow from '../components/SongRow.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { backupText, profileOf, rate, restoreBackup, restoreTitle, toggleMuted, updateTitle, useLibrary } from '../lib/library.js';
import { MOODS, SERVICES, moodById } from '../theme/moods.js';
import { load, save } from '../lib/storage.js';
import { streak, weekRecap } from '../lib/insights.js';

function YourWeek({ history }) {
  const run = streak(history);
  const week = weekRecap(history);
  return (
    <section className="card surface" aria-labelledby="week-head">
      <div className="card-head">
        <h2 id="week-head" className="meta accent">
          Your week
        </h2>
        {run.count > 0 && (
          <span className="streak">
            <Flame size={15} aria-hidden="true" /> {run.count}-day streak
          </span>
        )}
      </div>
      <p className="reason">
        {week.total
          ? <>
              {week.total} {week.total === 1 ? 'check-in' : 'check-ins'} on {week.activeDays} of the last 7 days, mostly{' '}
              <strong>{moodById(week.top).label.toLowerCase()}</strong>.
            </>
          : 'No check-ins this week yet. Pick a mood to start your streak.'}
      </p>
      <ol className="week-strip" aria-label="Moods by day">
        {week.days.map((d) => (
          <li key={d.key} aria-label={`${d.key}: ${d.moods.length ? d.moods.map((m) => moodById(m).label).join(', ') : 'no check-in'}`}>
            <span className={`week-day${d.moods.length ? ' is-on' : ''}`} style={d.moods.length ? { background: moodById(d.moods[0]).accent } : undefined}>
              {d.moods.length > 1 && <span className="week-more">+{d.moods.length - 1}</span>}
            </span>
            <span className="meta">{d.label}</span>
          </li>
        ))}
      </ol>
      {run.count > 0 && !run.checkedToday && <p className="small">Check in today to keep your streak going.</p>}
    </section>
  );
}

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

/** The streaming apps they have: picks on these come first, and "Where to watch" marks them. */
function YourApps() {
  const [mine, setMine] = useState(() => load('services', []));
  const toggle = (id) => {
    const next = mine.includes(id) ? mine.filter((s) => s !== id) : [...mine, id];
    setMine(next);
    save('services', next);
  };
  return (
    <section className="card surface" aria-labelledby="apps-head">
      <h2 id="apps-head" className="meta accent">
        Your streaming apps
      </h2>
      <div className="chips chips-small" role="group" aria-labelledby="apps-head">
        {SERVICES.map(({ id, label }) => (
          <button key={id} type="button" className={`chip small${mine.includes(id) ? ' is-active' : ''}`} aria-pressed={mine.includes(id)} onClick={() => toggle(id)}>
            {label}
          </button>
        ))}
      </div>
      <p className="fine-print">Films and dramas on these come first. YouTube means full Pakistani drama episodes.</p>
    </section>
  );
}

/** "Mehfil thinks you like…": the patterns it learned, each one removable. */
function YourTaste() {
  const lib = useLibrary();
  const profile = profileOf({ ...lib, muted: [] });
  const labels = [...profile.genres, ...profile.regions, ...profile.decades, ...profile.people, ...profile.artists];
  return (
    <section className="card surface" aria-labelledby="taste-head">
      <h2 id="taste-head" className="meta accent">
        Mehfil thinks you like
      </h2>
      {labels.length ? (
        <>
          <div className="chips chips-small">
            {labels.map((label) => {
              const off = lib.muted.includes(label);
              return (
                <button
                  key={label}
                  type="button"
                  className={`chip small${off ? '' : ' is-active'}`}
                  aria-pressed={!off}
                  aria-label={off ? `Use ${label} again` : `Stop using ${label}`}
                  onClick={() => toggleMuted(label)}
                >
                  {off ? <s>{label}</s> : label}
                  {!off && <X size={12} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <p className="fine-print">Learned from your ratings, watchlist and liked songs. Tap one that's wrong and picks stop using it.</p>
        </>
      ) : (
        <p className="fine-print">Rate a few picks, mark what you've seen or like some songs, and Mehfil starts learning your taste.</p>
      )}
    </section>
  );
}

const TABS = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'watched', label: 'Watched' },
  { id: 'songs', label: 'Songs' },
];

/** Watchlist, watched (with ratings) and liked songs. */
function YourLibrary() {
  const lib = useLibrary();
  const [tab, setTab] = useState('watchlist');
  const titles = Object.values(lib.titles).sort((a, b) => b.at - a.at);
  const lists = {
    watchlist: titles.filter((t) => t.status === 'watchlist'),
    watched: titles.filter((t) => t.status === 'watched'),
    songs: Object.values(lib.songs).sort((a, b) => b.at - a.at),
  };
  const items = lists[tab];
  const empty = {
    watchlist: 'Tap the heart on a film or drama to add it here.',
    watched: 'Tap “Seen it” on a pick. Mehfil won’t suggest it again.',
    songs: 'Tap the heart on a song to keep it here.',
  };

  return (
    <section aria-labelledby="library-head">
      <div className="list-head">
        <h2 id="library-head" className="meta">
          Your library
        </h2>
        <Segmented label="Library" options={TABS.map((t) => ({ ...t, label: `${t.label} ${lists[t.id].length}` }))} value={tab} onChange={setTab} />
      </div>
      {items.length === 0 && <p className="fine-print">{empty[tab]}</p>}
      {tab === 'songs' && items.length > 0 && (
        <ul className="song-list">
          {items.map((s) => (
            <SongRow key={`${s.title}|${s.artist}`} song={{ ...s, id: s.id ?? `${s.title}|${s.artist}` }} list={items} />
          ))}
        </ul>
      )}
      {tab !== 'songs' && items.length > 0 && (
        <div className="more-grid">
          {items.map((t) => (
            <div key={t.title} className="more-item saved-item">
              <ArchPoster src={t.poster} title={t.title} size="sm" />
              <span className="more-title">{t.title}</span>
              <span className="more-sub">{[t.year, t.region].filter(Boolean).join(' · ')}</span>
              {tab === 'watchlist' ? (
                <button type="button" className="text-btn" onClick={() => updateTitle(t, { status: 'watched' })}>
                  <Eye size={13} aria-hidden="true" /> Seen it
                </button>
              ) : (
                <div className="mini-rate" role="group" aria-label={`Rate ${t.title}`}>
                  <button type="button" className={`icon-btn ghost${t.rating > 0 ? ' is-on' : ''}`} aria-pressed={t.rating > 0} aria-label="Liked it" onClick={() => rate(t, t.rating > 0 ? 0 : 1)}>
                    <ThumbsUp size={15} fill={t.rating > 0 ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                  <button type="button" className={`icon-btn ghost${t.rating < 0 ? ' is-on' : ''}`} aria-pressed={t.rating < 0} aria-label="Didn't like it" onClick={() => rate(t, t.rating < 0 ? 0 : -1)}>
                    <ThumbsDown size={15} fill={t.rating < 0 ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                </div>
              )}
              <button
                type="button"
                className="remove-btn"
                aria-label={tab === 'watchlist' ? `Remove ${t.title} from your watchlist` : `Unmark ${t.title} as watched`}
                onClick={() => (t.rating ? updateTitle(t, { status: null }) : restoreTitle(t, undefined))}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Download everything as a file, or restore it on a new phone. */
function Backup() {
  const file = useRef(null);
  const [message, setMessage] = useState(null);

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
    a.download = `mehfil-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };

  const restore = async (e) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    if (!window.confirm("Replace Mehfil's data on this device with the backup? Anything newer here will be lost.")) return;
    try {
      restoreBackup(await picked.text());
      window.location.reload();
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <section className="card surface" aria-labelledby="backup-head">
      <h2 id="backup-head" className="meta accent">
        Backup
      </h2>
      <div className="btn-row">
        <button type="button" className="pill-btn outline" onClick={download}>
          <Download size={15} aria-hidden="true" /> Download backup
        </button>
        <button type="button" className="pill-btn outline" onClick={() => file.current?.click()}>
          <Upload size={15} aria-hidden="true" /> Restore
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={restore} />
      </div>
      {message && (
        <p className="fine-print" role="alert">
          {message}
        </p>
      )}
      <p className="fine-print">Your library, ratings, moods and settings in one file. Restore it on a new phone or after clearing your browser.</p>
    </section>
  );
}

export default function YouPage() {
  const { history } = useMood();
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

      <YourWeek history={history} />
      <YourApps />

      <YourTaste />
      <YourLibrary />
      <Backup />
      <p className="fine-print">Everything stays on this device. Download a backup to keep it safe.</p>
    </main>
  );
}
