# 怎样复跑、分批计时和核对每一轮

入口 [record.cjs](../../../scripts/battle-tests/trials/record.cjs) 沿用 [原始运行器](../../../scripts/run-battle-tests.cjs) 的来源、阶段、录像目录和脚本参数。它为 `real`、`raw`、`page` 额外记录每轮输入、源码、命令和输出的摘要。离线三轮仍可使用 [profile-suite.py](../../../scripts/battle-tests/profile-suite.py)。

## 单次完整执行

先在两个检出准备相同测试资源。以下例子假定 Linux 已安装 Chromium、Playwright、FFmpeg、Python 和 Node，`before` 是 13d3fb0 的 JSON 目录，`legacy` 按旧专项子目录放置历史 JSON，`raw` 为带 SHA-256 的观察流目录。第 4 号 CPU 只是本次运行的选择，可以按本机核数调整。每轮保持相同的资源和并发口径。

```bash
export CHROME_BIN=/usr/bin/chromium
export CHROMIUM_PATH="$CHROME_BIN"
export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="$CHROME_BIN"
export NODE_OPTIONS='--max-old-space-size=1900 --max-semi-space-size=24'
unset REPLAY_BOUNDARY_VISION PLAYER_TEST_OWNERS MATCH58 BASELINE58 STILL_ONLY
unset IO_SHOTS IO_SPIRIT_DIR UNIT_VIDEO CENTAUR_RIDE_ID CENTAUR_RIDE_TIME
record=(taskset -c 4 node scripts/battle-tests/trials/record.cjs)
"${record[@]}" --stage real --full --round 1 --root old-checkout --legacy-suite \
  --replays before --legacy legacy --out results/previous-real
```

对本分支用 `--replays exported`，去掉 `--root old-checkout --legacy-suite`。原始证据阶段另传 `--raw raw`。每个输出目录只属于一个计划。准备计划时，`raw` 某些条件取决于原 JSON 是否含字面量键，需先备齐这些 JSON。固定的 `real` 和 `page` 计划可以提前准备，输入就绪后再执行。

## 分批执行

```bash
dir=results/current-page
"${record[@]}" --prepare --stage page --full --round 1 --replays exported --out "$dir"
"${record[@]}" --plan-dir "$dir" --pending
"${record[@]}" --plan-dir "$dir" --realtime
"${record[@]}" --plan-dir "$dir" --ready --limit 20 --exclude-realtime
```

`--pending` 输出就绪、等待输入、已占用三组序号。序号从 1 开始，指向 `plan.json` 中固定的位置。可以使用 `--jobs 1-7,10` 这样的闭区间显式指定完整作业。重复序号、范围越界以及重复占用都会报错。`--ready` 只启动全部输入已到齐的作业。它保留每个作业的所有跨局计数条件。

`--realtime` 从本次计划读取实时时钟测试的序号、样本、就绪状态和预留时间。以当前全量页面为例，精灵点击播放后检查实际推进与暂停，原型与单位视频均按墙钟录制 20 秒，要求超过 100 个合成帧并覆盖首末窗口。请为这些作业保留独占核。其余作业可先分批完成，实际序号以当前计划为准。

```bash
"${record[@]}" --plan-dir "$dir" --jobs 59,65,69
"${record[@]}" --plan-dir "$dir" --ready
"${record[@]}" --plan-dir "$dir" --merge
"${record[@]}" --plan-dir "$dir" --verify
```

批次退出码保留原含义。断言失败和缺少输入分开计数。已结束的批次即使失败也保留完整记录。单独复查时请建新的输出目录。工作进程异常终止时，先确认该进程及其子进程均已退出。同一主机上的 `--interrupted 4` 可把包含第 4 项的未封存批次整体移到 `trial/interrupted/`，再用 `--ready` 补跑。已封存的作业和正在执行的批次受保护。

归并将逐份核对原始计划、批次归属、每个输入、命令、CPU、日志与截图摘要。所有序号恰好出现一次才会按计划原序生成 `results.ndjson`、`summary.json` 和各作业目录。多批并行时的总时间用作业时长求和，实际批次的测量仍保存在 `trial/parts/`。缺少任意一项时，完整报告保持待归并。

## 同轮共享的条件

```bash
dir=results/round-1-sniper
"${record[@]}" --prepare --owner sniper --stage real --round 1 \
  --replays exported --legacy legacy --out "$dir"
"${record[@]}" --plan-dir "$dir" --reuse results/current-real
"${record[@]}" --plan-dir "$dir" --ready
"${record[@]}" --plan-dir "$dir" --merge
```

`--reuse` 的来源必须是已归并的完整执行。只接收当轮直接执行且通过的作业，并核对以下项目。

