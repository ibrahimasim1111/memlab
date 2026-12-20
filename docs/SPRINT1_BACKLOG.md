# Sprint 1 stories (paste each into a GitHub issue; milestone "Sprint 1")
Estimates use 1/2/3/5/8. Owners follow the proposal.

| # | Story | Acceptance criteria | Est | Owner |
|---|---|---|---|---|
| 1 | As a student, I want First/Best/Worst/Next Fit allocation so I can compare how each places a block | - [ ] ALLOC picks the hole per algorithm - [ ] FREE merges adjacent holes - [ ] failed ALLOC reports FAILED, no crash | 5 | Noman |
| 2 | As a student, I want fragmentation statistics so I can see external fragmentation | - [ ] hole count, largest hole, free bytes - [ ] fragmentation % = 1 - largest/free - [ ] 0% when no free memory | 2 | Noman |
| 3 | As a developer, I want the arena mapped with mmap so the simulation uses real memory | - [ ] mmap/munmap return values checked - [ ] strace shows both calls | 2 | Noman |
| 4 | As a student, I want logical to physical translation so I can check my exam answers | - [ ] page = addr/size, offset = addr%size - [ ] invalid address reported - [ ] hand-worked case in tests | 3 | Ibrahim |
| 5 | As a student, I want a page table with valid bits so I see faults | - [ ] MAP and demand load into first free frame - [ ] fault counter correct - [ ] duplicate MAP rejected | 3 | Ibrahim |
| 6 | As a student, I want an LRU TLB so I can see hits and misses | - [ ] TLB size configurable (0..64) - [ ] LRU eviction - [ ] hit ratio printed | 3 | Ibrahim |
| 7 | As a student, I want FIFO and LRU replacement so I can trace frames per reference | - [ ] frame state printed per step - [ ] textbook string gives 15 and 12 faults | 3 | Furqan |
| 8 | As a student, I want Optimal and Clock replacement | - [ ] Optimal gives 9 faults on the textbook string - [ ] Clock uses a reference bit and a hand | 5 | Furqan |
| 9 | As a student, I want to see Belady's anomaly | - [ ] FIFO 3 frames = 9, 4 frames = 10 - [ ] covered by an automated test | 2 | Furqan |
| 10 | As a developer, I want make and CI so nobody builds by hand | - [ ] make builds with -Wall -Wextra -Werror - [ ] Actions runs make, test, valgrind on every PR | 3 | Furqan |
| 11 | As the backend (Sprint 2), I want to run the core as a child process with a timeout | - [ ] fork/dup2/execve - [ ] alarm timeout kills runaway child - [ ] child always reaped, no zombies | 5 | Attiqa |
| 12 | As a user, I want bad input rejected cleanly | - [ ] empty input, unknown commands, out-of-range numbers exit 2 with a message - [ ] 15 bad-input tests - [ ] valgrind clean | 3 | Attiqa |
| 13 | As a team, we want docs a new member can follow | - [ ] README, input format, demo script - [ ] sprint-1 retro file | 2 | Attiqa |
