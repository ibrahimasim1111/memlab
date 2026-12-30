import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getRun, simulate } from '../api';
import { workloadFromHash } from './share';

// Shared logic for the three simulator screens:
// run a request, keep loading/error state, and open a run or trace sent from History / Saved traces.
export function useSimulation(onLoadRequest) {
  const location = useLocation();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);

  const run = useCallback(async (request) => {
    setLoading(true);
    setError(null);
    try {
      const data = await simulate(request);
      setResult(data.result);
      setStep(0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // History sends { runId }, Saved traces sends { request }, a share link has the workload after "#".
  useEffect(() => {
    const st = location.state || {};
    if (st.request && onLoadRequest) onLoadRequest(st.request);
    try {
      const shared = workloadFromHash(location.hash);
      if (shared && onLoadRequest) onLoadRequest(shared); // fills the form, the user presses Run
    } catch (err) {
      setError(err);
    }
    if (!st.runId) return;
    setLoading(true);
    setError(null);
    getRun(st.runId)
      .then((r) => {
        if (onLoadRequest) onLoadRequest(r.request);
        setResult(r.result);
        setStep(0);
      })
      .catch(setError)
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  return { result, setResult, loading, error, setError, step, setStep, run };
}