- 检出根目录、历史套件开关、源码树和测试驱动摘要。
- 运行环境、单核预算、浏览器、依赖库与验收开关。实际 CPU 编号另记。
- 同一作业描述、参数顺序、环境变量、全部录像与历史数据、原始观察流的逐文件 SHA-256。只有本次分配的临时工作目录和输出目录可以改名。
- 原始结果、用户态和系统态 CPU、命令、输出和两份日志。每次引用都有独立日志。相同内容的画面允许使用硬链接。

拒绝跨轮复用。第二、第三轮需重新执行。复用结果保留原始时间与出处，`summary.execution` 只统计本目录实际另跑的作业，`summary.shared` 只统计同轮直接凭据。合计显示该来源本轮覆盖的全部作业时间。计算多个来源共同成本时按直接执行去重。源文件或环境在批间变化，归并和复用会严格报错。

```bash
node scripts/run-battle-tests.cjs --module trial-recorder --out results/check-recorder
```

自检在独立临时目录构造三项任务，验证乱序批次、重复占用、未完成归并、缺少输入、修改命令和输出、进程中断、跨轮拒绝，以及共享后的时间统计。

## 汇总同一来源的多轮结果

[compare.cjs](../../../scripts/battle-tests/trials/compare.cjs) 接受一个 JSON 配置。用 `owners` 列出全部待测来源，用 `stages` 列出阶段，用 `rounds` 指定至少三轮。每个来源的每个版本、每一轮各有一条 `runs` 记录。下表说明单条记录。

| 字段 | 内容 |
| --- | --- |
| `owner` | 该轮指定的内部来源名 |
| `variant` | `before` 选择历史检出，`current` 选择本分支 |
| `round` | 从 1 开始的轮次 |
| `paths` | 一个或多个已归并的计划目录，相对于配置所在目录。每个阶段只出现一次 |

```bash
node scripts/battle-tests/trials/test-rollup.cjs
node scripts/battle-tests/trials/compare.cjs --input paired.json --out results/paired
```

工具要求输入仍可逐文件核验。版本间检查相同环境、实际涉及场次和对应的输入字节。先前覆盖的每场录像都要保留。跨轮检查来源文件、命令、分组及输入的一致性。每次直接执行只有一个凭据编号，多个来源引用同一凭据时，在共同消耗中只计一次。

`jobs.jsonl.gz` 保留逐作业原始时间和证据摘要。`summary.json` 的 `views` 列出各轮实际及补充场次，`medians` 给出中位数和原始验收状态，`savings` 分列共同成本与追加成本。缺样、执行中断或计时缺失会阻止产出。原始断言有失败时，脚本仍会写出已花费的时间，标注失败并以非零退出。评估通过相同验收所需的时间时，应单独列出这些尝试。

## 核对实际执行与分摊

火枪与百戏大王的比较还单列两类已经执行的作业。第一轮可以引用同一轮全量回归中的成功凭据。第二、第三轮的百戏大王 15 局组可以在本轮其他作业之前先跑一遍，随后按相同条件核对并计入本轮。每轮都重新执行，两个版本分别保存。[核对器](provenance/reconcile.cjs)要求每份提前执行的凭据能追溯到具体命令、输入、版本、环境、输出与实测时间。两个来源引用同一份执行时，各自计入完整耗时，合并成本时只算一次。

| 字段 | 计算方式 |
| --- | --- |
| `ownerJobs` | 两个单来源计划的作业数之和 |
| `ownerUnique` | 按实际执行凭据去重后的作业数与耗时 |
| `sharedOwners` | 两个来源共用的实际执行数 |
| `fullRoundImported` | 第一轮来自全量回归的唯一执行 |
| `earlyPaid`、`earlyUnused` | 本轮提前执行及其中最终未计入任何专项的作业 |
| `newInOwnerPlans` | 在两个专项计划中直接另跑的全部作业 |
| `paidOutsideFullRun` | `earlyPaid` 与 `newInOwnerPlans` 的和，包含尝试失败的成本 |

以下命令从上述比较结果和四份 15 局组的原始目录生成报告。原始目录采用 `round-{2,3}/{before,exported}/early-ringmaster-real`。去掉 `--runs` 可在已有摘要上独立核算。自测覆盖 20 个拒绝条件，包含混用不同轮次、改动输入、重复凭据和遗漏整组。

```bash
audit=docs/battle/issue-78/provenance
node "$audit/test.cjs"
args=(--jobs results/jobs.jsonl.gz --archive results/early.json.gz --report results/execution-cost.json)
taskset -c 2 node "$audit/report.cjs" "${args[@]}" --runs results/runs
node "$audit/report.cjs" "${args[@]}"
```

### 从逐项原始时间重算中位数

