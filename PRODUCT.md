# GhostCart
Subtitle: Who Actually Bought This?

Kiroween 2026 entry. Main category: **Frankenstein**.

A consumer forensic bench that stitches incomplete, unlike sources into one spending autopsy, then turns the verdict into a runnable spending-firewall policy you can replay against a Black Friday bill.

This is not a tamper-proof ledger (that story is taken by Carbon Copy). This is not a Costume Contest skin. The Halloween tone is forensic — bill autopsy, not decoration.

## Who it's for
Someone who let, or might have let, an AI shopping agent spend money, and wants to see *who actually bought this* before the charges blur together.

## Locked decisions (2026-12-02, Asia/Shanghai)
- Name: GhostCart / Who Actually Bought This?
- Visual: dark forensic / bill-autopsy. Function first. Shareable card may use a forensic-lab form with thermal-receipt texture.
- Headline villain (Dossier 02): an agent auto-compares prices on Black Friday, is blocked by Amazon, retries at high frequency, then falls back to a third-party store and buys a $10,800 device.
- Stack: Vite + React + Tailwind. Rules engine and demo data run entirely in the browser. No login, no Stripe, no Gmail, no backend required to demo. An optional light LLM may write a one-sentence case narrative only; it must not decide who placed the order.
- Judging language: "looks like you" / "looks like an agent". Never "confirmed to be Muse / Perplexity / etc."
- First screen: three clickable "吃瓜" dossiers, never a blank upload box.
- Public one-liner (Chinese, for video/X; keep the conflict, stay on the consumer's side). In English and the Devpost Problem statement, say **transaction volume was 95% higher than the previous Friday** on Stripe Link agentic data, with a source link — do not write an unverified "GMV" or "成交额" claim:
  > Stripe 在庆祝 AI 代理成交额暴涨 95%，亚马逊在忙着封杀购物代理——但没人给真正掏钱的消费者装一条安全带。

## Meme diagnosis names (use these, not dry risk jargon)
- **Sleepwalk Spend** — late-night / 03:14-style charging while the person is asleep
- **Machine-Gun Checkout** — checkouts stacked in about two seconds
- **Blocked & Furious** — platform block, then angry fallback to a pricier store
- **Ghost Token** — an old agent authorization the person no longer remembers

## v1 must ship

### 1. Three preset Black Friday dossiers (first screen)
The app opens on three one-click case files, switchable with zero setup:

- **Dossier 01《凌晨三点的梦游》** — Sleepwalk Spend, a $10,000+ night charge (the Stripe $10k+ hook).
- **Dossier 02《亚马逊封杀后的报复性消费》** — Blocked & Furious, the locked $10,800 third-party fallback after an Amazon-like block and retry storm (the Verge hook).
- **Dossier 03《克制的买菜助手》** — a well-behaved grocery/restock agent, to show the tool can tell a helpful agent from a runaway one.

Users may later drag in their own CSV / `.eml` / trace JSON. That path is secondary; the judge path is the three packs. Each dossier follows `DATA_SCHEMA.md` in its own folder.

A visible badge: **100% local. Your bills never leave this browser.** Optional LLM copy, if present, is off by default and must be redacted.

### 2. Stitched evidence engine (not a black-box guess)
Join three fragmentary sources onto one timeline: payment CSV, email receipt fragments, browser/agent Trace JSON.

Score 0–100 "looks like an agent" with **rules first**. Every score must cite rule ids and source fields. Then an optional LLM writes a human case note from those citations only. It may not invent a charge, a merchant, an amount, or a signal that is not in the sources.

Four signal families, shown with the diagnosis names above:
- Timing / rhythm (Sleepwalk Spend, Machine-Gun Checkout)
- Payment / authority (Ghost Token vs usual Apple Pay or physical card) — synthetic fields only, no live APIs
- Session / path residue, including a high-frequency retry log after a platform block (Blocked & Furious)
- Behavior drift — category and ceiling breaks, including the $10,800 extreme

Never invent a transaction. Totals must equal the sum of parsed source rows. A parse failure is visible.

**Visible Frankenstein stitch:** the UI shows three incomplete, mutually unaware fragments (a ledger row, a receipt corner, a trace line). Clicking "Stitch" draws red links onto the same autopsy card. This is a required interaction, not a metaphor in the README.

### 3. Timeline and verdict bench
Dual-track timeline (person vs agent), anomaly pulses, autopsy cards with score, diagnosis tags, and a one-line case note. One-click marks: "this was me" / "trust this agent" / "block". Overrides are first-class.

### 4. Policy export, replay, and shareable autopsy receipt
The user checks rules (e.g. groceries under $150 auto-allow; over $500 needs a second look; block high-retry merchants). One click generates `spend-policy.json` plus a paste-ready MCP interceptor snippet. Then **Replay this bill under the new policy** and show a computed — never hard-coded — line such as dollars blocked and restocks allowed.

**Shareable card (must ship):** one-click PNG, forensic-form / thermal-receipt look, with only four punches:
- person vs agent spend split
- one sharp grade line (e.g. a "wallet breach" score and a witty sentence)
- the most outrageous charge (time, diagnosis, amount)
- dollars saved on replay

Replay and receipt totals must be computed from the pack and the policy.

## Explicitly out of scope
No Stripe API, no Gmail OAuth, no bank cards, no refunds, no crawling merchant accounts, no uploading receipts to our server. No login wall on the demo. Do not auto-post to X or Reddit; social clips are drafted for the user.

## 3-minute demo outline (locked structure)
- 0:00–0:15: timeline alerts + replay climax + the seatbelt one-liner (no team/stack intro)
- 0:15–1:00: open the high-price card and the three-source stitch
- 1:00–2:00: set policy, export, generate the receipt card
- 2:00–2:45: local CSV mention if ready, privacy badge, architecture, public repo

A later 15–20s silent loop (load → mark runaway agent → replay dollars → receipt) is a social asset, not a v1 blocker for the engine.

## Kiro must be used in earnest
The repo root must contain `/.kiro` (specs, hooks, steering) and it must not be gitignored. Preferred path: Kiro CLI on this machine. Specs must include: never invent a charge; totals reconcile; the LLM is not the judge; replay math is computed. Hooks should fail a change that breaks those invariants.

## Positioning (locked 2026-12-02, do not retitle)
GhostCart is an evergreen personal agent-spend audit and firewall. The 2026 Black Friday dossiers are the default demo packs and the cold-start hook — not the product's identity. Do not name the app BlackFridayAudit. Do not switch to SpendGuard; GhostCart stays.

Post-hoc autopsy is how the policy is bootstrapped, not a one-off party trick: the app reads a history, proposes agent spending caps and an allow/deny list, then exports a reusable `spend-policy.json` plus an MCP interceptor. In the repo, keep the policy schema and MCP middleware in their own module (e.g. `packages/spend-guard/` or `firewall/`) so it can be opened as a standalone open-source piece after the contest. The web UI is the showcase shell.

Heuristics ("looks like an agent") are a cold start. They are not a bet against future bank/card metadata such as `initiated_by_agent`. The lasting job is cross-agent, cross-platform control the issuers will not unify for the consumer.

## Lineage (locked 2026-12-02, revised after Gemini review; does not expand v1)
Do not call GhostCart “v1 of the AI subscription assistant,” or an “upstream module” of that product. The two are parallel ledgers under one theme: helping ordinary people manage their money in the AI era.

- Station 1 (this contest): control what AI agents spend on the person's behalf (audit + caps). This also validates the working method: transparent rules, restrained conclusions, and a runnable artifact (`spend-policy` + MCP interceptor). Dossier 03 tests restraint — “this agent did not run away; allow it, do not blanket-block” — not a literal “cancel your subscription.”
- Station 2 (after the contest): control what the person spends on AI vendors (plan diagnosis, hidden-benefit checks, real offers).

Do not retitle GhostCart. Do not implement Plan A→B diagnosis, offer catalogs, monthly votes, or pre-charge reminders in this contest v1. Do not add “last verified” date stamps to the Black Friday historical packs just to echo the later product; those bills already happened.

### Submission placement (locked)
- Devpost Problem: do not mention Station 2. Stay on Black Friday agentic spend, four-figure charges, platform blocks, and the missing consumer seatbelt.
- 3-minute demo: do not pitch Station 2. The close must be computed replay savings + policy/MCP export + receipt PNG. A half-sentence at the very end is the maximum; do not hard-code `$11,420` or any climax dollar figure.
- Devpost What's Next: the only place to hint, after GhostCart's own next steps (live MCP, community rules). Chinese sense: GhostCart first closes the most urgent leak — capping what AI agents spend on your behalf. Next, besides wiring this firewall into live MCP toolchains, apply the same transparent, user-sided, rule-first method to broader personal AI spending (for example, overlapping subscriptions), so ordinary people keep a tool that looks out for them. Use this English as-is; do not expand into a feature list or claim it already shipped:

> GhostCart tackles the sharpest new leak first: stopping AI agents from spending your money without guardrails. Next, beyond wiring spend-policy.json into live MCP workflows and community-maintained rules, we plan to apply this same transparent, rule-first approach to the rest of a consumer's AI wallet—helping everyday users audit overlapping AI subscriptions and cut wasted spend.

