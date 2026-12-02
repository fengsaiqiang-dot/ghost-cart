# GhostCart — implement a working app in this directory

You are Kiro, building the Kiroween 2026 entry **GhostCart** (subtitle: **Who Actually Bought This?**). Main category: Frankenstein.

Read and obey these locked briefs already in this directory (do not rewrite or delete them; leave `PRODUCT.md.bak-v1` alone):
- `PRODUCT.md`
- `DATA_SCHEMA.md`
- `FOR_GEMINI.md` (narrative constraints only; Gemini has not delivered dossier text — you must create complete synthetic packs yourself)

Work only in `/workspace/kiroween/ghost-cart`. Do not create a GitHub repo, push, deploy publicly, or submit to Devpost.

## Process (required)
1. **First** create `/.kiro` at the repo root with at least `specs/`, `hooks/`, and `steering/`. Do **not** add `/.kiro` to `.gitignore`.
2. Specs and hooks must encode these invariants and **fail a change** that:
   - invents a charge / transaction not present in parsed sources
   - breaks total reconciliation (UI totals ≠ sum of parsed source rows)
   - lets the optional LLM decide who placed an order or invent a charge, merchant, amount, or signal
   - hard-codes replay totals (including never hard-coding `$11,420` or any climax dollar figure)
3. Then implement a working **Vite + React + Tailwind** app in this same directory (repo root = app root).
4. Add a visible **MIT** license and a **README.md** with English run instructions (`npm install`, `npm run dev`, `npm run build`). Chinese is optional.
5. Include automated tests (Vitest is fine) and/or Kiro hooks that enforce the invariants above. Tests must compute from fixtures, not from painted UI numbers.

## Locked product decisions (do not violate)
- Name is **GhostCart**. Do not name the app BlackFridayAudit or SpendGuard. Evergreen product: a personal agent-spend audit and firewall. The 2026 Black Friday dossiers are default demo packs and a cold-start hook, not the product identity.
- GhostCart and a later AI-subscription decision product sit under one theme (managing money in the AI era) as two stations, not as v1→v2 of the same app. Positioning only: do **not** implement Plan A→B diagnosis, offer catalogs, monthly votes, pre-charge reminders, or “last verified” date stamps on the historical demo packs. Do not mention the later product in Problem copy or as a demo climax.
- Visual: dark forensic / bill-autopsy. Function first. Shareable card may use a forensic-lab form with thermal-receipt texture.
- Stack: Vite + React + Tailwind. Rules engine and demo data fully in the browser. No login, no Stripe, no Gmail, no required backend.
- Dual-layer evidence: deterministic rules score first (0–100 looks-like-an-agent). Every score must cite rule ids and source fields. Optional LLM may only write a one-sentence case note from cited fields and is **off by default**. The LLM must never decide who placed an order or invent a charge, merchant, amount, or signal.
- UI language: “looks like you” / “looks like an agent”. Never “confirmed to be Muse/Perplexity/etc.”
- Scoring must split “looks like an agent” from runaway risk. The engine must not read `traces.actor` or `expected.json` to score. `dwell_ms` < 15,000 is an agent-like signal only — it must not add runaway score or fire `Machine-Gun Checkout`. That tag requires a short-window burst (≥ 3 attempts in about 5 seconds) or a sub-second checkout in that burst, and it hangs on the retry cluster, not on a later single fallback purchase. A missing receipt is shown as a 2/3 stitch; never paint item titles or totals from `expected.json`.
- First screen: **three clickable dossiers**, never a blank upload box.
  1. 《凌晨三点的梦游》 **Sleepwalk Spend** — a $10,000+ night charge (not the same settled $10,800 row as dossier 02).
  2. 《亚马逊封杀后的报复性消费》 **Blocked & Furious** — locked villain: Amazon-like block, retry storm, then a **$10,800** third-party device purchase.
  3. 《克制的买菜助手》 a well-behaved grocery/restock agent, to show the tool can tell helpful from runaway.
