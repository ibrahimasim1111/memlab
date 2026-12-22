# MemLab

[![CI](https://github.com/ibrahimasim1111/memlab/actions/workflows/ci.yml/badge.svg)](https://github.com/ibrahimasim1111/memlab/actions/workflows/ci.yml)

A memory management visualiser for OS students: step through contiguous allocation, paging with a TLB, and page replacement.

Live: _(Sprint 4)_  Demo video: _(Sprint 4)_

![Page replacement screen](docs/screenshots/main.png)

| Paging + TLB | Contiguous allocation | Phone |
|---|---|---|
| ![Paging](docs/screenshots/paging.png) | ![Allocation](docs/screenshots/allocation.png) | ![Phone](docs/screenshots/phone.png) |

## Features
**Sprint 1: OS core**
- Contiguous allocation: First, Best, Worst and Next Fit with hole count, largest hole and external fragmentation
- Paging: page table, 2^n-style address split, LRU TLB, hit/miss/fault counters
- Page replacement: FIFO, LRU, Optimal, Clock, plus an `ALGO all` comparison
- `memlab-run`: starts the core with fork/execve and reaps it with waitpid, with a timeout

**Sprint 2: Backend and database**
- REST API (Node.js + Express) that runs the C core for every request and returns the steps as JSON
- Register and login with hashed passwords (scrypt) and JWT tokens
- Input validation on every field, consistent JSON errors, correct status codes (400, 401, 404, 409, 504)
- Saved traces and run history per user in Firebase Firestore, with schema, rules and seed data in the repo
- OpenAPI documentation in `docs/openapi.json`
- CI builds the core and runs the backend tests on every pull request

**Sprint 3: Complete app**
- React (Vite) frontend with login/register and five screens: Page replacement, Paging + TLB, Allocation, History, Saved traces
- Step-by-step player (first, back, play, next, last, slider) on every simulator screen
- Page replacement: frame table per reference, hit/fault counters, compare all four algorithms, one-click Belady check, and a **predict mode** that asks the student hit or fault (and which page is evicted) before each step
- Paging: address split (page + offset), TLB hit/miss, page table, physical frames after each access
- Allocation: animated memory map with holes, external fragmentation per step
- Loading, empty and error states on every screen; works on a phone screen
- `docker compose up --build` starts the whole stack; CI runs core, backend, frontend tests and a Docker smoke test on every PR

## Architecture
```
Frontend (React + Vite, served by nginx in Docker; /api is forwarded to the backend)
      |  HTTPS / JSON
Backend  (Node.js + Express: auth, validation, REST)
      |  fork/execve, text over stdin/stdout        |  Firebase Admin SDK
OS core  (C: build/memlab-core)                 Database (Firestore: users, traces, runs)
```
The backend turns the JSON request into the core's line input, starts `memlab-core` as a child process, kills it after 5 seconds, and parses the output into JSON steps. A bad request returns 400, a timeout 504, and the server keeps running if the core fails.

## How the OS core works
| Area | Algorithms / data structures | System calls |
|---|---|---|
| Contiguous | One address-ordered linked list of holes and blocks, hole merging on free | `mmap` / `munmap` for the arena |
| Paging | Page table array (valid, frame), LRU TLB, `addr / page_size`, `addr % page_size` | integer arithmetic on page and offset |
| Replacement | FIFO pointer, LRU timestamps, Optimal look-ahead, Clock hand + reference bit | `read`/`write` on stdin/stdout, `sigaction` + `alarm`, `getrusage` |
| Runner | child process with timeout | `fork`, `dup2`, `execve`, `waitpid`, `kill` |

Every system call return value is checked. Bad input exits with code 2 and a message on stderr, never a crash.

## API
All routes except register and login need the header `Authorization: Bearer <token>`. Full details: [docs/openapi.json](docs/openapi.json).

| Method and route | Purpose |
|---|---|
| `POST /api/auth/register` | Create an account, returns a token |
| `POST /api/auth/login` | Log in, returns a token |
| `POST /api/simulate` | Run contig, paging or replace on the core and save the run |
| `GET /api/runs`, `GET /api/runs/:id` | Your saved runs |
| `POST /api/traces`, `GET /api/traces`, `GET /api/traces/:id`, `DELETE /api/traces/:id` | Save, list, read and delete workloads |

Errors always look like `{"error":{"code":"VALIDATION","message":"..."}}`.

## Database
Firebase Firestore with three related collections: `users` (email, password hash), `traces` (userId, name, request) and `runs` (userId, request, result). See [db/schema.md](db/schema.md). The security rules in [db/firestore.rules](db/firestore.rules) block direct access, only the backend can read and write. Demo data: `npm run seed`.

## Important code
Short excerpts of the key parts (shortened; the full files are in the repo).

**1. Runner: fork, execve, timeout, waitpid** (`tools/memlab_run.c`)
```c
pid_t pid = fork();
if (pid == 0) {                              /* child */
    dup2(fd, STDIN_FILENO);                  /* input file becomes stdin */
    char *args[] = {argv[1], NULL};
    char *envp[] = {NULL};
    execve(argv[1], args, envp);             /* become memlab-core */
    _exit(127);
}
alarm(timeout);                              /* parent: start the time limit */
do { w = waitpid(pid, &status, 0); } while (w < 0 && errno == EINTR && !timed_out);
if (w < 0 && timed_out) {                    /* too slow: kill and reap */
    kill(pid, SIGKILL);
    w = waitpid(pid, &status, 0);            /* no zombie left behind */
}
```

**2. Paging: address translation** (`src/paging.c`)
```c
if (addr >= p.pages * p.page_size) { /* INVALID ADDRESS */ }
long pg  = addr / p.page_size;               /* page number */
long off = addr % p.page_size;               /* offset inside the page */
/* TLB hit -> frame; else page table; else page fault, load a frame */
physical = fr * p.page_size + off;
```

**3. Backend: run the core safely** (`backend/src/core.js`)
```js
function runCore(input, { bin = BIN, timeoutMs = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, [], { timeout: timeoutMs, killSignal: 'SIGKILL' });
    let out = '', err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('close', (code, signal) => {
      if (code === 0) resolve(parse(out));                              // steps as JSON
      else if (code === 2) reject(bad(err.trim()));                     // 400: bad input
      else if (signal) reject(new ApiError(504, 'CORE_TIMEOUT', '...')); // killed: too slow
      else reject(new ApiError(500, 'CORE_FAILED', '...'));
    });
    child.stdin.end(input);                                             // send the request
  });
}
```

**4. Backend: input validation** (`backend/src/core.js`)
```js
// Strict pattern: a newline in an id cannot inject extra commands into the core.
function id(v) {
  if (typeof v !== 'string' || !/^[A-Za-z0-9_]{1,31}$/.test(v)) throw bad('id must be 1-31 letters, digits or _');
  return v;
}
out.push(`FRAMES ${int(b.frames, 'frames', 1, 64)}`);   // every number has a min and max
```

**5. Login: password hash and JWT** (`backend/src/auth.js`)
```js
const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) =>
  `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}`;

function sign(sub, secret, seconds = 86400) {            // token valid for 24 h
  const data = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, exp: Math.floor(Date.now() / 1000) + seconds })}`;
  return `${data}.${hmac(data, secret)}`;                // signed with JWT_SECRET
}
```

**6. API: protected simulate route** (`backend/src/app.js`)
```js
app.use('/api', (req, res, next) => {                    // every /api route below needs a valid token
  req.userId = auth.verify((req.headers.authorization || '').replace(/^Bearer /, ''), secret).sub;
  next();
});

