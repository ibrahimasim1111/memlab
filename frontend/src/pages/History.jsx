import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listRuns } from '../api';
import { describe, pathFor } from '../lib/input';
import { Empty, ErrorBox, Spinner } from '../components/ui';

// Every simulation the user ran, newest first. "Open" shows the saved result again.
export default function History() {
  const navigate = useNavigate();
  const [runs, setRuns] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    setRuns(null);
    listRuns().then(setRuns).catch(setError);
  }, []);
  useEffect(load, [load]);

  return (
    <section>
      <h2>History</h2>
      <p className="muted">Your last 100 runs. Open one to step through it again.</p>
      <ErrorBox error={error} onRetry={load} />
      {!error && runs === null && <Spinner label="Loading your runs…" />}
      {runs && runs.length === 0 && (
        <Empty title="No runs yet">Run a simulation on any screen and it will appear here.</Empty>
      )}
      {runs && runs.length > 0 && (
        <ul className="list">
          {runs.map((r) => (
            <li key={r.id} className="card item">
              <div>
                <b>{describe(r.request)}</b>
                <div className="muted small">{new Date(r.createdAt).toLocaleString()}</div>
              </div>
              <button className="secondary" onClick={() => navigate(pathFor(r.request.mode), { state: { runId: r.id } })}>Open</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
