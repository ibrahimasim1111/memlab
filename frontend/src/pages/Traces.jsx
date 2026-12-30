import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteTrace, listTraces } from '../api';
import { describe, pathFor } from '../lib/input';
import { shareLink } from '../lib/share';
import { Empty, ErrorBox, Spinner } from '../components/ui';

// Saved workloads. "Load" fills the right screen's form; "Delete" removes it.
export default function Traces() {
  const navigate = useNavigate();
  const [traces, setTraces] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null); // id being deleted
  const [shared, setShared] = useState(null); // { id, link, copied }

  const load = useCallback(() => {
    setError(null);
    setTraces(null);
    listTraces().then(setTraces).catch(setError);
  }, []);
  useEffect(load, [load]);

  async function share(t) {
    const link = shareLink(t.request);
    let copied = true;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      copied = false; // clipboard not allowed: the user copies it from the box
    }
    setShared({ id: t.id, link, copied });
  }

  async function remove(id) {
    setBusy(id);
    setError(null);
    try {
      await deleteTrace(id);
      setTraces((t) => t.filter((x) => x.id !== id));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <h2>Saved traces</h2>
      <p className="muted">Workloads you saved with the "Save trace" box on each screen.</p>
      <ErrorBox error={error} onRetry={load} />
      {!error && traces === null && <Spinner label="Loading your traces…" />}
      {traces && traces.length === 0 && (
        <Empty title="No saved traces">Type a workload on any screen, give it a name and press Save trace.</Empty>
      )}
      {traces && traces.length > 0 && (
        <ul className="list">
          {traces.map((t) => (
            <li key={t.id} className="card item">
              <div>
                <b>{t.name}</b>
                <div className="muted small">{describe(t.request)}</div>
              </div>
              <div className="row">
                <button className="secondary" onClick={() => navigate(pathFor(t.request.mode), { state: { request: t.request } })}>Load</button>
                <button className="secondary" onClick={() => share(t)}>Share link</button>
                <button className="danger" disabled={busy === t.id} onClick={() => remove(t.id)}>{busy === t.id ? 'Deleting…' : 'Delete'}</button>
              </div>
              {shared?.id === t.id && (
                <label className="small">
                  {shared.copied ? 'Link copied. Send it to a classmate:' : 'Copy this link and send it to a classmate:'}
                  <input readOnly value={shared.link} onFocus={(e) => e.target.select()} />
                </label>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
