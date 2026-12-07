import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Film, Moon, Music } from 'lucide-react';
import MoodPad from '../components/MoodPad.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { MOODS } from '../theme/moods.js';

export default function MoodPage() {
  const { mood, setMood, text, setText, commitMood, note } = useMood();
  const navigate = useNavigate();

  const goTonight = (e) => {
    e.preventDefault();
    commitMood();
    navigate('/tonight');
  };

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
          {text.trim() && <> + your words</>}
        </span>
      </div>

      {note && (
        <p className="moment-note">
          <Moon size={14} aria-hidden="true" /> {note}
        </p>
      )}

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

      <form className="field" onSubmit={goTonight}>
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
          enterKeyHint="go"
        />
      </form>

      <div className="go-stack">
        <Link to="/tonight" className="big-btn tonight-btn" onClick={commitMood}>
          <span>
            Tonight's mehfil
            <span className="tonight-sub">A film and a playlist</span>
          </span>
          <ArrowRight size={22} aria-hidden="true" />
        </Link>
        <div className="go-grid">
          <Link to="/watch" className="go-card surface" onClick={commitMood}>
            <Film size={20} strokeWidth={1.8} aria-hidden="true" />
            <span className="display display-sm">Watch</span>
          </Link>
          <Link to="/listen" className="go-card surface" onClick={commitMood}>
            <Music size={20} strokeWidth={1.8} aria-hidden="true" />
            <span className="display display-sm">Listen</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
