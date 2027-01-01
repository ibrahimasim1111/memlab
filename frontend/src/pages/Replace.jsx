import { useMemo, useState } from 'react';
import { simulate } from '../api';
import { pageColour } from '../lib/colours';
import { parseNumbers } from '../lib/input';
import { useSimulation } from '../lib/useSimulation';
import { groupByAlgo, checkGuess, sweepRows } from '../lib/replace';
import StepControls from '../components/StepControls';
import BeladyGraph from '../components/BeladyGraph';
import SaveTrace from '../components/SaveTrace';
import { Empty, ErrorBox, Spinner, Stat } from '../components/ui';

const PRESETS = [
  ["Belady's string", '1 2 3 4 1 2 5 1 2 3 4 5', 3, 'fifo'],
  ['Textbook (20 refs)', '7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1', 3, 'all'],
  ['Loop of 4', '1 2 3 4 1 2 3 4 1 2 3 4', 3, 'all'],
];

export default function Replace() {
  const [algo, setAlgo] = useState('fifo');
  const [frames, setFrames] = useState(3);
  const [refsText, setRefsText] = useState('1 2 3 4 1 2 5 1 2 3 4 5');
  const [formError, setFormError] = useState(null);
  const [shown, setShown] = useState(null); // which algorithm is being stepped through
  const [predict, setPredict] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0, last: null });
  const [belady, setBelady] = useState({ busy: false, data: null, error: null });

  const sim = useSimulation((req) => {
    setAlgo(req.algo);
    setFrames(req.frames);
    setRefsText(req.refs.join(' '));
  });
  const { result, loading, error, step, setStep } = sim;

  function buildRequest() {
    const refs = parseNumbers(refsText, 'page number');
    const n = Number(frames);
    if (!Number.isInteger(n) || n < 1 || n > 64) throw new Error('Frames must be a whole number from 1 to 64.');
    if (refs.length > 1000) throw new Error('Use at most 1000 references.');
    return { mode: 'replace', algo, frames: n, refs };
  }

  let request = null;
  try { request = buildRequest(); } catch { /* shown on submit */ }

  async function onRun(e) {
    e.preventDefault();
    setFormError(null);
    try {
      const req = buildRequest();
      setShown(null);
      setScore({ right: 0, total: 0, last: null });
      await sim.run(req);
    } catch (err) {
      setFormError(err);
    }
  }

  // Belady's anomaly check: one request, the core repeats the string with 1, 2, ... frames.
  async function onBelady() {
    setFormError(null);
    try {
      const req = buildRequest();
      setBelady({ busy: true, data: null, error: null });
      const upTo = Math.min(Math.max(7, req.frames + 1), 16);
      const { result: data } = await simulate({ ...req, algo: 'all', frames: upTo, sweep: true });
      setBelady({ busy: false, data, error: null });
    } catch (err) {
      setBelady({ busy: false, data: null, error: err });
    }
  }

  const groups = useMemo(() => (result ? groupByAlgo(result) : []), [result]);
  const current = groups.find((g) => g.algo === shown) || groups[0];
  const steps = current ? current.steps : [];
  const done = steps.slice(0, step + 1);
  const faults = done.filter((s) => !s.hit).length;

  function answer(guess) {
    const next = steps[step + 1];
    const ok = checkGuess(guess, next);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1, last: { ok, next } }));
    setStep(step + 1);
  }

  return (
    <section>
      <h1>Page replacement</h1>
      <p className="lead">Enter a reference string and see which page each frame holds after every reference.</p>

      <div className="bench">
      <div className="controls">
      <form className="card form" onSubmit={onRun}>
        <div className="row">
          <label>Algorithm
            <select value={algo} onChange={(e) => setAlgo(e.target.value)}>
              <option value="fifo">FIFO</option>
              <option value="lru">LRU</option>
              <option value="optimal">Optimal</option>
              <option value="clock">Clock</option>
              <option value="all">Compare all four</option>
            </select>
          </label>
          <label>Frames
            <input type="number" min="1" max="64" value={frames} onChange={(e) => setFrames(e.target.value)} />
          </label>
        </div>
        <label>Reference string (page numbers)
          <input value={refsText} onChange={(e) => setRefsText(e.target.value)} placeholder="1 2 3 4 1 2 5" />
        </label>
        <div className="presets">
          {PRESETS.map(([label, refs, f, a]) => (
            <button type="button" key={label} className="chip" onClick={() => { setRefsText(refs); setFrames(f); setAlgo(a); }}>{label}</button>
          ))}
        </div>
        <ErrorBox error={formError} />
        <div className="row">
          <button disabled={loading}>{loading ? 'Running…' : 'Run'}</button>
          <button type="button" className="secondary" onClick={onBelady} disabled={belady.busy}>
            {belady.busy ? 'Checking…' : 'Belady check (graph)'}
          </button>
          <label className="check">
            <input type="checkbox" checked={predict} onChange={(e) => { setPredict(e.target.checked); setStep(0); setScore({ right: 0, total: 0, last: null }); }} />
            Predict mode
          </label>
        </div>
      </form>
      {request && <div className="card"><SaveTrace request={request} /></div>}
      </div>
      <div className="results">

      <ErrorBox error={belady.error} />
      {belady.data && <BeladyGraph rows={sweepRows(belady.data.results)} coreMs={belady.data.coreMs} />}

      <ErrorBox error={error} />
      {loading && <Spinner label="Running the simulation…" />}
      {!loading && !result && !error && <Empty title="No simulation yet">Pick a preset or type a reference string, then press Run.</Empty>}

      {/* A Belady check opened again from History has results but no steps. */}
      {!loading && result && steps.length === 0 && <BeladyGraph rows={sweepRows(result.results)} coreMs={result.coreMs} />}

      {!loading && current && (
        <div className="card">
          {groups.length > 1 && (
            <>
              <h2>Faults by algorithm</h2>
              <Bars groups={groups} />
              <div className="tabs">
                {groups.map((g) => (
                  <button key={g.algo} className={g === current ? 'tab active' : 'tab'} onClick={() => { setShown(g.algo); setStep(0); }}>{g.algo}</button>
                ))}
              </div>
            </>
          )}

          <div className="stats">
            <Stat label="References so far" value={`${step + 1} / ${steps.length}`} />
            <Stat label="Faults so far" value={faults} tone="bad" />
            <Stat label="Hits so far" value={done.length - faults} tone="good" />
            <Stat label={`Total faults (${current.algo})`} value={current.faults} />
            {predict && <Stat label="Your predictions" value={`${score.right} / ${score.total}`} />}
          </div>

          {predict ? (
            <Predict steps={steps} step={step} score={score} onAnswer={answer} onRestart={() => { setStep(0); setScore({ right: 0, total: 0, last: null }); }} />
          ) : (
            <StepControls index={step} count={steps.length} onChange={setStep} />
          )}

          <FrameTable steps={steps} upto={step} frames={steps[0]?.frames.length || 0} />
          <p className="muted small">Each column is one reference, and each page keeps its own colour. Solid = just loaded, outlined = hit. F = page fault, H = hit. A page with a line through it was evicted.</p>
        </div>
      )}
      </div>
      </div>
    </section>
  );
}

