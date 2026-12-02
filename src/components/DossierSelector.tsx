import type { DossierId } from '../App'
import { caseTitle } from '../lib/caseTitles'

interface DossierCard {
  id: DossierId
  number: string
  tagColor: string
}

const DOSSIERS: DossierCard[] = [
  {
    id: '01-sleepwalk',
    number: '01',
    tagColor: 'text-purple-800 border-purple-200 bg-purple-50',
  },
  {
    id: '02-blocked-furious',
    number: '02',
    tagColor: 'text-red-800 border-red-200 bg-red-50',
  },
  {
    id: '03-grocery-helper',
    number: '03',
    tagColor: 'text-emerald-800 border-emerald-200 bg-emerald-50',
  },
]

interface Props {
  onSelect: (id: DossierId) => void
}

export default function DossierSelector({ onSelect }: Props) {
  return (
    <div>
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-bold text-ghost-ink leading-tight max-w-3xl mx-auto">
          See which charges were yours—and which came from an AI agent.
        </h2>
        <p className="text-ghost-muted text-[15px] leading-6 max-w-xl mx-auto mt-3">
          Three Black Friday cases. Click one to open the forensic bench.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {DOSSIERS.map((d) => {
          const title = caseTitle(d.id)
          return (
            <button
              key={d.id}
              onClick={() => onSelect(d.id)}
              className="text-left desk-card p-6 hover:border-ghost-accent transition-all group relative overflow-hidden flex flex-col min-h-[280px]"
            >
              <span className="absolute top-3 right-4 text-6xl font-bold text-ghost-dim/30 select-none">
                {d.number}
              </span>

              <div className="relative z-10 flex flex-col flex-1">
                <h2 className="text-xl font-bold text-ghost-ink mb-2 leading-tight whitespace-nowrap overflow-hidden text-ellipsis pr-10 group-hover:text-ghost-danger transition-colors">
                  {title.card}
                </h2>
                <div className="mb-3">
                  <span className={`text-[13px] border px-2 py-0.5 rounded ${d.tagColor}`}>
                    {title.tags}
                  </span>
                </div>
                <p className="text-[15px] text-slate-600 leading-6">{title.blurb}</p>
                <div className="mt-auto pt-4 border-t border-ghost-border flex items-center justify-between gap-3 text-sm">
                  <span className="text-ghost-muted">{title.footerLeft}</span>
                  <span className="text-ghost-ink font-medium shrink-0">Open case →</span>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <div className="mt-12 text-center text-[13px] text-ghost-muted">
        All demo data is synthetic. No real transactions, card numbers, or personal data.
      </div>
    </div>
  )
}
