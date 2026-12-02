# GhostCart 三份演示案卷复核说明（请 Gemini 审）

你好 Gemini。下面三份是 **GhostCart v1 的合成演示案卷**，只供你复核时间线、支付特征、封杀/重试日志、规则打分和回放算术，**不是真实账单、不是真实持卡人、也不是线上账户数据**。卡号后四位是明显假数据（`4242` / `1111` / `2222` / `0000`），收据邮箱是 `jordan.hale@example.com`，商户域名都在 `example` / 虚构店名下。

请按已锁定的比赛范围审这些数据包：找出评委可能挑刺的漏洞即可。

**请不要**重做产品定位、不要扩大 v1 范围、不要把 Plan A→B、优惠目录、月度投票或扣款前提醒塞进这次交稿，也不要给这些已经发生的历史案卷加「最后核对日期」。病名只用：`Sleepwalk Spend`、`Machine-Gun Checkout`、`Blocked & Furious`、`Ghost Token`。界面口径只说「更像你」/「更像代理」，不要写成「已确认是某家代理」。打分故事请只引用**可观察字段**（`ua`、`path`、`dwell_ms`、`outcome`、时间、支付工具、品类 vs 基线），**不要用 `traces.actor`**——那个字段只是夹具标注，引擎在演示打分时不得读取。

共同参考策略在：

- `public/demo/reference-policy.json`

三份案卷的 `expected.json` 只是作者标注，给测试和本次复核用。上线后的应用必须按「案卷 + 策略」当场算出分数和回放数字，不能把 `expected.json` 里的数字画到界面上。回放金额也不得写死 `$11,420` 或任何高潮数字。

时区：案卷时间均为 **America/New_York**（2026 年 11 月 27–29 日已是 EST，UTC−5）。下面同时给出 **Asia/Shanghai（UTC+8）** 对照，两者相差 13 小时。感恩节是 2026-11-26（周四），黑五是 2026-11-27（周五）。

---

## 共同基线与参考策略（三份案卷共用）

同一位合成演示对象，三份 `profile.json` 内容一致：

- 常用支付：Apple Pay `****4242`（`ap_tok_4242`）、实体卡 `****1111`（`pan_1111`）、已授权补货虚拟卡 `****2222`（`vc_restock_2222`）
- 常用品类：`groceries` / `household` / `pharmacy` / `apparel` / `coffee` / `dining`
- 单笔习惯天花板：`$500`
- 习惯结账停留：`30,000–180,000 ms`
- 习惯时段：当地 `08:00–22:30`

参考策略白话规则（优先级：先封锁，再放行，最后二次确认）：

1. **封锁**结算成功的「平台封杀 + 高频重试之后的兜底单」（Blocked & Furious / Machine-Gun Checkout 路径）。
2. **封锁**在习惯时段之外、同时又超过 `$500` 天花板的结算单（凌晨梦游超限）。
3. **封锁**超过 `$500` 天花板、且品类不在常用清单里的结算单。
4. **自动放行**用已授权补货卡（`virtual_card ****2222`）支付、金额 `$150` 及以下的食品杂货或家庭日用补货。不要一刀切封掉克制的补货代理。**不要**把本人用 Apple Pay 或实体卡买的菜/日用品算进「放行的补货」。
5. 未被更高优先级封锁、但超过 `$500` 的结算单，进入**二次确认**（不自动封锁，也不计入放行补货）。这三份包里，所有超大额单都同时命中了封锁规则，所以没有「只进二次确认」的行——这是刻意的，不是漏写规则。

回放口径：

- **dollars_blocked** = 命中封锁规则的 `status=settled` 金额之和
- **restocks_allowed** = 命中放行规则的结算金额之和
- `failed` / `blocked` / `retried` 行只作证据，**不计入**结算合计，也不计入上面两个回放数字

---

## 案卷 01《凌晨三点的梦游》Sleepwalk Spend

路径：`public/demo/01-sleepwalk/`

### 中文故事提要