function Bars({ groups }) {
  const max = Math.max(...groups.map((g) => g.faults), 1);
  return (
    <div className="bars">
      {groups.map((g) => (
        <div className="bar-row" key={g.algo}>
          <span className="bar-label">{g.algo}</span>
          <span className="bar" style={{ width: `${(g.faults / max) * 100}%` }} />
          <span className="bar-value">{g.faults} faults</span>
        </div>
      ))}
    </div>
  );
}

function FrameTable({ steps, upto, frames }) {
  const shown = steps.slice(0, upto + 1);
  return (
    <div className="scroll">
      <table className="frames">
        <thead>
          <tr>
            <th>Ref</th>
            {shown.map((s, i) => <th key={i} className={i === upto ? 'now' : ''}>{s.ref}</th>)}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: frames }, (_, f) => (
            <tr key={f}>
              <th>Frame {f}</th>
              {shown.map((s, i) => {
                const changed = !s.hit && s.frames[f] === s.ref && (i === 0 || shown[i - 1].frames[f] !== s.ref);
                const page = s.frames[f];
                const held = page !== null && page !== undefined;
                const used = s.hit && page === s.ref; // the frame that gave the hit
                return (
                  <td key={i} className={`${i === upto ? 'now' : ''} ${held ? 'held' : ''} ${changed ? 'loaded' : ''} ${used ? 'used' : ''}`}
                    style={held ? { '--c': pageColour(page) } : undefined}>{page ?? ''}</td>
                );
              })}
            </tr>
          ))}
          <tr>
            <th>Result</th>
            {shown.map((s, i) => (
              <td key={i} className={`${s.hit ? 'hit' : 'fault'} ${i === upto ? 'now' : ''}`}>
                {s.hit ? 'H' : 'F'}
                {s.evicted !== null && s.evicted !== undefined && <div className="evicted">{s.evicted}</div>}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Predict mode: guess hit/fault (and the victim page) before the next step is shown.
function Predict({ steps, step, score, onAnswer, onRestart }) {
  const next = steps[step + 1];
  const now = steps[step];
  const [fault, setFault] = useState(false);
  const full = now && now.frames.every((x) => x !== null);
  return (
    <div className="predict">
      {score.last && (
        <p className={score.last.ok ? 'ok-text' : 'error-text'}>
          {score.last.ok ? 'Correct!' : 'Not quite.'} Page {score.last.next.ref} was a {score.last.next.hit ? 'HIT' : 'FAULT'}
          {score.last.next.evicted !== null && score.last.next.evicted !== undefined ? `, evicting page ${score.last.next.evicted}` : ''}.
        </p>
      )}
      {next ? (
        !fault ? (
          <div className="row">
            <span>Next reference is page <b>{next.ref}</b>. Hit or fault?</span>
            <button className="secondary" onClick={() => onAnswer({ hit: true })}>Hit</button>
            <button className="secondary" onClick={() => (full ? setFault(true) : onAnswer({ hit: false }))}>Fault</button>
          </div>
        ) : (
          <div className="row">
            <span>Which page will be evicted?</span>
            {now.frames.map((p, i) => (
              <button key={i} className="secondary" onClick={() => { setFault(false); onAnswer({ hit: false, evicted: p }); }}>{p}</button>
            ))}
          </div>
        )
      ) : (
        <div className="row">
          <span>Done! You got {score.right} of {score.total} right.</span>
          <button className="secondary" onClick={onRestart}>Start again</button>
        </div>
      )}
    </div>
  );
}
