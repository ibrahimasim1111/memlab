#define _GNU_SOURCE
#include "memlab.h"
#include <stdlib.h>
#include <string.h>
#include <strings.h>

enum { FIFO, LRU, OPT, CLOCK, NALGO };
static const char *NAME[NALGO] = {"FIFO", "LRU", "Optimal", "Clock"};

/* show_steps = 0 prints only the RESULT line (used by SWEEP). */
static int simulate(Ctx *c, int algo, int nframes, const long *refs, size_t nrefs, int show_steps,
                    long *faults_out)
{
    long *frame = malloc((size_t)nframes * sizeof(long));
    long *last = calloc((size_t)nframes, sizeof(long));
    int *refbit = calloc((size_t)nframes, sizeof(int));
    if (!frame || !last || !refbit) {
        perror("alloc");
        free(frame);
        free(last);
        free(refbit);
        return 1;
    }
    for (int i = 0; i < nframes; i++)
        frame[i] = -1;
    int fifo_ptr = 0, hand = 0;
    long faults = 0, hits = 0;

    if (show_steps)
        fprintf(c->out, "REPLACE %s frames=%d\n", NAME[algo], nframes);
    for (size_t t = 0; t < nrefs; t++) {
        long pg = refs[t];
        int where = -1;
        for (int i = 0; i < nframes; i++)
            if (frame[i] == pg)
                where = i;
        char note[64] = "";
        if (where >= 0) {
            hits++;
            last[where] = (long)t + 1;
            refbit[where] = 1;
            snprintf(note, sizeof note, "HIT");
        } else {
            faults++;
            int slot = -1;
            for (int i = 0; i < nframes && algo != CLOCK; i++)
                if (frame[i] < 0) {
                    slot = i;
                    break;
                }
            long evicted = -1;
            if (algo == CLOCK) {
                while (frame[hand] >= 0 && refbit[hand]) {
                    refbit[hand] = 0;
                    hand = (hand + 1) % nframes;
                }
                slot = hand;
                hand = (hand + 1) % nframes;
            } else if (slot < 0) {
                if (algo == FIFO) {
                    slot = fifo_ptr;
                } else if (algo == LRU) {
                    slot = 0;
                    for (int i = 1; i < nframes; i++)
                        if (last[i] < last[slot])
                            slot = i;
                } else { /* OPT: evict the page used farthest in the future */
                    size_t best = 0;
                    for (int i = 0; i < nframes; i++) {
                        size_t next = nrefs + 1;
                        for (size_t j = t + 1; j < nrefs; j++)
                            if (refs[j] == frame[i]) {
                                next = j;
                                break;
                            }
                        if (slot < 0 || next > best) {
                            slot = i;
                            best = next;
                        }
                    }
                }
            }
            if (algo == FIFO && frame[slot] >= 0)
                fifo_ptr = (fifo_ptr + 1) % nframes;
            evicted = frame[slot];
            frame[slot] = pg;
            last[slot] = (long)t + 1;
            refbit[slot] = 1;
            if (evicted >= 0)
                snprintf(note, sizeof note, "FAULT (evict %ld)", evicted);
            else
                snprintf(note, sizeof note, "FAULT");
        }
        if (!show_steps)
            continue;
        fprintf(c->out, "  ref %ld: [", pg);
        for (int i = 0; i < nframes; i++) {
            if (frame[i] < 0)
                fputs(i ? " -" : "-", c->out);
            else
                fprintf(c->out, i ? " %ld" : "%ld", frame[i]);
        }
        fprintf(c->out, "] %s\n", note);
    }
    fprintf(c->out, "RESULT %s frames=%d refs=%zu faults=%ld hits=%ld\n", NAME[algo], nframes, nrefs,
            faults, hits);
    *faults_out = faults;
    free(frame);
    free(last);
    free(refbit);
    return 0;
}

int replace_run(Ctx *c)
{
    char line[MAXLINE];
    char *tok[MAXLINE / 2];
    long nframes = 0;
    int algo = -1; /* -1 unset, NALGO = all */
    int sweep = 0; /* 1 = repeat with 1, 2, ... FRAMES frames */
    long *refs = NULL;
    size_t nrefs = 0, cap = 0;
    int rc = 0, r;

    while ((r = ctx_next_line(c, line, sizeof line)) > 0) {
        int n = split_tokens(line, tok, MAXLINE / 2);
        if (!strcasecmp(tok[0], "FRAMES")) {
            if (n != 2 || parse_long(tok[1], 1, 64, &nframes)) {
                ERR(c, "FRAMES needs one number between 1 and 64");
                rc = 2;
                goto done;
            }
        } else if (!strcasecmp(tok[0], "ALGO")) {
            if (n != 2) {
                ERR(c, "ALGO needs fifo, lru, optimal, clock or all");
                rc = 2;
                goto done;
            }
            if (!strcasecmp(tok[1], "fifo")) algo = FIFO;
            else if (!strcasecmp(tok[1], "lru")) algo = LRU;
            else if (!strcasecmp(tok[1], "optimal")) algo = OPT;
            else if (!strcasecmp(tok[1], "clock")) algo = CLOCK;
            else if (!strcasecmp(tok[1], "all")) algo = NALGO;
            else {
                ERR(c, "unknown algorithm '%s'", tok[1]);
                rc = 2;
                goto done;
            }
        } else if (!strcasecmp(tok[0], "SWEEP")) {
            if (n != 1) {
                ERR(c, "SWEEP takes no value");
                rc = 2;
                goto done;
            }
            sweep = 1;
        } else if (!strcasecmp(tok[0], "REFS")) {
            for (int i = 1; i < n; i++) {
                long v;
                if (parse_long(tok[i], 0, 1000000, &v)) {
                    ERR(c, "bad page number '%s' in REFS", tok[i]);
                    rc = 2;
                    goto done;
                }
                if (nrefs == cap) {
                    size_t ncap = cap ? cap * 2 : 64;
                    if (ncap > 1000000) {
                        ERR(c, "too many references (max 1000000)");
                        rc = 2;
                        goto done;
                    }
                    long *tmp = realloc(refs, ncap * sizeof(long));
                    if (!tmp) {
                        perror("realloc");
                        rc = 1;
                        goto done;
                    }
                    refs = tmp;
                    cap = ncap;
                }
                refs[nrefs++] = v;
            }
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
    if (nframes == 0 || algo < 0 || nrefs == 0) {
        fprintf(stderr, "ERROR: replace input needs FRAMES, ALGO and at least one reference\n");
        rc = 2;
        goto done;
    }
    {
        long f[NALGO] = {0};
        int lo = algo == NALGO ? 0 : algo, hi = algo == NALGO ? NALGO - 1 : algo;
        for (int a = lo; a <= hi; a++) {
            /* Normal run: only FRAMES frames. Sweep: 1, 2, ... FRAMES frames. */
            for (int k = sweep ? 1 : (int)nframes; k <= nframes; k++) {
                int e = simulate(c, a, k, refs, nrefs, !sweep, &f[a]);
                if (e) {
                    rc = e;
                    goto done;
                }
            }
        }
        if (algo == NALGO && !sweep) {
            fprintf(c->out, "COMPARE frames=%ld refs=%zu\n", nframes, nrefs);
            for (int a = 0; a < NALGO; a++)
                fprintf(c->out, "  %-8s faults=%ld\n", NAME[a], f[a]);
        }
    }
done:
    free(refs);
    return rc;
}
