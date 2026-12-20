# Proposal - MemLab (Team __, Section V10)
Project: P4 MemLab, a memory management visualiser (catalogue)

Members:
- Muhammad Noman Ismail (F2024266490, @M-Noman-Ismail)
- Muhammad Ibrahim Asim (F2024266475, @ibrahimasim1111)
- Muhammad Furqan Shahid (F2024266458, @mfurqanshahid62)
- Attiqa Riaz (F2024266115, @f2024266115-atii)

## Problem and users
Fifth-semester Software Engineering students at UMT learn first-fit, paging and page replacement from static textbook diagrams, and lose marks in exams because they cannot trace what memory looks like after each step. Target users: OS students preparing for quizzes and exams, and the lab instructor, who needs live examples in class. MemLab lets them enter or upload a workload and step through every allocation, address translation and page fault.

## What makes ours different
(To be compared with the other P4 team in our section, if any.) Built for exam practice: a step-by-step stepper with a "predict the next frame state" mode, and saved traces shareable as a link.

## OS core (C, Linux, Makefile)
| Area | Algorithms and data structures | System calls / concepts |
|---|---|---|
| Contiguous allocation | First, Best, Worst, Next Fit over a linked list of holes; external fragmentation, largest hole, hole count | mmap/munmap for the arena |
| Paging | Page table (valid bit, frame), small LRU TLB; hit, miss, fault counters | address arithmetic on page size and offset |
| Page replacement | FIFO, LRU, Optimal, Clock on reference strings | read/write on stdin/stdout, sigaction + alarm, getrusage |

Backend to core: child process. The backend starts the binary with fork/execve, sends one request on stdin and reads the result from stdout. Each simulation starts and finishes and keeps no state, so a daemon adds complexity with no benefit. A timeout kills runaway jobs and the child is always reaped with waitpid. Every system call's return value is checked.

Proof at final demo: Belady's anomaly with FIFO on 1,2,3,4,1,2,5,1,2,3,4,5: 9 faults with 3 frames, 10 faults with 4 frames.

## Architecture
Frontend (React, Vite) -> Backend (Node.js, Express, REST, JWT) -> Database (PostgreSQL) and OS core (memlab-core in C, via fork/execve). Deployment: docker compose up, public URL. Tooling: GitHub, board, PRs, Actions running make on every PR.

## Stack and hosting
| Layer | Choice | Reason |
|---|---|---|
| Frontend | React (Vite) | component per view, easy step animation |
| Backend | Node.js + Express | simple to spawn child processes and validate JSON |
| Database | PostgreSQL | relational tables fit users, traces and runs |
| Deployment | Docker Compose | one-command start, same setup on every laptop |
| Hosting | Free container host (to be confirmed) | needs no root, ptrace or namespaces; fallback is a Linux VM |

## Risks
- Wrong simulation results (Optimal or Clock edge cases): check against hand-worked textbook examples kept as automated tests.
- JSON handling in C is slow to write: use a fixed line-based input format; the backend converts to and from JSON.

## Sprint 1 plan
Milestone "Sprint 1": https://github.com/__________
