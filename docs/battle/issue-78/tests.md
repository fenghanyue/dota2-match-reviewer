# #78 专项测试与复测

在仓库根目录运行以下命令。以狙击手为例，第一条列出其私有文件、Java 测试类、原始证据依赖、场次、按毫秒记录的地图图层以及独立命令。后两条分别运行独立构造和指定录像。

```bash
node scripts/run-battle-tests.cjs --list --owner sniper
node scripts/run-battle-tests.cjs --owner sniper --stage offline --out results/sniper-offline
node scripts/test-battle.cjs --owner sniper exports/9165034472.json
```

物品使用完整键，例如 `--owner item_blink`。每个 `--out` 目录保存一轮原始结果，须用空目录。Java 构造用例需要 Java 17 或以上及 Python 3。可以把 `CLARITY_DEPS_DIR` 指向已校验的依赖目录，并设置 `REPLAY_TEST_CACHE` 保存编译结果。这些路径省略时，同一轮命令共享临时目录，结束后清理。每次都会重新执行断言。

## 看懂清单

[测试覆盖表](test-coverage.tsv)由 [source-report.cjs](../../../scripts/battle-tests/source-report.cjs) 生成。基线包含 3,189 行，另列实录补充的莲花池、经验神龛和信使向其他玩家转交物品，合计 3,192 行。各列独立计数。

- **13d3fb0 完整字面量** 依据旧 `BattleRules.java` 和 `BattleExport.java` 中的完整字符串逐个登记，共 415 个。旧统计表沿用[这份登记](../../../scripts/fixtures/battle/coverage-13d3fb0.json)，使两版导出的覆盖列可以直接比较。
- **现行归属或天赋树** 来自各目录的 `manifest.json`。普通天赋可以出现在多棵树中。历史条目在当前版本缺少对应树时记作“—”。
- **事件键归属** 按 `skills` 和 `eventTalents` 绑定单一来源。**原始记录键归属** 还收录原有专属天赋。当前登记 1,686 个技能和物品键，以及 1 个有命中记录的普通天赋。加上 919 个专属天赋，原始记录键共 2,606 个。`node scripts/battle-tests/test-source-report.cjs` 逐个对照 Java 构建登记，检查专属天赋名、状态名和阵容外选择。原始记录数可用 `node scripts/battle-record-coverage.cjs exports > records.tsv` 重建。
- **逐图层实录断言** 列出 `比赛编号/图层`。每条来自旧版实际可见的字段和时间点。“—”表示该键缺少这类专门的逐图层记录。构造测试、解析器、原始包、手工专项、页面和通用信息安全测试另由 `--list` 查询。

```bash
node scripts/battle-tests/source-report.cjs > test-coverage.new.tsv
diff -u docs/battle/issue-78/test-coverage.tsv test-coverage.new.tsv
```

## 按来源逐份核对计划

[选择器核验](check-test-owners.cjs)先查目录里的文件，再调用命令行使用的参数解析器和计划器。针对 128 位英雄、566 个物品、145 个其他来源，逐一比较 `--stage offline --owner` 与相应 `--changed` 的全部参数、环境变量、受影响来源及任务顺序。两组计划在 839 个来源上全部相同。[逐来源结果](results/owner-selection.tsv)中 777 条用现有文件，另 62 条以将来添加私有 `test.cjs` 的路径检查选择规则，用第 4 列的 0 标出。

核验还对照了 584 个解析器测试类、27 个来源的 28 个 Android 录像库测试类和 566 个独立物品栏文件。Android 以 `--stage library --owner` 单独列计划。改变公共文件、未知路径和来源清单都会恢复完整测试计划。故意漏掉解析器类、错报物品栏测试和重复派发同一任务均会被拒绝。此表只统计选中的任务，实际执行结果见各阶段的运行记录。另有 4 个跨来源测试类在 `battle/events`。世界状态、地图建筑和神符由 [parser-world-events](../../../scripts/battle-tests/modules/parser-world-events.json) 登记，物品永久加成交互由 [parser-permanent-interactions](../../../scripts/battle-tests/modules/parser-permanent-interactions.json) 登记。

```bash
node docs/battle/issue-78/check-test-owners.cjs > owner-selection.new.tsv
diff -u docs/battle/issue-78/results/owner-selection.tsv owner-selection.new.tsv
node scripts/run-battle-tests.cjs --module parser-world-events --module parser-permanent-interactions \
  --stage offline --out results/event-tests
```

## 依赖与职责

```mermaid
flowchart LR
  C[文件变更或指定来源] --> R[登记与范围选择]
  D[原录像摘要和依赖表] --> R
  R --> P[可审计计划]
  P --> A[独立构造与反例]
  P --> B[真实录像与三视角]
  P --> V[正式页面与 Android]
  P --> M[逐时刻全量统计]
  S[来源目录内独立断言] --> A
  S --> B
  S --> V
  S --> M
  DEM[原始录像] --> T[独立 Clarity 取证]
  T --> B
  A --> O[逐项结果和耗时]
  B --> O
  V --> O
  M --> O
```

共享调度代码位于 [scripts/battle-tests](../../../scripts/battle-tests)。每个来源目录位于 `battle/heroes`、`battle/items` 或 `battle/units` 下。独立地图事件位于 `battle/events`。表中同一行的多个文件按需存在。