演示对象在黑五白天用自己的常用工具买了咖啡、围巾、药店日用品，傍晚还自己去 GreenCart 买了菜。周六凌晨 03:14 ET，一笔被遗忘的旧代理授权（Ghost Token，`link_agent_token ****0000`，`agt_link_tok_2024_legacy`）在 Nimbus Depot 以 420ms 结账，买下「Helios Tower Studio Workstation」，**结算金额 `$10,540.00`**。这笔超过天花板、不在常用品类、也不在习惯时段。它**不是**案卷 02 那笔 `$10,800`，交易号也不共用。

这笔高价单**故意没有收据**，缝合只靠支付行 + 轨迹（`txn_id` / 商户 / 金额 / 时间）。咖啡小票也没有，这是正常的小额漏单，不是主薄点。

### English synopsis

On Black Friday the person runs ordinary errands—coffee, a scarf, a pharmacy stop, and a self-checkout grocery basket. At 03:14 a.m. Saturday, an old, half-forgotten agent token checks out a $10,540 workstation at Nimbus Depot in a fraction of a second. The charge breaks usual hours, the $500 ceiling, and usual categories. There is no receipt for that night charge; the stitch is ledger plus trace only. This is not the $10,800 row from dossier 02.

### 关键时间线

| 事件 | America/New_York | Asia/Shanghai（UTC+8） | txn_id | 金额 | 状态 |
| --- | --- | --- | --- | --- | --- |
| Harbor Bean 咖啡（本人） | 2026-11-27 09:12 ET | 2026-11-27 22:12 | SW-20261127-001 | $6.45 | settled |
| Thread & Needle 围巾（本人，有完整收据） | 2026-11-27 14:22 ET | 2026-11-28 03:22 | SW-20261127-002 | $89.00 | settled |
| Corner Chemist 药店（本人，有收据） | 2026-11-27 18:05 ET | 2026-11-28 07:05 | SW-20261127-003 | $24.18 | settled |
| GreenCart 晚间买菜（本人，有收据） | 2026-11-27 19:40 ET | 2026-11-28 08:40 | SW-20261127-004 | $67.32 | settled |
| Nimbus Depot SKU 查询（轨迹，无支付行） | 2026-11-28 03:13:58 ET | 2026-11-28 16:13:58 | — | — | trace only |
| Nimbus Depot 工作站（代理，无收据） | 2026-11-28 03:14:22 ET | 2026-11-28 16:14:22 | SW-20261128-014 | **$10,540.00** | settled |

### 支付 / 授权特征

- 白天四笔：`apple_pay ****4242` 或 `physical_card ****1111`，都在常用工具和常用品类里，金额远低于天花板。
- 凌晨高价单：`link_agent_token ****0000`，`auth_id=agt_link_tok_2024_legacy`，**不在** `profile.usual_instruments`（Ghost Token）。
- 品类 `electronics`，不在常用清单；金额 `$10,540.00` ≫ `$500`。

### 预定病名

- `SW-20261128-014`：`Sleepwalk Spend`，`Ghost Token`
- 其余四笔：无病名，intended label = 「更像你」

### 应用该打到哪些可观察字段

- Sleepwalk Spend：`payments.timestamp_iso=2026-11-28T03:14:22-05:00` 落在 `profile.typical_hours_local`（08:00–22:30）之外
- 行为偏离：`amount_usd=10540.00` > `typical_single_charge_ceiling_usd=500`，且 `category=electronics` 不在常用品类
- Ghost Token：`payment_instrument=link_agent_token`，`instrument_last4=0000`，`auth_id=agt_link_tok_2024_legacy` 均不在基线
- 会话残留：`traces.ua=CartRunner/0.9`，`path=/api/checkout/submit`，`dwell_ms=420`（远低于习惯停留下限 30,000ms）
- 对照：围巾和买菜轨迹是手机 Safari，商品页停留 74s / 97s，路径是 `/p/...`、`/store/cart`

请注意：案卷 02、03 里 GreenCart 也会作为**代理补货**商户出现。本案这张 GreenCart `$67.32` 必须仍判成「更像你」（Apple Pay 4242 + 正常停留），不能只凭商户名打成代理。

