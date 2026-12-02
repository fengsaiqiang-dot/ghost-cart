/**
 * Display-layer helper: apply manual verdicts to a computed ReplayResult.
 * Does not touch computeReplay / applyPolicy / scoreDossier.
 * Official engine totals stay on the baseline; this returns a derived view.
 */

import type { ChargeOverride, ReplayCharge, ReplayResult, UserOverride } from '@spend-guard/types'

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function clamp0(n: number): number {
  return round2(Math.max(0, n))
}

function cloneReplay(replay: ReplayResult): ReplayResult {
  return {
    ...replay,
    blocked_txn_ids: [...replay.blocked_txn_ids],
    allowed_restock_txn_ids: [...replay.allowed_restock_txn_ids],
    review_txn_ids: [...replay.review_txn_ids],
    per_charge: replay.per_charge.map((c) => ({ ...c })),
  }
}

function sumAmounts(charges: ReplayCharge[]): number {
  return clamp0(charges.reduce((sum, c) => sum + c.amount_usd, 0))
}

/** Partition settled charges into the baseline human bucket via subset sum on cents. */
function inferHumanTxnIds(replay: ReplayResult): Set<string> {
  const settled = replay.per_charge.filter((c) => c.status === 'settled')
  const targetCents = Math.round(replay.settled_human_usd * 100)
  const items = settled.map((c) => ({
    id: c.txn_id,
    cents: Math.round(c.amount_usd * 100),
  }))
  const totalCents = items.reduce((sum, item) => sum + item.cents, 0)
  const human = new Set<string>()

  if (targetCents <= 0 || items.length === 0) return human
  if (targetCents >= totalCents) {
    items.forEach((item) => human.add(item.id))
    return human
  }

  const chosen: string[] = []
  function dfs(i: number, remain: number): boolean {
    if (remain === 0) return true
    if (i >= items.length || remain < 0) return false
    chosen.push(items[i].id)
    if (dfs(i + 1, remain - items[i].cents)) return true
    chosen.pop()
    return dfs(i + 1, remain)
  }

  if (dfs(0, targetCents)) {
    chosen.forEach((id) => human.add(id))
    return human
  }

  // Closest greedy fallback (largest first, do not exceed target).
  let remain = targetCents
  for (const item of [...items].sort((a, b) => b.cents - a.cents)) {
    if (item.cents <= remain) {
      human.add(item.id)
      remain -= item.cents
    }
  }
  return human
}

/**
 * Apply user verdicts to a replay result.
 * If overrides is empty, returns the same object unchanged.
 */
export function applyOverridesToReplay(
  replay: ReplayResult,
  overrides: ChargeOverride[],
): ReplayResult {
  if (overrides.length === 0) return replay

  const next = cloneReplay(replay)
  const latest = new Map<string, UserOverride>()
  for (const row of overrides) latest.set(row.txn_id, row.override)

  const settledIds = new Set(
    next.per_charge.filter((c) => c.status === 'settled').map((c) => c.txn_id),
  )
  const humanIds = inferHumanTxnIds(replay)
  const agentIds = new Set([...settledIds].filter((id) => !humanIds.has(id)))
  const restockIds = new Set(next.allowed_restock_txn_ids)
  const reviewIds = new Set(next.review_txn_ids)
  const byId = new Map(next.per_charge.map((c) => [c.txn_id, c]))

  for (const [txnId, override] of latest) {
    const charge = byId.get(txnId)
    if (!charge) continue
    const settled = charge.status === 'settled'

    if (override === 'block') {
      charge.action = 'block'
      if (settled) {
        humanIds.delete(txnId)
        agentIds.delete(txnId)
        restockIds.delete(txnId)
        reviewIds.delete(txnId)
      }
    } else if (override === 'this was me') {
      charge.action = 'allow'
      if (settled) {
        humanIds.add(txnId)
        agentIds.delete(txnId)
        restockIds.delete(txnId)
        reviewIds.delete(txnId)
      }
    } else if (override === 'trust this agent') {
      charge.action = 'allow'
      if (settled) {
        agentIds.add(txnId)
        humanIds.delete(txnId)
        reviewIds.delete(txnId)
        // Keep existing restock status; do not invent it for a previously blocked row.
      }
    }
  }

  const blockedSettled = next.per_charge.filter((c) => c.status === 'settled' && c.action === 'block')
  const restockSettled = next.per_charge.filter((c) => c.status === 'settled' && restockIds.has(c.txn_id))
  const reviewSettled = next.per_charge.filter(
    (c) => c.status === 'settled' && reviewIds.has(c.txn_id) && c.action === 'review',
  )

  const settled_human_usd = sumAmounts(next.per_charge.filter((c) => humanIds.has(c.txn_id)))
  const settled_agent_usd = sumAmounts(next.per_charge.filter((c) => agentIds.has(c.txn_id)))
  const settled_total_usd = round2(settled_human_usd + settled_agent_usd)

  return {
    ...next,
    settled_human_usd,
    settled_agent_usd,
    settled_total_usd,
    dollars_blocked: sumAmounts(blockedSettled),
    restocks_allowed: sumAmounts(restockSettled),
    review_only_usd: sumAmounts(reviewSettled),
    blocked_txn_ids: [...new Set(blockedSettled.map((c) => c.txn_id))],
    allowed_restock_txn_ids: [...new Set(restockSettled.map((c) => c.txn_id))],
    review_txn_ids: [...new Set(reviewSettled.map((c) => c.txn_id))],
  }
}
