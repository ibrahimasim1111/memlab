<div align="center">

<a href="https://memlab-919f0.web.app"><img src="docs/images/banner.png" alt="MemLab: see what memory does at every step" width="100%"></a>

<br><br>

[![Open the live site](https://img.shields.io/badge/Open_the_live_site-0F5C6E?style=for-the-badge&logo=firebase&logoColor=FFC53D)](https://memlab-919f0.web.app)
[![CI](https://img.shields.io/github/actions/workflow/status/ibrahimasim1111/memlab/ci.yml?branch=main&style=for-the-badge&label=tests)](https://github.com/ibrahimasim1111/memlab/actions/workflows/ci.yml)
![License](https://img.shields.io/badge/licence-MIT-536A72?style=for-the-badge)

![C](https://img.shields.io/badge/core-C%20(gnu11)-00599C?logo=c&logoColor=white)
![Node](https://img.shields.io/badge/backend-Node.js%20%2B%20Express-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/frontend-React%20%2B%20Vite-61DAFB?logo=react&logoColor=black)
![Firebase](https://img.shields.io/badge/database-Firestore-FFCA28?logo=firebase&logoColor=black)
![Docker](https://img.shields.io/badge/run-docker%20compose-2496ED?logo=docker&logoColor=white)

**A memory management visualiser for Operating Systems students.**
Step through contiguous allocation, paging with a TLB and page replacement one step at a time, powered by a real OS core written in C.

[Frontend](#-frontend) · [Backend](#-backend) · [Features](#-features) · [Run it](#-run-it-locally) · [API](#-api) · [Team](#-team)

<!-- When the video is ready, put the link in and remove the comment marks: **Demo video:** VIDEO_URL_HERE -->

</div>

> [!NOTE]
> The live site has no login: the C core runs inside your browser ([how](hosting/README.md)). The full app with login and Firestore runs with Docker. Its demo account is `demo@memlab.test` / `demo12345`.

## 🎨 Frontend

React and Vite. Every page number keeps its own colour, so you can follow it from frame to frame.

<img src="docs/images/page-replacement.png" alt="Page replacement screen with the frame table for FIFO" width="100%">

<table>
  <tr>
    <td width="50%"><img src="docs/images/paging.png" alt="Paging screen with TLB, page table and physical frames"><br><b>Paging and TLB:</b> one address at a time, from logical to physical</td>
    <td width="50%"><img src="docs/images/allocation.png" alt="Contiguous allocation screen with the memory map"><br><b>Allocation:</b> watch the holes appear, and see why 400 bytes do not fit</td>
  </tr>
  <tr>
    <td><img src="docs/images/login.png" alt="Login page with an animated FIFO run"><br><b>Login</b> (full app): plays a FIFO run</td>
    <td align="center"><img src="docs/images/phone.png" alt="Allocation screen on a phone" width="240"><br><b>On a phone</b></td>
  </tr>
</table>

## ⚡ Backend

Node.js and Express check every request, start the C program and turn its text output into JSON.

<img src="docs/images/architecture.png" alt="Frontend sends JSON to the backend, which starts the C core and saves to Firestore" width="100%">

<img src="docs/images/backend-api.png" alt="A good request, a rejected request and the C core output" width="100%">

<details>
<summary><b>Test results (click to open)</b></summary>
<br>
<img src="docs/images/backend-tests.png" alt="Output of npm test, npm run test:api and make test, all passing" width="100%">
</details>

## ✨ Features

- **Page replacement:** FIFO, LRU, Optimal and Clock, with a frame table per reference, hit and fault counters, and a comparison of all four algorithms
- **Belady graph:** one click runs all four algorithms with 1 to 7 frames and marks where FIFO gets worse (9 → 10 faults on `1 2 3 4 1 2 5 1 2 3 4 5`)
- **Share links:** send a saved workload to a classmate as a link, it opens with the form filled in
- **Predict mode:** before each step the student guesses *hit or fault* and *which page is evicted*, and is scored
- **Paging:** logical address split into page and offset, TLB hit or miss, page table and physical frames after every access
- **Contiguous allocation:** First, Best, Worst and Next Fit on an animated memory map, with holes and external fragmentation per step
- **Accounts:** register and log in (scrypt passwords, JWT), with **History** of every run and **Saved traces** to reload workloads
- Loading, empty and error states on every screen, and a responsive layout that works on a phone

## 🗺️ Sprint progress

| Sprint | Goal | Delivered | Tag |
|---|---|---|---|
| 1 | OS core runs on its own | C core with all 3 modes, `memlab-run` (fork/execve/waitpid + timeout), 29 tests, valgrind clean, CI | `v0.1` |
| 2 | One request end to end | Express REST API, auth, validation, Firestore schema/rules/seed, OpenAPI | `v0.2` |
| 3 | A product someone can use | React frontend (5 screens), Docker Compose, nginx, tests for core, API and frontend in CI | `v0.3` |
| 4 | Live and defended | Public URL (one container), Belady graph, share links, live check, final demo with measured results | `v1.0` |

## 🏗️ Architecture

```mermaid
flowchart LR
    B[Browser<br/>React + Vite] -->|HTTPS / JSON| N[nginx]
    N -->|/api| A[Backend<br/>Node.js + Express<br/>auth, validation]
    A -->|fork/execve<br/>text over stdin/stdout| C[OS core<br/>C: memlab-core]
    A -->|Admin SDK| D[(Firestore<br/>users, traces, runs)]
```

The backend turns each JSON request into the core's line input, starts `memlab-core` as a child process, kills it after 5 seconds and parses its output into JSON steps. A bad request returns 400, a timeout 504, and the server keeps running if the core fails. The browser never talks to the core directly.

## ⚙️ How the OS core works

| Area | Algorithms and data structures | System calls |
|---|---|---|
| Contiguous | Address-ordered linked list of holes and blocks, hole merging on free | `mmap` / `munmap` for the arena |
| Paging | Page table array (valid, frame), LRU TLB, `addr / page_size`, `addr % page_size` | address arithmetic on page and offset |
| Replacement | FIFO pointer, LRU timestamps, Optimal look-ahead, Clock hand + reference bit | `read`/`write` on stdin/stdout, `sigaction` + `alarm`, `getrusage` |
| Runner | Child process with a time limit, always reaped | `fork`, `dup2`, `execve`, `waitpid`, `kill` |

Every system call's return value is checked. Bad input exits with code 2 and a message on stderr, never a crash.

<details>
<summary><b>Key code excerpts</b></summary>

**Runner: fork, execve, timeout, waitpid** (`tools/memlab_run.c`)
```c
pid_t pid = fork();
if (pid == 0) {                              /* child */
    dup2(fd, STDIN_FILENO);                  /* input file becomes stdin */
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

**Paging: address translation** (`src/paging.c`)
```c
long pg  = addr / p.page_size;               /* page number */
long off = addr % p.page_size;               /* offset inside the page */
/* TLB hit -> frame; else page table; else page fault, load a free frame */
physical = fr * p.page_size + off;
```

**Backend: run the core safely** (`backend/src/core.js`)
```js
const child = spawn(bin, [], { timeout: timeoutMs, killSignal: 'SIGKILL' });
child.on('close', (code, signal) => {
  if (code === 0) resolve(parse(out));                              // steps as JSON
  else if (code === 2) reject(bad(err.trim()));                     // 400: bad input
  else if (signal) reject(new ApiError(504, 'CORE_TIMEOUT', '...')); // killed: too slow
  else reject(new ApiError(500, 'CORE_FAILED', '...'));
});
child.stdin.end(input);
```
</details>

## 🔌 API

All routes except register, login and health need `Authorization: Bearer <token>`. Full details: [docs/openapi.json](docs/openapi.json).

| Method and route | Purpose |
|---|---|
| `GET /api/health` | Health check (used by Docker) |
| `POST /api/auth/register`, `POST /api/auth/login` | Create an account or log in, returns a token |
| `POST /api/simulate` | Run contig, paging or replace on the core and save the run |
| `GET /api/runs`, `GET /api/runs/:id` | Your saved runs |
| `POST /api/traces`, `GET /api/traces`, `GET /api/traces/:id`, `DELETE /api/traces/:id` | Save, list, read and delete workloads |

Errors always look like `{"error":{"code":"VALIDATION","message":"..."}}`.

Put it online: [docs/DEPLOY.md](docs/DEPLOY.md).

## 🗄️ Database

Firebase Firestore with three related collections: `users`, `traces` (userId → users) and `runs` (userId → users). See [db/schema.md](db/schema.md). The rules in [db/firestore.rules](db/firestore.rules) block direct access, so only the backend can read and write.

## 📊 Results

<img src="docs/images/belady-graph.png" alt="Belady graph" width="600">

<!-- After the Live check has run, paste the table here and remove the comment marks:
**Measured on the live server** (Actions > Live check):

LIVE_RESULTS_HERE
-->

**Belady's anomaly** (FIFO on `1 2 3 4 1 2 5 1 2 3 4 5`): **9 faults with 3 frames, 10 faults with 4 frames**, through the core, the API and the app.

Textbook string (20 refs, 3 frames): FIFO 15 · LRU 12 · Optimal 9 · Clock 14 faults.

## 🚀 Run it locally

**Everything with Docker (one command)**
```bash
git clone https://github.com/ibrahimasim1111/memlab && cd memlab
cp .env.example .env                    # set JWT_SECRET
# put the Firebase key at secrets/serviceAccount.json (never commit it)
docker compose up --build               # open http://localhost:8080 (port busy? WEB_PORT=9090 in .env)
```
Log in with `demo@memlab.test` / `demo12345`. No Firebase key? Run `STORE=memory docker compose up --build` (data is lost on stop).

<details>
<summary><b>Without Docker (development)</b></summary>

```bash
make && make test && make valgrind      # build and test the C core
cd backend && npm install
cp .env.example .env                    # set JWT_SECRET
npm test && npm run test:api
node --env-file=.env src/server.js      # API on :3000

cd ../frontend && npm install
npm test && npm run dev                 # app on http://localhost:5173
```
Core input format: [docs/INPUT_FORMAT.md](docs/INPUT_FORMAT.md) · Demo script: [docs/DEMO.md](docs/DEMO.md)
</details>

## 🧪 Tests and CI

GitHub Actions runs on every pull request:

| Job | What it checks |
|---|---|
| `core` | `make` with `-Werror`, 29 golden-output and bad-input tests, valgrind |
| `backend` | core parser, JWT, passwords and the API routes |
| `frontend` | Vitest unit tests and a production build |
| `docker` | `docker compose up`, then logs in and runs Belady through nginx; also builds and tests the public container |

**Live check** (`.github/workflows/live-check.yml`) is started by hand. It logs in to the public site and measures the results shown above.

## 🧰 Tech stack

C (gnu11) · GNU Make · Node.js 22 · Express · Firebase Firestore · JWT · React 18 · Vite · React Router · Vitest · nginx · Docker Compose · GitHub Actions · Render (public host). Starter: the Vite React template.

## 👥 Team

| Name | Roll No. | Built | GitHub |
|---|---|---|---|
| Muhammad Noman Ismail | F2024266490 | Contiguous allocation; core runner and API routes; frontend base and login, Allocation, History and Saved traces screens; share links | [@M-Noman-Ismail](https://github.com/M-Noman-Ismail) |
| Muhammad Ibrahim Asim | F2024266475 | Paging, page table, TLB; Firestore database, seed and rules; Paging screen and Docker Compose; public deployment | [@ibrahimasim1111](https://github.com/ibrahimasim1111) |
| Muhammad Furqan Shahid | F2024266458 | Page replacement, Makefile, CI; login and JWT; Page replacement screen with predict mode; Belady sweep in the core and graph | [@mfurqanshahid62](https://github.com/mfurqanshahid62) |
| Attiqa Riaz | F2024266115 | Runner, bad-input handling, docs; API tests, live check and documentation | [@f2024266115-atii](https://github.com/f2024266115-atii) |

## 🤖 AI usage

An AI assistant (Claude) generated the first version of the Sprint 1 core, tests and docs, helped write the Sprint 2 backend, tests, API documentation and setup guides, and the first version of the Sprint 3 frontend, Docker files and CI, and the first version of the Sprint 4 features, public container, live check and docs. The team reviews, tests and must be able to explain every line.

## 📄 Licence

MIT, see [LICENSE](LICENSE).