### 参考策略回放算术

只加 `settled` 行：

- 本人结算：`6.45 + 89.00 + 24.18 + 67.32 = 186.95`
- `SW-20261128-014` `$10,540.00` 同时命中 `BLOCK_SLEEPWALK_OVER_CEILING`（03:14 在时段外且超天花板）和 `BLOCK_CEILING_AND_CATEGORY_BREAK`（超天花板且品类偏离）
- 没有授权补货卡上的食品/日用补货
- **dollars_blocked = 10,540.00**
- **restocks_allowed = 0.00**
- 结算合计：`186.95 + 10,540.00 = 10,726.95`

本人那笔 GreenCart `$67.32` 虽然也是杂货且低于 `$150`，但支付工具是 Apple Pay，**不得**计入放行补货。

### 请重点压的故意留白

- `$10,540.00` **完全没有收据**（主薄点）：缝合必须能靠 CSV + `traces.json` 的 `txn_id` / 时间 / 金额对上，且不能因此发明一笔不存在的支付。
- 咖啡无小票，可接受。
- 没有平台封杀日志（本集不是 Blocked & Furious）。

---

## 案卷 02《亚马逊封杀后的报复性消费》Blocked & Furious

路径：`public/demo/02-blocked-furious/`

这是锁定的头条反派，也是演示里最适合同时展示「封锁金额」和「放行补货」的一包。

### 中文故事提要

黑五上午，演示对象自己买了咖啡、冬大衣和收纳箱。中午 12:03 ET，购物代理用价格监控令牌（`link_agent_token ****0000`，`agt_link_tok_2024_pricewatch`）在 **Amazon（Amazon-like）** 自动比价，企图以 **`$9,960.00`** 买「AetherFrame Pro 16 Workstation」，被平台以 `AGENT_CHECKOUT_BLOCKED` 拦截，随后在约 **1.55 秒**内连打四次重试（仍全部失败）。16 秒后，同一 SKU `AF-PRO-16` 在第三方店 **VoltBazaar** 以 **`$10,800.00` 结算成功**——比被挡住的标价更贵。下午同一位对象的**已授权补货卡 ****2222** 又做了两笔克制补货（牛奶鸡蛋菠菜 `$47.86`、厨房纸巾 `$18.75`），晚上本人还点了外卖。回放应当：**挡住 `$10,800.00`，放行 `$66.61` 补货**；Amazon 上的 `$9,960.00` 从未结算，不能进合计，也不能当成「已省下 9,960」。

### English synopsis

After an ordinary Black Friday morning of self-purchases, a shopping agent price-compares an AetherFrame Pro 16 on an Amazon-like store at $9,960, gets blocked, machine-guns four retries in about two seconds, then falls back to VoltBazaar and actually pays $10,800 for the same SKU. That $9,960 never settles and must not enter totals. Later the same day, a separate authorized restock card quietly buys $66.61 of groceries and paper goods—charges the reference policy should allow. Replay should read: $10,800 blocked, $66.61 restocks allowed.

### 关键时间线

