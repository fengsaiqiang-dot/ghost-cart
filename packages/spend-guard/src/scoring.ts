/**
 * GhostCart scoring engine.
 *
 * INVARIANTS (enforced here):
 *  - Never reads traces.actor or expected.json
 *  - Scores observable fields only: ua, path, dwell_ms, outcome, timing,
 *    payment_instrument, instrument_last4, category, amount_usd
 *  - agentScore and runawayScore are independent
 *  - Machine-Gun Checkout requires ≥3 attempts in 5 s or dwell_ms < 1000 in burst
 *  - dwell_ms < 15000 alone adds to agentScore only, never runawayScore
 */

import type {
  PaymentRow,
  TraceEvent,
  ReceiptStub,
  ProfileBaseline,
  ScoredCharge,
  DiagnosisTag,
  ScoreCitation,
  StitchStatus,
  PaymentInstrument,
} from './types'
import { identifyFallbackMerchants } from './replay'

/** Normalize a raw profile.json (which stores instruments as objects) into ProfileBaseline. */
export function normalizeProfile(raw: {
  usual_instruments: Array<{ payment_instrument: PaymentInstrument; instrument_last4: string; auth_id: string; notes?: string }>
  usual_categories: string[]
  typical_single_charge_ceiling_usd: number
  typical_checkout_dwell_ms: { min: number; max: number }
  typical_hours_local: { start: string; end: string }
}): ProfileBaseline {
  const restockEntry = raw.usual_instruments.find((i) => i.payment_instrument === 'virtual_card')
  return {
    usual_instruments: raw.usual_instruments.map((i) => i.payment_instrument),
    authorized_restock_instrument: restockEntry?.payment_instrument ?? 'virtual_card',
    authorized_restock_last4: restockEntry?.instrument_last4 ?? '2222',
    authorized_restock_auth_id: restockEntry?.auth_id ?? 'vc_restock_2222',
    usual_categories: raw.usual_categories,
    typical_single_charge_ceiling_usd: raw.typical_single_charge_ceiling_usd,
    typical_checkout_dwell_ms: raw.typical_checkout_dwell_ms,
    typical_hours_local: raw.typical_hours_local,
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseLocalHour(isoString: string): number {
  // Extract hour from the offset-aware ISO string directly (no Intl needed in tests)
  const d = new Date(isoString)
  // Offset minutes embedded in the string (e.g. -05:00 → -300)
  const m = isoString.match(/([+-])(\d{2}):(\d{2})$/)
  if (!m) return d.getUTCHours()
  const sign = m[1] === '+' ? 1 : -1
  const offsetMin = sign * (parseInt(m[2]) * 60 + parseInt(m[3]))
  const localMs = d.getTime() + offsetMin * 60000
  return new Date(localMs).getUTCHours()
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function isInsideHours(isoString: string, start: string, end: string): boolean {
  const hour = parseLocalHour(isoString)
  const minute = new Date(isoString).getUTCMinutes()
  // Use embedded offset for local minute
  const m = isoString.match(/([+-])(\d{2}):(\d{2})$/)
  let localMin = hour * 60 + minute
  if (m) {
    const sign = m[1] === '+' ? 1 : -1
    const offsetMin = sign * (parseInt(m[2]) * 60 + parseInt(m[3]))
    const d = new Date(isoString)
    const localMs = d.getTime() + offsetMin * 60000
    const ld = new Date(localMs)
    localMin = ld.getUTCHours() * 60 + ld.getUTCMinutes()
  }
  const startMin = timeToMinutes(start)
  const endMin = timeToMinutes(end)
  return localMin >= startMin && localMin <= endMin
}

function isAgentUA(ua: string): boolean {
  if (!ua) return false
  const low = ua.toLowerCase()
  // Keyword checks only. Do not treat ordinary Mozilla/Safari/Chrome UAs as agents.
  return (
    low.includes('bot') ||
    low.includes('agent') ||
    low.includes('automation') ||
    low.includes('restockbot') ||
    low.includes('cartrunner') ||
    low.includes('crawler') ||
    low.includes('spider')
  )
}

// ── Machine-Gun burst detection ──────────────────────────────────────────────

/**
 * Returns event_ids of the Machine-Gun burst cluster, or [] if no burst qualifies.
 * Requires ≥3 attempts within 5000 ms, OR any attempt with dwell_ms < 1000 in that window.
 * dwell_ms < 15000 alone is NOT sufficient.
 */
export function detectMachineGunBurst(traces: TraceEvent[]): string[] {
  const attempts = traces
    .filter(
      (t) =>
        t.outcome === 'blocked' ||
        t.outcome === 'error' ||
        (t.outcome === 'checkout' && t.dwell_ms < 1000),
    )
    .sort((a, b) => new Date(a.timestamp_iso).getTime() - new Date(b.timestamp_iso).getTime())

  if (attempts.length < 2) return []

  for (let i = 0; i < attempts.length; i++) {
    const windowStart = new Date(attempts[i].timestamp_iso).getTime()
    const inWindow = attempts.filter(
      (a) => new Date(a.timestamp_iso).getTime() - windowStart <= 5000,
    )
    const hasSubSecond = inWindow.some((a) => a.dwell_ms < 1000)
    if (inWindow.length >= 3 || hasSubSecond) {
      return inWindow.map((a) => a.event_id)
    }
  }
  return []
}

// ── Per-charge scorer ────────────────────────────────────────────────────────

export function scoreCharge(
  payment: PaymentRow,
  allTraces: TraceEvent[],
  allReceipts: ReceiptStub[],
  profile: ProfileBaseline,
  burstEventIds: string[],
  blockedMerchantIds: Set<string>,
): ScoredCharge {
  // Only settled/failed/blocked/retried — all pass through; score drives the label
  const txTraces = allTraces.filter((t) => t.txn_id === payment.txn_id)
  const txReceipt = allReceipts.find((r) => r.txn_id === payment.txn_id) ?? null

  const citations: ScoreCitation[] = []
  const tags: DiagnosisTag[] = []
  let agentScore = 0
  let runawayScore = 0

  // ── Signal 1: Payment instrument ────────────────────────────────────────
  const isUsualInstrument = profile.usual_instruments.includes(payment.payment_instrument)
  const isRestockCard =
    payment.payment_instrument === profile.authorized_restock_instrument &&
    payment.instrument_last4 === profile.authorized_restock_last4

  if (payment.payment_instrument === 'link_agent_token') {
    agentScore += 35
    citations.push({
      ruleId: 'AGENT_INSTRUMENT',
      field: 'payments.payment_instrument',
      value: payment.payment_instrument,
      note: 'link_agent_token is not a usual human instrument',
    })
    // Ghost Token: legacy token not matching the authorized restock card
    if (!isRestockCard) {
      agentScore += 10
      runawayScore += 20
      tags.push('Ghost Token')
      citations.push({
        ruleId: 'GHOST_TOKEN',
        field: 'payments.auth_id',
        value: payment.auth_id,
        note: 'auth_id does not match authorized restock instrument; legacy or unrecognized token',
      })
    }
  } else if (isRestockCard) {
    agentScore += 20
    citations.push({
      ruleId: 'RESTOCK_INSTRUMENT',
      field: 'payments.instrument_last4',
      value: payment.instrument_last4,
      note: 'Authorized restock virtual card — not Ghost Token',
    })
  } else if (!isUsualInstrument) {
    agentScore += 15
    citations.push({
      ruleId: 'UNUSUAL_INSTRUMENT',
      field: 'payments.payment_instrument',
      value: payment.payment_instrument,
      note: 'Instrument not in profile.usual_instruments',
    })
  }

  // ── Signal 2: UA / path ──────────────────────────────────────────────────
  const firstTrace = txTraces[0]
  if (firstTrace) {
    if (isAgentUA(firstTrace.ua)) {
      agentScore += 25
      citations.push({
        ruleId: 'AGENT_UA',
        field: 'traces.ua',
        value: firstTrace.ua,
        note: 'User-agent pattern matches known automation UA',
      })
    }
    if (firstTrace.path.startsWith('/api/') || firstTrace.path.startsWith('/restock/')) {
      agentScore += 10
      citations.push({
        ruleId: 'AGENT_PATH',
        field: 'traces.path',
        value: firstTrace.path,
        note: 'Path is a programmatic API or restock endpoint',
      })
    }
    // dwell_ms < 15000: agent-like signal only, never runaway on its own
    if (firstTrace.dwell_ms < 15000 && firstTrace.dwell_ms > 0) {
      agentScore += 10
      citations.push({
        ruleId: 'FAST_DWELL',
        field: 'traces.dwell_ms',
        value: firstTrace.dwell_ms,
        note: 'dwell_ms < 15000 — agent-like timing only, not runaway signal by itself',
      })
    }
  }

  // ── Signal 3: Timing (Sleepwalk Spend) ───────────────────────────────────
  const insideHours = isInsideHours(
    payment.timestamp_iso,
    profile.typical_hours_local.start,
    profile.typical_hours_local.end,
  )
  if (!insideHours) {
    runawayScore += 25
    citations.push({
      ruleId: 'OUTSIDE_HOURS',
      field: 'payments.timestamp_iso',
      value: payment.timestamp_iso,
      note: `Charge outside usual hours ${profile.typical_hours_local.start}–${profile.typical_hours_local.end} local`,
    })
    // Only tag Sleepwalk if also above ceiling
    if (payment.amount_usd > profile.typical_single_charge_ceiling_usd) {
      tags.push('Sleepwalk Spend')
      citations.push({
        ruleId: 'SLEEPWALK_SPEND',
        field: 'payments.amount_usd',
        value: payment.amount_usd,
        note: 'Outside usual hours AND above ceiling — Sleepwalk Spend',
      })
    }
  }

  // ── Signal 4: Amount / category break ───────────────────────────────────
  if (payment.amount_usd > profile.typical_single_charge_ceiling_usd) {
    runawayScore += 20
    citations.push({
      ruleId: 'CEILING_BREAK',
      field: 'payments.amount_usd',
      value: payment.amount_usd,
      note: `Exceeds profile ceiling ${profile.typical_single_charge_ceiling_usd}`,
    })
  }
  if (!profile.usual_categories.includes(payment.category)) {
    runawayScore += 10
    citations.push({
      ruleId: 'CATEGORY_BREAK',
      field: 'payments.category',
      value: payment.category,
      note: 'Category outside profile.usual_categories',
    })
  }

  // ── Signal 5: Blocked & Furious fallback ────────────────────────────────
  // Hang this tag on the settled fallback at a *different* merchant (same SKU),
  // not on a settled row at the merchant that was itself blocked.
  if (payment.status === 'settled' && blockedMerchantIds.has(payment.merchant_id)) {
    runawayScore += 30
    tags.push('Blocked & Furious')
    citations.push({
      ruleId: 'BLOCKED_FURIOUS',
      field: 'payments.merchant_id',
      value: payment.merchant_id,
      note: 'Settled fallback purchase after a platform block + retry burst at a different merchant',
    })
  }

  // ── Signal 6: Machine-Gun Checkout ──────────────────────────────────────
  // Hangs on the retry cluster row(s), not on the later settled fallback
  const isInBurst = txTraces.some((t) => burstEventIds.includes(t.event_id))
  if (isInBurst) {
    runawayScore += 25
    tags.push('Machine-Gun Checkout')
    citations.push({
      ruleId: 'MACHINE_GUN_CHECKOUT',
      field: 'traces.event_id',
      value: txTraces
        .filter((t) => burstEventIds.includes(t.event_id))
        .map((t) => t.event_id)
        .join(', '),
      note: '≥3 checkout attempts within 5 s — Machine-Gun Checkout burst',
    })
  }

  // ── Stitch status ────────────────────────────────────────────────────────
  const hasPayment = true // we always have the payment row
  const hasTrace = txTraces.length > 0
  const hasReceipt = txReceipt !== null

  let stitch: StitchStatus
  if (hasPayment && hasTrace && hasReceipt) {
    stitch = { sources: 3, badge: '3/3' }
  } else if (hasPayment && hasTrace && !hasReceipt) {
    stitch = { sources: 2, badge: '2/3', missing: 'receipt' }
  } else if (hasPayment && !hasTrace && hasReceipt) {
    stitch = { sources: 2, badge: '2/3', missing: 'trace' }
  } else {
    stitch = { sources: 1, badge: '1/3', missing: ['trace', 'receipt'] }
  }

  // ── Upstream burst evidence (for Blocked & Furious card) ─────────────────
  const upstreamBurstEvents = tags.includes('Blocked & Furious') ? burstEventIds : undefined

  // ── Label ────────────────────────────────────────────────────────────────
  const label: ScoredCharge['label'] = agentScore >= 30 ? 'looks like an agent' : 'looks like you'

  return {
    txn_id: payment.txn_id,
    payment,
    traces: txTraces,
    receipt: txReceipt,
    agentScore: Math.min(100, agentScore),
    runawayScore: Math.min(100, runawayScore),
    label,
    tags,
    citations,
    stitch,
    upstreamBurstEvents,
  }
}

// ── Full dossier scorer ───────────────────────────────────────────────────────

export function scoreDossier(
  payments: PaymentRow[],
  traces: TraceEvent[],
  receipts: ReceiptStub[],
  profile: ProfileBaseline,
): ScoredCharge[] {
  // Detect Machine-Gun burst across all traces
  const burstEventIds = detectMachineGunBurst(traces)

  // Fallback merchants: settled at a different merchant after the same SKU was blocked/retried.
  // Do not use the blocked merchant's own id — VoltBazaar is voltbazaar, not amzn-like-001.
  const fallbackMerchantIds = identifyFallbackMerchants(payments)

  return payments.map((payment) =>
    scoreCharge(payment, traces, receipts, profile, burstEventIds, fallbackMerchantIds),
  )
}
