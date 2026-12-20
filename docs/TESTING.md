# Testing
`make test` compares `tests/cases/*.in` with the stored `*.out` files. These were checked by hand:
- `replace_all`: textbook string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 with 3 frames gives FIFO 15, LRU 12, Optimal 9 faults (Silberschatz).
- `replace_belady` / `replace_belady4`: FIFO 9 faults (3 frames) and 10 faults (4 frames).
- `contig_*`: the same workload for four algorithms; first fit, best fit, worst fit and next fit choose different holes for X, Y and A.
- `paging_basic`: page 0 -> frame 2 gives address 10 -> 522; the 2-entry LRU TLB evicts page 0 when page 2 loads.
`tests/bad/*.in` must all exit with code 2. `make valgrind` runs every input under valgrind with leak checking.
If you change behaviour on purpose, review the diff and regenerate: `build/memlab-core < x.in > x.out`.