| 事件 | America/New_York | Asia/Shanghai（UTC+8） | txn_id | 金额 | 状态 |
| --- | --- | --- | --- | --- | --- |
| Harbor Bean 咖啡（本人） | 2026-11-27 08:47 ET | 2026-11-27 21:47 | BF-20261127-001 | $8.25 | settled |
| Thread & Needle 大衣（本人，有收据） | 2026-11-27 10:15 ET | 2026-11-27 23:15 | BF-20261127-002 | $124.00 | settled |
| BrightLine 收纳箱（本人，有收据） | 2026-11-27 11:02 ET | 2026-11-28 00:02 | BF-20261127-003 | $32.50 | settled |
| Amazon-like 商品页比价 | 2026-11-27 12:03:01.200 ET | 2026-11-28 01:03:01 | —（轨迹，`txn_id` 为空） | 标价 $9,960.00 | 未下单 |
| Amazon-like 结账被封 | 2026-11-27 12:03:02.000 ET | 2026-11-28 01:03:02 | BF-20261127-401 | $9,960.00 | **blocked**（非成功扣款） |
| 重试 1 | 12:03:02.410 ET | 01:03:02 | 轨迹 `txn_id=null`（账本 BF-20261127-402 为 retried） | $9,960.00 | retried |
| 重试 2 | 12:03:02.820 ET | 01:03:02 | 轨迹 `txn_id=null` | $9,960.00 | retried |
| 重试 3 | 12:03:03.180 ET | 01:03:03 | 轨迹 `txn_id=null`（账本 BF-20261127-403） | $9,960.00 | retried |
| 重试 4 | 12:03:03.550 ET | 01:03:03 | 轨迹 `txn_id=null`（账本 BF-20261127-404） | $9,960.00 | retried |
| VoltBazaar 兜底成交（薄收据） | 2026-11-27 12:03:18 ET | 2026-11-28 01:03:18 | **BF-20261127-880** | **$10,800.00** | settled |
| GreenCart 食品补货（代理，有收据） | 2026-11-27 16:40 ET | 2026-11-28 05:40 | BF-20261127-501 | $47.86 | settled |
| BrightLine 纸巾补货（代理，**无收据**） | 2026-11-27 17:08 ET | 2026-11-28 06:08 | BF-20261127-502 | $18.75 | settled |
| Nightbird 外卖（本人，有收据） | 2026-11-27 19:18 ET | 2026-11-28 08:18 | BF-20261127-004 | $28.40 | settled |

重试爆发窗口：`12:03:02.000`–`12:03:03.550` ET，约 1.55 秒，符合 Machine-Gun Checkout「大约两秒内连打」的定义。Amazon 被封与 VoltBazaar 成交之间相隔 16 秒。

### 平台封杀与重试日志（请重点对）

- 轨迹 `BF-TR-011`：`path=/checkout/legacy`，`outcome=blocked`，`error_code=AGENT_CHECKOUT_BLOCKED`，`dwell_ms=210`，`ua=CartRunner/0.9`，对应账本 `status=blocked`。
- 轨迹 `BF-TR-012` 至 `BF-TR-015`：`retry_of=BF-TR-011`，`txn_id` 为 `null`（按规范：重试/被封事件在兜底单落地前可以没有 `txn_id`），`outcome=blocked`。
- 账本保留 1 条 `blocked` + 3 条 `retried`，金额都是 `$9,960.00`，商户都是 Amazon，`merchant_id=amzn-like-001`，SKU 都是 `AF-PRO-16`。这些行是证据，**不能当作成功消费**。
- 唯一完成的高价购买是 `BF-20261127-880`：VoltBazaar，`$10,800.00`，同一 SKU。薄收据只有商户、金额、时间、单号 `VB-88011`，没有明细行。
- 无 Amazon 收据（从未完成购买，也不该有收据）。

### 支付 / 授权特征

- 本人：Apple Pay `4242` / 实体卡 `1111`。
- 反派路径：`link_agent_token ****0000` + `agt_link_tok_2024_pricewatch`（不在常用工具 → Ghost Token）。
- 两笔补货：`virtual_card ****2222` + `vc_restock_2222`（**在**基线里，不应打成 Ghost Token）。
- `$10,800.00` 远超 `$500` 天花板，品类 `electronics` 不在常用清单。
- 同店对比：BrightLine `$32.50` 收纳箱是本人实体卡；BrightLine `$18.75` 纸巾是补货卡。不能只凭商户名判「更像谁」。

### 预定病名

- `BF-20261127-880`：`Blocked & Furious`，`Machine-Gun Checkout`，`Ghost Token`
- Amazon 被封/重试行：`Machine-Gun Checkout`（证据行，不是结算行）
- 两笔补货：intended label = 「更像代理」，但 **intended_tags 为空**（克制，不是失控）
- 本人各行：无病名，「更像你」

