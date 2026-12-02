/**
 * Shareable autopsy receipt PNG.
 * Four punches only:
 * 1. Person vs agent spend split
 * 2. A sharp grade line (wallet breach score + witty sentence)
 * 3. The most outrageous charge (time, diagnosis, amount)
 * 4. Dollars saved on replay
 *
 * All values computed from pack + replay. Nothing is hard-coded.
 */

import { useRef } from 'react'
import type { ChargeOverride, DossierPack, ReplayResult, ScoredCharge } from '@spend-guard/types'
import { caseTitle } from '../lib/caseTitles'
import { formatMoney, formatTime } from '../lib/format'

interface Props {
  pack: DossierPack
  replay: ReplayResult
  baselineReplay: ReplayResult
  scored: ScoredCharge[]
  overrides: ChargeOverride[]
  clearOverrides: () => void
}

function noteLabel(override: ChargeOverride['override']): string {
  if (override === 'this was me') return 'You marked this as you'
  if (override === 'trust this agent') return 'You trusted this agent'
  return 'You would block this'
}

export default function ReceiptExport({ pack, replay, baselineReplay, scored, overrides, clearOverrides }: Props) {
  const cardRef = useRef<HTMLDivElement>(null)
  const title = caseTitle(pack.id)

  const topCharge = scored
    .filter((s) => s.payment.status === 'settled')
    .sort((a, b) => b.runawayScore - a.runawayScore || b.payment.amount_usd - a.payment.amount_usd)[0]

  const hasBlockedCharges = replay.dollars_blocked > 0
  const walletScore = hasBlockedCharges
    ? Math.min(99, Math.round((replay.dollars_blocked / replay.settled_total_usd) * 100))
    : scored.filter((s) => s.agentScore >= 50).length > 0
    ? 25
    : 5

  const gradeLabel =
    walletScore >= 70
      ? 'WALLET BREACH'
      : walletScore >= 40
      ? 'PARTIAL BREACH'
      : walletScore >= 20
      ? 'AGENT DETECTED'
      : 'CLEARED'

  const gradeColor =
    walletScore >= 70
      ? 'text-[#B91C1C]'
      : walletScore >= 40
      ? 'text-[#C2410C]'
      : walletScore >= 20
      ? 'text-[#A16207]'
      : 'text-[#047857]'

  const wittyLine =
    walletScore >= 70
      ? `Your agent shopped while you slept.`
      : walletScore >= 40
      ? `Someone got trigger-happy with your wallet.`
      : walletScore >= 20
      ? `Looks like an agent was here.`
      : `Your agent behaved. This time.`

  const humanPct =
    replay.settled_total_usd > 0
      ? Math.round((replay.settled_human_usd / replay.settled_total_usd) * 100)
      : 100
  const agentPct = 100 - humanPct

  async function exportPng() {
    const el = cardRef.current
    if (!el) return
    try {
      const { default: html2canvas } = await import('html2canvas')
      const canvas = await html2canvas(el, {
        backgroundColor: '#F5F3EE',
        scale: 2,
      })
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = `ghostcart-${pack.id}-autopsy.png`
      a.click()
    } catch (e) {
      console.error('PNG export failed', e)
    }
  }

  return (
    <div className="space-y-6">
      {overrides.length > 0 && (
        <div className="max-w-md">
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
            Rules-only: {formatMoney(baselineReplay.settled_total_usd)} settled · {formatMoney(baselineReplay.dollars_blocked)} blocked
          </div>
        </div>
      )}
      <div
        ref={cardRef}
        className="receipt-paper border border-[#D6D3CD] rounded-lg p-6 max-w-md shadow-slip"
        style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
      >
        <div className="text-center mb-5">
          <div className="text-[#6B7280] text-[13px] tracking-widest mb-1">GHOSTCART FORENSIC LAB</div>
          <div className="text-[#111827] text-lg font-bold">👻 AUTOPSY RECEIPT</div>
          <div className="text-[#111827] text-sm font-semibold mt-1">{title.page}</div>
          <div className="text-[#4B5563] text-[13px]">{title.tags}</div>
          <div className="border-t border-dashed border-[#D1D5DB] mt-3 pt-1 text-[#6B7280] text-[13px]">
            SYNTHETIC DEMO · NOT REAL TRANSACTION DATA
          </div>
        </div>

        {overrides.length > 0 && (
          <div className="mb-5 border border-[#D1D5DB] rounded p-3">
            <div className="text-[#6B7280] text-[13px] mb-2">YOUR NOTES</div>
            <ul className="space-y-1.5">
              {overrides.map((o) => {
                const charge = scored.find((s) => s.txn_id === o.txn_id)
                if (!charge) return null
                return (
                  <li key={o.txn_id} className="text-sm text-[#111827]">
                    {charge.payment.merchant} · {formatMoney(charge.payment.amount_usd)} — {noteLabel(o.override)}
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        <div className="mb-5">
          <div className="text-[#6B7280] text-[13px] mb-2">① SPEND SPLIT</div>
          <div className="flex h-4 rounded overflow-hidden mb-1">
            <div
              className="bg-[#2563EB] transition-all"
              style={{ width: `${humanPct}%` }}
            />
            <div
              className="bg-[#EA580C] transition-all"
              style={{ width: `${agentPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[13px] font-medium">
            <span className="text-[#1D4ED8]">YOU {humanPct}% · {formatMoney(replay.settled_human_usd)}</span>
            <span className="text-[#C2410C]">AGENT {agentPct}% · {formatMoney(replay.settled_agent_usd)}</span>
          </div>
        </div>

        <div className="mb-5 border border-[#D1D5DB] rounded p-3">
          <div className="text-[#6B7280] text-[13px] mb-1">② VERDICT</div>
          <div className={`text-xl font-bold ${gradeColor}`}>{gradeLabel}</div>
          <div className="text-sm text-[#111827] mt-1">{wittyLine}</div>
          <div className="text-[13px] text-[#6B7280] mt-0.5">
            Wallet breach score: {walletScore}/100
          </div>
        </div>

        {topCharge && (
          <div className="mb-5">
            <div className="text-[#6B7280] text-[13px] mb-2">③ MOST OUTRAGEOUS</div>
            <div className="text-[#B91C1C] font-bold text-2xl font-mono tabular-nums">
              {formatMoney(topCharge.payment.amount_usd)}
            </div>
            <div className="text-[#111827] text-sm font-medium">{topCharge.payment.merchant}</div>
            <div className="text-[#4B5563] text-[13px]">{formatTime(topCharge.payment.timestamp_iso)}</div>
            {topCharge.tags.length > 0 && (
              <div className="text-[#B91C1C] text-sm mt-0.5 font-medium">{topCharge.tags.join(' · ')}</div>
            )}
          </div>
        )}

        <div className="mb-5 border-t border-dashed border-[#D1D5DB] pt-4">
          <div className="text-[#6B7280] text-[13px] mb-1">④ REPLAY SAVINGS</div>
          <div className="text-[#047857] text-3xl font-bold font-mono tabular-nums">
            {formatMoney(replay.dollars_blocked)}
          </div>
          <div className="text-[#4B5563] text-[13px]">blocked · computed from policy replay</div>
          {replay.restocks_allowed > 0 && (
            <div className="text-[#047857] text-sm mt-1">
              + {formatMoney(replay.restocks_allowed)} in restocks allowed (not blocked)
            </div>
          )}
        </div>

        <div className="text-center border-t border-dashed border-[#D1D5DB] pt-3">
          <div className="text-[#6B7280] text-[13px]">ghostcart · kiroween 2026</div>
          <div className="text-[#6B7280] text-[13px]">🔒 100% local · computed, not painted</div>
        </div>
      </div>

      <button
        onClick={exportPng}
        className="text-sm font-semibold bg-ghost-accent text-white px-5 py-2.5 rounded hover:bg-red-700 transition-colors"
      >
        ↓ Export autopsy receipt PNG
      </button>

      <div className="text-[13px] text-ghost-muted">
        All dollar figures computed from {pack.id} pack + reference-policy.json at render time.
      </div>
    </div>
  )
}
