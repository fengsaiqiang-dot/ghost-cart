# @spend-guard

Standalone TypeScript module used by GhostCart: shared types, rule-first scoring, policy replay, and a paste-ready MCP interceptor snippet.

The app imports these packages at build time. Replay totals are always computed from payments plus the active policy. Scoring never reads `traces.actor` or `expected.json`.

```ts
import { scoreDossier } from '@spend-guard/scoring'
import { computeReplay } from '@spend-guard/replay'
import { generateMcpInterceptorSnippet } from '@spend-guard/mcp-interceptor'
```

This module does not talk to a network. There is no Stripe or bank connection.
