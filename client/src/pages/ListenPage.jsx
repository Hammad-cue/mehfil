import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, Route } from 'lucide-react';
import TopBar from '../components/TopBar.jsx';
import Segmented from '../components/Segmented.jsx';
import SongRow from '../components/SongRow.jsx';
import { ErrorBox, SongSkeleton, CuratedNote, LoadingLine } from '../components/Status.jsx';
import ExportPlaylist from '../components/ExportPlaylist.jsx';
import ShareButton from '../components/ShareButton.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { useRecommendation } from '../lib/api.js';
import { load, save, rememberSeen } from '../lib/storage.js';
import { LANGUAGES } from '../theme/moods.js';

const LANG_OPTIONS = [{ id: 'all', label: 'All' }, ...LANGUAGES.map((l) => ({ id: l, label: l }))];

export default function ListenPage() {
  const { mood, request } = useMood();
  const [lang, setLang] = useState(() => load('listenLang', 'all'));
  useEffect(() => {
    save('listenLang', lang);
  }, [lang]);

  const body = useMemo(() => ({ ...request, languages: lang === 'all' ? LANGUAGES : [lang] }), [request, lang]);
  const { data, loading, streaming, error, refresh } = useRecommendation('/listen', body);
  const songs = data?.songs ?? [];

  useEffect(() => {
    if (songs.length) rememberSeen('seenSongs', songs.map((s) => s.title), 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const minutes = Math.round(songs.reduce((t, s) => t + (s.durationMs ?? 210000), 0) / 60000);

  return (
    <main className="page page-listen">
      <TopBar back="/" backLabel="Back to mood">
        <Segmented label="Language" options={LANG_OPTIONS} value={lang} onChange={setLang} />
      </TopBar>

      <div className="meta-row">
        <span className="meta">
          Your playlist
          <br />
          <span className="accent">{data?.title ? 'In your words' : mood.label}</span>
        </span>
        <span className="meta right">
          Pakistani, Bollywood
          <br />
          &amp; Punjabi
        </span>
      </div>

      <h1 className="display display-xl">
        {data?.title || (
          <>
            {mood.listenTitle[0]}
            <br />
            {mood.listenTitle[1]}
          </>
        )}
      </h1>

      <Link to="/journey" className="journey-card surface">
        <Route size={24} aria-hidden="true" className="accent" />
        <div className="grow">
          <div className="strong">Mood journey</div>
          <div className="small">Move from one mood to another, song by song</div>
        </div>
        <ArrowRight size={20} aria-hidden="true" />
      </Link>

      <div className="list-head">
        <span className="meta">
          {loading ? (
            <LoadingLine lines={['Finding songs…', 'Checking each song is real…', 'Fetching previews…']} />
          ) : streaming ? (
            `${songs.length} found · checking the rest…`
          ) : (
            `${songs.length} songs · ${minutes} min`
          )}
        </span>
        <button type="button" className="text-btn" onClick={() => refresh({ exclude: load('seenSongs', []).slice(0, 40) })} disabled={loading}>
          <RefreshCw size={13} aria-hidden="true" /> New mix
        </button>
      </div>

      {error && !loading && <ErrorBox message={error} onRetry={refresh} />}
      {loading && <SongSkeleton />}
      {!loading && !error && (
        <>
          {songs.length > 0 && !streaming && (
            <div className="export-row">
              <ExportPlaylist songs={songs} title={data?.title || mood.listenTitle.join(' ')} />
              <ShareButton songs={songs} playlistTitle={data?.title || mood.listenTitle.join(' ')} className="pill-btn" />
            </div>
          )}
          <ul className="song-list">
            {songs.map((s) => (
              <SongRow key={s.id} song={s} list={songs} />
            ))}
          </ul>
          {streaming && <SongSkeleton rows={2} />}
          {songs.length === 0 && !streaming && <p className="fine-print">No songs matched. Try "All" languages.</p>}
          <CuratedNote source={data?.source} />
        </>
      )}
    </main>
  );
}
