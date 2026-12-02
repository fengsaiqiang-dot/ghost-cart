import { useState } from 'react'
import type { DossierId } from '../App'
import { useDossier } from '../hooks/useDossier'
import { caseTitle } from '../lib/caseTitles'
import { DEMO_DISCLAIMER } from '../lib/format'
import Timeline from './Timeline'
import PolicyPanel from './PolicyPanel'
import ReceiptExport from './ReceiptExport'
import StitchCanvas from './StitchCanvas'

type Tab = 'timeline' | 'policy' | 'receipt'

interface Props {
  dossierId: DossierId
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function DossierView({ dossierId }: Props) {
  const {
    pack,
    policy,
    scored,
    replay,
    effectiveReplay,
    stitchState,
    overrides,
    loading,
    error,
    stitch,
    setOverride,
    clearOverrides,
  } = useDossier(dossierId)
  const [tab, setTab] = useState<Tab>('timeline')
  const title = caseTitle(dossierId)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-ghost-muted text-sm animate-pulse">Loading dossier…</div>
      </div>
    )
  }

  if (error || !pack || !policy || !replay || !effectiveReplay) {
    return (
      <div className="bg-ghost-surface border border-ghost-accent rounded-lg p-6 text-sm text-ghost-accent">
        Error: {error ?? 'Failed to load dossier'}
      </div>
    )
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'timeline', label: '01 · Timeline & Verdict' },
    { id: 'policy', label: '02 · Policy & Replay' },
    { id: 'receipt', label: '03 · Autopsy Receipt' },
  ]

  const hasOverrides = overrides.length > 0

  let coachStep: 'stitch' | 'linking' | 'review' | 'next'
  let coachText: string
  if (stitchState === 'unstitched') {
    coachStep = 'stitch'
    coachText = '1/3 · Press the red Stitch button to link the bank statement, checkout log, and receipt.'
  } else if (stitchState === 'stitching') {
    coachStep = 'linking'
    coachText = 'Linking the three records…'
  } else if (!hasOverrides) {
    coachStep = 'review'
    coachText = '2/3 · Review the timeline. For each charge, choose This was me, Trust this agent, or Block.'
  } else {
    coachStep = 'next'
    coachText = '3/3 · Open Policy & Replay or Autopsy Receipt to see your notes and the computed totals.'
  }

  function onCoachClick() {
    if (coachStep === 'stitch' || coachStep === 'linking') {
      scrollToId('stitch-panel')
      document.getElementById('stitch-button')?.focus()
    } else if (coachStep === 'review') {
      setTab('timeline')
      scrollToId('timeline-section')
    }
  }

  function openTab(next: Tab) {
    setTab(next)
    requestAnimationFrame(() => scrollToId('case-tabs'))
  }

  return (
    <div>
      <div className="mb-4">
        <div className="text-[13px] text-ghost-muted mb-1">
          Demo Case · Eastern Time (ET)
        </div>
        <h2 className="text-3xl font-bold text-ghost-ink leading-tight">
          {title.page}
        </h2>
        <p className="text-ghost-muted text-sm mt-1">{title.tags}</p>
        <p className="text-[15px] text-slate-700 mt-2 max-w-3xl leading-6">{title.summary}</p>
      </div>

      <div
        className={`desk-card mb-4 px-4 py-3 flex items-start gap-3 ${
          coachStep === 'linking' ? '' : 'cursor-pointer hover:bg-ghost-raised'
        }`}
        role={coachStep === 'next' ? undefined : 'button'}
        tabIndex={coachStep === 'next' ? undefined : 0}
        onClick={coachStep === 'next' ? undefined : onCoachClick}
        onKeyDown={(e) => {
          if (coachStep === 'next') return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onCoachClick()
          }
        }}
      >
        <span className="flex-shrink-0 text-[11px] font-semibold tracking-wide text-white bg-ghost-ink rounded px-1.5 py-0.5 mt-0.5">
          NEXT
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-ghost-ink leading-6">{coachText}</p>
          {coachStep === 'next' && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openTab('policy')}
                className="text-sm font-medium bg-ghost-ink text-white px-3 py-1.5 rounded hover:bg-slate-800 transition-colors"
              >
                Open Policy & Replay →
              </button>
              <button
                type="button"
                onClick={() => openTab('receipt')}
                className="text-sm font-medium border border-ghost-border text-ghost-ink px-3 py-1.5 rounded hover:bg-ghost-raised transition-colors"
              >
                Open Autopsy Receipt →
              </button>
            </div>
          )}
        </div>
      </div>

      {stitchState !== 'stitched' ? (
        <div id="stitch-panel" className="mb-4 scroll-mt-4">
          <StitchCanvas
            pack={pack}
            stitchState={stitchState}
            onStitch={stitch}
          />
        </div>
      ) : (
        <div
          id="stitch-panel"
          className="mb-4 desk-card px-4 py-3 text-sm text-ghost-ink border-emerald-200 bg-emerald-50 scroll-mt-4"
        >
          <span className="font-medium">3 records linked</span>
          <span className="text-ghost-muted"> · Timeline below now shows the combined case.</span>
        </div>
      )}

      <div id="case-tabs" className="flex gap-1 mb-4 border-b border-ghost-border scroll-mt-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'text-ghost-ink border-b-2 border-ghost-accent -mb-px'
                : 'text-ghost-muted hover:text-ghost-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'timeline' && (
        <div id="timeline-section">
          <Timeline
            scored={scored}
            overrides={overrides}
            stitchState={stitchState}
            onOverride={setOverride}
            onStitch={stitch}
            effectiveReplay={effectiveReplay}
          />
        </div>
      )}
      {tab === 'policy' && (
        <PolicyPanel
          policy={policy}
          replay={effectiveReplay}
          baselineReplay={replay}
          scored={scored}
          payments={pack.payments}
          overrides={overrides}
          clearOverrides={clearOverrides}
        />
      )}
      {tab === 'receipt' && (
        <ReceiptExport
          pack={pack}
          replay={effectiveReplay}
          baselineReplay={replay}
          scored={scored}
          overrides={overrides}
          clearOverrides={clearOverrides}
        />
      )}

      <p className="mt-8 text-[13px] text-ghost-muted">{DEMO_DISCLAIMER}</p>
    </div>
  )
}
