# Sprint 3: complete app (tag v0.3)

## Run the whole stack
1. `cp .env.example .env` and set `JWT_SECRET` (32+ random characters).
2. Put the Firebase key at `secrets/serviceAccount.json` (never commit it). No key? Use `STORE=memory`.
3. `docker compose up --build`, open http://localhost:8080, log in as `demo@memlab.test` / `demo12345`.

## Demo script (6 minutes)
1. Log in. Show the phone layout (browser dev tools, phone size): menu button, screens still usable.
2. **Page replacement**: preset "Belady's string", FIFO, 3 frames, Run. Step with Play. Press **Belady check**: 9 faults with 3 frames, 10 with 4.
3. Turn on **Predict mode**, answer two steps (hit/fault, which page is evicted).
4. Algorithm "Compare all four" on the textbook preset: FIFO 15, LRU 12, Optimal 9, Clock 14.
5. **Paging**: Run the default. Step to 530 (page fault, loaded into frame 1) and 5000 (invalid). Show TLB and page table.
6. **Allocation**: Run the sample with First fit, step to "alloc Z 400" (fails: 37.5% external fragmentation). Switch to Best fit, compare.
7. **History**: open an earlier run. **Saved traces**: load and delete one. Show the `runs` collection in the Firebase console.
8. Show GitHub Actions: core, backend, frontend and docker jobs green on the last PR.

## Screens and states
| Screen | Loading | Empty | Error |
|---|---|---|---|
| Login | button shows "Please wait…" | n/a | wrong password / taken email message |
| Page replacement, Paging, Allocation | "Running the simulation…" | "No simulation yet" | form errors before sending, server errors in a red box |
| History, Saved traces | "Loading your runs/traces…" | "No runs yet" / "No saved traces" | red box with Try again |
