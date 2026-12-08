# MemLab

A memory management visualiser for OS students: step through contiguous allocation, paging with a TLB, and page replacement.

Live: _(Sprint 3)_  Demo video: _(Sprint 3)_

## Features (Sprint 1: OS core)
- Contiguous allocation: First, Best, Worst and Next Fit with hole count, largest hole and external fragmentation
- Paging: page table, 2^n-style address split, LRU TLB, hit/miss/fault counters
- Page replacement: FIFO, LRU, Optimal, Clock, plus an `ALGO all` comparison
- `memlab-run`: starts the core with fork/execve and reaps it with waitpid, with a timeout

## How the OS core works
| Area | Algorithms / data structures | System calls |
|---|---|---|
| Contiguous | One address-ordered linked list of holes and blocks, hole merging on free | `mmap` / `munmap` for the arena |
| Paging | Page table array (valid, frame), LRU TLB, `addr / page_size`, `addr % page_size` | integer arithmetic on page and offset |
| Replacement | FIFO pointer, LRU timestamps, Optimal look-ahead, Clock hand + reference bit | `read`/`write` on stdin/stdout, `sigaction` + `alarm`, `getrusage` |
| Runner | child process with timeout | `fork`, `dup2`, `execve`, `waitpid`, `kill` |

Every system call return value is checked. Bad input exits with code 2 and a message on stderr, never a crash.

## Run it locally
```
make            # builds build/memlab-core and build/memlab-run
make test       # golden-output tests + bad-input tests + runner tests
make valgrind   # every input under valgrind (leaks fail the build)
build/memlab-core < tests/cases/replace_belady.in
build/memlab-run build/memlab-core tests/cases/paging_basic.in 5
```
Input format: see [docs/INPUT_FORMAT.md](docs/INPUT_FORMAT.md). Demo script: [docs/DEMO.md](docs/DEMO.md).

## Results
Belady's anomaly (FIFO, 1 2 3 4 1 2 5 1 2 3 4 5): 9 faults with 3 frames, 10 faults with 4 frames.

## Tech stack
C (gnu11), GNU Make, GitHub Actions. (React, Node, PostgreSQL, Docker arrive in later sprints.)

## Team
| Name | Roll No. | Built | GitHub |
|---|---|---|---|
| Muhammad Noman Ismail | F2024266490 | Contiguous allocation | [@M-Noman-Ismail](https://github.com/M-Noman-Ismail) |
| Muhammad Ibrahim Asim | F2024266475 | Paging, page table, TLB | [@ibrahimasim1111](https://github.com/ibrahimasim1111) |
| Muhammad Furqan Shahid | F2024266458 | Page replacement, Makefile, CI | [@mfurqanshahid62](https://github.com/mfurqanshahid62) |
| Attiqa Riaz | F2024266115 | Runner, bad-input handling, docs | [@f2024266115-atii](https://github.com/f2024266115-atii) |

## AI usage
An AI assistant (Claude) generated the first version of the Sprint 1 core, tests and docs. The team reviews, tests and must be able to explain every line.

## Licence
MIT, see [LICENSE](LICENSE).
