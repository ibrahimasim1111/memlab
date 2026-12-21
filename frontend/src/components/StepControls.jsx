import { useEffect, useState } from 'react';

// First / back / play / next / last for stepping through a simulation.
// `index` is the current step (0-based), `count` the number of steps.
export default function StepControls({ index, count, onChange, locked = false }) {
  const [playing, setPlaying] = useState(false);
  const last = count - 1;

  useEffect(() => {
    if (!playing) return undefined;
    if (index >= last || locked) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => onChange(index + 1), 700);
    return () => clearTimeout(t);
  }, [playing, index, last, locked, onChange]);

  if (count === 0) return null;
  return (
    <div className="steps">
      <button className="secondary" onClick={() => onChange(0)} disabled={index <= 0} aria-label="First step">⏮</button>
      <button className="secondary" onClick={() => onChange(index - 1)} disabled={index <= 0} aria-label="Previous step">◀</button>
      <button className="secondary" onClick={() => setPlaying(!playing)} disabled={locked || index >= last}>
        {playing ? 'Pause' : 'Play'}
      </button>
      <button className="secondary" onClick={() => onChange(index + 1)} disabled={locked || index >= last} aria-label="Next step">▶</button>
      <button className="secondary" onClick={() => onChange(last)} disabled={locked || index >= last} aria-label="Last step">⏭</button>
      <span className="step-count">Step {index + 1} of {count}</span>
      <input type="range" min="0" max={last} value={index} disabled={locked}
        onChange={(e) => onChange(+e.target.value)} aria-label="Step slider" />
    </div>
  );
}
