#!/usr/bin/env bash
# Runs every QA probe against http://127.0.0.1:8765/index.html (override with MABALI_URL). Exit code = number of failing probes.
# QUICK=1 skips the 238 primitive-value cases in probe_storage.js; WAIT=ms changes its settle time (default 6000).
cd "$(dirname "$0")"; fail=0
for p in probe_storage probe_dates probe_integrity probe_xss probe_privacy probe_a11y probe_responsive probe_flows probe_navapp probe_perf_offline; do
  echo "=== $p"; node "$p.js" > "/tmp/qa_$p.out" 2>&1; rc=$?; grep -E '^(FAIL|INFO)' "/tmp/qa_$p.out"; tail -1 "/tmp/qa_$p.out"; [ $rc -ne 0 ] && fail=$((fail+1))
done
echo "probes failing: $fail"; exit $fail
