# GhostCart — Who Actually Bought This?

A local-first forensic bench that stitches a bank statement, a checkout log, and a receipt into one spending autopsy—then turns the verdict into a spend-firewall policy you can replay against a Black Friday bill.

**Kiroween 2026 · Frankenstein category** · MIT License

**Repository:** https://github.com/fengsaiqiang-dot/ghost-cart  
**Live demo:** https://fengsaiqiang-dot.github.io/ghost-cart/
**Demo video:** https://youtu.be/ExFfCcDxMMM (1:46)

## Quick start

```bash
npm install
npm test         # 26 tests (replay + scoring invariants)
npm run dev      # http://localhost:5173/ghost-cart/
npm run build    # production build → dist/
npm run preview  # serve dist/ locally at /ghost-cart/
```

Use a browser with translation off. All demo data is synthetic. No login, no backend, and no financial data leaves your machine.

## What it does

Open the app and pick one of three one-click case files:

| Case | Title | What you will see |
|------|-------|-------------------|
| 01 | The 3:14 AM Workstation | A $10,540 charge at 3:14 AM ET, no receipt, payment method is not yours (Sleepwalk Spend · Ghost Token) |
| 02 | Blocked, Then Billed Higher | A platform blocks the agent—five attempts in 1.55s—then the same item is bought for $10,800 at a third-party store (Blocked & Furious · Machine-Gun Checkout) |
| 03 | Three Quiet Weekend Restocks | A grocery agent restocks $237.75 within caps. Nothing is blocked. |

1. Before you press **Stitch**, the timeline looks like an ordinary bank statement.
2. After you stitch the three sources, scores, source counts, and “looks like you / looks like an agent” verdicts appear.
3. **This was me**, **Trust this agent**, and **Block** recompute the replay totals and the autopsy receipt. A Reset control restores the rules-only baseline.
4. On Policy & Replay, you can change the max single-charge ceiling and watch settled / blocked totals recompute. Export `spend-policy.json` and a paste-ready MCP interceptor snippet. Export a thermal-style receipt PNG.

Local CSV upload is not in this build. v1 ships with the three structured case files only.

## Project layout

```
├── src/                    React + Tailwind app
│   ├── components/
│   ├── hooks/              useDossier (load, score, replay, overrides)
│   ├── lib/                loaders, display formatters, applyOverridesToReplay
│   └── __tests__/          replay.test.ts, scoring.test.ts
├── packages/spend-guard/   Types, scoring, replay, MCP snippet module
├── public/demo/            Three synthetic Black Friday packs + reference-policy.json
└── .kiro/
    ├── specs/integrity.md  Seven invariants (INV-001 … INV-007)
    ├── hooks/              pre-commit-invariants.sh
    └── steering/ghostcart.md
```

The `.kiro/` directory is required for Kiroween and is **not** gitignored.

## Invariants (tests + pre-commit hook)

- **INV-001** No invented charges — every `txn_id` in the UI exists in `payments.csv`
- **INV-002** Total reconciliation — displayed totals are computed from parsed settled rows (manual verdicts are a visible layer on top, with the rules-only baseline retained)
- **INV-003** The scoring engine never reads `traces.actor` or `expected.json`
- **INV-004** No hard-coded replay totals — dollar figures are computed at runtime
- **INV-005** Machine-Gun Checkout requires ≥3 attempts in 5 s, or a sub-second dwell inside that burst
- **INV-006** `agentScore` and `runawayScore` are independent
- **INV-007** A missing receipt shows a 2-of-3 badge, never 3-of-3

Install the hook (optional, after `git init`):

```bash
cp .kiro/hooks/pre-commit-invariants.sh .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

## `packages/spend-guard`

The policy schema, replay engine, and MCP interceptor snippet live in [`packages/spend-guard/`](packages/spend-guard/README.md) as a separable module.

## License

MIT — see [LICENSE](LICENSE).
