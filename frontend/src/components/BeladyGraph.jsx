import { findAnomalies } from '../lib/replace';

const W = 520;
const H = 220;
const PAD = 34;
const ALGOS = ['FIFO', 'LRU', 'Optimal', 'Clock'];

// Line graph (FIFO and LRU) + table (all four) of page faults for 1..N frames.
export default function BeladyGraph({ rows, coreMs }) {
  const max = Math.max(...rows.flatMap((r) => ALGOS.map((a) => r[a] || 0)), 1);
  const x = (i) => PAD + (i * (W - 2 * PAD)) / Math.max(rows.length - 1, 1);
  const y = (faults) => H - PAD - (faults * (H - 2 * PAD)) / max;
  const line = (algo) => rows.map((r, i) => `${x(i)},${y(r[algo])}`).join(' ');
  const anomalies = findAnomalies(rows, 'FIFO');

  return (
    <div className={`card belady ${anomalies.length ? 'anomaly' : ''}`}>
      <h3>Belady check: page faults for 1 to {rows.length} frames</h3>
      {anomalies.length === 0 && <p>No anomaly on this string: more frames never added FIFO faults.</p>}
      {anomalies.map(({ from, to }) => (
        <p key={to.frames}>
          FIFO with {from.frames} frames: <b>{from.FIFO} faults</b> · with {to.frames} frames: <b>{to.FIFO} faults</b>.
          More frames gave more faults: this is Belady's anomaly.
        </p>
      ))}

      <svg viewBox={`0 0 ${W} ${H}`} className="graph" role="img" aria-label="Page faults for each number of frames, FIFO and LRU">
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} className="axis" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} className="axis" />
        <text x={PAD - 6} y={y(max) + 4} textAnchor="end">{max}</text>
        <text x={PAD - 6} y={y(0) + 4} textAnchor="end">0</text>
        {rows.map((r, i) => <text key={r.frames} x={x(i)} y={H - PAD + 16} textAnchor="middle">{r.frames}</text>)}
        <text x={W / 2} y={H - 3} textAnchor="middle">Number of frames</text>
        <polyline points={line('LRU')} className="line lru" />
        <polyline points={line('FIFO')} className="line fifo" />
        {rows.map((r, i) => <circle key={r.frames} cx={x(i)} cy={y(r.LRU)} r="3" className="dot-lru" />)}
        {rows.map((r, i) => {
          const up = anomalies.some((a) => a.to === r);
          return <circle key={r.frames} cx={x(i)} cy={y(r.FIFO)} r={up ? 7 : 4} className="dot-fifo" />;
        })}
      </svg>
      <p className="small">
        <span className="key fifo" /> FIFO <span className="key lru" /> LRU (dashed). A big dot marks where FIFO gets worse.
      </p>

      <div className="scroll">
        <table className="frames">
          <thead><tr><th>Frames</th>{rows.map((r) => <th key={r.frames}>{r.frames}</th>)}</tr></thead>
          <tbody>
            {ALGOS.map((a) => (
              <tr key={a}>
                <th>{a}</th>
                {rows.map((r, i) => <td key={r.frames} className={i > 0 && r[a] > rows[i - 1][a] ? 'fault' : ''}>{r[a]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">
        LRU and Optimal can never get worse with more frames, because the pages held with N frames are always also held with N + 1.
        {coreMs !== undefined && ` Measured on the server: the C core did all ${rows.length * ALGOS.length} runs in ${coreMs.toFixed(1)} ms.`}
      </p>
    </div>
  );
}