| 入口 | 输入与依赖 | 产出及独立运行方法 |
| --- | --- | --- |
| `catalog.cjs`、`event-keys.cjs`、`specialists.cjs`、`describe.cjs` | 来源清单、各自的 `cases.json`、跨来源的 `integration.json` 和 [模块登记](../../../scripts/battle-tests/modules) | 注册、唯一事件键和测试类。用 `--list` 或 `--list --module runner` 查看命令 |
| `dependencies.cjs`、`scope.cjs`、`plan.cjs` | 固定样本、原导出依赖、变更路径和现有导出 | 生成 `--plan`。运行 `node scripts/battle-tests/test-dependencies.cjs` 验证阵容外技能、替换、消费及陈旧依赖 |
| `inputs.cjs`、`execute.cjs` | 已选命令、文件身份、原始证据及历史版本 | 隔离输入，保留标准输出、错误和退出码。用 `--module runner` 检查调度、输入变造和恢复 |
| 来源下的 `*Test.java`、`test.cjs`、`construct.cjs`、`checks*.cjs`、`slices.cjs` | 独立构造、故意错误记录和保留的实录片段 | `--stage offline --owner ID`。也可用 `bash scripts/test-parser.sh HeroSniperReleaseTest` 单独验证解析规则 |
| [普通攻击](../../../battle/events/events_attack/test.cjs)、[早期复制体](../../../battle/events/events_replicas/test.cjs) | 旧版无机制键记录、与内部模块重名的技能键 | `--module events-attack` 检查短尾、分型与筛选，`--module events-replicas` 验证句柄复用、匿名视野和保存的选项 |
| 物品目录的 `inventory.cjs` | 7.42 物品表、在线与离线界面及损坏输入 | `--module inventory` 覆盖 566 个物品的显示和反例。单项运行 `node scripts/test-battle-inventory.cjs --owner item_blink` |
| `coverage/` 与来源下的 `coverage.cjs` | 7.42 版本表、字段、跨表关联与私有条件 | `node scripts/test-battle-coverage.cjs --owner sniper` |
| `player.cjs`、`trace.cjs` 和 `vision/` | 正式页面脚本、导出及 `trace*.cjs`、`replays.cjs`、`vision.cjs` | 以比赛编号索引断言。按原始边界与前 1 毫秒核对三视角。回放断言再按倒序重复，并拒绝刻意改坏的字段 |
| 来源下的 `rule-audit.cjs`、`native-audit.cjs` | 功能开关前后两组导出及原 26 局本体施法证据 | `--module source-audits` 运行反例。`--stage real --only audit-battle-ga-sb-dk.cjs` 保留炼金术士 5 局、裂魂人 19 局与龙骑士 2 局的联合计数 |
| 来源下的 `stolen-audit.cjs` 和[技能窃取报告](../../../battle/heroes/rubick/audit/steals.cjs) | 42 局实录、施法者、原技能事件与实际画面 | `node scripts/audit-stolen-casts.cjs --self-test --owner undying` 验证墓碑实体关联。整组用 `--stage real --only audit-stolen-casts.cjs` 重建三张表 |
| 来源下的 `audit/`、`orders.cjs`、`auras.cjs` 等 | 独立 Clarity 观察流、同一局导出和固定表格 | `--module audit-observers` 检查构建和登记，`--stage raw` 做逐项对账 |
| `measure/` 与来源下的 `measure.cjs`、`evidence.cjs`、`mechanics.cjs` | 原始记录、实际画面、时间及视野检查 | `--stage measure` 输出覆盖、归属、形态、误差和三视角等 22 张表。`parts/` 提供按局恢复 |
| `page/` 与来源下的 `page*.cjs`、`player.cjs` | 正式页面、浏览器、已登记比赛和交互脚本 | `--stage page` 保留截图、检查点和原有顺序。控件、回放、数据及战报可由 `--module player-controls` 等分别验证 |
| 来源下的 `android/*Test.java` 和 `device.cjs` | Android 运行时或真实设备、同版导出 | `--stage library` 运行导入检查。`--module device` 校验设备脚本装配。设备实测使用 [run-battle-device.sh](../../../android/test/run-battle-device.sh) |

共享测试读取原始字段、维护时间顺序、核对视野遮蔽、数据格式和重复记录。具体显示时间、技能归属、状态解除、范围、轨迹和断言放在来源目录。一个例子是 [暗杀的实录](../../../battle/heroes/sniper/trace.cjs)与[飞行及目标可见性](../../../battle/heroes/sniper/vision.cjs)。改动单个来源时可在其目录中继续增加独立条件。

## 正式页面的专项验收

[页面运行器](../../../scripts/test-battle-live.cjs)按比赛加载正式的 `replay.html`、本地资源和原始导出，使用 Playwright 与 Chromium。下方先直接运行火枪的单局断言，再列出整个页面专项的计划。

```bash
export CHROME_BIN=/usr/bin/chromium
node scripts/test-battle-live.cjs --owner sniper exports/9165034472.json
node scripts/run-battle-tests.cjs --plan --stage page --module player-traces --replays exports
```

每个来源的 `trace*.cjs` 自己提供比赛编号、事件键、图层、时刻、预期字段和反例。测试先打开全部筛选层，对同一组时刻按顺序和逆序切换全图、天辉与夜魇。浏览器中的 [page/trace.cjs](../../../scripts/battle-tests/page/trace.cjs) 调用原始跳转和绘制函数，记录被绘制的场景及当时的视角。天生技能还核对选中槽位的实际记录。页面只收到读取请求，预期内容保留在各自的 Node.js 断言中。缺帧、重复绘制、旧时刻、旧视角以及返回错位均触发失败。

旧版精简片段、原有页面截图和逐时刻视野回归继续各自运行。`test-page-traces.cjs` 构造错误返回值验证读取过程。`test-traces.cjs` 复核单一归属、比赛编号和回放边界。

### 在 13d3fb0 的正式页面复查新版实录断言

原版主回归保留 71 项页面任务。另取新版主回归中 40 局的逐来源断言，在旧版页面独立执行。每局启动独立浏览器，使用同一份导出、视角、时刻和逆序查询。补验耗时单独统计。每局记录命令墙钟纳秒、用户态秒、系统态秒、接管的后代进程数、原始输出和错误。Linux 的 Chromium 有些进程会比自己的父进程晚退出。额外计时脚本以子进程收割器身份接管它们，逐局等待并回收全部后代进程，再读系统累计 CPU 用量。重启后保留失败尝试并逐份检查已通过的输出摘要。两版完成正式页面的完整回归后，还可对已归并的结果目录逐组比对输出。

```bash
audit=docs/battle/issue-78/observations/original-pages
node "$audit/test.cjs"
python3 -B "$audit/test-reaping.py"
node "$audit/run.cjs" --baseline baseline --file before/9165034472.json --owner sniper
taskset -c 4 python3 "$audit/batch.py" --baseline baseline --replays before --out results/old-live
files=(--archive results/old-live.json.gz --table results/old-live.tsv)
node "$audit/verify.cjs" "${files[@]}" --input results/old-live
node "$audit/verify.cjs" "${files[@]}" --before results/before-page --current results/exported-page
```

最后一条命令核对原版页面与新版断言的来源摘要和运行环境，并对新版 40 局的实际输出逐行逐字节比较。已保留归档时，单独传入 `--archive` 和 `--table` 可离线核对全部断言组、每组绘制次数、逐局时长和失败尝试。自测包括重复任务、顺序变化、被改动的视图记录、错误数据摘要、漏计接管的子进程等 14 个反例。

[首次试跑](results/old-live-pilot.json)单独保留了信使补录前的 `d5c233f4` 测试，在原版页面复查 9165034472 的 256 组、6,472 次绘制。试跑墙钟 1,474.183 秒。启动后另行采集的 864 次进程树读数中，常驻内存总和最高 1,664,472 KiB，共享页按占比分摊后最高 1,260,080 KiB。试跑用普通子进程等待，只计入已被父进程回收的部分 CPU。上面的正式补验独立重跑本场，额外用 Linux 的 `PR_SET_CHILD_SUBREAPER` 接管进程，并用两个孙进程先后超过父进程寿命的自测核对。

### 双档加载与证据隔离

[编织者的独立复核](observations/weaver/README.md)保留同一场 9166249995 两个历史版本。72.100 秒时，旧档的缩地已结束，当前实录的状态到 72.133 秒才结束。直升机验收同时加载两份资料时，分别使用自己的播放器上下文。两份记录的三视角共 84 组场景逐项核对，并验证误用同一上下文及强制向夜魇泄露状态时被拒绝。

### 同一毫秒内的多次刷新

