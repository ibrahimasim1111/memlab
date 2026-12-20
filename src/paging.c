#define _GNU_SOURCE
#include "memlab.h"
#include <stdlib.h>
#include <string.h>
#include <strings.h>

/* Single-level page table + small fully associative LRU TLB. */
typedef struct {
    long page, frame, stamp;
    int valid;
} TlbEntry;

typedef struct {
    long page_size, pages, frames, tlb_size;
    int *pt_valid;
    long *pt_frame;
    int *frame_used;
    TlbEntry *tlb;
    long clock_tick;
    long accesses, tlb_hits, tlb_misses, faults, invalid;
} Pager;

static void pager_free(Pager *p)
{
    free(p->pt_valid);
    free(p->pt_frame);
    free(p->frame_used);
    free(p->tlb);
}

static int pager_init(Pager *p)
{
    p->pt_valid = calloc((size_t)p->pages, sizeof(int));
    p->pt_frame = calloc((size_t)p->pages, sizeof(long));
    p->frame_used = calloc((size_t)p->frames, sizeof(int));
    p->tlb = calloc((size_t)(p->tlb_size > 0 ? p->tlb_size : 1), sizeof(TlbEntry));
    if (!p->pt_valid || !p->pt_frame || !p->frame_used || !p->tlb) {
        perror("calloc");
        return -1;
    }
    return 0;
}

static int tlb_lookup(Pager *p, long page, long *frame)
{
    for (long i = 0; i < p->tlb_size; i++) {
        if (p->tlb[i].valid && p->tlb[i].page == page) {
            p->tlb[i].stamp = ++p->clock_tick;
            *frame = p->tlb[i].frame;
            return 1;
        }
    }
    return 0;
}

static void tlb_insert(Pager *p, long page, long frame)
{
    if (p->tlb_size == 0)
        return;
    long victim = 0;
    for (long i = 0; i < p->tlb_size; i++) {
        if (!p->tlb[i].valid) {
            victim = i;
            break;
        }
        if (p->tlb[i].stamp < p->tlb[victim].stamp)
            victim = i;
    }
    p->tlb[victim].valid = 1;
    p->tlb[victim].page = page;
    p->tlb[victim].frame = frame;
    p->tlb[victim].stamp = ++p->clock_tick;
}

