import { RefreshCw } from 'lucide-react';

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="error-box surface" role="alert">
      <p>{message}</p>
      <button type="button" className="pill-btn" onClick={() => onRetry()}>
        <RefreshCw size={16} aria-hidden="true" /> Try again
      </button>
    </div>
  );
}

export function SongSkeleton({ rows = 6 }) {
  return (
    <ul className="song-list" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="song-row skeleton-row">
          <div className="song-art shimmer" />
          <div className="song-text">
            <div className="shimmer line" style={{ width: `${60 + ((i * 13) % 30)}%` }} />
            <div className="shimmer line short" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CuratedNote({ source }) {
  if (source !== 'curated') return null;
  return <p className="fine-print">Showing Mehfil's own picks. Add an AI key on the server for personalised ones.</p>;
}