- Diagnosis tags only: `Sleepwalk Spend`, `Machine-Gun Checkout`, `Blocked & Furious`, `Ghost Token`.
- Visible Frankenstein stitch: three incomplete fragments (ledger row, receipt corner, trace line) that do not “know” each other; clicking **Stitch** draws red links onto the same autopsy card. This is a required interaction, not a README metaphor.
- Prominent badge: **100% local. Your bills never leave this browser.**
- Policy export: `spend-policy.json` plus a paste-ready MCP interceptor snippet, in a **standalone module directory** (`packages/spend-guard/` preferred, or `firewall/`) so it can later be open-sourced separately. Autopsy of history is a **rule cold start**: propose caps and allow/deny from the bill, then export a runnable policy.
- Replay: compute blocked dollars and allowed restocks from the pack + policy. Never hard-code `$11,420` or any climax number.
- Shareable autopsy receipt **PNG** (four punches only): person vs agent split; a sharp grade line; the most outrageous charge; dollars saved on replay.
- Optional local CSV / `.eml` / `traces.json` drag-in is nice if time remains; the judge path is the three packs.
- Never invent a transaction. UI totals must equal parsed source rows. Parse failures are visible.
- Four signal families in the demo data and rules: timing/rhythm, payment/authority (synthetic fields only), session/path residue including retry-after-block, behavior drift including the $10,800 extreme.

## Demo data (you must author complete packs)
Create three complete synthetic packs that follow `DATA_SCHEMA.md`:
- `public/demo/01-sleepwalk/`
- `public/demo/02-blocked-furious/`
- `public/demo/03-grocery-helper/`

Each pack must include: `manifest.json`, `payments.csv`, `receipts/`, `traces.json`, `profile.json`, `expected.json`.

Rules for the packs:
- Clearly labeled **synthetic** in manifest and UI.
- Obviously fake last4s (e.g. 1111 / 4242). No real personal data.
- Internally consistent so replay math works. `expected.json` is for tests/fixtures only — the running app must still **compute** scores and replay totals and must not paint the UI from `expected.json`.
- Do **not** reuse the same `txn_id` or the same settled $10,800 row across dossiers 01 and 02. Dossier 01’s night charge should be a different amount at or above $10,000 (e.g. $10,840 is fine; $10,800 is reserved for dossier 02).
- Dossier 02: agent auto-compares prices → blocked on an Amazon-like store → high-frequency retries → fallback purchase of a **$10,800** device at a third-party store. Surround with ordinary self-purchases and a few restrained, useful agent restocks so replay can show both dollars blocked and restocks allowed.
- Dossier 03 must include at least one helpful agent restock a reference policy would **allow**.
- The engine must **not** read traces `actor` to score in production mode; scoring uses observable fields (`ua`, `path`, `dwell_ms`, `outcome`, timing, instrument, category vs profile, etc.).
- Failed/blocked rows stay in `payments.csv` as evidence, not as invented successful charges.
- Every settled `amount_usd` in UI totals must exist in `payments.csv`. Every `txn_id` in receipts/traces that claims a completed purchase must exist in `payments.csv`.
- Timezone in manifests: `America/New_York` for the shopping weekend; display in Asia/Shanghai when helpful.
- Include all four signal families across the packs (not every tag must fire in every dossier). Dossier 03 should mostly look like a helpful agent (low “runaway” behavior; restocks within caps).

Suggest a reference policy shape (also used by replay and tests), for example:
- allow grocery/restock under a cap (e.g. $150)
- flag or require a second look over $500
- block high-retry / Blocked & Furious merchants and Sleepwalk Spend over a ceiling
- Replay dollars = sum of settled agent-looking charges the policy would block (computed, not hard-coded)

## App modules that must work
1. **Dossier switcher / first screen** — three packs, one click, privacy badge visible.
2. **Stitched evidence engine + timeline/verdict bench** — join CSV + receipt fragments + traces; dual-track timeline (person vs agent); autopsy cards with score, diagnosis tags, one-line case note; one-click marks: “this was me” / “trust this agent” / “block” (overrides are first-class). Visible stitch interaction as specified.
3. **Policy export + replay** — check rules, generate `spend-policy.json` + MCP interceptor from `packages/spend-guard/`, replay computed blocked dollars and allowed restocks.
4. **Shareable autopsy receipt PNG** — one-click export of the four-punch card.

Optional LLM case-note UI may exist but must be off by default, redacted, and clearly unable to change scores.

## Implementation notes
- Use TypeScript.
- Keep the policy schema, replay helper, and MCP middleware snippet in `packages/spend-guard/` with its own short README, so it is separable later. The web UI is the showcase shell.
- `packages/spend-guard` should be importable by the web app and by tests (workspace package or relative import is fine; no need for a published npm package).
- Do not auto-post to social networks.
- After implementing, add a proper `package.json` with `dev`, `build`, `preview`, and `test` scripts, and make sure `npm run build` and `npm test` can succeed once dependencies are installed.

Implement the full working v1 now. Do not stop at specs.
