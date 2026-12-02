/**
 * Visible Frankenstein stitch interaction.
 * Shows three incomplete source fragments. "Stitch" draws red links between them.
 * This is a required UI interaction, not a README metaphor.
 */

import type { DossierPack } from '@spend-guard/types'
import type { StitchState } from '../hooks/useDossier'
import { formatMoney, formatTime, formatInstrument, formatDwell, formatMerchant, formatOutcome } from '../lib/format'

interface Props {
  pack: DossierPack
  stitchState: StitchState
  onStitch: () => void
}

export default function StitchCanvas({ pack, stitchState, onStitch }: Props) {
  const settled = pack.payments.filter((p) => p.status === 'settled')
  const topPayment = [...settled].sort((a, b) => b.amount_usd - a.amount_usd)[0]
    ?? pack.payments[0]

  const topTrace = pack.traces.find((t) => t.txn_id === topPayment?.txn_id)
    ?? pack.traces[0]

  const topReceipt = pack.receipts.find((r) => r.txn_id === topPayment?.txn_id)

  const stitching = stitchState === 'stitching'
  const stitched = stitchState === 'stitched'

  const fragmentShell = stitched
    ? 'border-ghost-accent bg-red-50'
    : 'border-ghost-border bg-ghost-raised'

  return (
    <div className="desk-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-bold text-ghost-ink">Link 3 Separate Records</h3>
            <span className="text-[10px] tracking-[0.14em] text-ghost-dim border border-ghost-border px-1.5 py-0.5 rounded">
              FRANKENSTEIN STITCH
            </span>
          </div>
          <p className="text-[13px] text-ghost-muted mt-0.5">
            Combine your bank entry, browser log, and receipt to see who really placed the order.
          </p>
        </div>
        {stitchState === 'unstitched' && (
          <button
            id="stitch-button"
            onClick={onStitch}
            className="text-sm font-semibold bg-ghost-accent text-white py-2 px-4 rounded hover:bg-red-700 transition-colors"
          >
            Stitch →
          </button>
        )}
        {stitching && (
          <span className="text-sm text-ghost-danger font-medium animate-pulse">Stitching…</span>
        )}
      </div>

      <div className="relative">
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 10 }}
        >
          {stitchState !== 'unstitched' && (
            <>
              <line
                x1="31%"
                y1="50%"
                x2="50%"
                y2="50%"
                className="stitch-line"
                style={{
                  opacity: stitching ? 0.5 : 1,
                  transition: 'opacity 0.4s',
                }}
              />
              <line
                x1="50%"
                y1="50%"
                x2="68%"
                y2="50%"
                className="stitch-line"
                style={{
                  opacity: stitching ? 0.5 : 1,
                  transition: 'opacity 0.4s',
                  transitionDelay: '0.3s',
                }}
              />
              <circle cx="50%" cy="50%" r="4" fill="#D92D20" opacity={stitched ? 1 : 0.5} />
            </>
          )}
        </svg>

        <div className="grid grid-cols-3 gap-3 relative z-0">
          <div className={`border rounded overflow-hidden transition-all ${fragmentShell}`}>
            <div className="h-1 bg-slate-300" />
            <div className="p-3">
              <div className="text-ghost-muted text-[13px] mb-2 tracking-wide">BANK STATEMENT</div>
              {topPayment ? (
                <>
                  <div className="text-ghost-ink truncate">{formatMerchant(topPayment.merchant)}</div>
                  <div className="text-ghost-ink text-base font-semibold font-mono tabular-nums">
                    {formatMoney(topPayment.amount_usd)}
                  </div>
                  <div className="text-ghost-muted text-[13px] truncate mt-1">{formatTime(topPayment.timestamp_iso)}</div>
                  <div className="text-ghost-muted text-[13px] mt-1">{formatInstrument(topPayment.payment_instrument, topPayment.instrument_last4)}</div>
                </>
              ) : (
                <div className="text-ghost-muted">No payment data</div>
              )}
            </div>
          </div>

          <div className={`border rounded overflow-hidden transition-all ${fragmentShell}`}>
            <div className="h-1 bg-amber-400" />
            <div className="p-3">
              <div className="text-ghost-muted text-[13px] mb-2 tracking-wide">CHECKOUT LOG</div>
              {topTrace ? (
                <>
                  <div className="text-ghost-ink truncate">{topTrace.ua.split(' ')[0]}</div>
                  <div className="text-ghost-muted truncate">{topTrace.path}</div>
                  <div className="text-[13px] text-ghost-muted mt-1">{formatDwell(topTrace.dwell_ms)}</div>
                  <div className={`text-sm mt-1 ${formatOutcome(topTrace.outcome).tone === 'danger' ? 'text-ghost-danger' : 'text-ghost-muted'}`}>
                    {formatOutcome(topTrace.outcome).label}
                  </div>
                </>
              ) : (
                <div className="text-ghost-muted">No trace data</div>
              )}
            </div>
          </div>

          <div className={`border rounded overflow-hidden transition-all ${fragmentShell}`}>
            <div className={`h-1 ${topReceipt ? 'bg-emerald-400' : 'bg-yellow-400'}`} />
            <div className="p-3">
              <div className="text-ghost-muted text-[13px] mb-2 tracking-wide">EMAIL RECEIPT</div>
              {topReceipt ? (
                <>
                  <div className="text-ghost-ink truncate">{formatMerchant(topReceipt.merchant)}</div>
                  {topReceipt.amount_usd && (
                    <div className="text-ghost-ink text-base font-semibold font-mono tabular-nums">
                      {formatMoney(topReceipt.amount_usd)}
                    </div>
                  )}
                  <div className="text-ghost-muted text-[13px] truncate mt-1">{topReceipt.timestamp_iso ? formatTime(topReceipt.timestamp_iso) : '—'}</div>
                  <div className="text-ghost-green text-[13px] mt-1">receipt found</div>
                </>
              ) : (
                <>
                  <div className="text-ghost-muted">No receipt</div>
                  <div className="text-ghost-muted text-sm mt-1">2 of 3 records (No receipt)</div>
                </>
              )}
            </div>
          </div>
        </div>

        {stitched && (
          <div className="mt-3 text-center text-sm font-medium text-ghost-danger">
            ✓ Sources stitched onto autopsy card — see Timeline tab
          </div>
        )}
      </div>
    </div>
  )
}
