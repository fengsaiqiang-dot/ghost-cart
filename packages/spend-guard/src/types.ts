// GhostCart spend-guard: core types
// These are the contracts between the demo data, scoring engine, and policy engine.

// ── Payment ledger row (from payments.csv) ──────────────────────────────────

export type PaymentStatus = 'settled' | 'failed' | 'blocked' | 'retried'
export type PaymentInstrument =
  | 'apple_pay'
  | 'physical_card'
  | 'virtual_card'
  | 'link_agent_token'
  | 'other'

export interface PaymentRow {
  txn_id: string
  timestamp_iso: string
  merchant: string
  merchant_id: string
  amount_usd: number
  currency: string
  status: PaymentStatus
  payment_instrument: PaymentInstrument
  instrument_last4: string
  auth_id: string
  category: string
  sku: string
  item_title: string
  source: string
}

// ── Trace event (from traces.json) ──────────────────────────────────────────

export type TraceOutcome = 'ok' | 'blocked' | 'error' | 'checkout'

export interface TraceEvent {
  event_id: string
  txn_id: string | null
  timestamp_iso: string
  // actor is fixture annotation only — scoring must NOT read this field
  actor: string
  ua: string
  path: string
  referrer: string | null
  dwell_ms: number
  outcome: TraceOutcome
  error_code: string | null
  retry_of: string | null
  notes: string
}

// ── Receipt stub (parsed from receipts/) ────────────────────────────────────

export interface ReceiptStub {
  txn_id: string
  merchant: string
  amount_usd: number | null
  timestamp_iso: string | null
  raw: string
}

// ── Dossier pack (all three files combined) ──────────────────────────────────

export interface DossierPack {
  id: string
  manifest: DossierManifest
  payments: PaymentRow[]
  traces: TraceEvent[]
  receipts: ReceiptStub[]
  profile: ProfileBaseline
}

export interface DossierManifest {
  id: string
  dossier_number: number
  title: string
  title_en: string
  timezone: string
  currency: string
  shopping_weekend: {
    thanksgiving: string
    black_friday: string
    headline_charge_local: string
  }
  disclaimer: string
  reference_policy: string
}

export interface ProfileBaseline {
  usual_instruments: PaymentInstrument[]
  authorized_restock_instrument: PaymentInstrument
  authorized_restock_last4: string
  authorized_restock_auth_id: string
  usual_categories: string[]
  typical_single_charge_ceiling_usd: number
  typical_checkout_dwell_ms: { min: number; max: number }
  typical_hours_local: { start: string; end: string }
}

// ── Scoring output ───────────────────────────────────────────────────────────

export type DiagnosisTag =
  | 'Sleepwalk Spend'
  | 'Machine-Gun Checkout'
  | 'Blocked & Furious'
  | 'Ghost Token'

export interface ScoredCharge {
  txn_id: string
  payment: PaymentRow
  traces: TraceEvent[]
  receipt: ReceiptStub | null
  /** 0–100: how much this looks like an agent action (not runaway risk) */
  agentScore: number
  /** 0–100: runaway risk — only high when anomalous beyond agent-like behavior */
  runawayScore: number
  label: 'looks like you' | 'looks like an agent'
  tags: DiagnosisTag[]
  /** Rule ids and source field names cited for each signal */
  citations: ScoreCitation[]
  stitch: StitchStatus
  /** Burst event_ids linked as upstream evidence (for Blocked & Furious card) */
  upstreamBurstEvents?: string[]
}

export interface ScoreCitation {
  ruleId: string
  field: string
  value: string | number
  note: string
}

export type StitchStatus =
  | { sources: 3; badge: '3/3' }
  | { sources: 2; badge: '2/3'; missing: 'receipt' | 'trace' | 'payment' }
  | { sources: 1; badge: '1/3'; missing: string[] }

// ── Policy schema ────────────────────────────────────────────────────────────

export type PolicyAction = 'block' | 'allow' | 'review'

export interface PolicyRule {
  id: string
  action: PolicyAction
  priority: number
  when: string
  applies_to_status: PaymentStatus[]
  categories?: string[]
  max_amount_usd?: number
  min_amount_usd?: number
  required_instrument?: {
    payment_instrument: PaymentInstrument
    instrument_last4: string
    auth_id: string
  }
}

export interface PolicyBaseline {
  typical_single_charge_ceiling_usd: number
  usual_hours_local: { start: string; end: string }
  usual_categories: string[]
  usual_instruments: PaymentInstrument[]
  authorized_restock_instrument: PaymentInstrument
  authorized_restock_last4: string
  grocery_auto_allow_cap_usd: number
  second_look_over_usd: number
  allow_categories: string[]
}

export interface SpendPolicy {
  policy_id: string
  title: string
  currency: string
  timezone: string
  disclaimer: string
  plain_language: string[]
  baseline: PolicyBaseline
  rules: PolicyRule[]
  replay: {
    dollars_blocked: string
    restocks_allowed: string
    notes: string
  }
}

// ── Replay output ────────────────────────────────────────────────────────────

export interface ReplayResult {
  policy_id: string
  settled_human_usd: number
  settled_agent_usd: number
  settled_total_usd: number
  dollars_blocked: number
  restocks_allowed: number
  review_only_usd: number
  blocked_txn_ids: string[]
  allowed_restock_txn_ids: string[]
  review_txn_ids: string[]
  per_charge: ReplayCharge[]
}

export interface ReplayCharge {
  txn_id: string
  amount_usd: number
  status: PaymentStatus
  action: PolicyAction | 'pass'
  matched_rule_id: string | null
}

// ── User override ────────────────────────────────────────────────────────────

export type UserOverride = 'this was me' | 'trust this agent' | 'block'

export interface ChargeOverride {
  txn_id: string
  override: UserOverride
  timestamp: string
}
