import { Link } from 'react-router-dom';
import { Film, Music } from 'lucide-react';
import MoodPad from '../components/MoodPad.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { MOODS } from '../theme/moods.js';

export default function MoodPage() {
  const { mood, setMood, text, setText, commitMood } = useMood();

  return (
    <main className="page page-mood">
      <div className="wordmark">Mehfil</div>
      <h1 className="display display-xl">
        How's the
        <br />
        dil today?
      </h1>

      <div className="meta-row">
        <span className="meta accent">
          Drag the dot
          <br />
          or pick a mood
        </span>
        <span className="meta right">
          Now feeling
          <br />
          <strong>{mood.label}</strong>
        </span>
      </div>

      <MoodPad />

      <div className="chips" role="group" aria-label="Moods">
        {MOODS.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`chip${m.id === mood.id ? ' is-active' : ''}`}
            aria-pressed={m.id === mood.id}
            onClick={() => setMood(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="vibe" className="meta">
          Or say it in your words
        </label>
        <input
          id="vibe"
          className="input surface"
          type="text"
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="rainy evening, chai, missing someone…"
          autoComplete="off"
        />
      </div>

      <div className="go-grid">
        <Link to="/watch" className="go-card surface" onClick={commitMood}>
          <Film size={26} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <div className="display display-sm">Watch</div>
            <div className="small">Film, drama or series</div>
          </div>
        </Link>
        <Link to="/listen" className="go-card surface" onClick={commitMood}>
          <Music size={26} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <div className="display display-sm">Listen</div>
            <div className="small">A playlist for this mood</div>
          </div>
        </Link>
      </div>
    </main>
  );
}
