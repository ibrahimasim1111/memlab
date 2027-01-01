import { useState } from 'react';
import { opsToText, parseOps } from '../lib/input';
import { colourFor, mapStats } from '../lib/contig';
import { useSimulation } from '../lib/useSimulation';
import StepControls from '../components/StepControls';
import SaveTrace from '../components/SaveTrace';
import { Empty, ErrorBox, Spinner, Stat } from '../components/ui';

const SAMPLE = 'alloc A 100\nalloc B 200\nalloc C 100\nalloc D 300\nalloc E 100\nfree B\nfree D\nalloc X 150\nalloc Y 50\nalloc Z 400';

export default function Contig() {
  const [arena, setArena] = useState(980);
  const [algo, setAlgo] = useState('first');
  const [opsText, setOpsText] = useState(SAMPLE);
  const [formError, setFormError] = useState(null);
  const [arenaRan, setArenaRan] = useState(980);

  const sim = useSimulation((req) => {
    setArena(req.arena);
    setArenaRan(req.arena);
    setAlgo(req.algo);
    setOpsText(opsToText(req.ops));
  });
  const { result, loading, error, step, setStep } = sim;

  function buildRequest() {
    const n = Number(arena);
    if (!Number.isInteger(n) || n < 1 || n > 67108864) throw new Error('Memory size must be a whole number from 1 to 67108864.');
    const ops = parseOps(opsText);
    if (ops.length > 200) throw new Error('Use at most 200 commands.');
    return { mode: 'contig', arena: n, algo, ops };
  }
  let request = null;
  try { request = buildRequest(); } catch { /* shown on submit */ }

  async function onRun(e) {
    e.preventDefault();
    setFormError(null);
    try {
      const req = buildRequest();
      setArenaRan(req.arena);
      await sim.run(req);
    } catch (err) {
      setFormError(err);
    }
  }

  const steps = result ? result.steps : [];
  const s = steps[step];
  const map = s?.map || [];
  const st = mapStats(map);

  return (
    <section>
      <h1>Contiguous allocation</h1>
      <p className="lead">Allocate and free blocks in one memory area and watch the holes appear.</p>

      <div className="bench">
      <div className="controls">
      <form className="card form" onSubmit={onRun}>
        <div className="row">
          <label>Memory size (bytes)
            <input type="number" min="1" value={arena} onChange={(e) => setArena(e.target.value)} />
          </label>
          <label>Algorithm
            <select value={algo} onChange={(e) => setAlgo(e.target.value)}>
              <option value="first">First fit</option>
              <option value="best">Best fit</option>
              <option value="worst">Worst fit</option>
              <option value="next">Next fit</option>
            </select>
          </label>
        </div>
        <label>Commands, one per line ("alloc NAME SIZE" or "free NAME")
          <textarea rows="7" value={opsText} onChange={(e) => setOpsText(e.target.value)} />
        </label>
        <ErrorBox error={formError} />
        <button disabled={loading}>{loading ? 'Running…' : 'Run'}</button>
      </form>
      {request && <div className="card"><SaveTrace request={request} /></div>}
      </div>
      <div className="results">

      <ErrorBox error={error} />
      {loading && <Spinner label="Running the simulation…" />}
      {!loading && !result && !error && <Empty title="No simulation yet">Edit the commands or keep the sample, then press Run.</Empty>}

      {!loading && s && (
        <div className="card">
          <StepControls index={step} count={steps.length} onChange={setStep} />
          <p className={`step-text ${s.ok ? '' : 'bad'}`}>
            <b>{s.op === 'alloc' ? `alloc ${s.id} ${s.size}` : `free ${s.id}`}</b>{' → '}
            {s.ok ? (s.op === 'alloc' ? `placed at address ${s.at}` : 'freed') : s.text.split('-> ')[1]}
          </p>

          <MemoryMap map={map} arena={arenaRan} current={s.ok && s.op === 'alloc' ? s.id : null} />

          <div className="stats">
            <Stat label="Used (bytes)" value={st.used} />
            <Stat label="Free (bytes)" value={st.free} />
            <Stat label="Holes" value={st.holes} />
            <Stat label="Largest hole" value={st.largest} />
            <Stat label="External fragmentation" value={`${st.frag}%`} tone={st.frag > 30 ? 'bad' : ''} />
          </div>

          <h2>All steps</h2>
          <ol className="step-list">
            {steps.map((x, i) => (
              <li key={i} className={`${i === step ? 'now' : ''} ${x.ok ? '' : 'bad'}`}>
                <button className="link" onClick={() => setStep(i)}>{x.text}</button>
              </li>
            ))}
          </ol>
          {result.stats.external_fragmentation !== undefined && (
            <p className="muted small">Final result from the core: {result.stats.holes} holes, largest {result.stats.largest_hole} bytes, external fragmentation {result.stats.external_fragmentation}%.</p>
          )}
        </div>
      )}
      </div>
      </div>
    </section>
  );
}

// One bar for the whole memory; each block is as wide as its size.
function MemoryMap({ map, arena, current }) {
  return (
    <div>
      <div className="memmap" aria-label="Memory map">
        {map.map((b) => {
          const size = b.end - b.start + 1;
          const free = b.id === 'free';
          return (
            <div key={`${b.id}-${b.start}`} className={`block ${free ? 'free' : ''} ${b.id === current ? 'new' : ''}`}
              style={{ width: `${(size / arena) * 100}%`, background: free ? undefined : colourFor(b.id) }}
              title={`${free ? 'Hole' : b.id}: ${b.start}-${b.end} (${size} bytes)`}>
              <span>{free ? '' : b.id}</span>
            </div>
          );
        })}
      </div>
      <div className="memmap-scale"><span>0</span><span>{arena - 1}</span></div>
      <ul className="legend">
        {map.map((b) => (
          <li key={`${b.id}-${b.start}`}>
            <i className={b.id === 'free' ? 'hole' : ''} style={b.id === 'free' ? undefined : { background: colourFor(b.id) }} />
            {b.id === 'free' ? 'hole' : b.id} {b.start}–{b.end}
          </li>
        ))}
      </ul>
    </div>
  );
}
