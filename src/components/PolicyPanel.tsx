import { useEffect, useState } from 'react'
import type { PaymentRow, SpendPolicy, ReplayResult, ScoredCharge, ChargeOverride } from '@spend-guard/types'
import { generateMcpInterceptorSnippet } from '@spend-guard/mcp-interceptor'
import { computeReplay } from '@spend-guard/replay'
import { applyOverridesToReplay } from '../lib/applyOverridesToReplay'
import { formatMoney } from '../lib/format'

interface Props {
  policy: SpendPolicy
  replay: ReplayResult
  baselineReplay: ReplayResult
  scored: ScoredCharge[]
  payments: PaymentRow[]
  overrides: ChargeOverride[]
  clearOverrides: () => void
}

const CEILING_MIN = 0
const CEILING_MAX = 20000

export default function PolicyPanel({
  policy,
  baselineReplay,
  scored,
  payments,
  overrides,
  clearOverrides,
}: Props) {
  const [copied, setCopied] = useState(false)
  const [livePolicy, setLivePolicy] = useState(policy)
  const [liveBaseline, setLiveBaseline] = useState(baselineReplay)
  const [recalcFlash, setRecalcFlash] = useState(false)
  const [ceilingDraft, setCeilingDraft] = useState(
    String(policy.baseline.typical_single_charge_ceiling_usd),
  )

  useEffect(() => {
    setLivePolicy(policy)
    setLiveBaseline(baselineReplay)
    setRecalcFlash(false)
    setCeilingDraft(String(policy.baseline.typical_single_charge_ceiling_usd))
  }, [policy, baselineReplay])

  const liveReplay = applyOverridesToReplay(liveBaseline, overrides)

  const policyJson = JSON.stringify(livePolicy, null, 2)
  const snippet = generateMcpInterceptorSnippet(livePolicy)
  const ceiling = livePolicy.baseline.typical_single_charge_ceiling_usd

  function applyCeiling(raw: number) {
    if (!Number.isFinite(raw)) {
      setCeilingDraft(String(ceiling))
      return
    }
    const value = Math.min(CEILING_MAX, Math.max(CEILING_MIN, Math.round(raw)))
    setCeilingDraft(String(value))
    if (value === ceiling) return
    const next: SpendPolicy = {
      ...livePolicy,
      baseline: {
        ...livePolicy.baseline,
        typical_single_charge_ceiling_usd: value,
      },
    }
    setLivePolicy(next)
    setLiveBaseline(computeReplay(payments, next))
    setRecalcFlash(true)
    window.setTimeout(() => setRecalcFlash(false), 1500)
  }

  function downloadPolicy() {
    const blob = new Blob([policyJson], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'spend-policy.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function copySnippet() {
    navigator.clipboard.writeText(snippet).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const _topCharge = scored
    .filter((s) => s.payment.status === 'settled')
    .sort((a, b) => b.payment.amount_usd - a.payment.amount_usd)[0]
  void _topCharge

  const settledReplay = liveReplay.per_charge.filter((c) => c.status === 'settled')

  return (
    <div className="space-y-6">
      <div className="desk-card p-5">
        <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
          <div className="text-[13px] text-ghost-muted">
            REPLAY · computed from pack + policy · never hard-coded
          </div>
          {recalcFlash && (
            <div className="text-[13px] font-medium text-amber-800 bg-amber-100 border border-amber-200 rounded px-2 py-0.5">
              Recalculated just now
            </div>
          )}
        </div>
        <div className="mb-4 rounded-md border border-ghost-border bg-ghost-raised px-3 py-3">
          <label htmlFor="max-single-charge" className="block text-sm font-medium text-ghost-ink mb-1">
            Max single charge (USD)
          </label>
          <p className="text-[13px] text-ghost-muted mb-2">
            Changes the typical single-charge ceiling used by the block rules. Totals below update immediately.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              id="max-single-charge"
              type="range"
              min={CEILING_MIN}
              max={CEILING_MAX}
              step={50}
              value={ceiling}
              onChange={(e) => applyCeiling(Number(e.target.value))}
              className="flex-1 min-w-[180px] accent-ghost-accent"
            />
            <input
              type="number"
              min={CEILING_MIN}
              max={CEILING_MAX}
              step={50}
              value={ceilingDraft}
              onChange={(e) => setCeilingDraft(e.target.value)}
              onBlur={() => applyCeiling(Number(ceilingDraft))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur()
                }
              }}
              className="w-28 border border-ghost-border rounded px-2 py-1.5 text-sm font-mono tabular-nums text-ghost-ink bg-ghost-surface"
            />
          </div>
        </div>
        {overrides.length > 0 && (
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-sm text-ghost-ink">
                Includes your manual verdicts{' '}
                <button
                  type="button"
                  onClick={clearOverrides}
                  className="text-sm font-medium text-ghost-accent underline underline-offset-2 hover:text-red-700"
                >
                  Reset
                </button>
              </div>
              <div className="text-[13px] text-ghost-muted mt-0.5">
                Rules-only: {formatMoney(liveBaseline.settled_total_usd)} settled · {formatMoney(liveBaseline.dollars_blocked)} blocked
              </div>
            </div>
          </div>
        )}
        <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 ${recalcFlash ? 'recalc-flash rounded-md' : ''}`}>
          <div>
            <div className="text-ghost-muted text-[13px] mb-1">Settled total</div>
            <div className="text-ghost-ink font-semibold text-xl font-mono tabular-nums">{formatMoney(liveReplay.settled_total_usd)}</div>
          </div>
          <div>
            <div className="text-ghost-muted text-[13px] mb-1">Human spend</div>
            <div className="text-sky-800 font-semibold text-xl font-mono tabular-nums">{formatMoney(liveReplay.settled_human_usd)}</div>
          </div>
          <div>
            <div className="text-ghost-muted text-[13px] mb-1">Agent spend</div>
            <div className="text-orange-800 font-semibold text-xl font-mono tabular-nums">{formatMoney(liveReplay.settled_agent_usd)}</div>
          </div>
          <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2">
            <div className="text-ghost-muted text-[13px] mb-1">↓ Dollars blocked</div>
            <div className="text-ghost-danger font-semibold text-xl font-mono tabular-nums">{formatMoney(liveReplay.dollars_blocked)}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <div className="rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2">
            <div className="text-ghost-muted text-[13px] mb-1">Restocks allowed</div>
            <div className="text-ghost-green font-semibold text-lg font-mono tabular-nums">{formatMoney(liveReplay.restocks_allowed)}</div>
            <div className="text-ghost-muted text-[13px]">{liveReplay.allowed_restock_txn_ids.join(', ') || 'none'}</div>
          </div>
          <div>
            <div className="text-ghost-muted text-[13px] mb-1">Blocked txns</div>
            <div className="text-ghost-danger font-mono text-sm break-all">{liveReplay.blocked_txn_ids.join(', ') || 'none'}</div>
          </div>
        </div>
      </div>

      <div className="desk-card p-5">
        <div className="text-[13px] text-ghost-muted mb-3">PER-CHARGE REPLAY</div>
        <div className="hidden md:grid grid-cols-[1.2fr_110px_90px_1.5fr] gap-3 text-[13px] text-ghost-muted mb-1 px-2 font-medium">
          <div>Transaction</div>
          <div className="text-right">Amount</div>
          <div>Action</div>
          <div>Rule</div>
        </div>
        <div>
          {settledReplay.map((charge, i) => (
            <div
              key={charge.txn_id}
              className={`grid grid-cols-1 md:grid-cols-[1.2fr_110px_90px_1.5fr] gap-2 md:gap-3 items-center py-2 px-2 rounded text-sm ${
                charge.action === 'block'
                  ? 'bg-red-50'
                  : i % 2 === 1
                    ? 'bg-[#EFEBE3]/80'
                    : ''
              }`}
            >
              <span className="text-slate-700 font-mono truncate">{charge.txn_id}</span>
              <span className="text-ghost-ink text-right font-mono tabular-nums font-semibold">
                {formatMoney(charge.amount_usd)}
              </span>
              <span
                className={`w-fit px-2 py-0.5 rounded border text-[13px] ${
                  charge.action === 'block'
                    ? 'text-ghost-danger border-red-200'
                    : charge.action === 'allow'
                    ? 'text-ghost-green border-emerald-200'
                    : charge.action === 'review'
                    ? 'text-amber-800 border-amber-300'
                    : 'text-ghost-muted border-ghost-border'
                }`}
              >
                {charge.action}
              </span>
              <span className="text-ghost-muted font-mono truncate">{charge.matched_rule_id ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="desk-card p-5">
        <div className="text-[13px] text-ghost-muted mb-3">ACTIVE RULES · {livePolicy.policy_id}</div>
        <ul>
          {livePolicy.rules.map((rule) => (
            <li key={rule.id} className="text-sm border-b border-ghost-border last:border-b-0 py-2.5">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span
                  className={`border px-1.5 py-0.5 rounded text-[13px] ${
                    rule.action === 'block'
                      ? 'text-ghost-danger border-red-200'
                      : rule.action === 'allow'
                      ? 'text-ghost-green border-emerald-200'
                      : 'text-amber-800 border-amber-300'
                  }`}
                >
                  {rule.action.toUpperCase()}
                </span>
                <span className="text-ghost-ink font-medium font-mono">{rule.id}</span>
                <span className="text-ghost-muted text-[13px]">p={rule.priority}</span>
              </div>
              <div className="text-slate-700 pl-1 leading-6">{rule.when}</div>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex gap-3 flex-wrap">
        <button
          onClick={downloadPolicy}
          className="text-sm bg-ghost-surface border border-ghost-border text-ghost-ink px-4 py-2 rounded hover:border-ghost-ink hover:bg-ghost-raised transition-colors"
        >
          ↓ Export spend-policy.json
        </button>
        <button
          onClick={copySnippet}
          className="text-sm bg-ghost-surface border border-ghost-border text-ghost-ink px-4 py-2 rounded hover:border-ghost-ink hover:bg-ghost-raised transition-colors"
        >
          {copied ? '✓ Copied!' : '⧉ Copy MCP interceptor snippet'}
        </button>
      </div>

      <div className="desk-card overflow-hidden">
        <div className="text-[13px] text-ghost-muted px-4 py-2 border-b border-ghost-border">
          MCP INTERCEPTOR SNIPPET · paste-ready · from packages/spend-guard/
        </div>
        <pre className="text-[13px] font-mono text-slate-700 p-4 bg-ghost-raised overflow-x-auto max-h-64">
          {snippet.slice(0, 800)}…
        </pre>
      </div>
    </div>
  )
}
