# Paste this into one Kiro desktop chat after opening the ghost-cart folder
# Credit-efficient: one focused session. Do not start extra chats for copy or decoration.

You are Kiro, building the Kiroween 2026 entry GhostCart in this folder. Spend your work on specs and core implementation only.

Read and obey, do not rewrite or delete:
- PRODUCT.md
- DATA_SCHEMA.md
- KIRO_TASK.md

Do these in order, in this same chat:
1. Create `/.kiro` at the repo root with `specs/`, `hooks/`, and `steering/`. Do not add `/.kiro` to `.gitignore`.
2. Specs and hooks must encode and **fail a change** that: invents a charge; breaks total reconciliation; lets an optional LLM decide who placed an order or invent a fact; or hard-codes replay totals (including never hard-coding `$11,420`).
3. Implement a working Vite + React + Tailwind app in this directory, focused on the four v1 modules: three clickable dossiers; rules-first stitch engine; timeline/verdict bench; policy export, computed replay, and shareable receipt PNG. Put `spend-policy` schema and MCP interceptor in a standalone module (`packages/spend-guard/` preferred).
4. If `public/demo/01-sleepwalk/`, `02-blocked-furious/`, and `03-grocery-helper/` already exist and look complete, use them. Otherwise create complete synthetic packs per DATA_SCHEMA.md. Do not reuse the same settled $10,800 row across dossiers 01 and 02.
5. Add a visible MIT license and a short English README with `npm install`, `npm run dev`, and `npm run build`.
6. Add tests or hooks that compute replay from fixtures, not painted UI numbers.
7. Score without reading `traces.actor` or `expected.json`. Split “looks like an agent” from runaway risk. `dwell_ms` under 15,000 must not fire Machine-Gun Checkout or add runaway score; that tag needs a short-window burst or a sub-second checkout, and hangs on the retry cluster, not on the later $10,800 VoltBazaar row. Missing receipts show a 2/3 stitch badge. Never paint item titles or totals from `expected.json`.

Do not: create a GitHub repo, push, deploy, or submit to Devpost; implement Plan A→B, offer catalogs, monthly votes, or pre-charge reminders; retitle the app; write marketing/Devpost copy; ask a long list of clarifying questions if the briefs already decide it. If a brief is genuinely contradictory, ask once, then continue.

Start now.
