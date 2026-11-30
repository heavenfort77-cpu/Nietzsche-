#!/usr/bin/env bash
# Session 59 (F68): the gates must not pass when their reader cannot run. Scratch repos in /tmp, no network.
# Case 1: FAULTS.md over 128 KB (Linux's limit for one environment string) and a new entry with no Proof PASS line: check_faults.sh must FAIL.
# Case 2: the same file size and a complete new entry: check_faults.sh must PASS and count 1 commit with new entries.
# Case 3: a panel doc whose stranger file is not UTF-8 (the reader raises): check_panel.sh must FAIL, not print nothing.
# Usage: tools/test_check_gates_big.sh   Prints PASS/FAIL per case and RESULT gates big n of 3; exit 1 on any FAIL.
set -uo pipefail
TOOLS=$(cd "$(dirname "$0")" && pwd)
ok=0; n=0
say() { n=$((n + 1)); if [ "$1" = 1 ]; then ok=$((ok + 1)); echo "PASS $2"; else echo "FAIL $2 | $3"; fi; }
entry() { printf '\n## F%s: test entry\n- Found: test.\n- Probe: `x`: `FAIL x`.\n- Cause: c.\n- Class: c.\n- Sweep: s.\n- Fix: f.\n- Proof: %s\n' "$1" "$2"; }
repo() {
  local d; d=$(mktemp -d); cd "$d" || exit 2
  git init -q; git config user.email t@t; git config user.name t
  mkdir -p tools; echo 'web/step0/' > tools/prototype_paths.txt
  { echo '# Faults'; python3 -c 'print(("- filler line for size " + "x" * 90 + "\n") * 1500)'; entry 1 'run 1: `PASS x`'; } > FAULTS.md
  git add -A; git commit -qm base; echo "$d"
}
d=$(repo); cd "$d" || exit 2; base=$(git rev-parse HEAD)
entry 2 'no pass line here' >> FAULTS.md; git commit -qam 'entry without proof'
out=$(bash "$TOOLS/check_faults.sh" "$base" HEAD 2>&1); rc=$?
size=$(wc -c < FAULTS.md)
say $([ $rc -ne 0 ] && echo "$out" | grep -q 'Proof has no PASS line' && echo 1 || echo 0) "case 1: FAULTS.md of $size bytes, entry with no Proof PASS line fails the gate" "rc $rc: $(echo "$out" | tail -2 | tr '\n' ' ')"
d=$(repo); cd "$d" || exit 2; base=$(git rev-parse HEAD)
entry 2 'run 2: `PASS x`' >> FAULTS.md; git commit -qam 'complete entry'
out=$(bash "$TOOLS/check_faults.sh" "$base" HEAD 2>&1); rc=$?
say $([ $rc -eq 0 ] && echo "$out" | grep -q '1 commit(s) with new entries' && echo 1 || echo 0) "case 2: FAULTS.md of $size bytes, complete entry passes and is counted" "rc $rc: $(echo "$out" | tail -2 | tr '\n' ' ')"
d=$(mktemp -d); mkdir -p "$d/design"
printf 'Kind: cold-read \xff\xfe bad bytes\n' > "$d/design/STRANGER-x.md"
printf '# Panel\n## Stranger report\nSource: design/STRANGER-x.md\n## Blind round\nFirst vote: 5 of 13\n## Dissent\n- one\n## Theme and intent\nWeighting: theme and intent first\n' > "$d/design/PANEL-x.md"
out=$(bash "$TOOLS/check_panel.sh" "$d" 2>&1); rc=$?
say $([ $rc -ne 0 ] && echo "$out" | grep -q '^FAIL design/PANEL-x.md' && echo 1 || echo 0) "case 3: a panel doc the reader cannot read fails the gate" "rc $rc: $(echo "$out" | grep -v Traceback | tail -2 | tr '\n' ' ')"
echo "RESULT gates big $ok of $n"
[ "$ok" = "$n" ]
