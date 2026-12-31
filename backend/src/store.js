// The only file that knows about the database. STORE=memory is for tests.
function memoryStore() {
  const users = new Map();
  const rows = { traces: new Map(), runs: new Map() };
  let n = 0;
  return {
    async createUser(email, data) {
      if (users.has(email)) return false;
      users.set(email, data);
      return true;
    },
    async getUser(email) { return users.get(email) || null; },
    async add(col, data) { const id = String(++n); rows[col].set(id, data); return id; },
    async get(col, id) { return rows[col].has(id) ? { id, ...rows[col].get(id) } : null; },
    async list(col, userId) {
      return [...rows[col]].filter(([, d]) => d.userId === userId).map(([id, d]) => ({ id, ...d }));
    },
    async remove(col, id) { rows[col].delete(id); },
  };
}

function firestoreStore() {
  const { initializeApp, applicationDefault, cert } = require('firebase-admin/app');
  const { getFirestore } = require('firebase-admin/firestore');
  // Laptop: the key is a file. Public host: the whole key is pasted into the FIREBASE_KEY variable.
  const json = process.env.FIREBASE_KEY;
  initializeApp({ credential: json ? cert(JSON.parse(json)) : applicationDefault() });
  const db = getFirestore();
  const row = (s) => ({ id: s.id, ...s.data() });
  return {
    async createUser(email, data) {
      try { await db.collection('users').doc(email).create(data); return true; }
      catch (e) { if (e.code === 6) return false; throw e; } // 6 = already exists
    },
    async getUser(email) { const s = await db.collection('users').doc(email).get(); return s.exists ? s.data() : null; },
    async add(col, data) { return (await db.collection(col).add(data)).id; },
    async get(col, id) { const s = await db.collection(col).doc(id).get(); return s.exists ? row(s) : null; },
    async list(col, userId) { return (await db.collection(col).where('userId', '==', userId).limit(100).get()).docs.map(row); },
    async remove(col, id) { await db.collection(col).doc(id).delete(); },
  };
}
module.exports = { createStore: () => (process.env.STORE === 'memory' ? memoryStore() : firestoreStore()) };
