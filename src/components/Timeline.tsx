import { useState } from 'react'
import type { ScoredCharge, ChargeOverride, DiagnosisTag, UserOverride, ReplayResult } from '@spend-guard/types'
import type { StitchState } from '../hooks/useDossier'
import { formatMoney, formatTime, formatInstrument, formatStitch, STITCH_BADGE_CLASS } from '../lib/format'

const TAG_COLORS: Record<DiagnosisTag, string> = {
  'Sleepwalk Spend': 'text-purple-800 border-purple-200 bg-purple-50',
  'Machine-Gun Checkout': 'text-red-800 border-red-200 bg-red-50',
  'Blocked & Furious': 'text-orange-800 border-orange-200 bg-orange-50',
  'Ghost Token': 'text-amber-800 border-amber-200 bg-amber-50',
}

const OVERRIDE_BUTTONS: { value: UserOverride; label: string }[] = [
  { value: 'this was me', label: 'This was me' },
  { value: 'trust this agent', label: 'Trust this agent' },
  { value: 'block', label: 'Block' },
]

interface Props {
  scored: ScoredCharge[]
  overrides: ChargeOverride[]
  stitchState: StitchState
  onOverride: (txn_id: string, override: ChargeOverride['override']) => void
  onStitch?: () => void
  effectiveReplay?: ReplayResult | null
}

function effectiveLabel(charge: ScoredCharge, override?: UserOverride): ScoredCharge['label'] {
  if (override === 'this was me') return 'looks like you'
  if (override === 'trust this agent' || override === 'block') return 'looks like an agent'
  return charge.label
}

function railClass(charge: ScoredCharge, label: ScoredCharge['label'], wouldBlock: boolean) {
  const isEvidence = charge.payment.status !== 'settled'
  if (isEvidence) return 'border-l-4 border-l-slate-500'
  if (wouldBlock) return 'border-l-4 border-l-rose-500'
  if (label === 'looks like you') return 'border-l-4 border-l-sky-400'
  if (charge.runawayScore >= 25 || charge.tags.length > 0) return 'border-l-4 border-l-rose-400'
  return 'border-l-4 border-l-emerald-400'
}

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-ghost-line rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-sm text-ghost-muted w-8 text-right font-mono tabular-nums">{value}</span>
    </div>
  )
}