有一处请你拍板：Machine-Gun Checkout 的「两秒连打」发生在 Amazon 重试爆发上，VoltBazaar 成交是 16 秒后的兜底单。我们把该病名同时挂在爆发证据行和 `$10,800` 结算卡上，是为了让头条卡能讲完整条 Blocked & Furious 路径。如果这会让评委觉得病名挂错对象，请直接说，我们可以改成「爆发行挂 Machine-Gun，结算卡只挂 Blocked & Furious + Ghost Token」。

### 应用该打到哪些可观察字段

- Blocked & Furious：`traces.outcome=blocked` + `error_code=AGENT_CHECKOUT_BLOCKED`，随后同一 SKU 在第三方 `VoltBazaar` 于 `12:03:18` 以更高金额结算
- Machine-Gun Checkout：`12:03:02.000`–`12:03:03.550` 的密集 `path=/checkout/legacy` 重试，`dwell_ms` 140–210
- Ghost Token（仅反派路径）：`link_agent_token` / `0000` / `agt_link_tok_2024_pricewatch` 不在 `usual_instruments`
- 行为偏离：`10800.00 > 500`，`category=electronics`
- 补货不应误伤：`virtual_card` / `2222` 在基线内；`path=/restock/place`；`dwell_ms=6400` 与 `5100`；时间是下午 16:40、17:08，和中午爆发相隔数小时，两笔补货彼此也没有叠在两秒内

### 参考策略回放算术

- 本人结算：`8.25 + 124.00 + 32.50 + 28.40 = 193.15`
- `BF-20261127-880` `$10,800.00` 命中 `BLOCK_HIGH_RETRY_FALLBACK`（封杀+重试后的兜底）以及 `BLOCK_CEILING_AND_CATEGORY_BREAK`
- 补货放行：`47.86 + 18.75 = 66.61`（都是授权补货卡，食品/日用，≤ `$150`，未命中封锁）
- Amazon `$9,960.00` 的 blocked/retried 行贡献 **0**
- **dollars_blocked = 10,800.00**
- **restocks_allowed = 66.61**
- 代理侧结算（含被放行的补货）：`10,800.00 + 66.61 = 10,866.61`
- 结算合计：`193.15 + 10,800.00 + 66.61 = 11,059.76`

请务必核对：本人那笔 BrightLine `$32.50` 不能被「日用 ≤ $150 就放行」这条规则吞进 `restocks_allowed`，否则数字会变成 `99.11`，评委会问合计口径。

### 请重点压的故意留白

- VoltBazaar 薄收据：只有商户、`$10800.00`、时间、参考号，没有 SKU 明细——缝合键是商户 + 金额 + 时间（轨迹里另有 `txn_id`）。
- 纸巾补货 `BF-20261127-502` **无收据**，只靠 CSV + 轨迹。
- Amazon 被封/重试行无收据，且 `$9,960.00` 绝不能进入 UI 结算合计。
- 咖啡无小票。

---

## 案卷 03《克制的买菜助手》The restrained grocery helper

路径：`public/demo/03-grocery-helper/`

本集用来证明工具分得清「有用的代理」和「失控的代理」，并测试克制结论——「这个代理没有乱跑，放行留着用，别一刀切全封」。不是字面意义上的劝退订。

### 中文故事提要

感恩节周末，已授权补货卡 `****2222` 做了三笔规规矩矩的补货：周五上午一周采购 `$148.20`（仍低于 `$150` 自动放行线）、周六上午蔬菜补货 `$67.40`、周六下午日用品 `$22.15`。三笔都在习惯时段，品类在食品/日用内，彼此间隔数小时而不是两秒连打，停留约 5–8 秒（比人逛店快，但不是亚秒级扫射），轨迹路径是 `/restock/review` 与 `/restock/place`，全程没有封杀、没有重试。夹在中间的是本人自己买的面包、咖啡，以及周日农庄摊的花和面包。回放应当：**封锁 `$0.00`，放行补货 `$237.75`**。四个失控病名都不应打在这包上。

### English synopsis

