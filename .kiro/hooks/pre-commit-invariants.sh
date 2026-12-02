#!/usr/bin/env bash
# GhostCart pre-commit hook — fails on spec invariant violations.
# Install: cp .kiro/hooks/pre-commit-invariants.sh .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
# Scan runtime TypeScript only; skip tests, docs, and comment-only mentions.

set -euo pipefail
FAIL=0

echo "=== GhostCart invariant checks ==="

# Runtime TS/TSX under src/ and packages/, excluding tests
mapfile -t SRC_FILES < <(find src packages -type f \( -name '*.ts' -o -name '*.tsx' \) ! -name '*.test.ts' ! -name '*.test.tsx' ! -name '*.spec.ts' ! -name '*.spec.tsx' 2>/dev/null | sort)

# Strip // line comments and /* */ blocks before grepping, so docs in comments do not fail the hook.
stripped() {
  python3 -c '
import sys, re
text = open(sys.argv[1], encoding="utf-8").read()
text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
text = re.sub(r"//.*", "", text)
sys.stdout.write(text)
' "$1"
}

# INV-003 — scoring code must not read traces.actor
for f in "${SRC_FILES[@]}"; do
  if stripped "$f" | grep -E "traces\.actor|[^a-zA-Z0-9_]actor\b" >/dev/null; then
    # Allow the fixture type field `actor: string` in types.ts annotations only if not read.
    # Fail only on property access: .actor or traces.actor or ["actor"]
    if stripped "$f" | grep -E "traces\.actor|\.actor\b|\["actor"\]|\['actor'\]" >/dev/null; then
      echo "FAIL INV-003: $f reads traces.actor. Remove it."
      FAIL=1
    fi
  fi
done

# INV-003 — scoring code must not read expected.json at runtime
for f in "${SRC_FILES[@]}"; do
  if stripped "$f" | grep -E "expected\.json" >/dev/null; then
    echo "FAIL INV-003: $f reads expected.json. Only tests may load it."
    FAIL=1
  fi
done

# INV-004 — no hard-coded replay totals in computation paths
HARDCODED_AMOUNTS='11420|11059\.76|10726\.95|10540\.00|237\.75|66\.61'
for f in "${SRC_FILES[@]}"; do
  # Skip UI story blurbs that mention a charge as narrative, but fail any amount in replay.ts / scoring.ts
  if stripped "$f" | grep -E "$HARDCODED_AMOUNTS" >/dev/null; then
    echo "FAIL INV-004: hard-coded replay amount found in $f. Compute from policy + data."
    FAIL=1
  fi
done

# INV-001/002 — confirm replay engine file exists
if [ ! -f "packages/spend-guard/src/replay.ts" ]; then
  echo "FAIL INV-001/002: packages/spend-guard/src/replay.ts missing. Replay must be computed."
  FAIL=1
fi

if [ "$FAIL" -eq 0 ]; then
  echo "=== All invariant checks passed ==="
fi
echo "=== Done ==="
exit $FAIL
