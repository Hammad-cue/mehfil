import { useEffect, useMemo, useState } from 'react';
import { Heart, Play, RefreshCw, Star } from 'lucide-react';
import TopBar from '../components/TopBar.jsx';
import Segmented from '../components/Segmented.jsx';
import ArchPoster from '../components/ArchPoster.jsx';
import { ErrorBox, CuratedNote, LoadingLine } from '../components/Status.jsx';
import RateButtons from '../components/RateButtons.jsx';
import ShareButton from '../components/ShareButton.jsx';
import { ratingOf } from '../lib/taste.js';
import { useMood } from '../context/MoodContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import { useRecommendation } from '../lib/api.js';
import { load, save, rememberSeen } from '../lib/storage.js';
import { REGIONS, WATCH_KINDS } from '../theme/moods.js';

function details(item) {
  const bits = [item.year];
  if (item.runtime) bits.push(`${Math.floor(item.runtime / 60)}h ${item.runtime % 60}m`);
  else if (item.episodes) bits.push(`${item.episodes} ep`);
  else bits.push(item.type === 'tv' ? 'TV' : 'Film');
  return bits.filter(Boolean).join(' · ');
}

export default function WatchPage() {
  const { mood, request } = useMood();
  const { isSaved, toggleSave } = useSaved();
  const [kind, setKind] = useState(() => load('watchKind', 'drama'));
  const [regions, setRegions] = useState(() => load('regions', REGIONS));
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    save('watchKind', kind);
  }, [kind]);
  useEffect(() => {
    save('regions', regions);
  }, [regions]);

  const body = useMemo(() => ({ ...request, kind, regions }), [request, kind, regions]);
  const { data, loading, error, refresh } = useRecommendation('/watch', body);
  const results = data?.results ?? [];
  const pick = results[selected] ?? results[0];

  useEffect(() => {
    setSelected(0);
    if (results.length) rememberSeen('seenWatch', results.map((r) => r.title));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const toggleRegion = (r) =>
    setRegions((prev) => (prev.includes(r) ? (prev.length > 1 ? prev.filter((x) => x !== r) : prev) : [...prev, r]));

  const another = () => refresh({ exclude: load('seenWatch', []) });
  // After a thumbs down, show the next pick they haven't turned down, or fetch new ones.
  const skipPick = () => {
    const i = results.findIndex((r, j) => j !== selected && ratingOf(r.title) >= 0);
    if (i >= 0) setSelected(i);
    else another();
  };
  const saved = pick && isSaved('watch', pick);

  return (
    <main className="page page-watch">
      <TopBar back="/" backLabel="Back to mood">
        <Segmented label="What to watch" options={WATCH_KINDS} value={kind} onChange={setKind} />
      </TopBar>

      <div className="chips chips-small" role="group" aria-label="Where from">
        {REGIONS.map((r) => (
          <button
            key={r}
            type="button"
            className={`chip small${regions.includes(r) ? ' is-active' : ''}`}
            aria-pressed={regions.includes(r)}
            onClick={() => toggleRegion(r)}
          >
            {r}
          </button>
        ))}
      </div>

      {error && !loading && <ErrorBox message={error} onRetry={refresh} />}

      {loading && (
        <div className="hero-loading" aria-live="polite">
          <div className="arch arch-lg shimmer-arch" aria-hidden="true" />
          <p className="meta center">
            <LoadingLine
              lines={[`Finding something for a ${mood.label.toLowerCase()} mood…`, 'Checking each pick is real…', 'Fetching posters and trailers…']}
            />
          </p>
        </div>
      )}

      {!loading && !error && !pick && (
        <div className="error-box surface">
          <p>Nothing matched those filters. Try adding another region.</p>
        </div>
      )}

      {!loading && pick && (
        <>
          <div className="meta-row">
            <span className="meta">
              Tonight's pick
              <br />
              <span className="accent">
                {mood.label} · {pick.region}
              </span>
            </span>
            <span className="meta right">
              {details(pick)}
              {pick.cast?.length > 0 && (
                <>
                  <br />
                  {pick.cast.join(' · ')}
                </>
              )}
            </span>
          </div>

          <div className="hero">
            <ArchPoster src={pick.poster} title={pick.title} />
            <h1 className="display display-lg hero-title">{pick.title}</h1>
          </div>

          <section className="card surface" aria-label="Why this">
            <div className="card-head">
              <span className="meta accent">Why this</span>
              {pick.rating && (
                <span className="rating">
                  <Star size={13} fill="currentColor" aria-hidden="true" /> {pick.rating}
                  <span className="sr-only"> out of 10 on TMDB</span>
                </span>
              )}
            </div>
            <p className="reason">{pick.reason}</p>
            {pick.providers?.length > 0 && (
              <ul className="providers" aria-label="Streaming on">
                {pick.providers.map((p) => (
                  <li key={p.name}>{p.name}</li>
                ))}
              </ul>
            )}
            <div className="btn-row">
              <a
                className="pill-btn outline"
                href={pick.trailerUrl || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${pick.title} ${pick.year ?? ''} trailer`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <Play size={15} fill="currentColor" aria-hidden="true" /> Trailer
              </a>
              <a
                className="pill-btn solid"
                href={pick.providersLink || `https://www.justwatch.com/pk/search?q=${encodeURIComponent(pick.title)}`}
                target="_blank"
                rel="noreferrer"
              >
                Where to watch
              </a>
              <button
                type="button"
                className={`icon-btn surface${saved ? ' is-on' : ''}`}
                aria-label={saved ? `Remove ${pick.title} from saved` : `Save ${pick.title}`}
                aria-pressed={saved}
                onClick={() => toggleSave('watch', pick)}
              >
                <Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>
            <div className="feedback-row">
              <RateButtons title={pick.title} onDown={skipPick} />
              <ShareButton pick={pick} />
            </div>
          </section>

          {results.length > 1 && (
            <section aria-label="More picks">
              <div className="list-head">
                <span className="meta">More for this mood</span>
                <button type="button" className="text-btn" onClick={another}>
                  <RefreshCw size={13} aria-hidden="true" /> New picks
                </button>
              </div>
              <div className="more-grid">
                {results.map((r, i) =>
                  i === selected ? null : (
                    <button key={r.title} type="button" className="more-item" onClick={() => setSelected(i)}>
                      <ArchPoster src={r.poster} title={r.title} size="sm" />
                      <span className="more-title">{r.title}</span>
                      <span className="more-sub">
                        {r.type === 'tv' ? 'TV' : 'Film'} · {r.region}
                      </span>
                    </button>
                  ),
                )}
              </div>
            </section>
          )}
          <CuratedNote source={data?.source} />
        </>
      )}
    </main>
  );
}