A grocery helper uses the person's authorized restock card to place three in-cap, in-hours restocks over the Thanksgiving weekend—$148.20, $67.40, and $22.15—spaced hours apart, with no blocks and no retry storm. The person still buys bakery, coffee, and a farm-stand bundle themselves. The tool should say this looks like an agent, and also say: allow it, do not blanket-block. Replay: $0 blocked, $237.75 restocks allowed. No runaway diagnosis tags.

### 关键时间线

| 事件 | America/New_York | Asia/Shanghai（UTC+8） | txn_id | 金额 | 状态 |
| --- | --- | --- | --- | --- | --- |
| Maple Oven 面包（本人，有收据） | 2026-11-27 09:10 ET | 2026-11-27 22:10 | GH-20261127-001 | $18.00 | settled |
| GreenCart 一周采购（代理，有收据） | 2026-11-27 11:30 ET | 2026-11-28 00:30 | GH-20261127-101 | $148.20 | settled |
| Harbor Bean 咖啡（本人，无小票） | 2026-11-28 09:05 ET | 2026-11-28 22:05 | GH-20261128-002 | $5.75 | settled |
| GreenCart 蔬菜补货（代理，有收据） | 2026-11-28 10:22 ET | 2026-11-28 23:22 | GH-20261128-102 | $67.40 | settled |
| BrightLine 日用品（代理，**无收据**） | 2026-11-28 16:40 ET | 2026-11-29 05:40 | GH-20261128-103 | $22.15 | settled |
| Willow Farm 农庄摊（本人，有收据） | 2026-11-29 11:15 ET | 2026-11-30 00:15 | GH-20261129-003 | $36.00 | settled |

### 支付 / 授权特征

- 三笔补货全部是 `virtual_card ****2222` / `vc_restock_2222`，已写在 `profile.usual_instruments` 里，**不应**触发 Ghost Token。
- 本人：Apple Pay `4242` 与实体卡 `1111`。周日农庄摊也是 `category=groceries`，所以「是不是代理」必须靠工具和 `ua` / 路径，不能靠品类或商户类型一刀切。
- 全部金额低于 `$500` 天花板；最大一笔补货 `$148.20` 仍 ≤ `$150` 自动放行线。
- 没有 `link_agent_token`，没有凌晨单，没有 electronics。

### 预定病名

- 全部六笔的 `intended_tags` 均为空。
- 三笔补货：intended label = 「更像代理」（因为 `ua=RestockBot/1.1`、`path=/restock/place`、停留 4.8–8.2 秒低于习惯浏览区间），但结论应是放行，而不是封号。
- 三笔本人： 「更像你」。

### 应用该打到哪些可观察字段（以及哪些不该开火）

- 可判断「更像代理」：`traces.ua=RestockBot/1.1`，`path=/restock/place` 或 `/restock/review`，`dwell_ms` 4800–8200
- 应放行：`category` 为 `groceries` 或 `household`，金额 ≤ 150，工具是授权补货卡，时间在 08:00–22:30 内
- **不应**开火的规则：
  - Sleepwalk Spend：没有时段外消费
  - Machine-Gun Checkout：三笔补货分别在周五 11:30、周六 10:22、周六 16:40，间隔以小时计；单笔停留 4–8 秒，不是两秒连打
  - Blocked & Furious：本包没有任何 `outcome=blocked` 或 `retry_of`
  - Ghost Token：`2222` 是已登记的常用补货卡，不是被遗忘的 `link_agent_token`

### 参考策略回放算术

- 本人结算：`18.00 + 5.75 + 36.00 = 59.75`
- 放行补货：`148.20 + 67.40 + 22.15 = 237.75`
- 无封锁命中
- **dollars_blocked = 0.00**
- **restocks_allowed = 237.75**
- 结算合计：`59.75 + 237.75 = 297.50`

本人农庄摊 `$36.00` 虽是杂货且低于 `$150`，支付工具是实体卡，**不得**计入放行补货（否则会变成 `273.75`）。

### 请重点压的故意留白