[首次 24 个实录任务](results/trace-first.json)在 9165539324 报出红账本缺少 `removed`。这局 569.033 秒连续写入三条赏金状态，前两条当场被覆盖，第三条在 678.667 秒移除。两版播放器的区间、三视角图标和移除时间都相同。原测试按技能、状态和开始时间取第一条，再用第三条的移除字段核对，因而报错。

[红账本](../../../battle/items/item_red_ledger/trace.cjs)现在逐条核对两段零时长记录和最后一段有效记录。[亚巴顿](../../../battle/heroes/abaddon/trace.cjs)的 9169499873 也在 487.933 秒刷新两次，保留第一条零时长断言，另核对第二条持续至 492.933 秒。两处都检查起止前后 1 毫秒、顺序、字段及错误输入。

为排查相同问题，独立预检脚本只调用正式播放器的 `checkTrace`。它读取 13d3fb0 导出的 39 局，覆盖 339 个来源、769 个事件键。每组以比赛、来源、键和图层定位，组内包含多条字段和时刻检查。共 1,648 组，其中施法 447、命中 287、区域 150、动作 9、状态 528、飞行 123、天生技能 29、引导 33、位移 42。

- [预检原始日志](results/trace-preflight-first.txt)显示 38 局通过 1,564 组，另 1 局是上述红账本。每个 `PASS` 后依次是比赛编号、组数、导出文件 SHA-256 和进程峰值内存（MiB）。
- [721eec59 修复后两局重测](results/trace-preflight-recheck.txt)通过 84 组与 57 组。扣除前次已计入的亚巴顿 57 组，合计 1,564 − 57 + 84 + 57 = 1,648 组。
- 08f2738b 的整体验收计划有 277 个 `real` 任务，其中还包括其他样本、跨局统计及各专项脚本。d5c233f4 新增[凯的飞行](../../../battle/heroes/kez/claw-launch.cjs)和[电炎绝手的重叠火池](../../../battle/heroes/snapfire/kisses-overlap.cjs)两项实录，当时计划为 279 个 `real` 任务。`page` 另经浏览器验证，以上 39 局的图层断言计划读取 42,058 次页面绘制。实际执行结果见[回归报告](regression.md)。
- 当前版本又为美杜莎的[石化观察](../../../battle/heroes/medusa/cases.json)登记 4 局，为电炎绝手的[霹雳铁手](../../../battle/heroes/snapfire/cases.json)登记 1 局。完整计划含 284 个 `real` 任务。下列 40 局属于图层证据预检。

信使转交物品的完整事件键出现在 9168562300 的 2,749.400 秒。旧版展示有[独立核对记录](results/trace-preflight-courier.txt)。该局[专项](../../../battle/units/courier_transfer_items_to_other_player/trace.cjs)检查全图施法者、物品接收点、双方视角隐藏及起止前后的逐毫秒回拖。它额外贡献 1 个来源、1 个事件键、1 组施法断言和 55 次页面绘制。现行清单汇总 40 局、340 个来源、770 个事件键、1,649 组和 42,113 次页面绘制。[旧版和新版页面的逐项观察](observations/courier/README.md)另外保留该秒的镜头、选项与排序。

下列命令先核对原始、复核和信使补充三份日志与当前注册表，再用相同输入重放。省略最后两个 `--id` 可运行全部 40 局。

```bash
node docs/battle/issue-78/trace-preflight.cjs
node --expose-gc docs/battle/issue-78/trace-preflight.cjs --replays before \
  --id 9165539324 --id 9169499873
```

### 逐来源查找播放器和正式页面断言

[来源索引](results/player-observations.tsv)按 `index.js` 逐个定位英雄、物品和独立单位的画面检查。每个来源在下表只计一次。一个断言组由比赛编号、来源、事件键和图层共同识别。输入时刻由来源自行指定，绘制次数是该版页面检查计划中需要读取的帧数。

| 入口 | 英雄 | 物品 | 其他来源 | 断言组 | 计划绘制次数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 主回归的 40 局 | 115 | 159 | 66 | 1,649 | 42,113 |
| [补充实录](observations/run.cjs)的 21 局 | 13 | 8 | 16 | 184 | 7,057 |
| [独立构造](observations/constructed.cjs) | 0 | 4 | 0 | 8 | 672 |
| 合计 | 128 | 171 | 82 | 1,841 | 49,842 |

补充实录只使用同一套[按比赛登记的导出文件](observations/inputs.json)。两个版本都对文件算 SHA-256，独立启动播放器和正式页面。对照目录 `before-control` 采用原版 165 局导出，其中 9165190982 用[严格核对过七处前向引用](../../../battle/heroes/phoenix/verify_sun_ray.py)的等价输入。这样两版播放器收到相同的字节。主回归保留原始输入的结果。

- [米波](observations/meepo/trace.cjs)检查 1,578.533 秒起的四条连续状态。首条时间长度为零，第二条在同一毫秒开始并在 1,578.600 秒结束，最后一条在 1,579.200 秒解除。检查原顺序、有效期、可见图标和反向跳转。
- [潮汐猎人的鱼](observations/item_tidehunter_fish/trace.cjs)核对实录使用记录，再验证地图按原设定隐藏对应标记。[德尊血式](observations/item_dezun_bloodrite/trace.cjs)检查持有槽、附魔和伪造施放与状态。
- [莲花池](observations/ability_lotus_pool/trace.cjs)和[经验神龛](observations/ability_xp_fountain/trace.cjs)分别核实原始关联行，确认这些来源不会产生额外状态图标。

以下命令先生成索引、验证 14 组错误输入，再运行两版播放器及正式页面。对单个来源可在 `run.cjs` 后追加 `--owner meepo`，并用 `--mode player` 或 `--mode page` 选择一条路径。`check.cjs` 验收完整两组结果。

```bash
obs=docs/battle/issue-78/observations
node "$obs/index.cjs" --owner sniper --owner meepo
node "$obs/test.cjs"
node "$obs/run.cjs" --list --owner meepo
node "$obs/run.cjs" --replays before-control --baseline baseline > extra-before.jsonl
node "$obs/run.cjs" --replays exported > extra-current.jsonl
node "$obs/check.cjs" --before extra-before.jsonl --current extra-current.jsonl
```

### 四件缺少实录施放证据的物品

[7.42 清单](../7.42/inventory.tsv)把以下四件物品列为缺样。用构造导入验证旧版已有的表现。每件物品各自给出原始事件、预期场景、图层开关和错误输入。以 13d3fb0 和本分支分别加载相同文件，通过正式播放器和正式 `replay.html` 各检查一遍。这里的证据单列为构造验证。

