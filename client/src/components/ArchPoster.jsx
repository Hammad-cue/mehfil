import { useState } from 'react';

/** A poster framed in a Mughal arch. Falls back to a coloured arch with the title. */
export default function ArchPoster({ src, title, size = 'lg' }) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;
  return (
    <div className={`arch arch-${size}`}>
      {size === 'lg' && <span className="arch-outline" aria-hidden="true" />}
      <div className="arch-inner">
        {showImage ? (
          <img src={src} alt={`${title} poster`} loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <div className="arch-fallback" aria-hidden="true">
            {size === 'lg' ? (
              <svg viewBox="-30 -30 60 60" width="72" height="72" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="-18" y="-18" width="36" height="36" />
                <rect x="-18" y="-18" width="36" height="36" transform="rotate(45)" />
                <circle r="8" />
              </svg>
            ) : (
              <span>{title}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