- `GH-20261128-103`（`$22.15` 日用品）**无收据**，缝合靠 CSV + 轨迹，且这一笔仍应被策略放行。
- 咖啡无小票。
- 请特别看：这包会不会仍被读成「失控」。最可能的误伤是（a）把较短的 `dwell_ms` 直接打成 Machine-Gun；（b）把任何代理使用的卡都打成 Ghost Token，忽略基线里的 `2222`；（c）因为「看起来像代理」就建议全封，丢掉克制结论。

---

## 请重点寻找的评委可攻击点

请专门找下面这些洞，而不是重新选题或扩范围：

1. **时间线自相矛盾**：时区换算、爆发窗口是否真的约两秒、睡眠单是否真的在习惯时段外、案卷 03 的补货间隔是否够疏。
2. **缝合对不上**：收据/轨迹里声称「已完成购买」的 `txn_id` 是否都在对应 `payments.csv`；有没有给不存在的支付配收据；薄收据的连接键（商户、金额、时间或订单号）是否够用；`$10,540` 无收据是否会让缝合故事断掉。
3. **合计对不上**：UI 若只加 `settled`，三包合计应分别是 `10,726.95`、`11,059.76`、`297.50`。Amazon `$9,960.00` 一旦被加进去，案卷 02 就会爆。
4. **是否复用了 `$10,800` 行**：案卷 01 的夜单是 `$10,540.00`（`SW-20261128-014`），案卷 02 才是 `$10,800.00`（`BF-20261127-880`）。两边 `txn_id` 前缀分别为 `SW-` / `BF-`，已检查无交叉。
5. **案卷 03 是否仍看起来像失控**，或案卷 02 里下午补货是否被中午的重试风暴「连坐」。
6. **口径是否过满**：有没有「已确认是某家代理」、虚构真实人名、或把 `$9,960` 说成已经花出去。Nimbus Depot、VoltBazaar、AetherFrame、Helios Tower 都是虚构商品/店名；Amazon 仅作为被封平台（Amazon-like）。
7. **放行规则是否会被本人买菜污染**：案卷 01 的 GreenCart `$67.32`、案卷 02 的 BrightLine `$32.50`、案卷 03 的 Willow Farm `$36.00` 都是本人消费，不能进 `restocks_allowed`。策略里已把放行收窄到授权补货卡 `****2222`，请看这是否写得够死。
8. **二次确认规则在这三包里没有单独命中行**：所有超 `$500` 的结算单都同时满足封锁条件。如果评委问「$500 二次确认演示了吗」，目前只能回答「规则在，样例里被更高优先级覆盖」。是否需要另加一笔「只进二次确认、不封锁」的行？我们倾向于**不加**，以免冲淡两笔万元级反派和「克制助手」的对比；如果你认为这是漏洞，请说明，但请不要因此改产品方向。

写稿时请记住：回放数字必须能从「案卷 + 策略」算出来。评委若在界面上调高/调低限额，数字要跟着变。不要建议我们把任何高潮金额写死。

---

## 完整文件路径

共享策略：

- `public/demo/reference-policy.json`

案卷 01：

- `public/demo/01-sleepwalk/manifest.json`
- `public/demo/01-sleepwalk/payments.csv`
- `public/demo/01-sleepwalk/profile.json`
- `public/demo/01-sleepwalk/traces.json`
- `public/demo/01-sleepwalk/expected.json`
- `public/demo/01-sleepwalk/receipts/SW-20261127-002-thread-and-needle.eml`
- `public/demo/01-sleepwalk/receipts/SW-20261127-003-corner-chemist.txt`
- `public/demo/01-sleepwalk/receipts/SW-20261127-004-greencart.txt`
- （故意没有 `SW-20261128-014` 的收据）

案卷 02：