[中位数核验器](provenance/medians.cjs)把上一步的执行分摊记录、逐作业压缩数据和 `summary.json` 绑定到同一批输入。它检查两版各自的源码摘要、共同的运行环境、命令与输入、退出状态、用户态与系统态 CPU 时间，再将 3 个轮次分别按来源、版本、阶段汇总。每个来源包括 `real`、`raw`、`page` 和三类合计 `all`，总计 16 行。先算每轮所有作业用时之和，再将三轮的和由小到大排序取中间值。

`failed1…3` 记录每轮原始失败数。`wall1…3` 记录逐项墙钟秒数之和，`cpu1…3` 列出 CPU 秒数之和。表格保留六位小数，完整计算使用压缩记录中的原始精度。失败导致提前退出时，按实际花费计入原轮次，补验时间另列。去掉 `--write` 即可逐字节核对已有表格。自测中有失败集中在单轮、CPU 中位数与墙钟中位数来自不同轮次的场景，另有 18 项格式、计算或凭据错误。

```bash
audit=docs/battle/issue-78/provenance
node "$audit/test-medians.cjs"
args=(--jobs results/jobs.jsonl.gz --report results/execution-cost.json
      --summary results/summary.json --table results/medians.tsv)
node "$audit/medians.cjs" "${args[@]}" --write
node "$audit/medians.cjs" "${args[@]}"
```

## 单来源离线计时

[原始作业及计数器](results/offline.json.gz)、[逐轮时间与中位数](results/offline.json)和[运行前后相同的源码与环境摘要](results/offline-subject.json)来自同一台机器的逻辑核 2。两版各 6 次离线测试全部通过，共 75 项实际作业。该组包括构造测试和已有切片，完整导出的实录、原始取证及正式页面另行计时。

| 来源 | 每轮作业，旧 → 新 | CPU 秒中位数，旧 → 新 | 墙钟秒中位数，旧 → 新 |
| --- | ---: | ---: | ---: |
| 火枪 | 4 → 10 | 3.973 → 7.505 | 5.644 → 10.643 |
| 百戏大王 | 4 → 7 | 4.209 → 5.109 | 5.468 → 7.015 |

火枪的 CPU 耗时增加 88.9%，墙钟耗时增加 88.6%。百戏大王的 CPU 耗时增加 21.4%，墙钟耗时增加 28.3%。新版计划增加了专属脚本和对解析器、天赋的独立核对。每次测试的实际范围逐项列在原始记录的 `jobs` 字段中。

本表使用信使转交物品长键和所有专项断言锁定后的同一版代码。信使补录前另做过一次三轮[试测](results/offline-cdc9fd8c/offline.json)，保留其[原始记录](results/offline-cdc9fd8c/offline.json.gz)和[当时的签名](results/offline-cdc9fd8c/offline-subject.json)。两组分别归档，本表中位数只取最终三轮。

离线组单独启动进程，包含 Node 测试加载、原项目 Java 环境检查和作业调度。下例假定项目运行环境、浏览器、依赖库与 Java 编译缓存已就绪，`baseline` 指向原始版本 `13d3fb0`。两位英雄分别跑三轮，轮内顺序依次是原版先、新版先、原版先。每次都使用同一颗逻辑核。原版按原测试脚本的完整粒度执行，保留覆盖项较多的公共检查。

```bash
for owner in sniper ringmaster; do
  taskset -c 2 python3 scripts/battle-tests/profile-suite.py \
    --baseline-root baseline --stage offline --owner "$owner" --rounds 3 \
    --out "results/offline-$owner"
done
audit=docs/battle/issue-78/provenance
files=(--archive results/offline.json.gz --report results/offline.json)
python3 -B "$audit/offline.py" "${files[@]}" --capture results/offline-sniper results/offline-ringmaster
python3 -B "$audit/offline.py" "${files[@]}"
python3 -B "$audit/test-offline.py" results/offline.json.gz
```

压缩文件保留原有作业定义、每个命令的参数、进程计数器、两份来源各自六次执行的逐轮原始记录与中位数。路径中的检出目录分别写为 `$BASELINE` 和 `$REPO`。每份计划的 SHA-256 取自原始作业列表。复核会逐项检查执行顺序、所选英雄、参数、通过数、子进程及运行器 CPU 时间和作业耗时之和，再从原始记录重新计算中位数。附加反例涵盖 20 项篡改。

外层 `cpuSeconds` 来自计时器两次读取 `RUSAGE_CHILDREN` 的差，`wallSeconds` 来自单调时钟。它们包含启动、计划加载和写报告的时间。作业内部将运行器微秒与已回收子进程的时钟滴答分别换算为秒，再按用户态和系统态相加。离线整次时间与真实录像分批作业之和分别报告。

## 将计划与每一轮实际执行逐项对应

