import { useEffect, useId, useRef, useState } from 'react';
import { Check, Play, Tv, X } from 'lucide-react';
import { load } from '../lib/storage.js';

function Sheet({ dialog, title, id, onClose, className = '', children }) {
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} className={`sheet ${className}`} aria-labelledby={id} onClose={onClose} onClick={(e) => e.target === dialog.current && close()}>
      <div className="sheet-body">
        <div className="card-head">
          <h2 id={id} className="display display-sm">
            {title}
          </h2>
          <button type="button" className="icon-btn ghost" aria-label="Close" onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Trailer and "where to watch", both shown inside the app instead of sending people to YouTube or JustWatch. */
export default function WatchActions({ pick, small = false }) {
  const trailer = useRef(null);
  const where = useRef(null);
  const id = useId();
  const [video, setVideo] = useState(null); // { key, label } while the player sheet is open
  const providers = pick.providers ?? [];
  const kinds = [...new Set(providers.map((p) => p.kind))];
  const networks = pick.networks ?? [];
  const pakistaniDrama = pick.type === 'tv' && pick.region === 'Pakistani';

  const mine = load('services', []);
  const isMine = (name) => mine.some((s) => s !== 'youtube' && name.toLowerCase().includes(s));

  // Phones keep a fullscreen video upright; turn it sideways while it's fullscreen (Android; iPhones rotate on their own).
  useEffect(() => {
    if (!video) return undefined;
    const onFullscreen = () => {
      const o = window.screen?.orientation;
      if (!o?.lock) return;
      if (document.fullscreenElement) o.lock('landscape').catch(() => {});
      else o.unlock?.();
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, [video]);

  const play = (key, label) => {
    setVideo({ key, label });
    trailer.current?.showModal();
  };

  return (
    <>
      {pick.episodeKey && (
        <button type="button" className={`${small ? 'pill-btn small' : 'pill-btn solid'} lead`} onClick={() => play(pick.episodeKey, 'Episode 1')}>
          <Play size={small ? 13 : 15} fill="currentColor" aria-hidden="true" /> Watch episode 1
        </button>
      )}
      {pick.trailerKey && (
        <button type="button" className={small ? 'pill-btn small-outline' : 'pill-btn outline'} onClick={() => play(pick.trailerKey, 'Trailer')}>
          <Play size={small ? 13 : 15} fill="currentColor" aria-hidden="true" /> Trailer
        </button>
      )}
      <button
        type="button"
        className={pick.episodeKey ? (small ? 'pill-btn small-outline' : 'pill-btn outline') : small ? 'pill-btn small' : 'pill-btn solid'}
        onClick={() => where.current?.showModal()}
      >
        Where to watch
      </button>

      {(pick.trailerKey || pick.episodeKey) && (
        <Sheet dialog={trailer} className="video-sheet" id={`${id}-trailer`} title={video ? `${pick.title} · ${video.label}` : pick.title} onClose={() => setVideo(null)}>
          <div className="video-frame">
            {/* The iframe only exists while the sheet is open, so closing it stops the video. */}
            {video && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1&playsinline=1&rel=0`}
                title={`${pick.title} ${video.label}`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
          </div>
          {video?.label === 'Episode 1' && <p className="fine-print">Full episode from the channel that aired it, on YouTube.</p>}
        </Sheet>
      )}

      <Sheet dialog={where} id={`${id}-where`} title="Where to watch">
        {pick.episodeKey && (
          <section className="where-group">
            <h3 className="meta accent">Free</h3>
            <button type="button" className="app-row" onClick={() => { where.current?.close(); play(pick.episodeKey, 'Episode 1'); }}>
              <Play size={22} aria-hidden="true" />
              <span className="grow">
                <span className="strong">YouTube, right here</span>
                <span className="small block">Episode 1 from the channel that aired it</span>
              </span>
            </button>
          </section>
        )}
        {providers.length > 0 ? (
          kinds.map((kind) => (
            <section key={kind} className="where-group">
              <h3 className="meta accent">{kind}</h3>
              <ul className="app-list">
                {providers
                  .filter((p) => p.kind === kind)
                  .map((p) => (
                    <li key={p.id} className="app-row">
                      {p.logo ? <img src={p.logo} alt="" className="provider-logo" /> : <Tv size={22} aria-hidden="true" />}
                      <span className="strong grow">{p.name}</span>
                      {isMine(p.name) && (
                        <span className="meta accent">
                          <Check size={13} aria-hidden="true" /> You have it
                        </span>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          ))
        ) : (
          <>
            {networks.length > 0 && (
              <section className="where-group">
                <h3 className="meta accent">Aired on</h3>
                <div className="app-row">
                  <Tv size={22} aria-hidden="true" />
                  <span className="strong grow">{networks.join(' · ')}</span>
                </div>
              </section>
            )}
            {pakistaniDrama ? (
              !pick.episodeKey && (
                <p className="small">
                  Streaming lists don’t cover Pakistani apps like ARY ZAP or Tamasha yet.
                  {networks[0] && ` ${networks[0]}’s YouTube channel usually has every episode free.`}
                </p>
              )
            ) : (
              <p className="small">No streaming service lists {pick.title} in Pakistan right now.</p>
            )}
          </>
        )}
        <p className="fine-print">Streaming data from JustWatch via TMDB. {!mine.length && 'Tell Mehfil which apps you have under You, and their picks come first.'}</p>
      </Sheet>
    </>
  );
}
