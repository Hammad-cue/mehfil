import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

/** Loading text that moves on every few seconds, so a long wait shows what's happening. */
export function LoadingLine({ lines }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, lines.length - 1)), 3500);
    return () => clearInterval(t);
  }, [lines.length]);
  return <span aria-live="polite">{lines[i]}</span>;
}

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

export function CuratedNote({ source }) {
  if (source !== 'curated') return null;
  return <p className="fine-print">Showing Mehfil's own picks. Add an AI key on the server for personalised ones.</p>;
}
