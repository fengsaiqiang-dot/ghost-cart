# GhostCart integrity spec

## INV-001 No invented charges
The stitched evidence engine must never produce a transaction that does not exist in
`payments.csv`. Every txn_id shown in the UI must have a matching row in the payment
ledger. Replay totals must equal the sum of `amount_usd` for matched `settled` rows only.

Fail condition: a transaction appears in autopsy output or replay totals whose `txn_id`
is absent from `payments.csv`, or whose `amount_usd` does not match the ledger row.

## INV-002 Total reconciliation
UI-displayed totals (settled human, settled agent, dollars blocked, restocks allowed) must
equal the arithmetic sum of parsed `payments.csv` rows with `status=settled` that match
each category. Failed, blocked, and retried rows are evidence only; they do not enter any
dollar total.

Fail condition: a rendered dollar figure does not equal the computed sum from parsed
source rows.

## INV-003 LLM must not decide actor or invent facts
The optional LLM case-note feature may only write a one-sentence narrative from cited rule
ids and source field values. It must not: assign who placed the order, invent a merchant
name, amount, or instrument, or override a rule-based score.

The scoring engine must not read `traces.actor` or `expected.json` in production mode.
Every score must cite only observable fields: `ua`, `path`, `dwell_ms`, `outcome`,
`timing`, `payment_instrument`, `instrument_last4`, `category`, `amount_usd`.

Fail condition: the word `actor` appears in a scoring code path; `expected.json` is read
at runtime by any module other than the test suite.

## INV-004 No hard-coded replay totals
Replay dollar figures must be computed from pack data plus the active spend policy at
render time. No literal dollar amounts (including `$11,420`, `$10,540`, `$10,800`) may
appear as a string constant in any replay-output code path.

Fail condition: a numeric literal matching a known replay total (10540, 10800, 11420,
66.61, 237.75) appears in replay computation source code.

## INV-005 Machine-Gun Checkout tagging
The `Machine-Gun Checkout` tag must only fire when: (a) three or more checkout attempts
land within a five-second window, OR (b) a `dwell_ms` value is below 1,000 ms within that
burst. `dwell_ms < 15000` alone must never trigger `Machine-Gun Checkout` or add to
runaway score. The tag must hang on the retry cluster, not on a later single fallback row.

Fail condition: `Machine-Gun Checkout` fires on a row with `dwell_ms` between 1,000 and
14,999 that is not part of a ≥3-attempt burst in a five-second window.

## INV-006 Score splits agent-like from runaway
The scoring engine must produce two independent scores: `agentScore` (0–100, looks like an
agent) and `runawayScore` (0–100, risk of runaway). A helpful restock may score high on
`agentScore` and low on `runawayScore`. Neither score reads `traces.actor` or
`expected.json`.

Fail condition: a single score field is used for both agent-likeness and runaway risk, or
either score references `actor` or `expected`.

## INV-007 2/3 stitch badge for missing receipts
When a settled charge has a `payments.csv` row and a trace but no receipt file, the UI
must show a `2/3 stitch` badge. It must not show `3/3` or omit the badge.

Fail condition: a charge with matching ledger + trace but no receipt file renders without
a `2/3 stitch` badge, or renders with a `3/3` badge.