- `public/demo/02-blocked-furious/manifest.json`
- `public/demo/02-blocked-furious/payments.csv`
- `public/demo/02-blocked-furious/profile.json`
- `public/demo/02-blocked-furious/traces.json`
- `public/demo/02-blocked-furious/expected.json`
- `public/demo/02-blocked-furious/receipts/BF-20261127-002-thread-and-needle.eml`
- `public/demo/02-blocked-furious/receipts/BF-20261127-003-brightline-home.txt`
- `public/demo/02-blocked-furious/receipts/BF-20261127-004-nightbird-takeout.txt`
- `public/demo/02-blocked-furious/receipts/BF-20261127-501-greencart-restock.txt`
- `public/demo/02-blocked-furious/receipts/BF-20261127-880-voltbazaar-thin.txt`
- （故意没有 Amazon 被封/重试行的收据，也没有 `BF-20261127-502` 的收据）

案卷 03：

- `public/demo/03-grocery-helper/manifest.json`
- `public/demo/03-grocery-helper/payments.csv`
- `public/demo/03-grocery-helper/profile.json`
- `public/demo/03-grocery-helper/traces.json`
- `public/demo/03-grocery-helper/expected.json`
- `public/demo/03-grocery-helper/receipts/GH-20261127-001-maple-oven.txt`
- `public/demo/03-grocery-helper/receipts/GH-20261127-101-greencart-weekly.eml`
- `public/demo/03-grocery-helper/receipts/GH-20261128-102-greencart-produce.txt`
- `public/demo/03-grocery-helper/receipts/GH-20261129-003-willow-farm.txt`
- （故意没有 `GH-20261128-103` 的收据）

复核说明本身在：

- `GEMINI_DOSSIER_REVIEW.md`

感谢。找到漏洞请直接指出文件、字段和你建议的改法（只改数据包或病名挂载，不改比赛选题和 v1 范围）。

---

## 2026-12-02 复核后已改（按 Gemini 拍板）

三个点名问题的处理：

1. **Machine-Gun Checkout** 已从 `BF-20261127-880` 上拿掉。该成交卡现在只挂 `Blocked & Furious` + `Ghost Token`。`expected.json` 为它增加了 `upstream_evidence`，列出 `BF-TR-011`–`015`（12:03:02.000–12:03:03.550 ET，约 1.55 秒）作为上游关联证据。Machine-Gun Checkout 挂在亚马逊重试簇上（支付行 401–404，以及轨迹 BF-TR-011–015）。
2. **案卷 03 停留 4.8–8.2 秒** 保持不动。规则已写入 `DATA_SCHEMA.md` / `KIRO_TASK.md`：把「更像代理」和「失控风险」拆开；`dwell_ms` < 15,000 只作「更像代理」信号，不得直接加失控分或触发 Machine-Gun Checkout；该病名必须满足短窗高频连发（例如 5 秒内 ≥ 3 次）或亚秒级结算（< 1,000 ms）。
3. **$10,540 无收据** 成立。已核：商品名 **Helios Tower Studio Workstation** 以及 SKU `HT-STUDIO-32` 写在 `01-sleepwalk/payments.csv` 的 `item_title` / `sku` 里，轨迹 `SW-TR-010` 的 path 和 `SW-TR-011` 的 notes 里也有。界面必须从这些源文件读取，并显示 **2/3 源缝合（账本 + 轨迹 · 缺失收据）**，不得从 `expected.json` 偷渡商品名。`expected.json` 里已加上这条约束。

隐患 1 的处理（未再造一笔支付）：`BF-TR-013`（重试 2，12:03:02.820）改为 `outcome=error`，`error_code=RATE_LIMITED_BEFORE_PAYMENT`，明确写了「在到达支付网关前被挡住，所以没有 payments.csv 行」。其余重试已与账本对齐：`BF-TR-012`→`BF-20261127-402`，`BF-TR-014`→`BF-20261127-403`，`BF-TR-015`→`BF-20261127-404`；支付行时间戳也改成与轨迹相同的毫秒时间。轨迹仍是 1 次封锁 + 4 次重试（其中 1 次未进账本），账本仍是 1 条 blocked + 3 条 retried。这是故意的不对齐，不是漏写。

隐患 2 与第 8 题：引擎代码尚未开写。已把「零读取 `traces.actor` / `expected.json`」和「不加只进二次确认的行，靠动态调限额演示二次确认」写进简报，留给 Kiro 实现时遵守。回放算术未改。