| 独立入口 | 关键边界 | 每版播放器检查 | 每版页面绘制 |
| --- | --- | ---: | ---: |
| [原力鞋](observations/item_force_boots/construct.cjs) | 1,200 毫秒天辉失去目标视野，1,800 毫秒恢复。全图位移在 1,400 毫秒到达终点，2,850 毫秒消失 | 216 | 216 |
| [占卜之铲](observations/item_ofrenda_shovel/construct.cjs) | 1,000 毫秒正常引导，夜魇视角隐藏目标点 | 132 | 132 |
| [先哲之石](observations/item_seer_stone/construct.cjs) | 半径 800，中心、相位、遮蔽与结束前后 1 毫秒 | 132 | 132 |
| [可靠铁铲](observations/item_trusty_shovel/construct.cjs) | 1,740 毫秒时中断，引导图标切换为持续 700 毫秒的中断提示 | 192 | 192 |

按[每层的原始计数与输入摘要](results/item-constructions.tsv)合计，每版 672 组播放器观察和 672 次页面绘制。每个时刻都覆盖全图、天辉、夜魇及逆向回拖。运行器只搭建场景和读取结果，物品目录各自校验字段、可见性和反例。

```bash
export CHROME_BIN=/usr/bin/chromium
node docs/battle/issue-78/observations/constructed.cjs --baseline ../baseline
node docs/battle/issue-78/observations/constructed.cjs
node docs/battle/issue-78/observations/constructed.cjs --owner item_force_boots --mode player
```

## 35 份历史兼容输入

[登记表](../../../scripts/fixtures/battle/legacy.csv)中 16 项原有测试依赖 35 份历史导出，覆盖 30 个不同编号。它们随 `--stage real` 使用 `--legacy` 下的各自子目录。133 局地图升级验证另走 `--stage historical`。

独立字段核验将施法或命中第 1 列还原为技能键，扩展施法第 23 列还原为实体名，列号从 0 起算。所有其余原始字段保持原值。历史差异按每行完整内容和出现次数统计，另列同序比较结果。根据来源目录的键再比较该来源的施法和命中。所有本次导出还须与重构起点的文件摘要、阵容、施法、命中逐一相同。

```bash
python3 docs/battle/issue-78/check-legacy-events.py --self-test
python3 docs/battle/issue-78/check-legacy-events.py --legacy legacy --before before --current exported > legacy-events.new.tsv
node battle/heroes/mars/legacy-spears.cjs exported/9165559999.json legacy/mars/9165559999.json
```

[逐组记录](results/legacy-events.tsv)将 35 份输入分别与 `13d3fb0` 的同局导出配对。重构后的 35 份导出与 `13d3fb0` 同局文件逐字节相同。历史提交与 `13d3fb0` 的全场事件表有 44/70 组逐行逐列相同。再按登记来源核对 35 组施法和 35 组命中，计入每组的所有记录，重复出场的比赛按各自来源统计。施法两边都是 7,652 条，命中分别为 16,943 与 16,945 条。62 组逐行逐列相同，8 组有早于本次重构的差异。以下各组按对应来源单独核验，另将漏行、重复行、时间错误各注入一次，共 24 个反例。

| 来源 | 原参考版本 | 来源内变化及审查方式 |
| --- | --- | --- |
| [发条技师](observations/rattletrap/history_fields.py) | `62d056ec` | 9165149911 的命中 273 → 275。核对 15 条原有钩爪记录第 12 列的碰撞或抵达标志，逐列核对 1,196,233 和 1,843,734 毫秒的新增命中。去掉已核实的新行和新增标志，再按原顺序核对全部 273 条。 |
| [军团指挥官](observations/legion_commander/history_fields.py) | `b6e8703d` | 9165034472 的 94 条施法中，10 条压倒性优势调整圆心。第 13 和 14 列分别有 8 和 9 个值变化。固定每对新旧坐标，再用粒子区域的原始圆心、施法索引、发生时刻、施法者、半径、视野和证据位核对。 |
| [玛尔斯](observations/mars/history_fields.py) | `5608b4c1` | 六局 2,180 条命中按原序核对。661 条第 13 列从 `-1` 变为施法索引，分为 222 条战神迅矛、201 条神之谴戒、238 条热血竞技场。逐条回查同一施法者、同一技能、起时，并核对完整有序记录摘要。 |

玛尔斯原历史脚本核对六局长矛攻击中玛尔斯本人的 1,735 条伤害记录。以技能键单独统计有 1,740 条，多出的 5 条来自 9165559999 的变体精灵。[长矛归属反例](../../../battle/heroes/mars/legacy-spears.cjs)逐项核对这局 6 次复制施法和 5 次命中的时刻、来源与目标、实体句柄、坐标、伤害和视野。实际施法者是录像槽位 3 的变体精灵，控制者的 `m_iPlayerID` 是 6，伤害归属槽位是 3，长矛机制归玛尔斯。两边都核对，并验证 14 组错误数据会被拒绝。

## 直升机的七份老录像

[独立复核](observations/gyrocopter/README.md)保留原双参数命令、两列字典、历史差异、直升机自身精确行序、旧导弹和七局完整地图视野入口。另见[编织者在 72.100 秒的缩地状态](observations/weaver/README.md)。新版和历史档各有自己的运行环境，检查覆盖 84 个视角与边界组合。反例先重现双档共用一个加载器造成的错位，再验证强制造成的夜魇信息泄露会被识别。

## 选局与失效

固定样本由 [133 局](../../../scripts/fixtures/battle/samples.csv)、[14 局](../../../scripts/fixtures/battle/units.csv)和[18 局补充样本](../../../scripts/fixtures/battle/extra.csv)组成。目录 `exports` 中每局为 `比赛编号.json`。用已验证的原样本构造依赖表。

```bash
node --expose-gc scripts/index-battle-samples.cjs --replays before --out dependencies.new.tsv
node docs/battle/issue-78/check-dependencies.cjs --file dependencies.new.tsv --replays before
diff -u scripts/fixtures/battle/dependencies.tsv dependencies.new.tsv
diff -u scripts/fixtures/battle/dependencies.tsv.meta.json dependencies.new.tsv.meta.json
node scripts/run-battle-tests.cjs --plan --changed battle/heroes/sniper/index.js \
  --stage real --stage raw --replays exports --raw raw
node scripts/run-battle-tests.cjs --owner sniper --stage real --stage raw \
  --replays exports --raw raw --legacy legacy --out results/sniper
```

第八列 `diagnostic_only` 为空时一行以制表符结束。仓库只为这一张表保留行尾的空单元格和 LF 换行。[依赖表核验](check-dependencies.cjs)逐行验证列数、空白、场次顺序、录像和导出摘要、来源以及阵容外证据。加 `--self-test` 可以单独验证 13 组损坏数据，包含行尾空格、多余制表符、缺少末列和错误摘要。

依赖表与同名的 `.meta.json` 一起提交。元数据固定整张表和提取代码的 SHA-256。若有行被改写、提取器发生变化或元数据缺失，运行器会选回完整样本。

[本次 165 局登记](../../../scripts/fixtures/battle/dependencies.tsv)由 `13d3fb0` 的原始导出逐局生成。[摘要](../../../scripts/fixtures/battle/dependencies.tsv.meta.json)对应的表格含 572 个不同来源，其中 128 位英雄、360 件物品和 84 个其他来源。79 局有阵容外英雄线索，按每局每英雄最多一条计共 96 条。其中 25 条只有 `ringmaster_pie_consumable_projectile` 的未归属诊断，表格第八列单独标记。其余 71 条保留在直接依赖中。

