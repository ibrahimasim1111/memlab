#define _GNU_SOURCE
#include "memlab.h"
#include <ctype.h>
#include <errno.h>
#include <stdlib.h>
#include <string.h>

int ctx_next_line(Ctx *c, char *buf, size_t n)
{
    for (;;) {
        if (fgets(buf, (int)n, c->in) == NULL) {
            if (ferror(c->in)) {
                perror("read input");
                return -1;
            }
            return 0;
        }
        c->lineno++;
        size_t len = strlen(buf);
        if (len > 0 && buf[len - 1] != '\n' && !feof(c->in)) {
            ERR(c, "line too long (max %d characters)", MAXLINE - 1);
            return -1;
        }
        char *hash = strchr(buf, '#');
        if (hash)
            *hash = '\0';
        /* trim */
        char *s = buf;
        while (*s && isspace((unsigned char)*s))
            s++;
        char *e = s + strlen(s);
        while (e > s && isspace((unsigned char)e[-1]))
            e--;
        *e = '\0';
        if (*s == '\0')
            continue;
        if (s != buf)
            memmove(buf, s, (size_t)(e - s) + 1);
        return 1;
    }
}

int split_tokens(char *line, char **tok, int max)
{
    int n = 0;
    char *save = NULL;
    for (char *t = strtok_r(line, " \t\r\n", &save); t && n < max;
         t = strtok_r(NULL, " \t\r\n", &save))
        tok[n++] = t;
    return n;
}

int parse_long(const char *s, long lo, long hi, long *out)
{
    char *end = NULL;
    if (s == NULL || *s == '\0')
        return -1;
    errno = 0;
    long v = strtol(s, &end, 10);
    if (errno != 0 || *end != '\0' || v < lo || v > hi)
        return -1;
    *out = v;
    return 0;
}
