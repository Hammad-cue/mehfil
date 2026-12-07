import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';
import TopBar from '../components/TopBar.jsx';
import ArchPoster from '../components/ArchPoster.jsx';
import SongRow from '../components/SongRow.jsx';
import RateButtons from '../components/RateButtons.jsx';
import ShareButton from '../components/ShareButton.jsx';
import ExportPlaylist from '../components/ExportPlaylist.jsx';
import { ErrorBox, LoadingLine, SongSkeleton } from '../components/Status.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { useRecommendation } from '../lib/api.js';
import { load } from '../lib/storage.js';
import { ratingOf } from '../lib/taste.js';
import { LANGUAGES, REGIONS } from '../theme/moods.js';

/** One film and one playlist for the same mood, on one screen. */
export default function TonightPage() {
  const { mood, request } = useMood();
  const [skipped, setSkipped] = useState(0);

  // Same request bodies as Watch (films) and Listen, so their answers are shared and not fetched twice.
  const watchBody = useMemo(() => ({ ...request, kind: 'film', regions: load('regions', REGIONS) }), [request]);
  const lang = load('listenLang', 'all');
  const listenBody = useMemo(() => ({ ...request, languages: lang === 'all' ? LANGUAGES : [lang] }), [request, lang]);
  const watch = useRecommendation('/watch', watchBody);
  const listen = useRecommendation('/listen', listenBody);

  const films = (watch.data?.results ?? []).filter((r) => ratingOf(r.title) >= 0);
  const film = films[skipped % Math.max(films.length, 1)];
  const songs = listen.data?.songs ?? [];
  const playlistTitle = listen.data?.title || mood.listenTitle.join(' ');

  return (
    <main className="page page-tonight">
      <TopBar back="/" backLabel="Back to mood">
        <span className="tag surface">Tonight's mehfil</span>
      </TopBar>

      <h1 className="display display-lg">
        A {mood.label.toLowerCase()}
        <br />
        <span className="accent">evening</span>
      </h1>

      <section aria-labelledby="tonight-film">
        <div className="list-head">
          <h2 id="tonight-film" className="meta">
            The film
          </h2>
          <Link to="/watch" className="text-btn">
            More picks <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
        {watch.error && !watch.loading && <ErrorBox message={watch.error} onRetry={watch.refresh} />}
        {watch.loading && (
          <div className="film-card surface">
            <div className="arch arch-sm shimmer-arch" aria-hidden="true" />
            <p className="meta">
              <LoadingLine lines={['Picking a film…', 'Checking it is real…', 'Fetching the poster…']} />
            </p>
          </div>
        )}
        {!watch.loading && film && (
          <article className="film-card surface">
            <ArchPoster src={film.poster} title={film.title} size="sm" />
            <div className="film-text">
              <h3 className="display display-sm">{film.title}</h3>
              <span className="meta accent">{[film.year, film.region, film.runtime && `${Math.floor(film.runtime / 60)}h ${film.runtime % 60}m`].filter(Boolean).join(' · ')}</span>
              <p className="small clamp-3">{film.reason}</p>
              <div className="btn-row">
                <a className="pill-btn small-outline" href={film.trailerUrl || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${film.title} trailer`)}`} target="_blank" rel="noreferrer">
                  <Play size={13} fill="currentColor" aria-hidden="true" /> Trailer
                </a>
                <a className="pill-btn small" href={film.providersLink || `https://www.justwatch.com/pk/search?q=${encodeURIComponent(film.title)}`} target="_blank" rel="noreferrer">
                  Where to watch
                </a>
              </div>
            </div>
            <div className="feedback-row span-all">
              <RateButtons title={film.title} onDown={() => setSkipped((n) => n + 1)} />
            </div>
          </article>
        )}
      </section>

      <section aria-labelledby="tonight-songs">
        <div className="list-head">
          <h2 id="tonight-songs" className="meta">
            The playlist · <span className="accent">{playlistTitle}</span>
          </h2>
          <Link to="/listen" className="text-btn">
            All {songs.length || ''} <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
        {listen.error && !listen.loading && <ErrorBox message={listen.error} onRetry={listen.refresh} />}
        {listen.loading && <SongSkeleton rows={4} />}
        {!listen.loading && songs.length > 0 && (
          <>
            <ul className="song-list">
              {songs.slice(0, 5).map((s) => (
                <SongRow key={s.id} song={s} list={songs} />
              ))}
            </ul>
            <ExportPlaylist songs={songs} title={playlistTitle} />
          </>
        )}
      </section>

      {!watch.loading && !listen.loading && (film || songs.length > 0) && (
        <ShareButton pick={film} songs={songs} playlistTitle={playlistTitle} className="big-btn share-big" />
      )}
    </main>
  );
}