用 [check-incremental-scope.cjs](check-incremental-scope.cjs) 分别导出旧版和新版的比赛范围后，再将完整的实测作业记录交给 [scope.cjs](provenance/scope.cjs)。旧版在正式报告中保留原始失败，计时使用修正七处前向引用后的同一份输入。分局、整组合计和缺少任一必要输入的检查逐项保留。

```bash
dir=docs/battle/issue-78
owners=(--owner sniper --owner ringmaster)
node "$dir/check-incremental-scope.cjs" "${owners[@]}" --baseline-root baseline \
  --replays before-control > results/before-scope.tsv
node "$dir/check-incremental-scope.cjs" "${owners[@]}" --replays exported > results/current-scope.tsv
node "$dir/provenance/scope-test.cjs"
node "$dir/provenance/scope.cjs" --before results/before-scope.tsv \
  --current results/current-scope.tsv --jobs results/jobs.jsonl.gz > results/scope-counts.tsv
```

核对器逐轮读取实际作业。每个比赛编号在实录、原始取证和正式页面三个阶段的引用次数，都要与范围表中的数字相同。直接参与的比赛按实际引用顺序核对，整组追加的比赛要能逐一指回引入该比赛的具体验收作业。旧版失败作业按实计入。测试中的 18 个反例包括遗漏整组中一局、重复输入、将纯诊断事件计入直接归属、删除阶段、交换来源和缺少轮次。

## 实时播放的首测与隔离重测

本节的新版页面取自提交 `9f2d9ee3`，源码摘要以 `fb09b418` 开头。它保留炼金术士、龙骑士和恐怖利刃的匿名状态图标修正前的实测。修正后的页面随[完整回归](regression.md)另行记录。旧版火枪始终使用 `13d3fb0`。

正式录屏测试先检查起点到终点之间有效画面超过 100 帧，再检查 20 秒区间的第一帧早于起点后 250 毫秒，且最后一帧晚于起点后 19,750 毫秒。这两项时刻检查合写成一个断言。旧版[原检查](https://github.com/fenghanyue/dota2-match-reviewer/blob/13d3fb0411a32e19add21643a75953ef4d528b49/scripts/capture-battle.cjs#L120-L121)和[新版检查](../../../scripts/battle-tests/page/video.cjs)的阈值相同。实时时钟还有另一项[重定位触屏测试](../../../battle/heroes/wisp/page.cjs)，它核对 0.25、1、2 倍速下的时钟、回拖和触摸交互。

旧版火枪第 2 轮增量的第 27 项和新版完整页面的第 65 项在并发录屏时触发了上述首尾时刻断言。失败发生在输出封装帧数之前，表中记作“时限报错”。单独调度处理器后，原封不动复测各自整组。旧版增量三轮汇总保留第 2 轮首测结果，隔离重测的 CPU 和墙钟时间另列。[增量记录](results/incremental-realtime.json)和[新版页面记录](results/page-realtime.json)保留命令、输入、运行环境、逐项输出与计数器。

| 方案 | 序号和内容 | 首测 | 隔离重测 | 首测与重测的 CPU 秒 | 首测与重测的墙钟秒 |
| --- | --- | --- | --- | --- | --- |
| 火枪第 2 轮增量 | 27 战斗录屏 | 时限报错 | 302 帧 | 9.408 → 13.775 | 44.282 → 44.595 |
| 火枪第 2 轮增量 | 29 单位录屏 | 198 帧 | 351 帧 | 27.059 → 20.653 | 83.724 → 54.555 |
| 新版完整页面 | 59 重定位 | 通过 | 通过 | 15.815 → 11.315 | 58.264 → 33.062 |
| 新版完整页面 | 65 战斗录屏 | 时限报错 | 293 帧 | 10.794 → 15.493 | 48.374 → 43.318 |
| 新版完整页面 | 69 单位录屏 | 240 帧 | 326 帧 | 27.807 → 26.085 | 85.792 → 63.831 |

[逐项核对工具](provenance/realtime.cjs)读取原分片的文件摘要，验证计划中的每个实时时钟任务均已执行。重测要求同一版、同轮、同一命令、同一组原始输入和独立执行记录。以下命令离线核对表内时钟、失败原因、身份和针对字段替换、缺少工作项、重复记录以及只保留 100 帧、改成 260 毫秒、删除视频、重复录制行等共十二个反例。

```bash
d=docs/battle/issue-78
node "$d/provenance/realtime.cjs" --report "$d/results/incremental-realtime.json"
node "$d/provenance/realtime.cjs" --report "$d/results/page-realtime.json"
```

现场保留完整试验目录时可在每条命令末尾加 `--input "$INITIAL" --input "$REPEAT"`，从原始日志、视频、图片和工作项中重新取证。两个输入目录都须保留原计划和完整实时分片。新试验输出使用新的报告路径，并添加 `--save`。