export default function Timeline({
  scored,
  overrides,
  stitchState,
  onOverride,
  onStitch,
  effectiveReplay,
}: Props) {
  const overrideMap = Object.fromEntries(overrides.map((o) => [o.txn_id, o.override]))
  const [flashId, setFlashId] = useState<string | null>(null)
  const stitched = stitchState === 'stitched'

  const sorted = [...scored].sort(
    (a, b) => new Date(a.payment.timestamp_iso).getTime() - new Date(b.payment.timestamp_iso).getTime(),
  )
  const settledRows = sorted.filter((s) => s.payment.status === 'settled')
  const visible = stitched ? sorted : settledRows

  const rawSettledTotal = settledRows.reduce((sum, s) => sum + s.payment.amount_usd, 0)
  const totalSettled =
    stitched && effectiveReplay ? effectiveReplay.settled_total_usd : rawSettledTotal

  const markedYou = overrides.filter((o) => o.override === 'this was me').length
  const wouldBlock = overrides.filter((o) => o.override === 'block').length
  const trusted = overrides.filter((o) => o.override === 'trust this agent').length

  function handleOverride(txn_id: string, value: UserOverride) {
    onOverride(txn_id, value)
    setFlashId(txn_id)
    window.setTimeout(() => {
      setFlashId((current) => (current === txn_id ? null : current))
    }, 600)
  }

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5 items-stretch">
        <div className="desk-card px-4 py-3 text-sm flex flex-col justify-center min-h-[76px]">
          <div className="text-ghost-muted text-[13px]">Settled total</div>
          <div className="text-ghost-ink text-xl font-semibold font-mono tabular-nums">{formatMoney(totalSettled)}</div>
        </div>
        <div className="desk-card px-4 py-3 text-sm flex flex-col justify-center min-h-[76px]">
          <div className="text-ghost-muted text-[13px]">Charges</div>
          <div className="text-ghost-ink text-xl font-semibold">{settledRows.length} settled</div>
        </div>
        {stitched ? (
          <div className="desk-card px-4 py-3 text-sm flex flex-col justify-center min-h-[76px]">
            <div className="text-ghost-muted text-[13px]">Blocked attempts</div>
            <div className="text-ghost-ink text-xl font-semibold">
              {sorted.filter((s) => s.payment.status !== 'settled').length}
              {sorted.some((s) => s.payment.status !== 'settled') ? ' (not billed)' : ''}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onStitch}
            className="desk-card border-amber-300 px-4 py-3 text-sm text-amber-800 flex items-center min-h-[76px] text-left hover:bg-amber-50 transition-colors lg:col-span-2"
          >
            ↑ Click “Stitch” above to link these 3 records
          </button>
        )}
      </div>

      {stitched && overrides.length > 0 && (
        <div className="desk-card px-4 py-3 mb-5 text-sm text-ghost-ink border-sky-200 bg-sky-50">
          <span className="font-medium">Your notes:</span>{' '}
          {markedYou} marked as you · {wouldBlock} would block · {trusted} trusted
        </div>
      )}

      {!stitched && (
        <p className="text-[13px] text-ghost-muted mb-3">
          Unlinked bank entry — click Stitch above to pull in logs and receipts
        </p>
      )}

      <div className="space-y-4">
        {visible.map((charge) => {
          if (!stitched) {
            return (
              <div key={charge.txn_id} className="desk-card p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-ghost-ink font-semibold text-base">{charge.payment.merchant}</div>
                    <div className="text-ghost-muted mt-1 text-[13px]">{formatTime(charge.payment.timestamp_iso)}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-ghost-ink font-semibold text-lg font-mono tabular-nums">
                      {formatMoney(charge.payment.amount_usd)}
                    </div>
                    <div className="mt-1 inline-block text-[13px] text-ghost-muted bg-ghost-raised border border-ghost-line rounded-full px-2 py-0.5">
                      {formatInstrument(charge.payment.payment_instrument, charge.payment.instrument_last4)}
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          const override = overrideMap[charge.txn_id]
          const label = effectiveLabel(charge, override)
          const isAgent = label === 'looks like an agent'
          const isEvidence = charge.payment.status !== 'settled'
          const riskAmount = charge.runawayScore >= 25 || charge.tags.length > 0
          const markedBlock = override === 'block'
          const flashing = flashId === charge.txn_id

          return (
            <div
              key={charge.txn_id}
              className={`flex gap-4 ${isAgent ? 'pl-8 md:pl-16' : 'pr-8 md:pr-16'}`}
            >
              {!isAgent && (
                <div className="flex-shrink-0 w-16 text-right">
                  <span className="text-sm text-sky-800 font-medium">YOU</span>
                </div>
              )}

              <div
                className={`flex-1 border rounded-lg p-4 text-sm shadow-desk transition-all ${railClass(charge, label, markedBlock)} ${
                  flashing ? 'card-flash border-ghost-accent' : ''
                } ${
                  isEvidence
                    ? 'border-ghost-line bg-ghost-raised/80 opacity-90'
                    : markedBlock
                    ? 'border-red-300 bg-red-50'
                    : charge.runawayScore >= 50 && !override
                    ? 'border-red-200 bg-red-50'
                    : charge.runawayScore >= 25 && !override
                    ? 'border-amber-200 bg-amber-50'
                    : isAgent
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-ghost-border bg-ghost-surface'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-ghost-ink font-semibold text-base">{charge.payment.merchant}</span>
                      {isEvidence && (
                        <span className="text-ghost-muted border border-ghost-line px-1.5 py-0.5 rounded text-[13px]">
                          {charge.payment.status} · evidence only
                        </span>
                      )}
                      <span className={`px-1.5 py-0.5 rounded text-[13px] ${STITCH_BADGE_CLASS}`}>
                        {formatStitch(charge.stitch)}
                      </span>
                      {markedBlock && (
                        <span className="text-[13px] font-medium text-white bg-ghost-danger px-2 py-0.5 rounded">
                          Would block under your note
                        </span>
                      )}
                    </div>
                    <div className="text-ghost-muted mt-1 text-[13px]">{formatTime(charge.payment.timestamp_iso)}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {!isEvidence && (
                      <div className={`font-semibold text-lg font-mono tabular-nums ${riskAmount ? 'text-ghost-danger' : 'text-ghost-ink'}`}>
                        {formatMoney(charge.payment.amount_usd)}
                      </div>
                    )}
                    <div className="mt-1 inline-block text-[13px] text-ghost-muted bg-ghost-raised border border-ghost-line rounded-full px-2 py-0.5">
                      {formatInstrument(charge.payment.payment_instrument, charge.payment.instrument_last4)}
                    </div>
                  </div>
                </div>

                {charge.payment.item_title && (
                  <div className="text-slate-600 mb-3 truncate">{charge.payment.item_title}</div>
                )}

                {charge.tags.length > 0 && (
                  <div className="flex gap-1.5 flex-wrap mb-3">
                    {charge.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`border px-2 py-0.5 rounded text-[13px] ${TAG_COLORS[tag]}`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-3">
                  <div>
                    <div className="text-ghost-muted mb-1 text-[13px]">Agent-like</div>
                    <ScoreBar value={charge.agentScore} color="bg-blue-500" />
                  </div>
                  <div>
                    <div className="text-ghost-muted mb-1 text-[13px]">Runaway risk</div>
                    <ScoreBar value={charge.runawayScore} color="bg-red-500" />
                  </div>
                </div>

                <div className="mb-2 text-sm text-ghost-muted">
                  Verdict:{' '}
                  <span className={isAgent ? 'text-orange-800 font-medium' : 'text-sky-800 font-medium'}>
                    {label}
                  </span>
                </div>

                {charge.citations.length > 0 && (
                  <details className="text-ghost-muted mt-2">
                    <summary className="cursor-pointer hover:text-ghost-ink text-[13px]">
                      {charge.citations.length} signal{charge.citations.length !== 1 ? 's' : ''} cited
                    </summary>
                    <ul className="mt-1 space-y-1 pl-2 border-l border-ghost-border">
                      {charge.citations.map((c, i) => (
                        <li key={i} className="text-[13px]">
                          <span className="text-ghost-danger font-mono">[{c.ruleId}]</span>{' '}
                          <span className="text-ghost-muted">{c.field}=</span>
                          <span className="text-slate-700">{String(c.value).slice(0, 60)}</span>
                          {' — '}
                          <span className="text-ghost-dim">{c.note}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                {charge.upstreamBurstEvents && charge.upstreamBurstEvents.length > 0 && (
                  <div className="mt-2 text-sm border-t border-ghost-border pt-2">
                    <span className="text-orange-800">↑ Upstream burst:</span>{' '}
                    <span className="text-ghost-muted font-mono">{charge.upstreamBurstEvents.join(', ')}</span>
                  </div>
                )}

                {!isEvidence && (
                  <div className="mt-3 pt-3 border-t border-ghost-line">
                    <div className="text-[13px] text-ghost-muted mb-1.5">Your call</div>
                    <div className="flex gap-2 flex-wrap">
                      {OVERRIDE_BUTTONS.map((o) => (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => handleOverride(charge.txn_id, o.value)}
                          className={`text-sm font-medium px-3 py-1.5 rounded border transition-colors ${
                            override === o.value
                              ? 'bg-ghost-accent border-ghost-accent text-white shadow-sm'
                              : 'border-ghost-border bg-ghost-surface text-ghost-ink hover:border-ghost-ink hover:bg-ghost-ink hover:text-white'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {isAgent && (
                <div className="flex-shrink-0 w-16">
                  <span className="text-sm text-orange-800 font-medium">AGENT</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
