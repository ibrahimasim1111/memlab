import { describe, expect, it } from 'vitest';
import { firebaseConfig, shouldTrack, startFirebase } from './firebase';

describe('firebase', () => {
  it('points at the MemLab project and holds no private key', () => {
    expect(firebaseConfig.projectId).toBe('memlab-919f0');
    expect(JSON.stringify(firebaseConfig)).not.toMatch(/private_key|client_email/);
  });
  it('does not track local development or CI', async () => {
    expect(shouldTrack('localhost')).toBe(false);
    expect(shouldTrack('memlab.onrender.com')).toBe(true);
    expect(await startFirebase('localhost')).toBe(null);
  });
});
