import { useRef, useState } from 'react';
import { Check, ClipboardCopy, ListMusic, MonitorPlay, Music2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { post } from '../lib/api.js';
import { spotifyEnabled, startSpotifyExport } from '../lib/spotify.js';
import { load, save } from '../lib/storage.js';

const APPS = [
  ...(spotifyEnabled ? [{ id: 'spotify', label: 'Spotify', note: 'Saves it to your Spotify as a private playlist, same songs, same order.', icon: Music2 }] : []),
  { id: 'youtube', label: 'YouTube', note: 'Opens as one playlist. No sign-in needed.', icon: MonitorPlay },
  { id: 'youtubeMusic', label: 'YouTube Music', note: 'Plays the whole list in YouTube Music.', icon: Music2 },
  {
    id: 'copy',
    label: spotifyEnabled ? 'Apple Music & others' : 'Spotify, Apple Music & others',
    note: 'Copies the song list. Paste it into a playlist transfer app to add it there.',
    icon: ClipboardCopy,
  },
];

const asText = (title, songs) =>
  `${title}\n\n${songs.map((s, i) => `${i + 1}. ${s.title} – ${s.artist}`).join('\n')}\n\nMade with Mehfil`;

/** "Take this playlist": pick an app, and Mehfil opens or copies the whole list. */
export default function ExportPlaylist({ songs, title }) {
  const dialog = useRef(null);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState(null);
  const last = load('exportApp', null);
  const apps = [...APPS].sort((a, b) => (b.id === last) - (a.id === last));

  const close = () => dialog.current?.close();

  const choose = async (id) => {
    save('exportApp', id);
    setMessage(null);
    const list = songs.map(({ title: t, artist }) => ({ title: t, artist }));
    if (id === 'spotify') {
      setBusy(id);
      // Signs in first if needed (the page comes back to /spotify), otherwise saves right away there.
      if (!(await startSpotifyExport({ title, songs: list }))) navigate('/spotify');
      return;
    }
    if (id === 'copy') {
      try {
        await navigator.clipboard.writeText(asText(title, songs));
        setMessage({ ok: true, text: 'Copied. Paste it into your transfer app or notes.' });
      } catch {
        setMessage({ ok: false, text: "Couldn't copy here. Try YouTube instead." });
      }
      return;
    }
    // Open the tab right away: browsers block tabs opened after a network wait.
    const tab = window.open('', '_blank');
    setBusy(id);
    try {
      const links = await post('/playlist', { songs: list });
      const url = links[id] ?? links.youtube;
      if (tab) tab.location.href = url;
      else window.location.href = url;
      close();
    } catch (err) {
      tab?.close();
      setMessage({ ok: false, text: err.message });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <button type="button" className="pill-btn solid wide" onClick={() => dialog.current?.showModal()} disabled={!songs.length}>
        <ListMusic size={17} aria-hidden="true" /> Take this playlist
      </button>
      <dialog
        ref={dialog}
        className="sheet"
        aria-labelledby="export-title"
        onClick={(e) => e.target === dialog.current && close()}
      >
        <div className="sheet-body">
          <div className="card-head">
            <h2 id="export-title" className="display display-sm">
              Open it in
            </h2>
            <button type="button" className="icon-btn ghost" aria-label="Close" onClick={close}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <ul className="app-list">
            {apps.map(({ id, label, note, icon: Icon }) => (
              <li key={id}>
                <button type="button" className="app-row" onClick={() => choose(id)} disabled={Boolean(busy)}>
                  <Icon size={22} aria-hidden="true" />
                  <span className="grow">
                    <span className="strong">{label}</span>
                    <span className="small block">{busy === id ? (id === 'spotify' ? 'Opening Spotify sign-in…' : 'Finding every song on YouTube…') : note}</span>
                  </span>
                  {id === last && <span className="meta accent">Last used</span>}
                </button>
              </li>
            ))}
          </ul>
          {message && (
            <p className={`fine-print${message.ok ? ' ok' : ''}`} role="status">
              {message.ok && <Check size={14} aria-hidden="true" />} {message.text}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
