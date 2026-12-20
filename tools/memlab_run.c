/* memlab-run: starts memlab-core the way the Sprint 2 backend will.
 * fork() -> child dup2()s the input file onto stdin and execve()s the core ->
 * parent waits with a timeout and ALWAYS reaps the child with waitpid().
 * usage: memlab-run <core-binary> <input-file> [timeout-seconds] */
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <unistd.h>

static volatile sig_atomic_t timed_out = 0;
static void on_alarm(int s) { (void)s; timed_out = 1; }

int main(int argc, char **argv)
{
    if (argc < 3 || argc > 4) {
        fprintf(stderr, "usage: %s <core-binary> <input-file> [timeout-seconds]\n", argv[0]);
        return 2;
    }
    unsigned timeout = 5;
    if (argc == 4) {
        char *end;
        long v = strtol(argv[3], &end, 10);
        if (*end || v < 1 || v > 3600) {
            fprintf(stderr, "bad timeout\n");
            return 2;
        }
        timeout = (unsigned)v;
    }
    int fd = open(argv[2], O_RDONLY);
    if (fd < 0) {
        perror("open input");
        return 2;
    }
    struct sigaction sa;
    memset(&sa, 0, sizeof sa);
    sa.sa_handler = on_alarm;
    sigemptyset(&sa.sa_mask); /* no SA_RESTART: waitpid must return EINTR */
    if (sigaction(SIGALRM, &sa, NULL) != 0) {
        perror("sigaction");
        close(fd);
        return 1;
    }
    pid_t pid = fork();
    if (pid < 0) {
        perror("fork");
        close(fd);
        return 1;
    }
    if (pid == 0) {
        if (dup2(fd, STDIN_FILENO) < 0) {
            perror("dup2");
            _exit(127);
        }
        close(fd);
        char *args[] = {argv[1], NULL};
        char *envp[] = {NULL};
        execve(argv[1], args, envp);
        perror("execve");
        _exit(127);
    }
    close(fd);
    fprintf(stderr, "memlab-run: started child pid %d\n", (int)pid);
    alarm(timeout);
    int status = 0;
    pid_t w;
    do {
        w = waitpid(pid, &status, 0);
    } while (w < 0 && errno == EINTR && !timed_out);
    if (w < 0 && timed_out) {
        fprintf(stderr, "memlab-run: timeout, killing child %d\n", (int)pid);
        if (kill(pid, SIGKILL) != 0)
            perror("kill");
        w = waitpid(pid, &status, 0);
    }
    alarm(0);
    if (w < 0) {
        perror("waitpid");
        return 1;
    }
    if (WIFEXITED(status)) {
        fprintf(stderr, "memlab-run: child %d reaped, exit status %d\n", (int)pid, WEXITSTATUS(status));
        return WEXITSTATUS(status);
    }
    if (WIFSIGNALED(status)) {
        fprintf(stderr, "memlab-run: child %d reaped, killed by signal %d\n", (int)pid, WTERMSIG(status));
        return 128 + WTERMSIG(status);
    }
    return 1;
}
