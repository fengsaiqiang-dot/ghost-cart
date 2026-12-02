# GhostCart steering

## Identity
App name: GhostCart (subtitle: Who Actually Bought This?)
Evergreen personal agent-spend audit and firewall.
Kiroween 2026 entry, Frankenstein category.

## Never
- Do not retitle to BlackFridayAudit, SpendGuard, or any other name.
- Do not implement Plan A→B diagnosis, offer catalogs, monthly votes, or pre-charge reminders.
- Do not create a GitHub repo, push publicly, or deploy.
- Do not add "last verified" date stamps to the demo packs.
- Do not read `traces.actor` in production scoring code.
- Do not read `expected.json` at runtime (tests only).
- Do not hard-code any replay dollar total, including $11,420, $10,540, $10,800.
- Do not let the LLM decide who placed an order or invent a charge, merchant, or amount.
- Do not fire Machine-Gun Checkout on dwell_ms alone (requires burst ≥3 in 5s or sub-second dwell in a burst).
- Do not hang Machine-Gun Checkout on the settled VoltBazaar row; it hangs on the retry cluster.
- Do not show 3/3 stitch when a receipt is missing; show 2/3 stitch.
- Do not paint item titles or totals from expected.json.

## Always
- Compute replay from pack + policy at runtime; never paint a hard-coded dollar figure.
- Cite rule ids and source fields in every score output.
- Split agentScore from runawayScore: a helpful restock scores high on agentScore and low on runawayScore.
- Show the 2/3 stitch badge for settled charges that have ledger + trace but no receipt.
- Keep policy schema and MCP interceptor in packages/spend-guard/.
- LLM case note is off by default.
- Display "100% local. Your bills never leave this browser." badge.
- Use diagnosis names exactly: Sleepwalk Spend, Machine-Gun Checkout, Blocked & Furious, Ghost Token.
- Use judging language "looks like you" / "looks like an agent". Never "confirmed to be X".