int paging_run(Ctx *c)
{
    char line[MAXLINE];
    char *tok[8];
    Pager p;
    memset(&p, 0, sizeof p);
    p.page_size = p.pages = p.frames = 0;
    p.tlb_size = -1;
    int ready = 0, rc = 0, r;

    while ((r = ctx_next_line(c, line, sizeof line)) > 0) {
        int n = split_tokens(line, tok, 8);
        const char *cmd = tok[0];
        if (!strcasecmp(cmd, "PAGESIZE") || !strcasecmp(cmd, "PAGES") ||
            !strcasecmp(cmd, "FRAMES") || !strcasecmp(cmd, "TLB")) {
            long v, lo = 1, hi = 65536;
            if (ready) {
                ERR(c, "%s must come before MAP/ACCESS", cmd);
                rc = 2;
                goto done;
            }
            if (!strcasecmp(cmd, "PAGESIZE")) hi = 1L << 20;
            if (!strcasecmp(cmd, "TLB")) { lo = 0; hi = 64; }
            if (n != 2 || parse_long(tok[1], lo, hi, &v)) {
                ERR(c, "%s needs one number between %ld and %ld", cmd, lo, hi);
                rc = 2;
                goto done;
            }
            if (!strcasecmp(cmd, "PAGESIZE")) p.page_size = v;
            else if (!strcasecmp(cmd, "PAGES")) p.pages = v;
            else if (!strcasecmp(cmd, "FRAMES")) p.frames = v;
            else p.tlb_size = v;
            continue;
        }
        if (!ready) {
            if (!p.page_size || !p.pages || !p.frames || p.tlb_size < 0) {
                ERR(c, "set PAGESIZE, PAGES, FRAMES and TLB before MAP/ACCESS");
                rc = 2;
                goto done;
            }
            if (pager_init(&p) != 0) {
                rc = 1;
                goto done;
            }
            ready = 1;
            fprintf(c->out, "CONFIG page_size=%ld pages=%ld frames=%ld tlb=%ld\n",
                    p.page_size, p.pages, p.frames, p.tlb_size);
        }
        if (!strcasecmp(cmd, "MAP")) {
            long pg, fr;
            if (n != 3 || parse_long(tok[1], 0, p.pages - 1, &pg) ||
                parse_long(tok[2], 0, p.frames - 1, &fr)) {
                ERR(c, "usage: MAP <page> <frame> (within PAGES / FRAMES)");
                rc = 2;
                goto done;
            }
            if (p.pt_valid[pg] || p.frame_used[fr]) {
                fprintf(c->out, "MAP %ld -> %ld REJECTED (page or frame already in use)\n", pg, fr);
                continue;
            }
            p.pt_valid[pg] = 1;
            p.pt_frame[pg] = fr;
            p.frame_used[fr] = 1;
            fprintf(c->out, "MAP page %ld -> frame %ld\n", pg, fr);
        } else if (!strcasecmp(cmd, "ACCESS")) {
            long addr;
            if (n != 2 || parse_long(tok[1], 0, 1L << 40, &addr)) {
                ERR(c, "usage: ACCESS <logical address>");
                rc = 2;
                goto done;
            }
            p.accesses++;
            if (addr >= p.pages * p.page_size) {
                p.invalid++;
                fprintf(c->out, "ACCESS %ld -> INVALID ADDRESS (outside %ld bytes)\n",
                        addr, p.pages * p.page_size);
                continue;
            }
            long pg = addr / p.page_size, off = addr % p.page_size, fr;
            if (tlb_lookup(&p, pg, &fr)) {
                p.tlb_hits++;
                fprintf(c->out, "ACCESS %ld -> page %ld offset %ld : TLB HIT -> frame %ld -> physical %ld\n",
                        addr, pg, off, fr, fr * p.page_size + off);
            } else {
                p.tlb_misses++;
                if (p.pt_valid[pg]) {
                    fr = p.pt_frame[pg];
                    tlb_insert(&p, pg, fr);
                    fprintf(c->out, "ACCESS %ld -> page %ld offset %ld : TLB MISS, page table hit -> frame %ld -> physical %ld\n",
                            addr, pg, off, fr, fr * p.page_size + off);
                } else {
                    p.faults++;
                    long free_fr = -1;
                    for (long i = 0; i < p.frames; i++)
                        if (!p.frame_used[i]) {
                            free_fr = i;
                            break;
                        }
                    if (free_fr < 0) {
                        fprintf(c->out, "ACCESS %ld -> page %ld offset %ld : TLB MISS, PAGE FAULT (no free frame; use the replace mode)\n",
                                addr, pg, off);
                    } else {
                        p.pt_valid[pg] = 1;
                        p.pt_frame[pg] = free_fr;
                        p.frame_used[free_fr] = 1;
                        tlb_insert(&p, pg, free_fr);
                        fprintf(c->out, "ACCESS %ld -> page %ld offset %ld : TLB MISS, PAGE FAULT -> loaded into frame %ld -> physical %ld\n",
                                addr, pg, off, free_fr, free_fr * p.page_size + off);
                    }
                }
            }
        } else {
            ERR(c, "unknown command '%s'", cmd);
            rc = 2;
            goto done;
        }
    }
    if (r < 0) {
        rc = 2;
        goto done;
    }
    if (!ready) {
        fprintf(stderr, "ERROR: paging input has no configuration or accesses\n");
        rc = 2;
        goto done;
    }
    {
        long lookups = p.tlb_hits + p.tlb_misses;
        fprintf(c->out, "STATS accesses=%ld invalid=%ld\n", p.accesses, p.invalid);
        fprintf(c->out, "  tlb_hits=%ld tlb_misses=%ld tlb_hit_ratio=%.1f%%\n", p.tlb_hits, p.tlb_misses,
                lookups ? 100.0 * (double)p.tlb_hits / (double)lookups : 0.0);
        fprintf(c->out, "  page_faults=%ld\n", p.faults);
    }
done:
    pager_free(&p);
    return rc;
}
