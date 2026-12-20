#define _GNU_SOURCE
#include "memlab.h"
#include <errno.h>
#include <signal.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/resource.h>
#include <unistd.h>

static void on_alarm(int sig)
{
    (void)sig;
    static const char msg[] = "ERROR: time limit exceeded, aborting\n";
    ssize_t w = write(STDERR_FILENO, msg, sizeof msg - 1);
    (void)w;
    _exit(124);
}

static void usage(const char *prog)
{
    fprintf(stderr, "usage: %s [--timeout SECONDS] [--rusage] < input\n", prog);
}

int main(int argc, char **argv)
{
    unsigned timeout = 10;
    int show_rusage = 0;

    for (int i = 1; i < argc; i++) {
        long v;
        if (!strcmp(argv[i], "--timeout") && i + 1 < argc && !parse_long(argv[i + 1], 1, 3600, &v)) {
            timeout = (unsigned)v;
            i++;
        } else if (!strcmp(argv[i], "--rusage")) {
            show_rusage = 1;
        } else {
            usage(argv[0]);
            return 2;
        }
    }

    struct sigaction sa;
    memset(&sa, 0, sizeof sa);
    sa.sa_handler = on_alarm;
    sigemptyset(&sa.sa_mask);
    if (sigaction(SIGALRM, &sa, NULL) != 0) {
        perror("sigaction");
        return 1;
    }
    alarm(timeout);

    Ctx c = {stdin, stdout, 0};
    char line[MAXLINE];
    char *tok[4];
    int r = ctx_next_line(&c, line, sizeof line);
    int rc;
    if (r < 0) {
        return 2;
    } else if (r == 0) {
        fprintf(stderr, "ERROR: empty input (first line must be 'MODE contig|paging|replace')\n");
        return 2;
    }
    int n = split_tokens(line, tok, 4);
    if (n != 2 || strcasecmp(tok[0], "MODE") != 0) {
        ERR(&c, "first line must be 'MODE contig|paging|replace'");
        return 2;
    }
    if (!strcasecmp(tok[1], "contig")) rc = contig_run(&c);
    else if (!strcasecmp(tok[1], "paging")) rc = paging_run(&c);
    else if (!strcasecmp(tok[1], "replace")) rc = replace_run(&c);
    else {
        ERR(&c, "unknown mode '%s'", tok[1]);
        return 2;
    }

    if (fflush(stdout) != 0) {
        perror("fflush");
        if (rc == 0)
            rc = 1;
    }
    if (show_rusage) {
        struct rusage ru;
        if (getrusage(RUSAGE_SELF, &ru) != 0) {
            perror("getrusage");
        } else {
            fprintf(stderr, "rusage: user=%ld.%06lds sys=%ld.%06lds maxrss=%ldKB\n",
                    (long)ru.ru_utime.tv_sec, (long)ru.ru_utime.tv_usec, (long)ru.ru_stime.tv_sec,
                    (long)ru.ru_stime.tv_usec, ru.ru_maxrss);
        }
    }
    return rc;
}
