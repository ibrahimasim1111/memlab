# Run Sprint 2
1. Firebase console: create a project, then Firestore Database (production mode). Paste db/firestore.rules into Rules.
2. Project settings > Service accounts > Generate new private key. Save as backend/serviceAccount.json. NEVER commit it.
3. In the repo root: `make`
4. `cd backend && npm install && cp .env.example .env` and set JWT_SECRET.
5. `node --env-file=.env src/seed.js` then `node --env-file=.env src/server.js`

## Demo
    TOKEN=$(curl -s localhost:3000/api/auth/login -H 'content-type: application/json' -d '{"email":"demo@memlab.test","password":"demo12345"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
    curl -s localhost:3000/api/simulate -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' -d '{"mode":"replace","algo":"fifo","frames":3,"refs":[1,2,3,4,1,2,5,1,2,3,4,5]}'
Then show the new document in the Firestore console (`runs`).
