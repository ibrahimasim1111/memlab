# Put MemLab online (Render, free plan)

The root `Dockerfile` builds one container: C core + API + React app. Render builds it from GitHub and gives a public URL.

## Short way (render.yaml fills in the settings)
1. Open https://render.com/deploy?repo=https://github.com/ibrahimasim1111/memlab and log in or create a free account.
2. Render shows one empty box, `FIREBASE_KEY`. Open `serviceAccount.json` in Notepad, select all, copy, paste.
3. Click **Apply** and wait for "Live".

## Long way (by hand)
1. Open https://render.com and create a free account.
2. Click **New > Web Service**. Choose **Public Git Repository** and paste `https://github.com/ibrahimasim1111/memlab`.
3. Fill in: Name `memlab` (this becomes part of the URL), Branch `main`, Language **Docker**, Region **Singapore**, plan **Free**.
4. Add two environment variables:

| Key | Value |
|---|---|
| `JWT_SECRET` | any 40 random letters and numbers |
| `FIREBASE_KEY` | open `serviceAccount.json` in Notepad, select all, copy, paste |

5. Under Advanced, set Health Check Path to `/api/health`.
6. Click **Deploy web service** and wait for "Live". Open the URL at the top of the page.
7. Log in with `demo@memlab.test` / `demo12345`.

## Good to know
- `frontend/src/firebase.js` holds the public Firebase web config (Google Analytics). It is not the secret key. Firebase Hosting alone cannot run MemLab, because the C core and the API need a server.
- The free plan sleeps after 15 minutes without visitors. The next visit takes about one minute. **Open the site a few minutes before the demo.**
- After a new merge on `main`: Render > your service > **Manual Deploy** > Deploy latest commit.
- The data is in Firestore, so it is still there after a restart.
- No Firebase key yet? Set `STORE=memory` instead of `FIREBASE_KEY`. The app works, but accounts and history are lost when it sleeps.

## If it does not start (Render > Logs)
| Message | Fix |
|---|---|
| `Set JWT_SECRET (at least 32 characters)` | the secret is missing or too short |
| `Firebase key not found` | `FIREBASE_KEY` is missing |
| `Unexpected token` / `is not valid JSON` | the key was not copied completely, paste the whole file again |
