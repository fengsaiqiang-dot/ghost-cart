/**
 * GhostCart MCP interceptor snippet generator.
 *
 * Generates a paste-ready TypeScript/JavaScript snippet that an MCP client
 * can drop in to enforce a spend-policy.json at the tool-call layer.
 *
 * The snippet itself is static text — it references the policy file path and
 * rule ids but does not execute anything at export time.
 */

import type { SpendPolicy } from './types'

export function generateMcpInterceptorSnippet(policy: SpendPolicy): string {
  const blockRuleIds = policy.rules
    .filter((r) => r.action === 'block')
    .map((r) => JSON.stringify(r.id))
    .join(', ')

  return `// GhostCart MCP spend-policy interceptor
// Generated from policy: ${policy.policy_id}
// Drop this into your MCP client's tool-call middleware.
// It enforces the spend-policy before any purchase tool executes.
//
// Requires: spend-policy.json in the same directory (or adjust the path).

import fs from 'node:fs'
import path from 'node:path'

const POLICY_PATH = path.resolve(__dirname, 'spend-policy.json')

type ToolCall = {
  name: string
  args: {
    merchant_id?: string
    amount_usd?: number
    payment_instrument?: string
    instrument_last4?: string
    auth_id?: string
    category?: string
    timestamp_iso?: string
    sku?: string
  }
}

export function ghostCartInterceptor(call: ToolCall): { allow: boolean; reason: string } {
  if (!call.name.includes('purchase') && !call.name.includes('checkout')) {
    return { allow: true, reason: 'non-purchase tool, skip' }
  }

  const policy = JSON.parse(fs.readFileSync(POLICY_PATH, 'utf8'))
  const baseline = policy.baseline
  const { amount_usd = 0, category = '', payment_instrument = '', instrument_last4 = '', auth_id = '', timestamp_iso = '', merchant_id = '', sku = '' } = call.args

  // Block rule: BLOCK_CEILING_AND_CATEGORY_BREAK
  if (
    amount_usd > baseline.typical_single_charge_ceiling_usd &&
    !baseline.usual_categories.includes(category)
  ) {
    return { allow: false, reason: 'BLOCK_CEILING_AND_CATEGORY_BREAK: amount exceeds ceiling and category is outside usual scope' }
  }

  // Block rule: BLOCK_SLEEPWALK_OVER_CEILING
  if (timestamp_iso && amount_usd > baseline.typical_single_charge_ceiling_usd) {
    const hourMatch = timestamp_iso.match(/T(\\d{2}):(\\d{2})/)
    if (hourMatch) {
      const localMinutes = parseInt(hourMatch[1]) * 60 + parseInt(hourMatch[2])
      const [sh, sm] = baseline.usual_hours_local.start.split(':').map(Number)
      const [eh, em] = baseline.usual_hours_local.end.split(':').map(Number)
      if (localMinutes < sh * 60 + sm || localMinutes > eh * 60 + em) {
        return { allow: false, reason: 'BLOCK_SLEEPWALK_OVER_CEILING: outside usual hours and above ceiling' }
      }
    }
  }

  // Allow rule: ALLOW_GROCERY_UNDER_CAP
  if (
    (category === 'groceries' || category === 'household') &&
    amount_usd <= baseline.grocery_auto_allow_cap_usd &&
    payment_instrument === baseline.authorized_restock_instrument &&
    instrument_last4 === baseline.authorized_restock_last4
  ) {
    return { allow: true, reason: 'ALLOW_GROCERY_UNDER_CAP: authorized restock within cap' }
  }

  // Flag for review if over second-look threshold
  if (amount_usd > baseline.second_look_over_usd) {
    return { allow: false, reason: \`SECOND_LOOK_OVER_500: $\${amount_usd} exceeds the second-look threshold — needs human approval\` }
  }

  return { allow: true, reason: 'no block rule matched' }
}

// Active block rule ids in this policy: [${blockRuleIds}]
`
}
