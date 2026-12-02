import { useState } from 'react'
import DossierSelector from './components/DossierSelector'
import DossierView from './components/DossierView'

export type DossierId = '01-sleepwalk' | '02-blocked-furious' | '03-grocery-helper'

export default function App() {
  const [activeDossier, setActiveDossier] = useState<DossierId | null>(null)

  return (
    <div className="min-h-screen bg-ghost-bg text-ghost-ink">
      {/* Header */}
      <header className="border-b border-ghost-border bg-ghost-surface/80 backdrop-blur-sm px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-wide text-ghost-ink">
            GhostCart
          </h1>
          <p className="text-[13px] text-ghost-muted mt-0.5">Who Actually Bought This?</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm bg-ghost-raised border border-ghost-border px-3 py-1.5 rounded text-ghost-green font-medium">
            🔒 100% local · Your bills never leave this browser
          </span>
          {activeDossier && (
            <button
              onClick={() => setActiveDossier(null)}
              className="text-sm text-ghost-muted hover:text-ghost-ink border border-ghost-border px-3 py-1.5 rounded hover:bg-ghost-raised transition-colors"
            >
              ← All Cases
            </button>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {!activeDossier ? (
          <DossierSelector onSelect={setActiveDossier} />
        ) : (
          <DossierView dossierId={activeDossier} />
        )}
      </main>
    </div>
  )
}
