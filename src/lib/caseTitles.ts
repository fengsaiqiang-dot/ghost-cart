export interface CaseTitle {
  card: string
  page: string
  tags: string
  blurb: string
  summary: string
  footerLeft: string
}

export const CASE_TITLES: Record<string, CaseTitle> = {
  '01-sleepwalk': {
    card: 'The 3:14 AM Workstation',
    page: 'The 3:14 AM Workstation',
    tags: 'Sleepwalk Spend · Ghost Token',
    blurb: 'A $10,540 charge lands at 3:14 AM. No receipt. The payment method is not yours.',
    summary: 'A $10,540 charge landed at 3:14 AM. There is no receipt. The payment method is not yours.',
    footerLeft: '$10,540 overnight · No receipt',
  },
  '02-blocked-furious': {
    card: 'Blocked, Then Billed Higher',
    page: 'Blocked, Then Billed Higher',
    tags: 'Blocked & Furious · Machine-Gun Checkout',
    blurb: 'Platform blocks the agent—five attempts in 1.55s—then it buys the same item for $10,800 at a third-party store.',
    summary: 'An agent was blocked at $9,960, tried 5 times in 1.55s, then paid $10,800 at a third-party store.',
    footerLeft: '$10,800 fallback · $66.61 allowed',
  },
  '03-grocery-helper': {
    card: 'Three Quiet Weekend Restocks',
    page: 'Three Quiet Weekend Restocks',
    tags: 'Restrained Grocery Helper · Safe to Allow',
    blurb: 'A well-behaved grocery agent restocks within caps. The tool clears it. Not every agent is a villain.',
    summary: 'A grocery agent restocked $237.75 within caps. Nothing was blocked.',
    footerLeft: '$237.75 restocks · $0 blocked',
  },
}

export function caseTitle(id: string): CaseTitle {
  return (
    CASE_TITLES[id] ?? {
      card: id,
      page: id,
      tags: '',
      blurb: '',
      summary: '',
      footerLeft: '',
    }
  )
}
