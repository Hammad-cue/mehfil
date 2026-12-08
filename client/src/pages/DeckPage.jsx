import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Heart, RotateCcw, Shuffle, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import TopBar from '../components/TopBar.jsx';
import ArchPoster from '../components/ArchPoster.jsx';
import WatchActions from '../components/WatchActions.jsx';
import ShareButton from '../components/ShareButton.jsx';
import { ErrorBox, LoadingLine } from '../components/Status.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { useRecommendation } from '../lib/api.js';
import { load, rememberSeen } from '../lib/storage.js';
import { rate, restoreTitle, titleOf, toggleWatchlist, updateTitle, useLibrary } from '../lib/library.js';
import { REGIONS } from '../theme/moods.js';

const THRESHOLD = 0.3; // share of the card's width that counts as a swipe
const FLICK = 0.6; // px per ms: a fast flick counts even if short
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const meta = (p) => [p.year, p.region, p.type === 'tv' ? 'Drama' : 'Film'].filter(Boolean).join(' · ');

/** The top card: drag it sideways to keep or skip. Vertical drags are left to the page so it still scrolls. */
function SwipeCard({ pick, leaving, onSwipe }) {
  const card = useRef(null);
  const drag = useRef(null);
  const [dx, setDx] = useState(0);

  const down = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, sideways: null };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x;
    const y = e.clientY - d.y;
    if (d.sideways === null && Math.hypot(x, y) > 8) {
      d.sideways = Math.abs(x) > Math.abs(y);
      if (d.sideways) card.current.setPointerCapture(e.pointerId);
    }
    if (d.sideways) setDx(x);
  };
  const up = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.sideways) return setDx(0);
    const width = card.current.offsetWidth;
    const speed = Math.abs(dx) / Math.max(e.timeStamp - d.t, 1);
    if (Math.abs(dx) > width * THRESHOLD || speed > FLICK) onSwipe(Math.sign(dx));
    else setDx(0);
  };

  const width = card.current?.offsetWidth || 300;
  const pull = Math.min(Math.abs(dx) / (width * THRESHOLD), 1);
  const style = leaving
    ? { transform: `translateX(${leaving * 130}%) rotate(${leaving * 16}deg)`, transition: 'transform 0.25s ease-in' }
    : { transform: `translateX(${dx}px) rotate(${Math.max(-10, Math.min(10, (dx / width) * 12))}deg)`, transition: drag.current ? 'none' : 'transform 0.2s ease' };

  return (
    <div
      ref={card}
      className="deck-card"
      style={style}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        drag.current = null;
        setDx(0);
      }}
    >
      {pick.poster ? <img src={pick.poster} alt={`${pick.title} poster`} draggable="false" /> : <span className="deck-fallback">{pick.title}</span>}
      <span className="stamp keep" style={{ opacity: leaving > 0 ? 1 : dx > 0 ? pull : 0 }} aria-hidden="true">
        Keep
      </span>
      <span className="stamp skip" style={{ opacity: leaving < 0 ? 1 : dx < 0 ? pull : 0 }} aria-hidden="true">
        Skip
      </span>
    </div>
  );
}

