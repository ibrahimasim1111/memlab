import { useEffect, useState } from 'react';
import Icon from './icons';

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
      <button className="secondary" onClick={() => onChange(0)} disabled={index <= 0} aria-label="First step"><Icon name="first" /></button>
      <button className="secondary" onClick={() => onChange(index - 1)} disabled={index <= 0} aria-label="Previous step"><Icon name="prev" /></button>
      <button className="play" onClick={() => setPlaying(!playing)} disabled={locked || index >= last}>
        <Icon name={playing ? 'pause' : 'play'} />{playing ? 'Pause' : 'Play'}
      </button>
      <button className="secondary" onClick={() => onChange(index + 1)} disabled={locked || index >= last} aria-label="Next step"><Icon name="next" /></button>
      <button className="secondary" onClick={() => onChange(last)} disabled={locked || index >= last} aria-label="Last step"><Icon name="last" /></button>
      <span className="step-count">Step {index + 1} of {count}</span>
      <input type="range" min="0" max={last} value={index} disabled={locked}
        onChange={(e) => onChange(+e.target.value)} aria-label="Step slider" />
    </div>
  );
}
