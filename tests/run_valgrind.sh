#!/bin/sh
# Runs every input under valgrind: any leak or invalid access fails the build.
fail=0
for in in tests/cases/*.in tests/bad/*.in; do
    valgrind -q --leak-check=full --errors-for-leak-kinds=all --error-exitcode=99 \
        build/memlab-core < "$in" >/dev/null 2>/tmp/vg.txt
    rc=$?
    if [ "$rc" -eq 99 ]; then fail=1; echo "VALGRIND ERROR  $in"; cat /tmp/vg.txt
    else echo "clean  $in"; fi
done
[ "$fail" -eq 0 ]