与 `d5c233f4` 的登记逐行核对。165 局都更新了注册表摘要，只有 9168562300 的来源列变化。原先按前缀命中的 `courier_transfer_items` 改为导出中实际存在的 `courier_transfer_items_to_other_player`。两侧的录像摘要、导出摘要、阵容、阵容外依据和纯诊断列完全相同。

[逐场核对脚本](check-incremental-scope.cjs)同时按 `--owner` 和 `--changed` 生成计划，逐项检查作业和场次一致性。每个来源列出全部 165 局，区分直接相关、专项声明、完整组追加和未选。表中三个任务数分别统计本局参与的实录、原始证据和页面作业。多局作业会在每个输入行各记一次。作业总数应按计划中的唯一键统计。省略 `--replays` 可提前查看范围，缺输入时会保留依赖实际录像内容的候选作业。

```bash
scope=docs/battle/issue-78/check-incremental-scope.cjs
node "$scope" --self-test
node "$scope" --owner sniper --owner ringmaster --baseline-root baseline --replays before-control
node "$scope" --owner sniper --owner ringmaster --replays exported
```

每局记录录像摘要、导出摘要、阵容、命中来源、阵容外线索和订阅规则摘要。技能字典、状态别名、复制、阵容外来源、特殊附表、原始事件、购买、持有、转移和最后可见装备都会参与选局。当前导出变化时取旧、新依赖并集。这样即使改动使某项输出消失，原来的样本也会继续运行。

- 修改来源私有代码或断言优先检查这个来源、相关实录及交互用例。来源明确登记的反例和交互场次也会加入范围，可在 `impact.evidence` 查看额外纳入的依据。一次接收一组录像且断言组合计数的脚本保留整组。
- 改动公共代码、清单、测试依赖声明、无法归属的路径，或者发现依赖表缺行、注册摘要失效、来源从未观察到等情况，回退到所请求阶段的全量计划。原因见 `impact.reason`。
- 重复传入 `--module`、`--stage` 或 `--owner` 时，各自取并集并去重。例如 `--module parser-isolation --module parser-world-events --stage offline` 一次执行两个模块的离线测试。模块可以组合，和 `--owner` 或 `--changed` 分开选。单选模块时默认运行离线测试，`--list` 会列出该模块所有阶段的命令。
- `--module`、`--id` 和 `--only` 用于独立复现。传 `--full` 会拒绝混用这些局部选择。默认阶段为 `offline`、`real`、`raw`、`page` 和 `measure`。有历史数据和 Android 依赖时分别加入 `historical` 与 `library`。传 `--baseline` 会追加逐局字节比对。

## 单个来源的复测耗时

