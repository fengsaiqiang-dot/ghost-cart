export function formatMoney(n: number): string {
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const parts = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'America/New_York',
  }).format(d)
  return `${parts} ET`
}

export function formatInstrument(instrument: string, last4?: string): string {
  switch (instrument) {
    case 'link_agent_token':
      return last4 ? `Agent token (••••${last4})` : 'Agent token'
    case 'apple_pay':
      return 'Apple Pay'
    case 'virtual_card':
      return 'Authorized restock card'
    case 'physical_card':
      return last4 ? `Physical card (••••${last4})` : 'Physical card'
    default:
      return instrument.replace(/_/g, ' ')
  }
}

export function formatDwell(ms: number): string {
  const sec = ms / 1000
  const label =
    sec >= 10 ? (sec % 1 === 0 ? String(sec) : sec.toFixed(1)) : sec >= 1 ? sec.toFixed(1) : sec.toFixed(2)
  return `Checkout time: ${label} sec`
}

export function formatStitch(stitch: { badge: string; missing?: string | string[] }): string {
  if (stitch.badge === '3/3') return '3 of 3 matched'
  if (stitch.badge === '2/3') {
    if (stitch.missing === 'receipt') return '2 of 3 records (No receipt)'
    if (stitch.missing === 'trace') return '2 of 3 records (No checkout log)'
    if (stitch.missing === 'payment') return '2 of 3 records (No bank entry)'
    return '2 of 3 records'
  }
  return '1 of 3 records'
}

const MERCHANT_NAMES: Record<string, string> = {
  'voltbazaar-thin': 'VoltBazaar (summary only)',
  'greencart-weekly': 'GreenCart Market',
  'greencart-produce': 'GreenCart Market',
  'greencart-restock': 'GreenCart Market',
  greencart: 'GreenCart Market',
  'thread-and-needle': 'Thread & Needle',
  'brightline-home': 'BrightLine Home',
  'nightbird-takeout': 'Nightbird Takeout',
  'maple-oven': 'Maple Oven Bakery',
  'willow-farm': 'Willow Farm Stand',
  'corner-chemist': 'Corner Chemist',
}

export function formatMerchant(name: string): string {
  if (MERCHANT_NAMES[name]) return MERCHANT_NAMES[name]
  if (name.includes('-') && name === name.toLowerCase()) {
    return name
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
  }
  return name
}

export function formatOutcome(outcome: string): { label: string; tone: 'danger' | 'neutral' } {
  if (outcome === 'checkout') return { label: 'Order completed', tone: 'neutral' }
  if (outcome === 'ok') return { label: 'Viewed', tone: 'neutral' }
  if (outcome === 'blocked') return { label: 'Blocked', tone: 'danger' }
  if (outcome === 'error') return { label: 'Failed before payment', tone: 'neutral' }
  return { label: outcome.replace(/_/g, ' '), tone: 'neutral' }
}

export const DEMO_DISCLAIMER =
  'Demo data only — no real accounts or cards (card endings 4242, 1111, 2222, 0000 are fictional).'

export const STITCH_BADGE_CLASS =
  'border border-ghost-border bg-ghost-raised text-ghost-muted'
