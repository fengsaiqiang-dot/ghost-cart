# Devpost paste pack (English)

Use this when filling https://kiroween.devpost.com/ — the public GitHub URL and live demo URL are filled in below. Do not final-submit until the public YouTube video (≤3 minutes) is also in the form.

Category: **Frankenstein**

Do not write an unverified “GMV” or 「成交额」 claim. The 95% figure is **agentic spend vs the prior Friday**. The 36% figure is **transaction volume vs the previous record day**. Local CSV upload did **not** ship — do not say the app accepts the visitor’s own files.

Sources to include:

- Ernie Tedeschi (Stripe chief economist), Link agentic data, 2026-11-28: https://x.com/ernietedeschi/status/2126761033972727947
- The Decoder summary, 2026-11-29: https://the-decoder.com/some-shoppers-let-ai-agents-spend-more-than-10000-on-black-friday-stripe-data-shows/
- The Verge on retailer pushback, 2026-10-22: https://www.theverge.com/report/1015811/ai-shopping-agents-blocked-amazon-the-realreal-target-meta-muse

---

## Project name (60-character limit)

GhostCart — Who Actually Bought This?

(37 characters)

## Elevator pitch (200-character limit)

Stripe reported a 95% jump in Black Friday AI-agent spend, yet the cardholder has no seatbelt. GhostCart stitches bank, checkout, and receipt data locally to show who actually bought this.

(188 characters)

## Built with

Kiro, React, TypeScript, Vite, Tailwind CSS, Vitest

## Try it out / Demo video / Gallery

- GitHub repository: https://github.com/fengsaiqiang-dot/ghost-cart
- Live demo: https://fengsaiqiang-dot.github.io/ghost-cart/
- Demo video (YouTube): _pending — paste the public YouTube URL here and in the official Devpost field after the upload finishes. Do not invent a URL. Do not final-submit until this field is filled._

---

## About (seven sections)

### Inspiration

