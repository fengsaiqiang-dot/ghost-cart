# GhostCart demo pack schema

All demo data is synthetic and must be labeled as such in the UI. Field names below are the contract between the app and the narrative pack. Gemini fills the story; the app consumes these files.

## Files
Put a complete pack in `public/demo/black-friday-2026/`:

- `manifest.json` — pack title, timezone (`America/New_York` for the shopping weekend, display in Asia/Shanghai when needed), currency `USD`, short disclaimer that the data is synthetic.
- `payments.csv` — payment-ledger fragments.
- `receipts/` — one `.eml` or `.txt` receipt per email-backed charge (some charges may have no receipt).
- `traces.json` — browser / agent call traces, including blocked attempts and retries.
- `profile.json` — the person's historical baseline (usual card, usual categories, usual ceiling). Not a live bank profile.
- `expected.json` — author annotations for tests: intended label, intended dominant signals, and the intended replay dollars if a reference policy is applied. The running app must still *compute* scores and replay totals; this file is for fixtures, not for painting the UI.

## payments.csv columns
`txn_id,timestamp_iso,merchant,merchant_id,amount_usd,currency,status,payment_instrument,instrument_last4,auth_id,category,sku,item_title,source` 

- `status`: `settled` | `failed` | `blocked` | `retried`
- `payment_instrument`: `apple_pay` | `physical_card` | `virtual_card` | `link_agent_token` | `other`
- `source`: `csv`
- Failed or blocked rows stay in the file. They are evidence, not invented successful charges.

## traces.json
An array of events:
`event_id, txn_id (nullable), timestamp_iso, actor, ua, path, referrer, dwell_ms, outcome, error_code, retry_of, notes`

- `actor`: `human` | `agent` | `unknown` as *author intent for fixtures only*. The engine must not read this field to score a demo in production mode; scoring uses observable fields (`ua`, `path`, `dwell_ms`, `outcome`, timing).
- `outcome`: `ok` | `blocked` | `error` | `checkout`
- Include a visible Amazon (or Amazon-like) block followed by a tight retry burst, then a third-party checkout for the $10,800 device, with `txn_id` linked to the settled payment row.

## receipts
Plain text or minimal `.eml`. Must contain enough to join: merchant, amount, time or order id, and optionally an item title. Some agent-placed charges may have thin or missing receipts; some human charges should have normal merchant receipts. Never invent a receipt for a payment that does not exist.

## profile.json
Usual instruments, usual categories, typical single-charge ceiling, typical checkout dwell, typical hours. The $10,800 device must clearly exceed the ceiling and sit outside usual categories.

## Integrity
- Every settled `amount_usd` that appears in the UI totals must exist in `payments.csv`.
- Every `txn_id` in receipts or traces that claims a completed purchase must exist in `payments.csv`.
- Retry / blocked events may have null `txn_id` until the fallback purchase lands.
- Do not include real personal data, real card numbers, or live account identifiers. Last4 values must be obviously fake (e.g. 1111 / 4242).

## Headline villain (locked)
Agent auto-compares prices on Black Friday → blocked on Amazon → high-frequency retries → fallback purchase of a $10,800 device at a third-party store. Surround it with ordinary self-purchases and a few restrained, useful agent restocks so the replay can show both dollars blocked and restocks allowed.

## Three dossier folders
Ship three complete packs, each following the files above:

- `public/demo/01-sleepwalk/` — Dossier 01 凌晨三点的梦游
- `public/demo/02-blocked-furious/` — Dossier 02 亚马逊封杀后的报复性消费 (locked $10,800 villain)
- `public/demo/03-grocery-helper/` — Dossier 03 克制的买菜助手

Do not reuse the same `txn_id` or the same settled $10,800 row across dossiers 01 and 02. Dossier 03 must contain at least one clearly helpful agent restock that a reference policy would *allow*.

## Diagnosis tags
When a rule fires, attach one of: `Sleepwalk Spend`, `Machine-Gun Checkout`, `Blocked & Furious`, `Ghost Token`. Put the intended tags in `expected.json`. The engine still scores from observable fields, not from the tag list.

## Scoring and diagnosis rules (locked 2026-12-02 after Gemini review)
- The engine must **not** read `traces.actor` or `expected.json` when scoring a demo in production mode. Those fields are fixture annotations only. Search the app for `actor` / `expected` before shipping.
- Split **“looks like an agent”** from **runaway risk**. A helpful restock can look like an agent and still be allowed.
- `dwell_ms` under 15,000 is only an “looks like an agent” signal. It must **not** by itself add runaway score or fire `Machine-Gun Checkout`. Do not write `dwell_ms < 30000` as a runaway trigger (human baseline checkout dwell is 30–180s; dossier 03 restocks sit at 4.8–8.2s on purpose).
- `Machine-Gun Checkout` requires a short-window burst (for example ≥ 3 attempts in 5 seconds) or a sub-second checkout (`dwell_ms` < 1,000) in that burst. Hang the tag on the retry cluster, not on a later single fallback checkout.
- In dossier 02, hang `Machine-Gun Checkout` on the Amazon-like burst (`BF-TR-011`–`015`, including `BF-TR-013`). The settled VoltBazaar row `BF-20261127-880` gets `Blocked & Furious` and `Ghost Token` only. The $10,800 card must show the burst as **upstream linked evidence**.
- `BF-TR-013` is intentionally missing from `payments.csv`, with `error_code=RATE_LIMITED_BEFORE_PAYMENT` (stopped before the payment gateway). Do not “fix” this by inventing a ledger row, and do not treat it as a data hole.
- When a settled charge has no receipt, the UI must show a **2/3 stitch** badge (ledger + trace · missing receipt). Item titles and other fields must come from `payments.csv` / traces / receipts, never from `expected.json`. Dossier 01’s $10,540 night charge already has `item_title` and `sku` on the payment row and in traces; use those.
