#define _GNU_SOURCE
#include "memlab.h"
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/mman.h>

/* The arena is one list of segments, in address order. A segment is either a
 * hole (is_free) or an allocated block. Adjacent holes are merged on free. */
typedef struct Seg {
    long start, size;
    int is_free;
    char id[32];
    struct Seg *next;
} Seg;

enum { FIRST, BEST, WORST, NEXT };
static const char *ALGO_NAME[] = {"first fit", "best fit", "worst fit", "next fit"};

static Seg *seg_new(long start, long size, int is_free, const char *id)
{
    Seg *s = calloc(1, sizeof *s);
    if (!s) {
        perror("calloc");
        return NULL;
    }
    s->start = start;
    s->size = size;
    s->is_free = is_free;
    if (id)
        snprintf(s->id, sizeof s->id, "%s", id);
    return s;
}

static void list_free(Seg *h)
{
    while (h) {
        Seg *n = h->next;
        free(h);
        h = n;
    }
}

static Seg *find_hole(Seg *head, int algo, long n, long next_off)
{
    Seg *pick = NULL;
    switch (algo) {
    case FIRST:
        for (Seg *s = head; s; s = s->next)
            if (s->is_free && s->size >= n)
                return s;
        return NULL;
    case BEST:
        for (Seg *s = head; s; s = s->next)
            if (s->is_free && s->size >= n && (!pick || s->size < pick->size))
                pick = s;
        return pick;
    case WORST:
        for (Seg *s = head; s; s = s->next)
            if (s->is_free && s->size >= n && (!pick || s->size > pick->size))
                pick = s;
        return pick;
    default: /* NEXT: resume where the last allocation ended, wrap around once */
        for (Seg *s = head; s; s = s->next)
            if (s->is_free && s->size >= n && s->start + s->size > next_off)
                return s;
        for (Seg *s = head; s; s = s->next)
            if (s->is_free && s->size >= n && s->start + s->size <= next_off)
                return s;
        return NULL;
    }
}

static void print_map(FILE *o, Seg *head)
{
    fputs("  map:", o);
    for (Seg *s = head; s; s = s->next) {
        if (s->is_free)
            fprintf(o, " [free %ld-%ld]", s->start, s->start + s->size - 1);
        else
            fprintf(o, " [%s %ld-%ld]", s->id, s->start, s->start + s->size - 1);
    }
    fputc('\n', o);
}

static void coalesce(Seg *head)
{
    Seg *s = head;
    while (s && s->next) {
        if (s->is_free && s->next->is_free) {
            Seg *d = s->next;
            s->size += d->size;
            s->next = d->next;
            free(d);
        } else {
            s = s->next;
        }
    }
}

