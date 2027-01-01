// Firebase web SDK: Google Analytics for the public site.
// These values are not secret. They only name the project, and db/firestore.rules blocks all direct access
// from the browser. The secret key (serviceAccount.json) stays on the server and is never put here.
export const firebaseConfig = {
  apiKey: 'AIzaSyC0HLquW22XmY7IVJV-b9BNIyGaVLIkDek',
  authDomain: 'memlab-919f0.firebaseapp.com',
  databaseURL: 'https://memlab-919f0-default-rtdb.firebaseio.com',
  projectId: 'memlab-919f0',
  storageBucket: 'memlab-919f0.firebasestorage.app',
  messagingSenderId: '216124191274',
  appId: '1:216124191274:web:9c112aa3a45e75ef5bc953',
  measurementId: 'G-MXCR14ZSRB',
};

// No statistics from our own laptops or from CI.
export const shouldTrack = (hostname) => !['localhost', '127.0.0.1', '[::1]', ''].includes(hostname);

// Loaded after the app, so a slow network or an ad blocker can never stop MemLab from opening.
export async function startFirebase(hostname = window.location.hostname) {
  if (!shouldTrack(hostname)) return null;
  try {
    const [{ initializeApp }, { getAnalytics, isSupported }] = await Promise.all([
      import('firebase/app'),
      import('firebase/analytics'),
    ]);
    const app = initializeApp(firebaseConfig);
    return (await isSupported()) ? getAnalytics(app) : null;
  } catch {
    return null;
  }
}
