import { useRef } from 'react';
import { useMood } from '../context/MoodContext.jsx';

/** Drag the dot: left–right is sad–happy, bottom–top is low–high energy. */
export default function MoodPad() {
  const { pad, setPad, mood } = useMood();
  const ref = useRef(null);

  const moveTo = (e) => {
    const r = ref.current.getBoundingClientRect();
    setPad((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e);
  };
  const onPointerMove = (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) moveTo(e);
  };
  const onKeyDown = (e) => {
    const step = 0.05;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (!moves[e.key]) return;
    e.preventDefault();
    setPad(pad.x + moves[e.key][0], pad.y + moves[e.key][1]);
  };

  const pct = (v) => `${(v * 100).toFixed(1)}%`;
  return (
    <div
      ref={ref}
      className="mood-pad surface"
      role="slider"
      tabIndex={0}
      aria-label="Mood pad. Left and right for sad to happy, up and down for energy."
      aria-valuetext={`${mood.label}. Happiness ${Math.round(pad.x * 10)} of 10, energy ${Math.round(pad.y * 10)} of 10`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
    >
      <span className="pad-axis pad-axis-v" />
      <span className="pad-axis pad-axis-h" />
      <span className="pad-label" style={{ left: '50%', top: 8 }}>High energy</span>
      <span className="pad-label" style={{ left: '50%', bottom: 8 }}>Low energy</span>
      <span className="pad-label side" style={{ left: 14, top: '50%' }}>Sad</span>
      <span className="pad-label side" style={{ right: 14, top: '50%' }}>Happy</span>
      <span className="pad-halo" style={{ left: pct(pad.x), top: pct(1 - pad.y) }} />
      <span className="pad-dot" style={{ left: pct(pad.x), top: pct(1 - pad.y) }} />
    </div>
  );
}
