# GhostCart Devpost copy (English primary + Chinese)

Status: locked 2026-12-02 after Gemini's revised draft and fact-check. Use this on the submission page.

As shipped 2026-12-02 (Asia/Shanghai): local CSV / file upload did **not** ship. Do not keep the optional “or drag in your own local files” clause. The live build does include: Stitch as a gate before verdicts, manual verdicts that recompute replay totals and the receipt (with Reset to the rules-only baseline), and a max-single-charge ceiling control on Policy & Replay. For a paste-ready Devpost form, prefer `DEVPOST_PASTE.md`.

Sources (include on the page):

- Ernie Tedeschi (Stripe chief economist), Link agentic data, 2026-11-28: https://x.com/ernietedeschi/status/2126761033972727947
- The Decoder summary of the same update, 2026-11-29: https://the-decoder.com/some-shoppers-let-ai-agents-spend-more-than-10000-on-black-friday-stripe-data-shows/
- The Verge on retailer pushback (Amazon blocked Meta Muse and Perplexity's shopping agent), 2026-10-22: https://www.theverge.com/report/1015811/ai-shopping-agents-blocked-amazon-the-realreal-target-meta-muse

Do not cite a “>$1B annualized run rate.” Keep 95% as spend vs the prior Friday, and 36% as transaction volume vs the previous record day.

Video / X may still use the locked Chinese punch line (not the precise Problem wording):

> Stripe 在庆祝 AI 代理成交额暴涨 95%，亚马逊在忙着封杀购物代理——但没人给真正掏钱的消费者装一条安全带。

---

## Tagline / One-liner

English

> GhostCart — Who Actually Bought This?
> Stripe reported a 95% jump in Black Friday AI agent spend, and Amazon is blocking shopping bots—yet nobody built a seatbelt for the consumer paying the bill.

中文对照

> GhostCart — 这单到底是谁买的？
> Stripe 公布黑五 AI 代理消费暴涨 95%，亚马逊在忙着封杀购物代理，却没人给真正掏钱的消费者装上一条安全带。

---

## 1. The Problem

English

This Black Friday proved that autonomous shopping is no longer a lab demo. On November 28, 2026, Stripe Chief Economist Ernie Tedeschi shared Link data on X (https://x.com/ernietedeschi/status/2126761033972727947) showing that AI agent spend jumped 95% compared to the prior Friday, while agent transaction volume rose 36% above the previous peak day. The same update noted 49% more shoppers used AI agents to check out, roughly one-third were first-time users, and individual retail purchases ranged from under $1 to more than $10,000 (also summarized in The Decoder's roundup (https://the-decoder.com/some-shoppers-let-ai-agents-spend-more-than-10000-on-black-friday-stripe-data-shows/)).

At the same time, major retailers are pushing back on their own terms. As The Verge reported (https://www.theverge.com/report/1015811/ai-shopping-agents-blocked-amazon-the-realreal-target-meta-muse), Amazon blocked Meta's Muse and previously blocked Perplexity's shopping agent.

Payment networks celebrate transaction volume. Marketplaces protect their storefronts. The person whose card actually gets charged has no seatbelt. On a normal bank statement or order history, a deliberate daytime purchase looks identical to an overnight checkout fired by an agent in under a second—or a fallback retry at a pricier third-party seller after a marketplace block. Consumers have no simple way to tell which orders look like them versus an agent, and no enforceable guardrail to stop the next runaway charge.

中文对照

刚刚过去的黑五证明，AI 代理自动下单已经不再是实验室演示。2026 年 11 月 28 日，Stripe 首席经济学家 Ernie Tedeschi 在 X 上公布的 Link 数据 (https://x.com/ernietedeschi/status/2126761033972727947)显示，黑五当天的 AI 代理消费（spend）较前一个周五暴涨 95%，代理交易量（transaction volume）较此前峰值日高出 36%。同一份数据更新还显示，使用代理下单的消费者增加了 49%，其中约三分之一是首次使用者，零售单笔订单金额从不足 1 美元覆盖到超过 1 万美元（亦可参见 The Decoder 的综述 (https://the-decoder.com/some-shoppers-let-ai-agents-spend-more-than-10000-on-black-friday-stripe-data-shows/)）。

与此同时，大型电商平台也在按自己的利益反制。据 The Verge 报道 (https://www.theverge.com/report/1015811/ai-shopping-agents-blocked-amazon-the-realreal-target-meta-muse)，亚马逊先后屏蔽了 Meta 的 Muse 以及 Perplexity 的购物代理。

支付网络在庆祝交易量增长，电商平台在守卫自己的货架，唯独真正掏钱刷卡的消费者没有任何安全带。在普通银行流水或订单列表里，你自己白天认真挑选后买的东西，和代理凌晨亚秒级极速结账、或在平台屏蔽后自动改去高价第三方店铺重试下的单，看起来一模一样。消费者既看不清哪些账单更像自己点的、哪些更像代理下的，也没有办法拦住下一次失控消费。

---

## 2. The Solution

English

GhostCart is a local-first forensic timeline and spending firewall for AI agent purchases. Instead of asking a black-box LLM to guess from a flat CSV, it relies on transparent, auditable rules and turns post-incident review into an enforceable guardrail.

- Zero-Friction Black Friday Case Files: Open the app and immediately inspect three realistic Black Friday scenarios—an overnight high-ticket runaway order, a retry loop triggered after a marketplace block, and a disciplined grocery agent.
- Transparent Forensic Scoring: GhostCart evaluates every order across four observable signals: timing cadence (sub-second checkouts, rapid bursts), payment credentials (agent tokens or virtual cards vs. your usual instruments), session traces (agent or automated User-Agents, direct catalog/checkout endpoints, platform-block retry logs), and behavioral drift. Every flagged transaction opens into a clear evidence card explaining why it looks more like you or more like an agent.
- Restrained Verdicts, Not Blind Bans: GhostCart is not anti-AI. Alongside catching runaway spend, it explicitly identifies and approves safe, routine agent restocks—proving you can keep helpful automation without giving up control.
- Live Policy Builder & Dynamic Replay: Set plain-English spending rules (category allowlists, per-order caps, secondary confirmation thresholds, retry-loop blocks) and replay the exact same Black Friday bill. GhostCart dynamically calculates how much risky spend would have been blocked while showing which routine restocks still went through smoothly.
- Actionable Outputs & Browser-Local Privacy: Export a portable spend-policy.json, a ready-to-wire MCP tool-call interceptor snippet, and a clean thermal-style spending summary receipt. Parsing and rule evaluation run entirely in your browser; your financial records never leave your device.

中文对照

GhostCart 是一款纯本地运行的 AI 代理消费取证时间线与消费防火墙。它不靠黑盒大模型看着一张普通表格瞎猜，而是通过透明、可核查的规则引擎还原消费过程，并把事后排查直接变成可执行的防护策略。

- 零门槛黑五演示案卷：打开页面即可切换三份贴近现实的黑五案卷——凌晨失控的高价订单、被平台屏蔽后的连环重试、以及守规矩的日常买菜助手。
- 透明规则取证打分：从四个可观察维度逐笔评估订单：时间与操作节奏（亚秒级结账、短窗连发）、支付凭证（代理令牌或虚拟卡对比常用支付工具）、会话与调用痕迹（代理或自动化 User-Agent、直连目录/结账接口、平台拦截重试日志）以及消费行为偏离。每笔订单都可以展开证据卡片，明明白白讲清为什么判为「更像你」或「更像代理」。
- 克制裁决，不一刀切：GhostCart 不是无脑反对 AI 购物。在拦住失控支出的同时，它也能识别并明确放行正常、克制的合规代理补货，让你保留好用的自动化工具，同时握紧钱包控制权。
- 策略配置与动态回放：用直白的规则设置消费边界（品类白名单、单笔上限、二次确认门槛、高频重试拦截），再对同一份黑五账单执行实时回放。系统会根据你当前的规则，动态算出能拦住多少风险支出，同时展示哪些正常补货不受影响。
- 可执行产物与本地隐私：一键导出标准的 spend-policy.json、可直接接入的 MCP 工具调用拦截代码片段，以及一张清晰的热敏小票风格消费总结单。所有解析和打分均在浏览器本地完成，账单数据绝不离开你的设备。

---

## 3. Why Frankenstein

English

The Frankenstein category is about stitching incompatible, incomplete parts into one living system. That is the exact technical reality of auditing AI shopping today—no single consumer log holds the full truth:

1. Payment Ledger CSV records amounts, merchants, and timestamps, but holds zero evidence of who clicked checkout.
2. Email Receipt Fragments preserve item names and order IDs, but miss session mechanics and failed attempts—and sometimes never arrive at all.
3. Browser / Agent Trace JSON captures agent or automated User-Agents, direct catalog/checkout calls, sub-second execution, and marketplace block errors, but is completely disconnected from your bank statement.

GhostCart stitches these three broken, unrelated fragments into one unified forensic timeline—linking mismatched fields into verifiable proof—and synthesizes a fourth piece that brings the system to life: an executable spend-policy.json and MCP interceptor that actively blocks runaway spend before the next charge hits.

中文对照

Frankenstein 赛道的核心，是把原本互不兼容、各自残缺的部件缝合成一个真正能运转的整体。这恰恰对应了当下排查 AI 代理消费的现实难题——没有任何一份单一账单能说清全貌：

1. 支付流水 CSV 有金额、商户和时间，但看不出下单的是人还是代理。
2. 邮件收据片段 有商品明细和订单号，但缺少会话过程和失败重试记录，有时甚至根本没有收据。
3. 浏览器 / 代理调用日志 JSON 记录了代理或自动化 User-Agent、直连目录/结账接口、亚秒级操作和平台拦截报错，但和银行账单完全割裂。

GhostCart 把这三块互不认识的残缺碎片缝合成同一条完整的消费取证时间线，让孤立字段互相印证；并进一步产出第四个让系统真正“活起来”的部件——可执行的 spend-policy.json 与 MCP 拦截模块，在下一次失控扣款发生前直接踩下刹车。

---

## 4. What's Next

English

Right now, GhostCart proves the forensic loop and policy replay locally in the browser. Our immediate roadmap focuses on making the guardrail live and community-driven:

- Live MCP & Agent Runtime Integration: Package the exported spend-policy.json and MCP interceptor into a drop-in middleware so local agents enforce spending caps, secondary confirmation prompts, and retry limits before checkout tools fire.
- Community-Maintained Rules & Case Files: Open /rules and /cases as lightweight, PR-friendly repositories so users and developers can keep pace with new shopping agents, marketplace block signatures, and anonymized real-world incidents.

> GhostCart tackles the sharpest new leak first: stopping AI agents from spending your money without guardrails. Next, beyond wiring spend-policy.json into live MCP workflows and community-maintained rules, we plan to apply this same transparent, rule-first approach to the rest of a consumer's AI wallet—helping everyday users audit overlapping AI subscriptions and cut wasted spend.

中文对照

目前 GhostCart 已在浏览器本地跑通了取证分析、策略回放与规则导出。接下来的直接演进集中在两件事：

- 接入真实 MCP 与代理运行环境：将导出的 spend-policy.json 与 MCP 拦截片段打包为轻量中间件，让本地代理在触发支付工具前就实时执行限额、二次确认和重试拦截。
- 社区共建规则库与案卷库：将 /rules 与 /cases 开放为轻量开源仓库，方便社区通过 PR 持续补充新出现的购物代理特征、平台拦截模式和脱敏真实案例。

> GhostCart 先解决眼下最急迫的漏洞：阻止 AI 代理在没有护栏的情况下替你花钱。接下来，除了将 spend-policy.json 接入真实 MCP 工作流并建立社区维护的规则库之外，我们也计划把这套同样透明、规则优先的方法，延伸到消费者 AI 钱包的其他部分——帮助普通用户排查重复的 AI 订阅、减少不必要的开销。