app.post('/api/simulate', wrap(async (req, res) => {
  const result = await runCore(toInput(req.body));       // validate, run the core
  const runId = await store.add('runs', { userId: req.userId, request: req.body,
                                          result: JSON.stringify(result), createdAt: new Date().toISOString() });
  res.status(201).json({ runId, result });
}));
```

**7. Database: Firestore** (`backend/src/store.js`)
```js
async createUser(email, data) {
  try { await db.collection('users').doc(email).create(data); return true; }
  catch (e) { if (e.code === 6) return false; throw e; }  // 6 = already exists -> 409
},
async list(col, userId) {                                // a user only sees their own rows
  return (await db.collection(col).where('userId', '==', userId).limit(100).get()).docs.map(row);
},
```

**8. Example request and response**
```
POST /api/simulate
{ "mode": "replace", "algo": "fifo", "frames": 3, "refs": [1,2,3,4,1,2,5,1,2,3,4,5] }

201 Created
{ "runId": "...",
  "result": { "steps":   [ { "algo": "FIFO", "ref": 1, "frames": [1,null,null], "hit": false, "evicted": null }, ... ],
              "results": [ { "algo": "FIFO", "faults": 9, "hits": 3 } ] } }
```

## Run it locally
**Everything with Docker (one command)**
```
git clone https://github.com/ibrahimasim1111/memlab && cd memlab
cp .env.example .env              # set JWT_SECRET; put the Firebase key in secrets/serviceAccount.json
docker compose up --build         # open http://localhost:8080, log in demo@memlab.test / demo12345
STORE=memory docker compose up --build   # quick demo without Firebase (data is lost on stop)
```
**Frontend without Docker**: start the backend (below), then `cd frontend && npm install && npm run dev` and open http://localhost:5173. Tests: `npm test`.

**OS core**
```
make            # builds build/memlab-core and build/memlab-run
make test       # golden-output tests + bad-input tests + runner tests
make valgrind   # every input under valgrind (leaks fail the build)
build/memlab-core < tests/cases/replace_belady.in
build/memlab-run build/memlab-core tests/cases/paging_basic.in 5
```
Input format: see [docs/INPUT_FORMAT.md](docs/INPUT_FORMAT.md). Demo script: [docs/DEMO.md](docs/DEMO.md).

**Backend** (needs Node 20.6 or newer and a Firebase service account key)
```
make
cd backend
npm install
cp .env.example .env          # set JWT_SECRET, put the key in secrets/serviceAccount.json
npm test                      # core, JWT and password tests
npm run test:api              # API test
node --env-file=.env src/seed.js
node --env-file=.env src/server.js
```
Demo: log in as `demo@memlab.test` / `demo12345`, then send a request to `/api/simulate`. Full steps in [docs/SPRINT2.md](docs/SPRINT2.md). Never commit `serviceAccount.json` or `.env`.

## Results
Belady's anomaly (FIFO, 1 2 3 4 1 2 5 1 2 3 4 5): 9 faults with 3 frames, 10 faults with 4 frames. The same numbers come back through the API (`POST /api/simulate`).

## Tech stack
C (gnu11), GNU Make, Node.js + Express, Firebase Firestore, JWT, React 18 + Vite + React Router, Vitest, nginx, Docker Compose, GitHub Actions. Starter: Vite React template.

## Team
| Name | Roll No. | Built | GitHub |
|---|---|---|---|
| Muhammad Noman Ismail | F2024266490 | Contiguous allocation; core runner and API routes; Allocation, History and Saved traces screens | [@M-Noman-Ismail](https://github.com/M-Noman-Ismail) |
| Muhammad Ibrahim Asim | F2024266475 | Paging, page table, TLB; Firestore database, seed and rules; Paging screen and Docker Compose | [@ibrahimasim1111](https://github.com/ibrahimasim1111) |
| Muhammad Furqan Shahid | F2024266458 | Page replacement, Makefile, CI; login and JWT; Page replacement screen with predict mode, CI for Sprint 3 | [@mfurqanshahid62](https://github.com/mfurqanshahid62) |
| Attiqa Riaz | F2024266115 | Runner, bad-input handling, docs; API tests and documentation; frontend base, login screen, tests | [@f2024266115-atii](https://github.com/f2024266115-atii) |

## AI usage
An AI assistant (Claude) generated the first version of the Sprint 1 core, tests and docs, helped write the Sprint 2 backend, tests, API documentation and setup guides, and the first version of the Sprint 3 frontend, Docker files and CI. The team reviews, tests and must be able to explain every line.

## Licence
MIT, see [LICENSE](LICENSE).
