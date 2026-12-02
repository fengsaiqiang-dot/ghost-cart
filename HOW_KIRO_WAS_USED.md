# How Kiro was used

GhostCart was built as a working software application with Kiro (Kiro Desktop / Kiro Crew). The repository root contains a `.kiro/` directory, and that path is not listed in `.gitignore`.

## Specs, steering, and hooks

Kiro work was organized around three repo-native artifacts:

- `.kiro/specs/integrity.md` — seven invariants (INV-001 through INV-007) that the product is not allowed to violate: no invented charges, computed (never hard-coded) replay totals, scoring must not read `traces.actor` or `expected.json`, Machine-Gun Checkout may fire only on a short-window burst, `agentScore` is split from `runawayScore`, and a missing receipt must show a 2-of-3 stitch—not 3-of-3.
- `.kiro/steering/ghostcart.md` — standing “always / never” guidance for the app identity, verdict language (“looks like you” / “looks like an agent”), and the same integrity rules, so later edits stay inside the brief.
- `.kiro/hooks/pre-commit-invariants.sh` — a pre-commit hook that scans runtime TypeScript for invariant breaches and skips tests, docs, and comments.

The hook can be installed with:

```bash
cp .kiro/hooks/pre-commit-invariants.sh .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

## What Kiro implemented

Kiro Crew produced the v1 application in this workspace: a Vite + React + TypeScript + Tailwind UI, the `packages/spend-guard` module (types, scoring, replay, MCP interceptor snippet), three synthetic Black Friday case packs, and the original automated tests around those invariants.

The first screen is three clickable case files, not a blank upload box. Parsing, scoring, and replay all run locally in the browser.

## What stayed outside the scoring engine

After the Kiro-built core was running and the test suite was green, later presentation and interaction work (typography and paper theme, copy that a non-engineer can read, making Stitch a real gate before verdicts appear, and applying manual verdicts to replay totals without editing `computeReplay`) was done as patches in the same repository. Those patches were deliberately kept out of `packages/spend-guard` so the original invariant tests would keep passing.

A live bank or email connection, and a general-purpose bank-CSV importer, were not added to this contest build.

## How to verify Kiro use and the invariants

```bash
npm test    # 26 tests: 14 replay + 12 scoring
npm run dev
```

Confirm that `.kiro/specs`, `.kiro/steering`, and `.kiro/hooks` are present at the repository root.
