# Sprint 1 demo (6 minutes)
1. `make` then `make test` shows all passing, and the green Actions run on the PR.
2. Contiguous: `build/memlab-core < tests/cases/contig_best.in`, then `contig_first.in`. Point out where X lands and the fragmentation number.
3. Paging: `build/memlab-core < tests/cases/paging_basic.in`. Show a TLB hit, miss, page fault and an invalid address.
4. Replacement: `replace_belady.in` (9 faults) and `replace_belady4.in` (10 faults), then `replace_all.in` for the comparison.
5. OS concepts live:
   - `strace -e trace=mmap,munmap build/memlab-core < tests/cases/contig_first.in 2>&1 | grep -E "mmap|munmap" | tail`
   - `build/memlab-run build/memlab-core tests/cases/paging_basic.in` prints "started child pid", "reaped".
   - `build/memlab-run /usr/bin/yes tests/cases/paging_basic.in 1 > /dev/null` shows the timeout kill, then `ps` has no zombie.
   - `build/memlab-core --rusage < tests/cases/replace_all.in > /dev/null` shows getrusage.
6. Robustness: `printf '' | build/memlab-core; echo $?` prints an error and 2. `make valgrind` is clean.
7. Tag: `git tag v0.1 && git push origin v0.1`.
