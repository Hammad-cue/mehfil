import { useEffect, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { rate, ratingOf } from '../lib/taste.js';

/** 👍/👎 for a pick. `onDown` runs after a thumbs down, e.g. to show the next pick. */
export default function RateButtons({ title, onDown }) {
  const [vote, setVote] = useState(() => ratingOf(title));
  useEffect(() => setVote(ratingOf(title)), [title]);

  const cast = (v) => {
    const next = vote === v ? 0 : v;
    rate(title, next);
    setVote(next);
    if (next < 0) onDown?.();
  };

  return (
    <div className="rate" role="group" aria-label={`Rate ${title}`}>
      <span className="small">Good pick?</span>
      <button type="button" className={`icon-btn ghost${vote > 0 ? ' is-on' : ''}`} aria-pressed={vote > 0} aria-label="Good pick" onClick={() => cast(1)}>
        <ThumbsUp size={17} fill={vote > 0 ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      <button type="button" className={`icon-btn ghost${vote < 0 ? ' is-on' : ''}`} aria-pressed={vote < 0} aria-label="Not for me" onClick={() => cast(-1)}>
        <ThumbsDown size={17} fill={vote < 0 ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
    </div>
  );
}
