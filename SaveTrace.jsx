import { useState } from 'react';
import { saveTrace } from '../api';

// "Save this workload" box shown under every simulator form.
export default function SaveTrace({ request }) {
  const [name, setName] = useState('');
  const [state, setState] = useState({ busy: false, msg: '', error: '' });

  async function save(e) {
    e.preventDefault();
    setState({ busy: true, msg: '', error: '' });
    try {
      await saveTrace(name.trim(), request);
      setState({ busy: false, msg: 'Saved. Find it under Saved traces.', error: '' });
      setName('');
    } catch (err) {
      setState({ busy: false, msg: '', error: err.message });
    }
  }

  return (
    <form className="save" onSubmit={save}>
      <input placeholder="Name this workload" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      <button className="secondary" disabled={!name.trim() || state.busy}>{state.busy ? 'Saving…' : 'Save trace'}</button>
      {state.msg && <span className="ok-text">{state.msg}</span>}
      {state.error && <span className="error-text">{state.error}</span>}
    </form>
  );
}
