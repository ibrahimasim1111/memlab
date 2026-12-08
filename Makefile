CC      ?= gcc
CFLAGS  ?= -std=gnu11 -O2 -g -Wall -Wextra -Werror -pedantic
BUILD   := build
CORE    := $(BUILD)/memlab-core
RUNNER  := $(BUILD)/memlab-run
SRCS    := src/main.c src/util.c src/contig.c src/paging.c src/replace.c

.PHONY: all test valgrind demo clean

all: $(CORE) $(RUNNER)

$(BUILD):
	mkdir -p $(BUILD)

$(CORE): $(SRCS) src/memlab.h | $(BUILD)
	$(CC) $(CFLAGS) -o $@ $(SRCS)

$(RUNNER): tools/memlab_run.c | $(BUILD)
	$(CC) $(CFLAGS) -o $@ $<

test: all
	sh tests/run_tests.sh

valgrind: all
	sh tests/run_valgrind.sh

demo: all
	@for f in tests/cases/*.in; do echo "=== $$f"; $(CORE) < $$f; done

clean:
	rm -rf $(BUILD)
