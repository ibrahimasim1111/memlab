import { useEffect, useState } from 'react';
import { pageColour } from '../lib/colours';

// The login page shows the real FIFO run of Belady's string with 3 frames (same output as the C core).
const REFS = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
const FRAMES = [
  [1, null, null], [1, 2, null], [1, 2, 3], [4, 2, 3], [4, 1, 3], [4, 1, 2],
  [5, 1, 2], [5, 1, 2], [5, 1, 2], [5, 3, 2], [5, 3, 4], [5, 3, 4],
];
const isHit = (i) => i > 0 && FRAMES[i - 1].includes(REFS[i]);
const LAST = REFS.length - 1;

export default function FrameDemo() {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [step, setStep] = useState(still ? LAST : 0);
  // Plays once, then stays on the finished run.
  useEffect(() => {
    if (step >= LAST) return undefined;
    const t = setTimeout(() => setStep(step + 1), 650);
    return () => clearTimeout(t);
  }, [step]);

  const faults = REFS.slice(0, step + 1).filter((_, i) => !isHit(i)).length;
  return (
    <figure className="demo">
      <div className="demo-grid" aria-hidden="true">
        {REFS.map((r, i) => <span key={`r${i}`} className={i === step ? 'demo-ref now' : 'demo-ref'}>{r}</span>)}
        {[0, 1, 2].map((f) => REFS.map((r, i) => {
          const page = i <= step ? FRAMES[i][f] : null;
          const fresh = page === r && !isHit(i);
          return (
            <span key={`${f}-${i}`} style={page === null ? undefined : { '--c': pageColour(page) }}
              className={`demo-cell ${page === null ? '' : fresh ? 'loaded' : 'held'}`}>{page}</span>
          );
        }))}
      </div>
      <figcaption>FIFO with 3 frames: {faults} page faults after {step + 1} references</figcaption>
    </figure>
  );
}
