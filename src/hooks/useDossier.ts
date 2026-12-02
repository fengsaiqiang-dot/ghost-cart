import { useState, useEffect, useCallback } from 'react'
import type { DossierId } from '../App'
import type { DossierPack, SpendPolicy, ScoredCharge, ReplayResult, ChargeOverride } from '@spend-guard/types'
import { loadDossier, loadReferencePolicy } from '../lib/loadDossier'
import { scoreDossier } from '@spend-guard/scoring'
import { computeReplay } from '@spend-guard/replay'
import { applyOverridesToReplay } from '../lib/applyOverridesToReplay'

export type StitchState = 'unstitched' | 'stitching' | 'stitched'

export interface DossierState {
  pack: DossierPack | null
  policy: SpendPolicy | null
  scored: ScoredCharge[]
  replay: ReplayResult | null
  stitchState: StitchState
  overrides: ChargeOverride[]
  loading: boolean
  error: string | null
}

export function useDossier(dossierId: DossierId) {
  const [state, setState] = useState<DossierState>({
    pack: null,
    policy: null,
    scored: [],
    replay: null,
    stitchState: 'unstitched',
    overrides: [],
    loading: true,
    error: null,
  })

  useEffect(() => {
    setState((s) => ({
      ...s,
      loading: true,
      error: null,
      stitchState: 'unstitched',
      overrides: [],
    }))

    Promise.all([loadDossier(dossierId), loadReferencePolicy()])
      .then(([pack, policy]) => {
        // Score dossier using the normalized profile
        const scored = scoreDossier(pack.payments, pack.traces, pack.receipts, pack.profile)
        const replay = computeReplay(pack.payments, policy)
        setState((s) => ({
          ...s,
          pack,
          policy,
          scored,
          replay,
          loading: false,
        }))
      })
      .catch((err) => {
        setState((s) => ({
          ...s,
          loading: false,
          error: err instanceof Error ? err.message : String(err),
        }))
      })
  }, [dossierId])

  const stitch = useCallback(() => {
    setState((s) => ({ ...s, stitchState: 'stitching' }))
    setTimeout(() => {
      setState((s) => ({ ...s, stitchState: 'stitched' }))
    }, 1200)
  }, [])

  const setOverride = useCallback((txn_id: string, override: ChargeOverride['override']) => {
    setState((s) => {
      const existing = s.overrides.filter((o) => o.txn_id !== txn_id)
      return {
        ...s,
        overrides: [
          ...existing,
          { txn_id, override, timestamp: new Date().toISOString() },
        ],
      }
    })
  }, [])

  const clearOverrides = useCallback(() => {
    setState((s) => ({ ...s, overrides: [] }))
  }, [])

  const effectiveReplay = state.replay
    ? applyOverridesToReplay(state.replay, state.overrides)
    : null

  return { ...state, stitch, setOverride, clearOverrides, effectiveReplay }
}
