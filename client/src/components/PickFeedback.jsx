import { useEffect, useState } from 'react';
import { Eye, ThumbsDown, ThumbsUp } from 'lucide-react';
import { rate, titleOf, updateTitle, useLibrary } from '../lib/library.js';

/**
 * "Good pick? 👍 👎 · Seen it". After "Seen it" it asks "Did you like it?", so one tap becomes a rating.
 * `onNext` shows another pick: after a 👎, or once a watched title has been rated.
 */
export default function PickFeedback({ pick, onNext }) {
  useLibrary(); // re-render when the library changes
  const entry = titleOf(pick);
  const vote = entry?.rating ?? 0;
  const [asking, setAsking] = useState(false);
  useEffect(() => setAsking(false), [pick.title]);

  const cast = (v) => {
    const next = vote === v ? 0 : v;
    rate(pick, next);
    if (next < 0) onNext?.();
  };
  const seen = () => {
    updateTitle(pick, { status: 'watched' });
    setAsking(true);
  };
  const answer = (v) => {
    if (v) rate(pick, v);
    setAsking(false);
    onNext?.();
  };

  if (asking) {
    return (
      <div className="rate" role="group" aria-label={`Did you like ${pick.title}?`}>
        <span className="small">Watched. Did you like it?</span>
        <button type="button" className="icon-btn ghost" aria-label="Liked it" onClick={() => answer(1)}>
          <ThumbsUp size={17} aria-hidden="true" />
        </button>
        <button type="button" className="icon-btn ghost" aria-label="Didn't like it" onClick={() => answer(-1)}>
          <ThumbsDown size={17} aria-hidden="true" />
        </button>
        <button type="button" className="text-btn" onClick={() => answer(0)}>
          Skip
        </button>
      </div>
    );
  }

  return (
    <div className="rate" role="group" aria-label={`Rate ${pick.title}`}>
      <span className="small">Good pick?</span>
      <button type="button" className={`icon-btn ghost${vote > 0 ? ' is-on' : ''}`} aria-pressed={vote > 0} aria-label="Good pick" onClick={() => cast(1)}>
        <ThumbsUp size={17} fill={vote > 0 ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      <button type="button" className={`icon-btn ghost${vote < 0 ? ' is-on' : ''}`} aria-pressed={vote < 0} aria-label="Not for me" onClick={() => cast(-1)}>
        <ThumbsDown size={17} fill={vote < 0 ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      {entry?.status === 'watched' ? (
        <span className="meta accent">Watched</span>
      ) : (
        <button type="button" className="text-btn" onClick={seen}>
          <Eye size={14} aria-hidden="true" /> Seen it
        </button>
      )}
    </div>
  );
}
