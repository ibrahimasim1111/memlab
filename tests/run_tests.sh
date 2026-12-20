#!/bin/sh
# Golden-output tests. Expected outputs in tests/cases/*.out were checked by
# hand against textbook examples (see docs/TESTING.md).
CORE=build/memlab-core
RUNNER=build/memlab-run
fail=0; pass=0

for in in tests/cases/*.in; do
    exp="${in%.in}.out"
    if $CORE < "$in" 2>/dev/null | diff -u "$exp" - >/dev/null; then
        pass=$((pass+1)); echo "PASS  $in"
    else
        fail=$((fail+1)); echo "FAIL  $in"
    fi
done

# Bad input must be rejected with exit code 2 (never a crash / signal).
for in in tests/bad/*.in; do
    $CORE < "$in" >/dev/null 2>&1; rc=$?
    if [ "$rc" -eq 2 ]; then pass=$((pass+1)); echo "PASS  $in (rejected, rc=2)"
    else fail=$((fail+1)); echo "FAIL  $in (rc=$rc, expected 2)"; fi
done

# Belady's anomaly: the Sprint 1 'proof' from the proposal.
f3=$($CORE < tests/cases/replace_belady.in | sed -n 's/^RESULT.*faults=\([0-9]*\).*/\1/p')
f4=$($CORE < tests/cases/replace_belady4.in | sed -n 's/^RESULT.*faults=\([0-9]*\).*/\1/p')
if [ "$f3" = 9 ] && [ "$f4" = 10 ]; then pass=$((pass+1)); echo "PASS  Belady 9 -> 10 faults"
else fail=$((fail+1)); echo "FAIL  Belady ($f3, $f4)"; fi

# The runner (fork/execve/waitpid) gives the same output as the core, and reaps its child.
$RUNNER $CORE tests/cases/paging_basic.in 2>/dev/null | diff -u tests/cases/paging_basic.out - >/dev/null
if [ $? -eq 0 ]; then pass=$((pass+1)); echo "PASS  memlab-run output matches"
else fail=$((fail+1)); echo "FAIL  memlab-run output"; fi
$RUNNER $CORE tests/bad/empty.in >/dev/null 2>&1; rc=$?
if [ "$rc" -eq 2 ]; then pass=$((pass+1)); echo "PASS  memlab-run passes exit code 2"
else fail=$((fail+1)); echo "FAIL  memlab-run rc=$rc"; fi

# Timeout: a child that never ends is killed and reaped, no zombie left.
$RUNNER /usr/bin/yes tests/cases/paging_basic.in 1 >/dev/null 2>&1; rc=$?
if [ "$rc" -eq 137 ]; then pass=$((pass+1)); echo "PASS  memlab-run kills a runaway child (rc=137)"
else fail=$((fail+1)); echo "FAIL  timeout test rc=$rc"; fi
zombies=$(ps -eo stat= | grep -c '^Z')
if [ "$zombies" -eq 0 ]; then pass=$((pass+1)); echo "PASS  no zombie processes"
else fail=$((fail+1)); echo "FAIL  $zombies zombie(s)"; fi

echo "----"; echo "passed=$pass failed=$fail"
[ "$fail" -eq 0 ]
