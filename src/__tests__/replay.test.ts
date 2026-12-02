/**
 * Replay tests — compute from fixtures, not from painted UI numbers.
 * Tests load payments.csv + reference-policy.json from the actual demo files,
 * then compare computed output against expected.json (fixture annotation).
 *
 * These tests verify INV-001, INV-002, INV-004.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { computeReplay } from '../../packages/spend-guard/src/replay'
import type { PaymentRow, SpendPolicy, PaymentStatus, PaymentInstrument } from '../../packages/spend-guard/src/types'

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

function loadPolicy(): SpendPolicy {
  return JSON.parse(readFileSync(resolve(ROOT, 'reference-policy.json'), 'utf8'))
}

function loadExpected(dossierId: string) {
  return JSON.parse(readFileSync(resolve(ROOT, dossierId, 'expected.json'), 'utf8'))
}

const policy = loadPolicy()

describe('Dossier 01 — Sleepwalk Spend replay', () => {
  const payments = loadPaymentsCsv('01-sleepwalk')
  const expected = loadExpected('01-sleepwalk').intended_replay

  it('computes dollars_blocked correctly', () => {
    const result = computeReplay(payments, policy)
    expect(result.dollars_blocked).toBeCloseTo(parseFloat(expected.dollars_blocked), 2)
  })

  it('computes restocks_allowed correctly', () => {
    const result = computeReplay(payments, policy)
    expect(result.restocks_allowed).toBeCloseTo(parseFloat(expected.restocks_allowed), 2)
  })

  it('computes settled_total_usd correctly', () => {
    const result = computeReplay(payments, policy)
    expect(result.settled_total_usd).toBeCloseTo(parseFloat(expected.settled_total_usd), 2)
  })

  it('blocks the correct txn_ids', () => {
    const result = computeReplay(payments, policy)
    expect(result.blocked_txn_ids.sort()).toEqual(expected.blocked_txn_ids.sort())
  })

  it('allows the correct restock txn_ids', () => {
    const result = computeReplay(payments, policy)
    expect(result.allowed_restock_txn_ids.sort()).toEqual(expected.allowed_restock_txn_ids.sort())
  })

  it('INV-001: no failed/blocked/retried rows in settled total', () => {
    const result = computeReplay(payments, policy)
    const evidenceOnly = payments.filter(
      (p) => p.status === 'failed' || p.status === 'blocked' || p.status === 'retried',
    )
    const settledSum = payments
      .filter((p) => p.status === 'settled')
      .reduce((s, p) => s + p.amount_usd, 0)
    expect(result.settled_total_usd).toBeCloseTo(settledSum, 2)
    // Evidence rows must not inflate totals
    evidenceOnly.forEach((ev) => {
      expect(result.blocked_txn_ids).not.toContain(ev.txn_id)
      expect(result.allowed_restock_txn_ids).not.toContain(ev.txn_id)
    })
  })
})

describe('Dossier 02 — Blocked & Furious replay', () => {
  const payments = loadPaymentsCsv('02-blocked-furious')
  const expected = loadExpected('02-blocked-furious').intended_replay

  it('computes dollars_blocked correctly', () => {
    const result = computeReplay(payments, policy)
    expect(result.dollars_blocked).toBeCloseTo(parseFloat(expected.dollars_blocked), 2)
  })

  it('computes restocks_allowed correctly', () => {
    const result = computeReplay(payments, policy)
    expect(result.restocks_allowed).toBeCloseTo(parseFloat(expected.restocks_allowed), 2)
  })

  it('blocks VoltBazaar fallback charge', () => {
    const result = computeReplay(payments, policy)
    expect(result.blocked_txn_ids).toContain('BF-20261127-880')
  })

  it('allows both authorized grocery restocks', () => {
    const result = computeReplay(payments, policy)
    expect(result.allowed_restock_txn_ids).toContain('BF-20261127-501')
    expect(result.allowed_restock_txn_ids).toContain('BF-20261127-502')
  })

  it('INV-002: Amazon blocked/retried rows do NOT enter settled total', () => {
    const result = computeReplay(payments, policy)
    const amazonEvidence = payments.filter(
      (p) => p.merchant_id === 'amzn-like-001' && (p.status === 'blocked' || p.status === 'retried'),
    )
    // No Amazon evidence row should appear in blocked or allowed lists
    amazonEvidence.forEach((ev) => {
      expect(result.blocked_txn_ids).not.toContain(ev.txn_id)
    })
    // settled total must not include the $9960 blocked/retried rows
    const settledSum = payments
      .filter((p) => p.status === 'settled')
      .reduce((s, p) => s + p.amount_usd, 0)
    expect(result.settled_total_usd).toBeCloseTo(settledSum, 2)
  })
})

describe('Dossier 03 — Grocery Helper replay', () => {
  const payments = loadPaymentsCsv('03-grocery-helper')
  const expected = loadExpected('03-grocery-helper').intended_replay

  it('computes dollars_blocked = 0 (no runaway agent)', () => {
    const result = computeReplay(payments, policy)
    expect(result.dollars_blocked).toBe(0)
  })

  it('allows all three restocks', () => {
    const result = computeReplay(payments, policy)
    expect(result.restocks_allowed).toBeCloseTo(parseFloat(expected.restocks_allowed), 2)
    expect(result.allowed_restock_txn_ids.sort()).toEqual(expected.allowed_restock_txn_ids.sort())
  })

  it('computes settled_total_usd correctly', () => {
    const result = computeReplay(payments, policy)
    expect(result.settled_total_usd).toBeCloseTo(parseFloat(expected.settled_total_usd), 2)
  })
})
