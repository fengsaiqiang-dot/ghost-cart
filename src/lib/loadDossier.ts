/**
 * Loads a demo dossier pack from public/demo/<id>/.
 * Parses payments.csv, traces.json, profile.json, manifest.json, and receipts/.
 * Never reads expected.json at runtime.
 */

import type {
  DossierPack,
  DossierManifest,
  PaymentRow,
  TraceEvent,
  ReceiptStub,
  PaymentStatus,
  PaymentInstrument,
} from '@spend-guard/types'
import { normalizeProfile } from './normalizeProfile'

function parsePaymentsCsv(text: string): PaymentRow[] {
  const lines = text.trim().split('\n')
  if (lines.length < 2) return []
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

/** Known receipt filenames per dossier (served from public/) */
const RECEIPT_MANIFEST: Record<string, string[]> = {
  '01-sleepwalk': [
    'SW-20261127-002-thread-and-needle.eml',
    'SW-20261127-003-corner-chemist.txt',
    'SW-20261127-004-greencart.txt',
  ],
  '02-blocked-furious': [
    'BF-20261127-002-thread-and-needle.eml',
    'BF-20261127-003-brightline-home.txt',
    'BF-20261127-004-nightbird-takeout.txt',
    'BF-20261127-501-greencart-restock.txt',
    'BF-20261127-880-voltbazaar-thin.txt',
  ],
  '03-grocery-helper': [
    'GH-20261127-001-maple-oven.txt',
    'GH-20261127-101-greencart-weekly.eml',
    'GH-20261128-102-greencart-produce.txt',
    'GH-20261129-003-willow-farm.txt',
  ],
}

function txnIdFromFilename(filename: string): string {
  // e.g. SW-20261127-002-thread-and-needle.eml → SW-20261127-002
  const m = filename.match(/^([A-Z]{2}-\d{8}-\d+(?:-\d+)?)/)
  return m ? m[1] : filename
}

async function loadReceipts(dossierId: string): Promise<ReceiptStub[]> {
  const files = RECEIPT_MANIFEST[dossierId] ?? []
  const stubs: ReceiptStub[] = []
  for (const filename of files) {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}demo/${dossierId}/receipts/${filename}`)
      if (!res.ok) continue
      const raw = await res.text()
      const txn_id = txnIdFromFilename(filename)

      // Try to extract merchant, amount, timestamp from the raw text
      const amountMatch = raw.match(/\$\s*([\d,]+\.?\d*)/)?.[1]?.replace(',', '')
      const amount_usd = amountMatch ? parseFloat(amountMatch) : null

      // Look for a Date: header or date line
      const dateMatch =
        raw.match(/Date:\s*(.+)/i)?.[1] ||
        raw.match(/Order Date:\s*(.+)/i)?.[1] ||
        null

      stubs.push({
        txn_id,
        merchant: filename.replace(/\.[a-z]+$/, '').replace(/^[^-]+-[^-]+-[^-]+-/, ''),
        amount_usd,
        timestamp_iso: dateMatch,
        raw,
      })
    } catch {
      // receipt fetch failed — not a data error
    }
  }
  return stubs
}

export async function loadDossier(id: string): Promise<DossierPack> {
  const base = `${import.meta.env.BASE_URL}demo/${id}`

  const [manifestRes, paymentsRes, tracesRes, profileRes] = await Promise.all([
    fetch(`${base}/manifest.json`),
    fetch(`${base}/payments.csv`),
    fetch(`${base}/traces.json`),
    fetch(`${base}/profile.json`),
  ])

  if (!manifestRes.ok) throw new Error(`Failed to load manifest for ${id}`)
  if (!paymentsRes.ok) throw new Error(`Failed to load payments for ${id}`)
  if (!tracesRes.ok) throw new Error(`Failed to load traces for ${id}`)
  if (!profileRes.ok) throw new Error(`Failed to load profile for ${id}`)

  const manifest: DossierManifest = await manifestRes.json()
  const paymentsText = await paymentsRes.text()
  const traces: TraceEvent[] = await tracesRes.json()
  const profileRaw = await profileRes.json()
  const profile = normalizeProfile(profileRaw)
  const payments = parsePaymentsCsv(paymentsText)
  const receipts = await loadReceipts(id)

  return { id, manifest, payments, traces, receipts, profile }
}

export async function loadReferencePolicy() {
  const res = await fetch(`${import.meta.env.BASE_URL}demo/reference-policy.json`)
  if (!res.ok) throw new Error('Failed to load reference-policy.json')
  return res.json()
}