[三轮离线复测](trials.md#单来源离线计时)已逐项核对 75 个作业，附带逐轮耗时、两版本的范围和原始计数器。完整实录、原始取证和正式页面使用[按实际执行核对的命令](trials.md)，单独保留旧脚本中止位置和原始失败记录。

[profile-suite.py](../../../scripts/battle-tests/profile-suite.py) 在同一环境比较现有入口与新入口，默认三轮，逐轮交换先后顺序。旧检出执行旧脚本及其完整断言，新版同时纳入来源自己的新增回归。示例以同一处理器及已构建缓存为前提。主机可按实际可用处理器选择 `taskset` 参数。

```bash
for owner in sniper ringmaster; do
  args=(--baseline-root ../baseline --owner "$owner" --rounds 3)
  taskset -c 2 python3 scripts/battle-tests/profile-suite.py "${args[@]}" \
    --stage offline --out "results/$owner-offline"
  taskset -c 2 python3 scripts/battle-tests/profile-suite.py "${args[@]}" \
    --stage real --before before --replays exports --legacy legacy \
    --out "results/$owner-real"
done
```

将 `--owner ID` 换成 `--full` 可对照全量计划。按来源选择时先核对 `--changed` 与 `--owner` 的任务列表和受影响场次，再检查两版涉及场次相同、新版实际运行的样本包含原样本。每轮从启动 Node.js 运行器到运行器退出，墙钟秒数记录整个等待过程，处理器秒数为运行器与子进程消耗的用户态和内核态时间之和。两项分别取中位数。

`scope.json` 记录版本、命令、处理器及纳入的比赛，`rounds.jsonl` 保存逐轮原始值，各轮目录保留详细计划与执行日志。脚本核对每轮计划的 SHA-256，缺样、失败或轮次不完整都会阻止对应中位数发布。比较时同时查看原始检查项、样本数、处理器和墙钟耗时。

## 录像与独立取证

复现时用 `before` 和 `exports` 分别存放 13d3fb0 和本分支的紧凑导出，`DEMS` 指向按比赛编号命名的归档目录。[取证脚本](../../../scripts/collect-battle-evidence.py)先核对每个归档的 SHA-256，再按文件头选择解压方式。原始证据针对前两组的 147 局。取证属于单独的测试工作，生产导出和播放各自沿用原入口。

```bash
export CLARITY_DEPS_DIR="$PWD/deps"
export REPLAY_TEST_CACHE="$PWD/test-cache"
WORK=$(mktemp -d)
bash parser/desktop-deps.sh "$CLARITY_DEPS_DIR"
python3 scripts/build-battle-audits.py "$WORK"
javac -proc:none --release 17 -encoding UTF-8 -cp "$CLARITY_DEPS_DIR/*" -d "$WORK/classes" @"$WORK/audits.args"
python3 scripts/collect-battle-evidence.py "$DEMS" raw \
  --classpath "$WORK/classes:$CLARITY_DEPS_DIR/*"
```

同一场的所有观察器订阅同一遍 Clarity 包流。来源的 `audit/observer.json` 声明接收的原始实体、状态、日志名和可选样本表。`BattleAuditRun` 读一次匹配信息、分发包、收尾、检查输出完整性。单局目录中保留每路压缩输出及 `evidence.json`，其中含归档和各输出流摘要。续跑时重复 `--id` 传入缺失的比赛编号。收集器拒绝覆盖已有场次。

[构建脚本](../../../scripts/build-battle-audits.py)只在测试专用参数文件中加入各自的观察类，编译时校验它们与正式解析器输入的隔离。用 `node scripts/run-battle-tests.cjs --module audit-observers --out results/audits` 检查 14 个观察器、147 局登记、39 份追加记录和台账表头。三局取证复核使用同一份归档，9165034472、9166189909、9166599927 分别为 12、12、13 路，重组前后 37 份 gzip 文件的 SHA-256 全部一致。

天生技能的 27 局核对沿用 `python3 scripts/audit-battle-innates.py "$DEMS" report`，其中 `report` 是含 `inventory.tsv` 的统计目录。寒冬飞龙的[古龙诗集专项](../../../battle/items/item_eldwurms_edda/audit/innate.py)单独声明九局、字段与验收条件。使用下列入口可直接复用同一次原始包采集。每局先检查比赛编号、原始录像和证据流摘要，再验证 17 列的变化记录。九个文件共 515 行，与各自原始流解压后逐字节一致。

```bash
python3 scripts/audit-battle-innates.py --edda --raw raw "$DEMS" results/edda-packets
```

真实回放的旧版对照按 [legacy.csv](../../../scripts/fixtures/battle/legacy.csv) 列出的提交生成，放到 `legacy/脚本名/比赛编号.json`。35 个脚本与比赛的配对保留各自的原始输入。地图升级另用 v0.7.0 对前 133 局生成 `legacy/map-upgrade/比赛编号.json`。

### 暂停前后的天生技能时钟

[编译输入与 class 核验方法](clock/README.md)列明信使补录前 `9a60cfa8` 和最终 `b1cb2ecf` 两个编译输入缓存键的计算方式。两份收据单独保留，27 局最终使用后者。

[历史归档](../7.42/innates.tsv)与两套运行时输出有一个已定位的时刻差异。9167599923 的风行者在服务器帧 23,254 首次从 1 层变为 2 层。用 [ClockProbe](clock/ClockProbe.java) 重新读取两次提交中的原始 Java 类，逐项对照[暂停、恢复和层数变化](results/clock-transitions.tsv)。原观察器代码摘要相同，录像开局帧都是 7,290，每帧都是 33.333335876465 毫秒。

| 时钟来源 | 19,434 帧恢复时已扣除 | 23,254 帧时已扣除 | 首次层数变化 |
| --- | ---: | ---: | ---: |
| 16ca868e 归档 | 2,124 帧 | 3,120 帧 | 428,133 毫秒 |
| 13d3fb0 重构前基线 | 2,125 帧 | 3,121 帧 | 428,100 毫秒 |

服务器在这两个时刻记录的累计暂停帧数为 2,125 和 3,121。基线已包含 [07112239 的暂停校正](https://github.com/fenghanyue/dota2-match-reviewer/commit/071122395f0d9fdd70b9b305a729532471b6d4b3)。例如基线取 (23,254 − 7,290 − 3,121) × 33.333335876465，四舍五入得到 428,100 毫秒。继续保留 16ca868e 的原始归档值。

独立核对需要可读取以上两个历史提交的 Git 仓库、同一批原始录像和 Clarity 依赖。以下示例中 `../baseline` 是 13d3fb0 检出目录。[验证器](clock/verify.py)先检查重构前后的整表字节，再对归档中每个差异重放历史代码，并核查每个原始时钟及事件。表头、重复记录、缺少场次、行顺序、非时间字段、原始暂停或时刻异常都会触发失败。

```bash
mkdir -p results/innate-before results/innate-current
cp ../baseline/docs/battle/7.42/inventory.tsv results/innate-before/
cp docs/battle/7.42/inventory.tsv results/innate-current/
python3 ../baseline/scripts/audit-battle-innates.py "$DEMS" results/innate-before
python3 scripts/audit-battle-innates.py "$DEMS" results/innate-current
python3 docs/battle/issue-78/clock/test_verify.py
python3 docs/battle/issue-78/clock/verify.py --dems "$DEMS" \
  --before results/innate-before/innates.tsv --current results/innate-current/innates.tsv
```

### 神杖与魔晶逐次核对

[祈求者专项](../../../battle/heroes/invoker/audit/upgrade.py)保留了四局[原始帧证据](../../../battle/heroes/invoker/audit/choices.tsv)。两版观察器订阅同一份原始数据，16 次施放对应 14 个独立录像帧。9166599963 在第 49580、49606 帧各有两次施放。按 9166599963、9167099957、9168299909、9169499873 的顺序分别取到 7、4、1、2 帧，逐行核对角色槽位、实体句柄、神杖标记与待选球编号。

`--stage real --only test-upgrade-ledger.py` 会用实录导出的时间线重建原 133 局的每一列，再逐行核对[已发布表](../7.42/upgrades.tsv)。从头重读时，`samples` 只放这 133 局。沿用前面编译的测试类可以复核原始帧并保存取证结果。

```bash
python3 scripts/audit-battle-upgrades.py "$DEMS" results/upgrades.tsv samples \
  --classpath "$WORK/classes:$CLARITY_DEPS_DIR/*" --proof results/upgrade-proof
```

## 完整回归与恢复

```bash
export CHROME_BIN=/usr/bin/chromium
node scripts/run-battle-tests.cjs --full --stage offline --stage real --stage raw \
  --stage page --stage historical --replays exports --raw raw --legacy legacy \
  --out results/current
node scripts/run-battle-tests.cjs --full --root ../baseline --legacy-suite \
  --stage offline --stage real --stage raw --stage page --stage historical \
  --replays before --raw raw --legacy legacy --out results/previous
node scripts/run-battle-tests.cjs --stage bytes --baseline before --replays exports \
  --out results/bytes
```

`bytes` 对每局执行严格的 SHA-256 比较。即使某个来源已经解释差异，原始比较仍保留 `failed` 和两个摘要，命令返回非零。9165190982 另有[凤凰专项核对](../../../battle/heroes/phoenix/verify_sun_ray.py)。它先锁定原始导出，核对 7 个光束与施法时间的关系，逐字节验证唯一变化为 7 个晚到的引用改成 `-1`。两条结果独立，记录在各自的日志与 `results.ndjson` 中。用 `--id 9165190982` 可以单独复现。

同一 `bytes` 阶段还运行[祈求者](../../../battle/heroes/invoker/audit/specialty.py)与[巫医麻痹药剂](../../../battle/heroes/witch_doctor/audit/cask.cjs)的两组原始对照，分别需要 17 和 25 局。共 165 个逐局摘要、1 个凤凰专项和 2 个整组对照。每组按脚本原有的参数顺序隔离两个输入目录，命中其中一局时保留整组。漏局、文件名与内容不同、目录顺序反转均由运行器反例覆盖。分别传 `--only byte-comparison`、`--only verify_sun_ray.py`、`--only audit-invoker-specialty.py`、`--only audit-witch-doctor-cask.cjs` 可逐项复现。`--stage real` 中另有巫医 25 局状态与守卫统计。

`--root` 指向独立的旧检出。两个版本都需要同一组离线资源和各自对应的页面脚本。正式页面沿用原来的截图条件、筛选、缩放和移动端检查。额外使用 Android 运行时的复测可独立进行。

```bash
export ANDROID_TEST_RUNTIME_JAR=/path/to/android-all.jar
node scripts/run-battle-tests.cjs --stage library --owner sniper --out results/android-sniper
node scripts/run-battle-tests.cjs --stage library --full --replays exports --out results/android
```

`plan.json` 保留选择理由和实际场次。`results.ndjson` 逐条记录完整命令、输入编号、耗时、状态和退出码。每项都有独立目录，进程的输出在 `stdout.log` 和 `stderr.log` 中。`summary.json` 汇总各阶段。退出码 0 表示通过，1 表示断言或执行失败，2 表示缺少输入。失败与缺样并存时退出码取 1。字节比对中的差异逐场保留，另查原始事实和画面。

增量计划中的 `impact.ids` 只列实际参赛或有事件证据的场次。`impact.groupInputs` 逐局记录哪些作业还需要同组样本。例如拉比克偷技能的 42 局总数和交互仍整组验证。组内的其余比赛只供对应断言使用。可独立按文件处理的百戏大王、暗影恶魔、暗影萨满、祈求者和莱恩在其他来源触发时仅接收相关场次，直接选中本人时仍读全部指定样本。

依赖表保留原始名称匹配和 `diagnostic_only`，便于追查飞行诊断。9166249949 的裂魂人和 9165190982 的宙斯各有一条 `ringmaster_pie_consumable_projectile`，只出现在未分配飞行记录里。仅凭名称前缀不会触发百戏大王专项。若同一局实际出现该英雄、登记技能、别名、其他有效事件或对应的显式反例，依赖仍然成立。独立测试见 [百戏大王](../../../battle/heroes/ringmaster/dependencies.cjs)和[增量选择反例](../../../scripts/battle-tests/test-participation.cjs)。

真实录像、原始证据及页面的三轮作业可[分批记录和验证](trials.md)。每个序号都对应完整的原验收作业。支持检查未到齐的输入、单独运行实时时钟测试、保留中断记录、按原顺序归并以及只在同轮核对一致后共享凭据。

逐作业和整次执行均记录 `cpu`。原来的 `seconds` 是墙钟时间，`cpu.seconds` 是启动器及其已回收进程的用户态与系统态用时之和。启动器的 `runnerUserUs` 和 `runnerSystemUs` 以微秒计。Linux 用 `getconf CLK_TCK` 得到每秒计时单位数，再从 `/proc/self/stat` 第 16、17 项取差值。这样能计入子进程及其等待回收的下级进程。脱离进程树的后台任务超出统计范围。平台缺少该计数器时记录 `complete: false`，进程树合计值为空。独立运行 `node scripts/battle-tests/test-cpu.cjs` 可以核对两层子进程、空任务及计数器缺失情形。

完整统计可用 `node scripts/run-battle-tests.cjs --full --stage measure --replays exports --out results/measure`，也可按局保存中间结果。前 133 局沿用 `--full`，后两组沿用 `REPLAY_BOUNDARY_VISION=1`。下面按奇偶分两份，归并时恢复原文件名顺序并执行全部跨局条件。

```bash
for group in samples units extra; do
  args=(--replays exports --parts results/parts --group "$group")
  for shard in 1/2 2/2; do
    node --expose-gc scripts/measure-battle-parts.cjs "${args[@]}" --shard "$shard"
  done
  node --expose-gc scripts/measure-battle-parts.cjs "${args[@]}" \
    --merge "results/tables/$group"
done
```

旧版在各次命令同时传入 `--root ../baseline --legacy-suite`，用 `before` 作输入并指定另一套结果目录。旧程序按固定摘要校验，保留其逐局断言和输出函数。分片按局写入 `.v8.gz`、同名元数据和追加式运行日志。`sources.lock` 记录脚本、数据文件、注册信息、播放器及 Node.js 版本。用 `--list --sources` 可预查。恢复时重跑同一分片，会验证中间文件、原导出摘要和代码。遇到缺局、重复局、输入变化或文件损坏时停止归并。测试程序或输入调整后用独立目录保存新证据。

### 重建地图验收表

[地图验收](../full-map/README.md#复测方法)使用首批 133 局及追加 14 局。先按前面的命令采集原始证据、执行 `raw`、`historical`、`real` 和汇总统计，再从各自的日志取回单局结果。19 个来源的业务断言和自测放在各自的 `audit/map_units.py`。每个来源收到独立的证据副本，返回要追加的行或自己负责的列。表格层检查重复列、缺列、命中数、输入身份和两组样本完整性。

这批固定输入还需要[巫医的守卫补证](observations/witch_doctor/README.md)。原始普攻取证只收十名英雄本人的攻击，地图把守卫的攻击记作技能弹道。147 份单局结果中有 24 份在 `PASS` 行内保留了共 513 条未配对记录。原始汇总在 9166249993 报出第一处错误。补证先复现两个写入器的原始错误，再用已核对的 DEM 发射包在新目录复验。采用 13d3fb0 的独立检出作为 `../baseline`。

```bash
node scripts/run-battle-tests.cjs --module map-reports --out results/map-self-test
python3 scripts/measure-map-units.py --self-test --owner item_phase_boots
python3 scripts/collect-map-unit-results.py --samples results/tables/samples \
  --units results/tables/units --results results/current --out results/map-work
audit=docs/battle/issue-78/observations/witch_doctor
python3 -B "$audit/prepare.py" --baseline ../baseline --side current \
  --input results/map-work --out results/ward-current
python3 scripts/measure-map-units.py results/ward-current/verified results/map
```

分开运行各阶段时，分别传 `--results results/raw --results results/historical --results results/real`。收集器根据 `cases.json` 与 `integration.json` 的 `mapOutput` 核对计划、实际比赛、脚本路径、退出码和原始输出，再生成每局的 `.pass` 文件及两组表格。`sources.json` 保留命令清单、结果日志和各文件的 SHA-256。旧版与本版采用独立目录。脚本拒绝混用版本、遗漏登记的比赛、截断日志、重复结果或用成功标记覆盖错误退出码。

原有失败通过单独的 `--retry 复跑目录` 保留原始状态和复跑状态。复跑必须保持原工作项的全部比赛，已通过的项再次出现时核对全部输出字节。每个输入目录中的原始 `summary.json`、失败记录和错误输出独立保留。汇总会拒绝仍有失败、缺失或组别不符的地图证据。

迁移时另用构造数据复现完整 147 局结构，逐字节对比 `13d3fb0` 和新脚本输出的 18 张表，并对错误的数量、时间边界、位置、重叠判定和错误来源等 33 组改动确认两版均拒绝。真实对局的运行记录单列。

[两版汇总器对照](check-map-tables.py)从 `sources.json` 找回每份执行计划、原始结果和工作目录文件，并复核其摘要。对同一批输入分别调用 13d3fb0 和本分支的汇总脚本，检查 18 张表的完整文件名、每行列数和逐字节内容。提供第二批输入后，再对比两批表。运行后可在 `tables.tsv` 中查看行数、列数、字节及两侧 SHA-256。每批的 `proof.json` 单列来源、比赛数和补测状态。

```bash
python3 -B "$audit/prepare.py" --baseline ../baseline --side before \
  --input results/map-work-before --out results/ward-before
python3 -B docs/battle/issue-78/check-map-tables.py --baseline ../baseline \
  --before results/ward-before/verified --current results/ward-current/verified \
  --out results/map-pair
```

### 旧版连接的独立时钟与目标证据

[牺牲与羁绊](observations/connections/README.md)按实际施法者和两端生命状态核对 13 局。哈斯卡包含 216 段冲锋，对照来源日志移除时刻与原实体时刻。艾欧包含 368 段连接，逐项复核单独采集的非英雄端点、图层和 16 处先于状态移除的生命值归零。额外原始实体观察命令和单英雄重放方法见专项说明。

[连接复测的 29 组结果](observations/connections/controls.tsv)中，首测 18 项通过的输出与复验逐字节一致，11 处首错均有上面逐场证据，复验 29 项均通过。

### 旧版兵野飞行核对中的替代图层

`13d3fb0` 的 `scripts/test-battle-units.cjs` 第 108 行会检查每条追踪兵野的飞行，要求中点时在最终的 `flights` 数组中恰有一条。以下来源有专门的图层或显示限制。

- [凯的爪钩](../full-map/legion-kez-clinkz.md#凯)有有效的粒子锚点时以钩爪连线替代普通飞行。其[专项验收](../../../battle/heroes/kez/tracks.cjs)根据粒子坐标、速度、视野、挂住状态和实际移动时间检查钩尖、拖尾及消失时刻。缺少锚点时继续核对普通飞行。
- [玛西的回身踢](../full-map/marci-enchantress-enigma.md#玛西)在取得位移证据后以接近和弹跳的分段箭头替代。其[专项验收](../../../battle/heroes/marci/tracks.cjs)按各段的主体、句柄、起止位置、可见性和落地时间核对，同行单位另验轨迹。缺少位移证据时继续核对普通飞行。

凯和玛西都先在原始中点查找真实的入画飞行，再核对最终场景。前者完整保留原有的句柄、生命周期、高亮和计数断言。后者按来源检查最终图层、时间边界上下 1 毫秒、三视角、回拖、错位置、重复绘制和信息隐藏。每次有观察器的查询与没有观察器的最终场景全字段对比。同一飞行只能计一次。

其余几种表现会在建立播放索引时直接消费原始记录。先按专项核对最终可见的画面，随后独立从当前播放器实际导入的 `data.battle.flights` 找到唯一原始行。核对全部字段、技能、目标、句柄、施法序号、起点和中点，并要求最终画面中该飞行的普通记录为零。只有这条实证记录的键、起点、句柄、施法序号和目标会交还原版的单位高亮、寿命和计数核验。中点已过期的画面还需按专项查回此前有效时刻。

- [剧毒术士](../../../battle/heroes/venomancer/tracks.cjs)按[已确认的恶性瘟疫传播](../full-map/venomancer.md#恶性瘟疫)检查非英雄受体。8 局共有 426 个有效单位目标。151 条能确定唯一传播者和感染时刻，按真实飞行轨迹验虚线箭头，在感染时改用接收者坐标，最多停留 240 毫秒。225 条缺少唯一有效感染时刻，44 条有多个可能来源，另 6 条缺少传播者的感染记录。按此顺序互斥计数，后面三种严格验无连线。每局[验收表](../../../battle/heroes/venomancer/transmissions.cjs)固定所有 426 条原始数据摘要和四类数量，另在三视角核对开始前、开始、抵达、消失前后 1 毫秒和逆序查询。
- [巨牙海民](../../../battle/heroes/tusk/tracks.cjs)检查雪球发射、实际受击目标和破碎时间。按钮点选和真正的落点目标按各自序号核对。[双版 7 局记录](observations/tusk/README.md)区分 62 次雪球替代和 13 次普通目标，其中 12 个中点已过破碎时间。
- [寒冬飞龙](../../../battle/heroes/winter_wyvern/tracks.cjs)在碎裂点查 300 毫秒冰环、指向英雄的碎片以及其他单位信息的隐藏。保留匿名碎片缺少来源时的检查。
- [电炎绝手](../../../battle/heroes/snapfire/tracks.cjs)逐发确认小兵目标，并回查 760 毫秒的原始开启提示。16 局中 1,789 条投射分别绑定到 323 次开启。额外绘制单发飞行、命中、攻击提示或重复施法都必须失败。

9166522960 是两种表现同场的例子。32,783 毫秒，飞行 1073741879 的目标句柄为 12436080，实际画面是凯的钩爪。930,366 毫秒的另一条中点及 9166399977 的 1,658,166 毫秒回身踢中点均比本体的首帧早 1 毫秒，必须在首帧才出现对应表现。

[9166966955 的肉山实录](../../../battle/heroes/kez/replays.cjs)覆盖另一条路径。目标 16106980 的粒子存在 4,033 毫秒，超过爪钩有效上限。全图在 1,352,733 至 1,352,799 毫秒仍显示普通飞行及目标高亮。测试逐个核对三视角下的坐标、飞行句柄、肉山血量、消失时间和回拖结果，并用独立构造区分恰好 4,000 与 4,001 毫秒。

单独核对用以下命令。

```bash
node scripts/run-battle-tests.cjs --module unit-observers --out results/unit-observers
node battle/heroes/kez/test.cjs
node battle/heroes/marci/test.cjs
node battle/units/mud_golem_rock_destroy/test.cjs
node scripts/recheck-unit-projections.cjs --results results/previous --out results/projection-checks
```

最后一条命令只读取旧版已经失败的记录，校验 `13d3fb0` 的测试与播放代码摘要，先复现完全相同的原断言错误，再在旧模型观察替换前后的两层。确认替代关系成立后，对原始中点查询使用已核对的入画记录，再次调用原版完整的 `checkTargets` 并与独立结果核对。输出含原错误文件摘要、每项观察、原始计数以及独立的状态。收集旧版表格时把 `--retry results/projection-checks` 与原 `--results` 一起传入。单独输入补充报告、篡改错误日志或对应关系不匹配都会失败。

[147 项的复验记录](observations/unit-targets/README.md)保留原版 93 个通过、53 个飞行中点首错和 1 个凤凰关联错误。前 53 局逐条核对 4,591 份投射与替代画面。第 9165190982 局另保留光束修正前的错误与修正后 175,768 个采样和 7 次跳转。

## 修改一项测试

1. 在对应来源的 `test.cjs` 或 `*Test.java` 中加入单独构造和故意错误的反例。已有脚本可保留命令行，在同一目录的 `checks*.cjs` 中修改断言。
2. 在 `replays.cjs`、`trace.cjs` 或独立真实测试中记录比赛、原始字段和时刻。以预期行为已确认的旧版本或原始证据为依据。地图断言旁边保留三视角、边界、回拖和错误输入。图层较多时可按职责分到同目录的 `trace-*.cjs`。
3. 页面条件在 `page*.cjs` 中定义，导入校验放入 `android/*Test.java`。原始取证采用来源自己的 `audit/observer.json` 和必要的观察类。新增独立脚本在本目录 `cases.json` 声明参数与样本。确有交互时列出参与来源，见 [Largo 与撼地者](../../../battle/heroes/largo/cases.json)。
4. 用 `--list --owner ID` 确认发现结果，先检查 `--plan`，再运行独立入口和必要的端到端回归。变更事件注册或样本后从固定基线重建依赖表，并核对差异。