int contig_run(Ctx *c)
{
    char line[MAXLINE];
    char *tok[8];
    long arena = 0;
    int algo = -1;
    Seg *head = NULL;
    unsigned char *mem = NULL;
    long next_off = 0, ok_allocs = 0, failed = 0, frees = 0;
    int rc = 0, r;

    while ((r = ctx_next_line(c, line, sizeof line)) > 0) {
        int n = split_tokens(line, tok, 8);
        if (!strcasecmp(tok[0], "ARENA")) {
            if (n != 2 || parse_long(tok[1], 1, 64L * 1024 * 1024, &arena) || mem) {
                ERR(c, "ARENA needs one size between 1 and 67108864, given once");
                rc = 2;
                goto done;
            }
            /* The simulated memory is a real anonymous mapping. */
            void *p = mmap(NULL, (size_t)arena, PROT_READ | PROT_WRITE,
                           MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
            if (p == MAP_FAILED) {
                perror("mmap");
                rc = 1;
                goto done;
            }
            mem = p;
            head = seg_new(0, arena, 1, NULL);
            if (!head) {
                rc = 1;
                goto done;
            }
            fprintf(c->out, "ARENA %ld bytes mapped with mmap\n", arena);
        } else if (!strcasecmp(tok[0], "ALGO")) {
            if (n != 2) {
                ERR(c, "ALGO needs first, best, worst or next");
                rc = 2;
                goto done;
            }
            if (!strcasecmp(tok[1], "first")) algo = FIRST;
            else if (!strcasecmp(tok[1], "best")) algo = BEST;
            else if (!strcasecmp(tok[1], "worst")) algo = WORST;
            else if (!strcasecmp(tok[1], "next")) algo = NEXT;
            else {
                ERR(c, "unknown algorithm '%s'", tok[1]);
                rc = 2;
                goto done;
            }
            fprintf(c->out, "ALGO %s\n", ALGO_NAME[algo]);
        } else if (!strcasecmp(tok[0], "ALLOC")) {
            long size;
            if (!mem || algo < 0) {
                ERR(c, "ARENA and ALGO must come before ALLOC");
                rc = 2;
                goto done;
            }
            if (n != 3 || strlen(tok[1]) >= sizeof(((Seg *)0)->id) ||
                parse_long(tok[2], 1, 1L << 30, &size)) {
                ERR(c, "usage: ALLOC <id> <size>");
                rc = 2;
                goto done;
            }
            int dup = 0;
            for (Seg *s = head; s; s = s->next)
                if (!s->is_free && !strcmp(s->id, tok[1]))
                    dup = 1;
            if (dup) {
                fprintf(c->out, "ALLOC %s %ld -> REJECTED (id already allocated)\n", tok[1], size);
                failed++;
                continue;
            }
            Seg *h = find_hole(head, algo, size, next_off);
            if (!h) {
                fprintf(c->out, "ALLOC %s %ld -> FAILED (no hole large enough)\n", tok[1], size);
                failed++;
                print_map(c->out, head);
                continue;
            }
            long start = h->start;
            if (h->size > size) {
                Seg *rest = seg_new(start + size, h->size - size, 1, NULL);
                if (!rest) {
                    rc = 1;
                    goto done;
                }
                rest->next = h->next;
                h->next = rest;
                h->size = size;
            }
            h->is_free = 0;
            snprintf(h->id, sizeof h->id, "%s", tok[1]);
            memset(mem + start, (unsigned char)tok[1][0], (size_t)size);
            next_off = start + size;
            ok_allocs++;
            fprintf(c->out, "ALLOC %s %ld -> OK at %ld\n", tok[1], size, start);
            print_map(c->out, head);
        } else if (!strcasecmp(tok[0], "FREE")) {
            if (!mem || n != 2) {
                ERR(c, "usage: FREE <id> (after ARENA)");
                rc = 2;
                goto done;
            }
            Seg *f = NULL;
            for (Seg *s = head; s; s = s->next)
                if (!s->is_free && !strcmp(s->id, tok[1]))
                    f = s;
            if (!f) {
                fprintf(c->out, "FREE %s -> REJECTED (not allocated)\n", tok[1]);
                failed++;
                continue;
            }
            memset(mem + f->start, 0, (size_t)f->size);
            f->is_free = 1;
            f->id[0] = '\0';
            coalesce(head);
            frees++;
            fprintf(c->out, "FREE %s -> OK\n", tok[1]);
            print_map(c->out, head);
        } else {
            ERR(c, "unknown command '%s'", tok[0]);
            rc = 2;
            goto done;
        }
    }
    if (r < 0) {
        rc = 2;
        goto done;
    }
    if (!mem || algo < 0) {
        fprintf(stderr, "ERROR: input needs ARENA and ALGO\n");
        rc = 2;
        goto done;
    }
    {
        long holes = 0, largest = 0, total_free = 0, used = 0;
        for (Seg *s = head; s; s = s->next) {
            if (s->is_free) {
                holes++;
                total_free += s->size;
                if (s->size > largest)
                    largest = s->size;
            } else {
                used += s->size;
            }
        }
        double frag = total_free > 0 ? (1.0 - (double)largest / (double)total_free) * 100.0 : 0.0;
        fprintf(c->out, "STATS algorithm=%s\n", ALGO_NAME[algo]);
        fprintf(c->out, "  allocations ok=%ld failed/rejected=%ld frees=%ld\n", ok_allocs, failed, frees);
        fprintf(c->out, "  used=%ld free=%ld\n", used, total_free);
        fprintf(c->out, "  holes=%ld largest_hole=%ld\n", holes, largest);
        fprintf(c->out, "  external_fragmentation=%.1f%%\n", frag);
    }
done:
    list_free(head);
    if (mem && munmap(mem, (size_t)arena) != 0) {
        perror("munmap");
        if (rc == 0)
            rc = 1;
    }
    return rc;
}
