# MemLab on Firebase Hosting

Firebase Hosting can only send files, it cannot start `memlab-core`. So this version runs the same C core
**inside the browser** as WebAssembly. It uses the same screens as the full app.

| | Full app (Docker, Render) | Firebase Hosting |
|---|---|---|
| C core | child process on the server | WebAssembly in the browser |
| Login | email and password | none |
| History, saved traces | Firestore | this browser only |

## Publish again
```bash
cd frontend && npm ci && npm run build:hosting   # writes hosting/dist
cd .. && npx firebase-tools login && npx firebase-tools deploy --only hosting
```
Changed the C code? Run `hosting/build_core.sh` first. `frontend/src/hosting.test.js` checks that the
WebAssembly core gives exactly the same output as the files in `tests/cases`.
