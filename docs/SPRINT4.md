# Sprint 4: live and defended (tag v1.0)

## What is new
| Part | Files |
|---|---|
| Belady graph: the C core repeats a string with 1 to N frames (`SWEEP`) | `src/replace.c`, `backend/src/core.js`, `frontend/src/components/BeladyGraph.jsx` |
| Share a saved trace as a link | `frontend/src/lib/share.js`, `frontend/src/pages/Traces.jsx` |
| Public site in one container | `Dockerfile`, `backend/src/app.js`, `docs/DEPLOY.md` |
| Live check: logs in and measures on the public site | `tools/check-live.mjs`, `.github/workflows/live-check.yml` |

## Final demo (8 minutes, everyone speaks)
Open the live site 5 minutes before, because the free host sleeps.

| Time | Who | Say and show |
|---|---|---|
| 0:00 | Attiqa | The problem: students lose marks because books show page replacement as one still picture. MemLab shows every step. Open the live URL and log in. |
| 1:00 | Furqan | Page replacement: press Run, then Play. Turn on Predict mode and guess two steps. |
| 2:30 | Furqan | **Proof:** press "Belady check (graph)". 9 faults with 3 frames, 10 with 4. Read out the server time under the table. |
| 4:00 | Noman | Allocation: First fit and Best fit on the sample. Then Saved traces > Share link, and open the link in a private window. |
| 5:15 | Ibrahim | Paging: a TLB hit, a page fault and an invalid address. |
| 6:00 | Ibrahim | Under the hood: browser > API > `memlab-core` child process > Firestore. Show `spawn` in `backend/src/core.js`, then `make test`. |
| 7:15 | Attiqa | Actions > Live check: the measured table from the deployed server. README and green CI. |

If the host is down: `docker compose up --build` on a laptop and show a recording of the live site.

## Demo video (60 to 90 seconds)
1. (10 s) "Textbooks show page replacement as one picture. MemLab shows every step."
2. (40 s) Log in, run Belady's string, press Play, open the Belady graph.
3. (25 s) Show `build/memlab-core < tests/cases/replace_belady.in` in a terminal, or the C code of `simulate()`.
