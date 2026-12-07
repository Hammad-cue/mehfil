import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { useMood } from '../context/MoodContext.jsx';
import { drawShareCard, shareImage } from '../lib/shareCard.js';

/** Makes a story-sized image of the mood and picks, then opens the share sheet. */
export default function ShareButton({ pick, songs, playlistTitle, className = 'text-btn' }) {
  const { mood, text } = useMood();
  const [state, setState] = useState(null);

  const share = async () => {
    setState('busy');
    try {
      const blob = await drawShareCard({ mood, text: text.trim(), pick, songs, playlistTitle });
      const result = await shareImage(blob, `My ${mood.label.toLowerCase()} mehfil`);
      setState(result === 'downloaded' ? 'saved' : null);
    } catch {
      setState('failed');
    }
  };

  return (
    <button type="button" className={className} onClick={share} disabled={state === 'busy'}>
      <Share2 size={14} aria-hidden="true" />
      {state === 'busy' ? 'Making your card…' : state === 'saved' ? 'Card saved' : state === 'failed' ? 'Try again' : 'Share card'}
    </button>
  );
}
