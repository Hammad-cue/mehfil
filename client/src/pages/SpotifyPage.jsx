import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import TopBar from '../components/TopBar.jsx';
import { ErrorBox, LoadingLine } from '../components/Status.jsx';
import { finishSpotifySignIn, pendingPlaylist, saveToSpotify, startSpotifyExport } from '../lib/spotify.js';

/** Spotify sends people back here after sign-in; this saves the playlist they picked. */
export default function SpotifyPage() {
  const [state, setState] = useState({ busy: true });
  const started = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (started.current) return; // a sign-in code works only once
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    window.history.replaceState(null, '', '/spotify');
    (async () => {
      if (params.get('error')) throw new Error('Spotify sign-in was cancelled.');
      if (params.get('code')) await finishSpotifySignIn(params.get('code'));
      const playlist = pendingPlaylist();
      if (!playlist) throw new Error('Nothing to save. Pick a playlist first.');
      return { playlist, result: await saveToSpotify(playlist) };
    })()
      .then((done) => setState(done))
      .catch((err) => setState({ error: err.message }));
  }, []);

  const { busy, error, playlist, result } = state;
  // Sign in again for the same playlist (the page reloads here), or go pick one.
  const retry = () => {
    const p = pendingPlaylist();
    if (!p) return navigate('/listen');
    sessionStorage.removeItem('mehfil:spotifyToken');
    startSpotifyExport(p);
  };
  return (
    <main className="page">
      <TopBar back="/listen" backLabel="Back to playlist">
        <span className="tag surface">Spotify</span>
      </TopBar>
      {busy && (
        <p className="meta center">
          <LoadingLine lines={['Signing in to Spotify…', 'Finding each song on Spotify…', 'Saving the playlist…']} />
        </p>
      )}
      {error && <ErrorBox message={error} onRetry={retry} />}
      {result && (
        <section className="card surface">
          <h1 className="display display-sm">
            <Check size={20} aria-hidden="true" /> {playlist.title}
          </h1>
          <p>
            Saved {result.added} of {playlist.songs.length} songs to your Spotify, in the same order.
          </p>
          {result.missing.length > 0 && (
            <p className="small">Not on Spotify: {result.missing.map((s) => `${s.title} (${s.artist})`).join(', ')}</p>
          )}
          <div className="btn-row">
            <a className="pill-btn solid" href={result.url} target="_blank" rel="noreferrer">
              Open in Spotify
            </a>
            <Link className="pill-btn outline" to="/listen">
              Back to Mehfil
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
