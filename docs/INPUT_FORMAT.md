# Input format (line based)
One command per line. `#` starts a comment, blank lines are ignored. The first line is always `MODE <contig|paging|replace>`. Commands are case-insensitive. Exit code 0 = ok, 2 = invalid input (message on stderr), 1 = system error, 124 = time limit.

## MODE contig
```
MODE contig
ARENA <bytes>                 # 1..67108864, mapped with mmap
ALGO first|best|worst|next
ALLOC <id> <size>             # id max 31 chars
FREE <id>
```
Output: one line per command, the memory map after it, then STATS (holes, largest hole, external fragmentation = 1 - largest/total_free).

## MODE paging
```
MODE paging
PAGESIZE <bytes>   PAGES <n>   FRAMES <n>   TLB <entries, 0 = none>
MAP <page> <frame>            # optional preloaded mapping
ACCESS <logical address>
```
All four settings come first. A page fault loads the page into the first free frame; with no free frame it is reported as unresolved (use `MODE replace` for eviction). Output shows page, offset, TLB hit/miss, frame, physical address.

## MODE replace
```
MODE replace
ALGO fifo|lru|optimal|clock|all
FRAMES <1..64>
REFS <page> <page> ...        # may repeat on several lines
SWEEP                         # optional: repeat with 1, 2, ... FRAMES frames, prints only RESULT lines
```
Optimal ties go to the lowest frame number. Clock sets the reference bit to 1 on load and on hit.
