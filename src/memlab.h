#ifndef MEMLAB_H
#define MEMLAB_H

#include <stdio.h>
#include <stddef.h>

#define MAXLINE 4096

/* Shared parsing context: one input stream, one output stream. */
typedef struct {
    FILE *in;
    FILE *out;
    int lineno;
} Ctx;

#define ERR(c, ...)                                         \
    do {                                                    \
        fprintf(stderr, "ERROR line %d: ", (c)->lineno);    \
        fprintf(stderr, __VA_ARGS__);                       \
        fputc('\n', stderr);                                \
    } while (0)

/* Returns 1 = got a line (comments/blank skipped, trimmed), 0 = EOF, -1 = error. */
int ctx_next_line(Ctx *c, char *buf, size_t n);
/* Splits a line in place on whitespace. Returns number of tokens (max tokens kept). */
int split_tokens(char *line, char **tok, int max);
/* Strict integer parse in [lo, hi]. Returns 0 on success, -1 on failure. */
int parse_long(const char *s, long lo, long hi, long *out);

/* Each runner returns 0 on success, 2 on invalid input, 1 on system error. */
int contig_run(Ctx *c);
int paging_run(Ctx *c);
int replace_run(Ctx *c);

#endif
