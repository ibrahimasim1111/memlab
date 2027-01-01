import { useState } from 'react';
import { mapsToText, parseMaps, parseNumbers } from '../lib/input';
import { pageColour } from '../lib/colours';
import { pagingCounts, pagingView } from '../lib/paging';
import { useSimulation } from '../lib/useSimulation';
import StepControls from '../components/StepControls';
import SaveTrace from '../components/SaveTrace';
import { Empty, ErrorBox, Spinner, Stat } from '../components/ui';

export default function Paging() {
  const [cfg, setCfg] = useState({ pageSize: 256, pages: 8, frames: 4, tlb: 2 });
  const [mapsText, setMapsText] = useState('0:2, 1:0');
  const [accText, setAccText] = useState('10 20 300 530 10 300 530 5000');
  const [formError, setFormError] = useState(null);
  const [ranCfg, setRanCfg] = useState(null); // settings of the run on screen

  const sim = useSimulation((req) => {
    setCfg({ pageSize: req.pageSize, pages: req.pages, frames: req.frames, tlb: req.tlb });
    setMapsText(mapsToText(req.maps));
    setAccText(req.accesses.join(' '));
    setRanCfg(req);
  });
  const { result, loading, error, step, setStep } = sim;

  function buildRequest() {
    const num = (v, name, min, max) => {
      const n = Number(v);
      if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}.`);
      return n;
    };
    return {
      mode: 'paging',
      pageSize: num(cfg.pageSize, 'Page size', 1, 1048576),
      pages: num(cfg.pages, 'Pages', 1, 1024),
      frames: num(cfg.frames, 'Frames', 1, 1024),
      tlb: num(cfg.tlb, 'TLB entries', 0, 64),
      maps: parseMaps(mapsText),
      accesses: parseNumbers(accText, 'address'),
    };
  }
  let request = null;
  try { request = buildRequest(); } catch { /* shown on submit */ }

  async function onRun(e) {
    e.preventDefault();
    setFormError(null);
    try {
      const req = buildRequest();
      setRanCfg(req);
      await sim.run(req);
    } catch (err) {
      setFormError(err);
    }
  }

  const set = (k) => (e) => setCfg({ ...cfg, [k]: e.target.value });
  const steps = result ? result.steps : [];
  const s = steps[step];
  const view = result && ranCfg ? pagingView(result, ranCfg, step) : null;
  const counts = pagingCounts(steps, step);

  return (
    <section>
      <h1>Paging and TLB</h1>
      <p className="lead">Translate logical addresses to physical ones through a TLB and a page table.</p>

      <div className="bench">
      <div className="controls">
      <form className="card form" onSubmit={onRun}>
        <div className="row">
          <label>Page size (bytes)<input type="number" min="1" value={cfg.pageSize} onChange={set('pageSize')} /></label>
          <label>Pages<input type="number" min="1" value={cfg.pages} onChange={set('pages')} /></label>
          <label>Frames<input type="number" min="1" value={cfg.frames} onChange={set('frames')} /></label>
          <label>TLB entries<input type="number" min="0" value={cfg.tlb} onChange={set('tlb')} /></label>
        </div>
        <label>Pages already in memory (page:frame, optional)
          <input value={mapsText} onChange={(e) => setMapsText(e.target.value)} placeholder="0:2, 1:0" />
        </label>
        <label>Logical addresses to access
          <input value={accText} onChange={(e) => setAccText(e.target.value)} placeholder="10 20 300" />
        </label>
        <ErrorBox error={formError} />
        <button disabled={loading}>{loading ? 'Running…' : 'Run'}</button>
      </form>
      {request && <div className="card"><SaveTrace request={request} /></div>}
      </div>
      <div className="results">

      <ErrorBox error={error} />
      {loading && <Spinner label="Running the simulation…" />}
      {!loading && !result && !error && <Empty title="No simulation yet">Set the sizes and addresses, then press Run.</Empty>}

      {!loading && s && view && (
        <div className="card">
          <div className="stats">
            <Stat label="Accesses so far" value={`${step + 1} / ${steps.length}`} />
            <Stat label="TLB hits" value={counts.tlbHits} tone="good" />
            <Stat label="Page faults" value={counts.faults} tone="bad" />
            <Stat label="Invalid" value={counts.invalid} />
            {result.stats.tlb_hit_ratio !== undefined && <Stat label="TLB hit ratio (whole run)" value={`${result.stats.tlb_hit_ratio}%`} />}
          </div>
          <StepControls index={step} count={steps.length} onChange={setStep} />

          <Translation s={s} pageSize={ranCfg.pageSize} />

          <div className="grid3">
            <div>
              <h2>TLB</h2>
              {view.tlb.length === 0 ? <p className="muted">No TLB (0 entries).</p> : (
                <table className="table">
                  <thead><tr><th>Entry</th><th>Page</th><th>Frame</th></tr></thead>
                  <tbody>{view.tlb.map((e, i) => (
                    <tr key={i} className={e && s.page === e.page ? 'now' : ''}><td>{i}</td><td>{e ? e.page : '–'}</td><td>{e ? e.frame : '–'}</td></tr>
                  ))}</tbody>
                </table>
              )}
            </div>
            <div>
              <h2>Page table</h2>
              <table className="table">
                <thead><tr><th>Page</th><th>Valid</th><th>Frame</th></tr></thead>
                <tbody>{view.pageTable.map((f, p) => (
                  <tr key={p} className={s.page === p ? 'now' : ''}><td>{p}</td><td>{f === null ? '0' : '1'}</td><td>{f ?? '–'}</td></tr>
                ))}</tbody>
              </table>
            </div>
            <div>
              <h2>Physical frames</h2>
              <div className="frame-list">
                {view.frames.map((p, f) => (
                  <div key={f} className={`frame-box ${s.frame === f ? 'now' : ''} ${p === null ? 'free' : 'held'}`} style={p === null ? undefined : { '--c': pageColour(p) }}>
                    <span>Frame {f}</span><b>{p === null ? 'free' : `page ${p}`}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
      </div>
    </section>
  );
}

// The address split for the current step: page number | offset -> frame | offset.
function Translation({ s, pageSize }) {
  if (s.invalid) return <div className="translate bad">Address {s.address} is outside the address space: INVALID.</div>;
  return (
    <div className="translate">
      <div>Logical <b>{s.address}</b> = page <b>{s.page}</b> × {pageSize} + offset <b>{s.offset}</b></div>
      <div>
        <span className={`badge ${s.tlbHit ? 'good' : 'bad'}`}>{s.tlbHit ? 'TLB hit' : 'TLB miss'}</span>
        {!s.tlbHit && <span className={`badge ${s.fault ? 'bad' : 'good'}`}>{s.fault ? 'Page fault' : 'Page table hit'}</span>}
      </div>
      {s.frame === null ? (
        <div>No free frame, so the page could not be loaded (use the Page replacement screen for eviction).</div>
      ) : (
        <div>Physical = frame <b>{s.frame}</b> × {pageSize} + {s.offset} = <b>{s.physical}</b></div>
      )}
    </div>
  );
}
