/**
 * GhostCart replay engine.
 *
 * INVARIANT: All dollar figures are computed from payments + policy.
 * No literal replay totals are hard-coded here.
 * Only settled rows enter dollar totals.
 */

import type { PaymentRow, SpendPolicy, ReplayResult, ReplayCharge, PolicyAction } from './types'

/** Returns true if the charge time (ISO) is outside the policy's usual hours. */
function isOutsideHours(isoString: string, start: string, end: string): boolean {
  const m = isoString.match(/([+-])(\d{2}):(\d{2})$/)
  if (!m) return false
  const sign = m[1] === '+' ? 1 : -1
  const offsetMin = sign * (parseInt(m[2]) * 60 + parseInt(m[3]))
  const d = new Date(isoString)
  const localMs = d.getTime() + offsetMin * 60000
  const ld = new Date(localMs)
  const localMinutes = ld.getUTCHours() * 60 + ld.getUTCMinutes()
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  const startMin = sh * 60 + sm
  const endMin = eh * 60 + em
  return localMinutes < startMin || localMinutes > endMin
}

/**
 * Identify merchant_ids that are "high-retry fallback" merchants.
 * A fallback merchant is one that:
 *  - has a settled row (the actual purchase)
 *  - AND a different merchant on the same SKU had blocked/retried rows first
 */
export function identifyFallbackMerchants(payments: PaymentRow[]): Set<string> {
  const blockedSkus = new Set(
    payments
      .filter((p) => (p.status === 'blocked' || p.status === 'retried') && p.sku)
      .map((p) => p.sku),
  )
  const fallback = new Set<string>()
  payments
    .filter((p) => p.status === 'settled' && blockedSkus.has(p.sku))
    .forEach((p) => {
      // Only mark as fallback if the same SKU was also blocked at a different merchant
      const blockedAtOther = payments.some(
        (b) =>
          b.sku === p.sku &&
          (b.status === 'blocked' || b.status === 'retried') &&
          b.merchant_id !== p.merchant_id,
      )
      if (blockedAtOther) fallback.add(p.merchant_id)
    })
  return fallback
}

/** Apply the spend policy to a single settled payment row. */
function applyPolicy(
  payment: PaymentRow,
  policy: SpendPolicy,
  fallbackMerchants: Set<string>,
): { action: PolicyAction | 'pass'; matched_rule_id: string | null } {
  if (payment.status !== 'settled') {
    return { action: 'pass', matched_rule_id: null }
  }

  const baseline = policy.baseline

  // Sort rules by priority (1 = highest)
  const sorted = [...policy.rules].sort((a, b) => a.priority - b.priority)

  for (const rule of sorted) {
    if (!rule.applies_to_status.includes(payment.status)) continue

    if (rule.action === 'block') {
      if (rule.id === 'BLOCK_HIGH_RETRY_FALLBACK') {
        if (fallbackMerchants.has(payment.merchant_id)) {
          return { action: 'block', matched_rule_id: rule.id }
        }
      }
      if (rule.id === 'BLOCK_SLEEPWALK_OVER_CEILING') {
        const outside = isOutsideHours(
          payment.timestamp_iso,
          baseline.usual_hours_local.start,
          baseline.usual_hours_local.end,
        )
        if (outside && payment.amount_usd > baseline.typical_single_charge_ceiling_usd) {
          return { action: 'block', matched_rule_id: rule.id }
        }
      }
      if (rule.id === 'BLOCK_CEILING_AND_CATEGORY_BREAK') {
        const catBreak = !baseline.usual_categories.includes(payment.category)
        if (payment.amount_usd > baseline.typical_single_charge_ceiling_usd && catBreak) {
          return { action: 'block', matched_rule_id: rule.id }
        }
      }
    }

    if (rule.action === 'allow') {
      if (rule.id === 'ALLOW_GROCERY_UNDER_CAP') {
        const catMatch = rule.categories?.includes(payment.category) ?? false
        const underCap =
          rule.max_amount_usd !== undefined && payment.amount_usd <= rule.max_amount_usd
        const instMatch =
          rule.required_instrument &&
          payment.payment_instrument === rule.required_instrument.payment_instrument &&
          payment.instrument_last4 === rule.required_instrument.instrument_last4 &&
          payment.auth_id === rule.required_instrument.auth_id
        if (catMatch && underCap && instMatch) {
          return { action: 'allow', matched_rule_id: rule.id }
        }
      }
    }

    if (rule.action === 'review') {
      if (rule.id === 'SECOND_LOOK_OVER_500') {
        if (
          rule.min_amount_usd !== undefined &&
          payment.amount_usd >= rule.min_amount_usd
        ) {
          return { action: 'review', matched_rule_id: rule.id }
        }
      }
    }
  }

  return { action: 'pass', matched_rule_id: null }
}

/** Determine if a charge was placed by an agent (heuristic: instrument + UA context). */
function isAgentCharge(payment: PaymentRow): boolean {
  return (
    payment.payment_instrument === 'link_agent_token' ||
    payment.payment_instrument === 'virtual_card'
  )
}

/**
 * Run the spend policy against all payments and return computed replay figures.
 * No dollar amounts are hard-coded. All totals are summed from settled rows.
 */
export function computeReplay(payments: PaymentRow[], policy: SpendPolicy): ReplayResult {
  const fallbackMerchants = identifyFallbackMerchants(payments)

  const perCharge: ReplayCharge[] = payments.map((payment) => {
    const { action, matched_rule_id } = applyPolicy(payment, policy, fallbackMerchants)
    return {
      txn_id: payment.txn_id,
      amount_usd: payment.amount_usd,
      status: payment.status,
      action,
      matched_rule_id,
    }
  })

  const settled = payments.filter((p) => p.status === 'settled')

  const blockedTxns = perCharge.filter((c) => c.action === 'block' && c.status === 'settled')
  const allowedRestockTxns = perCharge.filter(
    (c) => c.action === 'allow' && c.status === 'settled',
  )
  const reviewTxns = perCharge.filter((c) => c.action === 'review' && c.status === 'settled')

  const dollars_blocked = blockedTxns.reduce((sum, c) => sum + c.amount_usd, 0)
  const restocks_allowed = allowedRestockTxns.reduce((sum, c) => sum + c.amount_usd, 0)
  const review_only_usd = reviewTxns.reduce((sum, c) => sum + c.amount_usd, 0)

  const settled_human_usd = settled
    .filter((p) => !isAgentCharge(p))
    .reduce((sum, p) => sum + p.amount_usd, 0)

  const settled_agent_usd = settled
    .filter((p) => isAgentCharge(p))
    .reduce((sum, p) => sum + p.amount_usd, 0)

  const settled_total_usd = settled.reduce((sum, p) => sum + p.amount_usd, 0)

  return {
    policy_id: policy.policy_id,
    settled_human_usd: round2(settled_human_usd),
    settled_agent_usd: round2(settled_agent_usd),
    settled_total_usd: round2(settled_total_usd),
    dollars_blocked: round2(dollars_blocked),
    restocks_allowed: round2(restocks_allowed),
    review_only_usd: round2(review_only_usd),
    blocked_txn_ids: blockedTxns.map((c) => c.txn_id),
    allowed_restock_txn_ids: allowedRestockTxns.map((c) => c.txn_id),
    review_txn_ids: reviewTxns.map((c) => c.txn_id),
    per_charge: perCharge,
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
