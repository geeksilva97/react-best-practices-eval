#!/bin/bash
# Run evals sequentially to avoid Docker OOM.
# Usage: ./run-sequential.sh [experiment...]
# If no experiment specified, runs all four.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

EVALS=(
  react-001-parallel-data-fetching
  react-002-suspense-streaming
  react-003-barrel-import-avoidance
  react-004-dynamic-import-heavy
  react-005-defer-third-party-script
  react-006-react-cache-dedup
  react-007-after-nonblocking
  react-008-functional-setstate
  react-009-use-deferred-value
  react-010-no-inline-components
)

EXPERIMENTS=("${@:-react-skills-vanilla react-skills-explicit react-skills-hooked react-agents-md}")

RESULTS_FILE="$SCRIPT_DIR/sequential-results.txt"
: > "$RESULTS_FILE"

total=0
passed=0

for experiment in $EXPERIMENTS; do
  echo ""
  echo "=========================================="
  echo "  Experiment: $experiment"
  echo "=========================================="
  echo ""

  exp_passed=0
  exp_total=0

  for eval_name in "${EVALS[@]}"; do
    exp_total=$((exp_total + 1))
    total=$((total + 1))

    echo "--- [$experiment] $eval_name ($exp_total/${#EVALS[@]}) ---"

    start_time=$(date +%s)
    if output=$(EVAL_NAME="$eval_name" npx @vercel/agent-eval "$experiment" 2>&1); then
      status="PASS"
    else
      status="FAIL"
    fi
    end_time=$(date +%s)
    duration=$((end_time - start_time))

    # Check if it actually passed from the output
    if echo "$output" | grep -q "Overall: 1/1 passed"; then
      status="PASS"
      passed=$((passed + 1))
      exp_passed=$((exp_passed + 1))
    else
      status="FAIL"
    fi

    echo "  Result: $status (${duration}s)"
    echo "$experiment | $eval_name | $status | ${duration}s" >> "$RESULTS_FILE"

    # Brief pause to let Docker clean up
    sleep 2
  done

  echo ""
  echo "$experiment: $exp_passed/${#EVALS[@]} passed ($(( exp_passed * 100 / ${#EVALS[@]} ))%)"
done

echo ""
echo "=========================================="
echo "  FINAL RESULTS"
echo "=========================================="
echo ""

# Print results table
printf "%-25s | %-40s | %-6s | %s\n" "Experiment" "Eval" "Result" "Duration"
printf "%-25s-+-%-40s-+-%-6s-+-%s\n" "-------------------------" "----------------------------------------" "------" "--------"
while IFS='|' read -r exp eval result dur; do
  printf "%-25s | %-40s | %-6s | %s\n" "$(echo "$exp" | xargs)" "$(echo "$eval" | xargs)" "$(echo "$result" | xargs)" "$(echo "$dur" | xargs)"
done < "$RESULTS_FILE"

echo ""
echo "Total: $passed/$total passed ($(( total > 0 ? passed * 100 / total : 0 ))%)"

# Print summary per experiment
echo ""
echo "--- Summary ---"
for experiment in $EXPERIMENTS; do
  exp_pass=$(grep "^$experiment " "$RESULTS_FILE" | grep "PASS" | wc -l | xargs)
  exp_total=$(grep "^$experiment " "$RESULTS_FILE" | wc -l | xargs)
  if [ "$exp_total" -gt 0 ]; then
    pct=$((exp_pass * 100 / exp_total))
  else
    pct=0
  fi
  printf "%-25s: %s/%s (%s%%)\n" "$experiment" "$exp_pass" "$exp_total" "$pct"
done