This Black Friday proved that autonomous shopping is no longer a lab demo. On November 28, 2026, Stripe Chief Economist Ernie Tedeschi shared Link data on X (https://x.com/ernietedeschi/status/2126761033972727947) showing that AI agent spend jumped 95% compared to the prior Friday, while agent transaction volume rose 36% above the previous peak day. The same update noted 49% more shoppers used AI agents to check out, roughly one-third were first-time users, and individual retail purchases ranged from under $1 to more than $10,000 (also summarized by The Decoder: https://the-decoder.com/some-shoppers-let-ai-agents-spend-more-than-10000-on-black-friday-stripe-data-shows/).

At the same time, major retailers are pushing back on their own terms. As The Verge reported (https://www.theverge.com/report/1015811/ai-shopping-agents-blocked-amazon-the-realreal-target-meta-muse), Amazon blocked Meta's Muse and previously blocked Perplexity's shopping agent.

Payment networks celebrate transaction volume. Marketplaces protect their storefronts. The person whose card actually gets charged has no seatbelt. On a normal bank statement, a deliberate daytime purchase looks identical to an overnight checkout fired by an agent in under a second—or a fallback purchase at a pricier third-party store after a marketplace block.

### What it does

GhostCart is a local-first forensic timeline and spending firewall for AI agent purchases. Open the app and inspect three synthetic Black Friday case files: an overnight high-ticket charge with no receipt, a retry loop after a marketplace block that later settles $10,800 next door, and a disciplined grocery agent that the policy allows.

Before you stitch, the timeline looks like an ordinary bank statement. After you press Stitch, GhostCart links the bank entry, checkout log, and receipt (or shows a clear 2-of-3 gap when a receipt is missing) and scores each charge as “looks like you” or “looks like an agent.” Those labels are restrained on purpose: the app never claims to have confirmed a named agent.

This was me / Trust this agent / Block are real verdicts: they recompute replay totals and the autopsy receipt, and a Reset control restores the rules-only baseline. On Policy & Replay you can change the max single-charge ceiling, watch settled and blocked totals recompute from pack plus policy, and export spend-policy.json plus a paste-ready MCP interceptor snippet. A thermal-style receipt PNG is also exportable.

Parsing, scoring, and replay run in the browser. There is no login and no backend. The contest build uses the three structured case files; it does not ingest a visitor’s own bank CSV.

### How we built it

The application was built with Kiro (Desktop / Kiro Crew). The repo root includes `.kiro/specs/integrity.md` (INV-001–007), `.kiro/steering/ghostcart.md`, and `.kiro/hooks/pre-commit-invariants.sh`. Those artifacts encode the rules the product must not break: no invented charges, no hard-coded dollar totals, scoring must not read `traces.actor` or `expected.json`, and Machine-Gun Checkout may hang only on a short-window retry cluster.

The stack is Vite, React, TypeScript, and Tailwind. Rule-first scoring, policy replay, and the MCP snippet live in a separable `packages/spend-guard` module, covered by 26 automated tests (14 replay, 12 scoring). Manual verdicts are applied in a thin display-layer helper so the baseline `computeReplay` function—and those tests—stay pure.

### Challenges we ran into

The hard part was not drawing a timeline. It was staying honest while the sources were incomplete. A receipt is sometimes missing. A marketplace can block an agent without leaving a settled bank row. A later fallback purchase at another store is not the same event as the retry burst that preceded it.

We also had to split “looks like an agent” from runaway risk, so a careful grocery restock can score like an agent without being treated as an accident. And we had to make Stitch and the manual verdicts change what you see and what the totals say—otherwise they would have been decoration on a demo that already knew the answer.

### Accomplishments that we're proud of

- Three walkable case files whose totals are computed from pack plus policy, never painted from a hard-coded figure.
- A Frankenstein stitch that is a real gate: evidence and verdicts stay hidden until the sources are linked.
- Manual verdicts that move replay totals and the receipt, while still showing the rules-only baseline.
- A restrained grocery-helper case that the policy allows, so the tool is not a blanket ban on agents.
- 26 passing invariant tests and a pre-commit hook anchored in `.kiro/`.

### What we learned

A bank statement alone cannot tell you who checked out. The product’s value is the stitch, and also the willingness to say when a source is missing. For a contest demo, a tight, honest loop on structured case files is stronger than a last-minute importer that breaks on the first real bank CSV.

### What's next

Right now, GhostCart proves the forensic loop and policy replay locally in the browser. Our immediate roadmap focuses on making the guardrail live and community-driven:

- Live MCP & Agent Runtime Integration: Package the exported spend-policy.json and MCP interceptor into a drop-in middleware so local agents enforce spending caps, secondary confirmation prompts, and retry limits before checkout tools fire.
- Community-Maintained Rules & Case Files: Open /rules and /cases as lightweight, PR-friendly repositories so users and developers can keep pace with new shopping agents, marketplace block signatures, and anonymized real-world incidents.

GhostCart tackles the sharpest new leak first: stopping AI agents from spending your money without guardrails. Next, beyond wiring spend-policy.json into live MCP workflows and community-maintained rules, we plan to apply this same transparent, rule-first approach to the rest of a consumer's AI wallet—helping everyday users audit overlapping AI subscriptions and cut wasted spend.

---

## How Kiro was used

Paste the body of `HOW_KIRO_WAS_USED.md` into the official “How Kiro was used” field (English, required).

---

## Submission checklist (do not final-submit until every box is filled)

- [x] Public GitHub repository (not GitLab / Bitbucket / Cursor Origin), including all source, `.kiro/` at the root, MIT license visible, and run instructions — https://github.com/fengsaiqiang-dot/ghost-cart
- [x] Accessible working demo URL — https://fengsaiqiang-dot.github.io/ghost-cart/
- [ ] Public YouTube demo, 3 minutes or less, English or with English context — still pending; paste the public YouTube URL here after upload
- [ ] “How Kiro was used” pasted in English
- [ ] Feature description / About pasted in English
- [ ] Open-source license named in the Devpost About / project fields