/** "Can't decide? Swipe": 8 picks, one at a time. What you keep becomes a shortlist, and you pick one from it. */
export default function DeckPage() {
  const { mood, request } = useMood();
  useLibrary();
  const onWatchlist = (p) => titleOf(p)?.status === 'watchlist';
  const [askAbout, setAskAbout] = useState(null); // a card marked "seen it": did they like it?
  const body = useMemo(
    () => ({ ...request, kind: load('watchKind', 'drama'), regions: load('regions', REGIONS), services: load('services', []), count: 8 }),
    [request],
  );
  const { data, loading, error, refresh } = useRecommendation('/watch', body);
  const picks = useMemo(() => data?.results ?? [], [data]);

  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState([]); // [{ pick, dir, before }] for undo
  const [leaving, setLeaving] = useState(0);
  const [chosen, setChosen] = useState(null);
  const busy = useRef(false);

  useEffect(() => {
    setIndex(0);
    setHistory([]);
    setChosen(null);
    if (picks.length) rememberSeen('seenWatch', picks.map((p) => p.title));
  }, [picks]);

  const pick = picks[index];
  const kept = history.filter((h) => h.dir > 0).map((h) => h.pick);
  const done = !loading && picks.length > 0 && index >= picks.length;

  // Keep (1), skip (-1) or seen it (0): record it, fly the card out, then show the next.
  const swipe = useCallback(
    (dir) => {
      if (!pick || busy.current) return;
      busy.current = true;
      setHistory((h) => [...h, { pick, dir, before: titleOf(pick) }]);
      if (dir) rate(pick, dir);
      else updateTitle(pick, { status: 'watched' });
      setAskAbout(dir ? null : pick);
      navigator.vibrate?.(10);
      const next = () => {
        setLeaving(0);
        setIndex((i) => i + 1);
        busy.current = false;
      };
      if (reducedMotion()) return next();
      setLeaving(dir);
      setTimeout(next, 250);
    },
    [pick],
  );

  const undo = () => {
    const last = history.at(-1);
    if (!last || busy.current) return;
    restoreTitle(last.pick, last.before);
    setAskAbout(null);
    setHistory((h) => h.slice(0, -1));
    setIndex((i) => i - 1);
    setChosen(null);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') swipe(1);
      if (e.key === 'ArrowLeft') swipe(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [swipe]);

  const more = () => refresh({ exclude: load('seenWatch', []) });

  return (
    <main className="page page-deck">
      <TopBar back="/watch" backLabel="Back to Watch">
        <span className="tag surface">{chosen ? "Tonight's pick" : done ? 'Your shortlist' : pick ? `${index + 1} of ${picks.length}` : 'Swipe'}</span>
      </TopBar>

      {error && !loading && <ErrorBox message={error} onRetry={refresh} />}
      {loading && (
        <div className="deck-stack">
          <div className="deck-card shimmer-arch" aria-hidden="true" />
          <p className="meta center">
            <LoadingLine lines={[`Lining up picks for a ${mood.label.toLowerCase()} mood…`, 'Checking each one is real…', 'Fetching posters…']} />
          </p>
        </div>
      )}

      {!loading && pick && (
        <>
          <div className="deck-stack">
            {picks[index + 1] && (
              <div className="deck-card is-next" aria-hidden="true">
                {picks[index + 1].poster && <img src={picks[index + 1].poster} alt="" />}
              </div>
            )}
            <SwipeCard key={pick.title} pick={pick} leaving={leaving} onSwipe={swipe} />
          </div>

          <div className="deck-controls">
            <button type="button" className="icon-btn surface" aria-label="Undo last swipe" onClick={undo} disabled={!history.length}>
              <RotateCcw size={18} aria-hidden="true" />
            </button>
            <button type="button" className="deck-btn" aria-label={`Skip ${pick.title}`} onClick={() => swipe(-1)}>
              <X size={28} aria-hidden="true" />
            </button>
            <button type="button" className="deck-btn small" aria-label={`Seen ${pick.title} already`} onClick={() => swipe(0)}>
              <Eye size={20} aria-hidden="true" />
            </button>
            <button type="button" className="deck-btn keep" aria-label={`Keep ${pick.title}`} onClick={() => swipe(1)}>
              <Heart size={26} aria-hidden="true" />
            </button>
            <span className="deck-kept meta" aria-live="polite">
              {kept.length} kept
            </span>
          </div>

          {askAbout && (
            <div className="rate deck-ask" role="group" aria-label={`Did you like ${askAbout.title}?`}>
              <span className="small">Liked {askAbout.title}?</span>
              {[1, -1].map((v) => (
                <button
                  key={v}
                  type="button"
                  className="icon-btn ghost"
                  aria-label={v > 0 ? 'Liked it' : "Didn't like it"}
                  onClick={() => {
                    rate(askAbout, v);
                    setAskAbout(null);
                  }}
                >
                  {v > 0 ? <ThumbsUp size={17} aria-hidden="true" /> : <ThumbsDown size={17} aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}

          <section className="deck-info" aria-live="polite">
            <h1 className="display display-sm">{pick.title}</h1>
            <span className="meta accent">{meta(pick)}</span>
            <p className="small clamp-3">{pick.reason}</p>
            <div className="btn-row">
              <WatchActions pick={pick} small />
            </div>
          </section>
        </>
      )}

      {done && !chosen && kept.length > 0 && (
        <section aria-label="Your shortlist">
          <h1 className="display display-lg">
            {kept.length === 1 ? 'One' : kept.length} kept.
            <br />
            <span className="accent">Pick tonight's.</span>
          </h1>
          <ul className="shortlist">
            {kept.map((p) => (
              <li key={p.title} className="film-card surface">
                <ArchPoster src={p.poster} title={p.title} size="sm" />
                <div className="film-text">
                  <h2 className="display display-sm">{p.title}</h2>
                  <span className="meta accent">{meta(p)}</span>
                  <button type="button" className="pill-btn small" onClick={() => setChosen(p)}>
                    Pick this
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="btn-row">
            <button type="button" className="pill-btn outline" onClick={undo}>
              <RotateCcw size={15} aria-hidden="true" /> Undo last
            </button>
            <button type="button" className="pill-btn outline" onClick={more}>
              <Shuffle size={15} aria-hidden="true" /> Swipe 8 more
            </button>
          </div>
        </section>
      )}

      {done && !chosen && kept.length === 0 && (
        <section className="error-box surface">
          <p>Nothing caught your eye. Your skips are noted, so the next 8 will be different.</p>
          <div className="btn-row">
            <button type="button" className="pill-btn solid" onClick={more}>
              <Shuffle size={15} aria-hidden="true" /> Swipe 8 more
            </button>
            <button type="button" className="pill-btn outline" onClick={undo}>
              Undo last
            </button>
          </div>
        </section>
      )}

      {chosen && (
        <section aria-label="Tonight's pick">
          <div className="hero">
            <ArchPoster src={chosen.poster} title={chosen.title} />
            <h1 className="display display-lg hero-title">{chosen.title}</h1>
          </div>
          <section className="card surface">
            <span className="meta accent">{meta(chosen)}</span>
            <p className="reason">{chosen.reason}</p>
            <div className="btn-row">
              <WatchActions pick={chosen} />
              <button
                type="button"
                className={`icon-btn surface${onWatchlist(chosen) ? ' is-on' : ''}`}
                aria-label={onWatchlist(chosen) ? `Remove ${chosen.title} from your watchlist` : `Add ${chosen.title} to your watchlist`}
                aria-pressed={onWatchlist(chosen)}
                onClick={() => toggleWatchlist(chosen)}
              >
                <Heart size={18} fill={onWatchlist(chosen) ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>
            <div className="feedback-row">
              <button type="button" className="text-btn" onClick={() => setChosen(null)}>
                Back to shortlist
              </button>
              <ShareButton pick={chosen} />
            </div>
          </section>
        </section>
      )}
    </main>
  );
}
