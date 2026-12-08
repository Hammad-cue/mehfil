import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, Layers, Moon } from 'lucide-react';
import MoodPad from '../components/MoodPad.jsx';
import { useMood } from '../context/MoodContext.jsx';
import { MOODS } from '../theme/moods.js';

export default function MoodPage() {
  const { mood, setMood, text, setText, commitMood, note } = useMood();
  const navigate = useNavigate();

  const goWatch = (e) => {
    e.preventDefault();
    commitMood();
    navigate('/watch');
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

      <form className="field" onSubmit={goWatch}>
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
        <Link to="/watch" className="big-btn tonight-btn" onClick={commitMood}>
          <span>
            Find tonight's watch
            <span className="tonight-sub">A film, drama or series for this mood</span>
          </span>
          <ArrowRight size={22} aria-hidden="true" />
        </Link>
        <div className="go-grid">
          <Link to="/swipe" className="go-card surface" onClick={commitMood}>
            <Layers size={20} strokeWidth={1.8} aria-hidden="true" />
            <span className="display display-sm">Swipe</span>
          </Link>
          <Link to="/you" className="go-card surface">
            <Bookmark size={20} strokeWidth={1.8} aria-hidden="true" />
            <span className="display display-sm">Watchlist</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
