/**
 * Scoring tests — verify INV-003, INV-005, INV-006.
 * Engine must not read traces.actor or expected.json.
 * Machine-Gun Checkout rules.
 * agentScore and runawayScore are independent.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { scoreDossier, detectMachineGunBurst, normalizeProfile } from '../../packages/spend-guard/src/scoring'
import type {
  PaymentRow,
  TraceEvent,
  PaymentStatus,
  PaymentInstrument,
  ProfileBaseline,
} from '../../packages/spend-guard/src/types'

const ROOT = resolve(__dirname, '../../public/demo')

function loadPaymentsCsv(dossierId: string): PaymentRow[] {
  const text = readFileSync(resolve(ROOT, dossierId, 'payments.csv'), 'utf8')
  const lines = text.trim().split('\n')
  const header = lines[0].split(',')
  return lines.slice(1).map((line) => {
    const cols = line.split(',')
    const get = (name: string) => cols[header.indexOf(name)]?.trim() ?? ''
    return {
      txn_id: get('txn_id'),
      timestamp_iso: get('timestamp_iso'),
      merchant: get('merchant'),
      merchant_id: get('merchant_id'),
      amount_usd: parseFloat(get('amount_usd')),
      currency: get('currency'),
      status: get('status') as PaymentStatus,
      payment_instrument: get('payment_instrument') as PaymentInstrument,
      instrument_last4: get('instrument_last4'),
      auth_id: get('auth_id'),
      category: get('category'),
      sku: get('sku'),
      item_title: get('item_title'),
      source: get('source'),
    }
  })
}

function loadTraces(dossierId: string): TraceEvent[] {
  return JSON.parse(readFileSync(resolve(ROOT, dossierId, 'traces.json'), 'utf8'))
}

function loadProfile(dossierId: string): ProfileBaseline {
  const raw = JSON.parse(readFileSync(resolve(ROOT, dossierId, 'profile.json'), 'utf8'))
  return normalizeProfile(raw)
}

describe('INV-003: scoring does not read traces.actor', () => {
  it('scores dossier 02 without reading actor field', () => {
    const payments = loadPaymentsCsv('02-blocked-furious')
    const traces = loadTraces('02-blocked-furious')
    const profile = loadProfile('02-blocked-furious')

    // Corrupt all actor fields to prove the engine doesn't use them
    const corruptedTraces = traces.map((t) => ({ ...t, actor: 'CORRUPTED' }))
    const scored = scoreDossier(payments, corruptedTraces, [], profile)
    const voltBazaar = scored.find((s) => s.txn_id === 'BF-20261127-880')
    expect(voltBazaar).toBeDefined()
    // Should still be scored as agent-like based on observable fields
    expect(voltBazaar!.agentScore).toBeGreaterThan(30)
  })
})

describe('INV-005: Machine-Gun Checkout tagging', () => {
  it('detects the Amazon retry burst in dossier 02', () => {
    const traces = loadTraces('02-blocked-furious')
    const burst = detectMachineGunBurst(traces)
    expect(burst.length).toBeGreaterThanOrEqual(3)
    // Burst must include the blocked Amazon events
    expect(burst).toContain('BF-TR-011')
  })

  it('does NOT fire Machine-Gun Checkout on the settled VoltBazaar row', () => {
    const payments = loadPaymentsCsv('02-blocked-furious')
    const traces = loadTraces('02-blocked-furious')
    const profile = loadProfile('02-blocked-furious')
    const scored = scoreDossier(payments, traces, [], profile)
    const voltBazaar = scored.find((s) => s.txn_id === 'BF-20261127-880')
    expect(voltBazaar).toBeDefined()
    // VoltBazaar single fallback must NOT have Machine-Gun Checkout tag
    expect(voltBazaar!.tags).not.toContain('Machine-Gun Checkout')
  })

  it('does NOT fire Machine-Gun Checkout on dwell_ms < 15000 alone (dossier 03)', () => {
    const payments = loadPaymentsCsv('03-grocery-helper')
    const traces = loadTraces('03-grocery-helper')
    const profile = loadProfile('03-grocery-helper')
    const scored = scoreDossier(payments, traces, [], profile)
    // No charge in dossier 03 should have Machine-Gun Checkout
    scored.forEach((s) => {
      expect(s.tags).not.toContain('Machine-Gun Checkout')
    })
  })

  it('does NOT add runaway score for dwell_ms 1000–14999 alone', () => {
    const payments = loadPaymentsCsv('03-grocery-helper')
    const traces = loadTraces('03-grocery-helper')
    const profile = loadProfile('03-grocery-helper')
    const scored = scoreDossier(payments, traces, [], profile)
    // dossier 03 restocks have dwell_ms 4800–8200 — should have LOW runaway scores
    const restocks = scored.filter(
      (s) => s.payment.payment_instrument === 'virtual_card',
    )
    restocks.forEach((s) => {
      expect(s.runawayScore).toBeLessThan(30)
    })
  })
})

describe('INV-006: agentScore and runawayScore are independent', () => {
  it('grocery restocks: high agentScore, low runawayScore', () => {
    const payments = loadPaymentsCsv('03-grocery-helper')
    const traces = loadTraces('03-grocery-helper')
    const profile = loadProfile('03-grocery-helper')
    const scored = scoreDossier(payments, traces, [], profile)
    const restocks = scored.filter(
      (s) => s.payment.payment_instrument === 'virtual_card' && s.payment.status === 'settled',
    )
    expect(restocks.length).toBeGreaterThan(0)
    restocks.forEach((s) => {
      expect(s.agentScore).toBeGreaterThan(20) // looks like an agent
      expect(s.runawayScore).toBeLessThan(30)   // not runaway
    })
  })

  it('Sleepwalk Spend: high both scores', () => {
    const payments = loadPaymentsCsv('01-sleepwalk')
    const traces = loadTraces('01-sleepwalk')
    const profile = loadProfile('01-sleepwalk')
    const scored = scoreDossier(payments, traces, [], profile)
    const sleepwalk = scored.find((s) => s.txn_id === 'SW-20261128-014')
    expect(sleepwalk).toBeDefined()
    expect(sleepwalk!.agentScore).toBeGreaterThan(30)
    expect(sleepwalk!.runawayScore).toBeGreaterThan(30)
  })
})

describe('INV-007: 2/3 stitch badge for missing receipts', () => {
  it('shows 2/3 stitch for the Sleepwalk charge (no receipt file)', () => {
    const payments = loadPaymentsCsv('01-sleepwalk')
    const traces = loadTraces('01-sleepwalk')
    const profile = loadProfile('01-sleepwalk')
    // No receipts passed — the $10540 charge has no receipt
    const scored = scoreDossier(payments, traces, [], profile)
    const sleepwalk = scored.find((s) => s.txn_id === 'SW-20261128-014')
    expect(sleepwalk).toBeDefined()
    expect(sleepwalk!.stitch.badge).toBe('2/3')
    expect((sleepwalk!.stitch as { badge: '2/3'; missing: string }).missing).toBe('receipt')
  })
})

describe('INV-004: no hard-coded replay amounts in source', () => {
  it('replay.ts does not contain literal known totals', () => {
    const src = readFileSync(
      resolve(__dirname, '../../packages/spend-guard/src/replay.ts'),
      'utf8',
    )
    // These numbers must never appear as numeric literals in computation code
    const forbidden = [11420, 10726, 11059, 237.75, 66.61]
    forbidden.forEach((n) => {
      expect(src).not.toContain(String(n))
    })
  })
})

describe('Blocked & Furious hangs on the VoltBazaar fallback, not the Amazon cluster', () => {
  it('tags BF-20261127-880 with Blocked & Furious and Ghost Token, plus upstream burst evidence', () => {
    const payments = loadPaymentsCsv('02-blocked-furious')
    const traces = loadTraces('02-blocked-furious')
    const profile = loadProfile('02-blocked-furious')
    const scored = scoreDossier(payments, traces, [], profile)
    const voltBazaar = scored.find((s) => s.txn_id === 'BF-20261127-880')
    expect(voltBazaar).toBeDefined()
    expect(voltBazaar!.tags).toContain('Blocked & Furious')
    expect(voltBazaar!.tags).toContain('Ghost Token')
    expect(voltBazaar!.tags).not.toContain('Machine-Gun Checkout')
    expect(voltBazaar!.upstreamBurstEvents).toEqual(
      expect.arrayContaining(['BF-TR-011', 'BF-TR-012', 'BF-TR-013', 'BF-TR-014', 'BF-TR-015']),
    )
    expect(voltBazaar!.upstreamBurstEvents).toHaveLength(5)
  })
})

describe('Human Safari UA is not classified as an agent', () => {
  it('keeps GH-20261128-002 (Harbor Bean, Apple Pay, iPhone Safari) as looks like you', () => {
    const payments = loadPaymentsCsv('03-grocery-helper')
    const traces = loadTraces('03-grocery-helper')
    const profile = loadProfile('03-grocery-helper')
    const scored = scoreDossier(payments, traces, [], profile)
    const coffee = scored.find((s) => s.txn_id === 'GH-20261128-002')
    expect(coffee).toBeDefined()
    expect(coffee!.label).toBe('looks like you')
    const ua = coffee!.traces[0]?.ua ?? ''
    expect(ua).toMatch(/Safari/i)
  })

  it('still scores CartRunner and RestockBot traces as looks like an agent', () => {
    const payments = loadPaymentsCsv('02-blocked-furious')
    const traces = loadTraces('02-blocked-furious')
    const profile = loadProfile('02-blocked-furious')
    const scored = scoreDossier(payments, traces, [], profile)
    const voltBazaar = scored.find((s) => s.txn_id === 'BF-20261127-880')
    expect(voltBazaar!.label).toBe('looks like an agent')

    const grocPayments = loadPaymentsCsv('03-grocery-helper')
    const grocTraces = loadTraces('03-grocery-helper')
    const grocProfile = loadProfile('03-grocery-helper')
    const grocScored = scoreDossier(grocPayments, grocTraces, [], grocProfile)
    const restock = grocScored.find((s) => s.txn_id === 'GH-20261127-101')
    expect(restock).toBeDefined()
    expect(restock!.label).toBe('looks like an agent')
  })
})
