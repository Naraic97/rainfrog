#!/bin/sh
# All of the Worker's tests, shared out over four processes that run side by side (worker/shard.mjs). Fails if any of them does, and then shows what went wrong.
# usage: sh scripts/test.sh
cd "$(dirname "$0")/.."
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
n=4; pids=""
for k in $(seq $n); do SHARD=$k/$n node --test --test-reporter=spec worker/test.mjs > "$out/$k" 2>&1 & pids="$pids $!"; done
bad=0; k=0
for p in $pids; do k=$((k + 1)); if wait "$p"; then tail -n 8 "$out/$k" | grep -E 'pass|duration'; else bad=1; echo "part $k of $n failed:"; cat "$out/$k"; fi; done
node --test worker/test-burrow.mjs worker/test-recall-release.mjs || bad=1
exit $bad
