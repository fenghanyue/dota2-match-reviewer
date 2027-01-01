# 回归结果与差异归因

判定基线是 `13d3fb0411a32e19add21643a75953ef4d528b49`。先保留原始输入的结果和退出码，之后再核对修正后的完整样本组。额外复测不覆盖第一次的失败记录。一次脚本可能断言多个时刻，一局也可能被多个专项使用。下列脚本数、局数、事件数和检查点数各自计数。

## 独立检出集成

在 [02925f63](https://github.com/fenghanyue/dota2-match-reviewer/commit/02925f633abd4b60274167a992cdb2a279835259) 的独立工作树运行[52 条命令](results/integration.json)，退出成功，检出目录仍然干净。运行包含 7.42 构建资源、原型录像解析、战报核验、旧库、状态可见性与叠加、播放控制和移动端正式页面。9165034472 的普通格式复盘为 60,822,002 字节，与主线逐字节相同。这里保存的是普通格式，其余批量导出使用紧凑格式。

## 旧录像升级和安卓录像库

133 局旧录像逐局升级，初始对照 129 局通过，4 局触发[编织者旧冷却记录差异](#编织者的历史共享冷却)。核实原始帧后，新版 133 局全部通过。

在桌面 Java 环境下使用 Android 14 类库，两版分别完成 165 局[实际文件导入](../../../android/test/library/ReplayImportedFilesTest.java)。[逐局导入顺序和比分](results/library.tsv)完全相同。逐份检查文件大小和玩家槽位，重新打开库后检查列表和第一局的 64.5 秒播放进度，再删除这一局，核对其他记录。另有旧库迁移、格式升级、重复导入、失败恢复和索引重建检查。Android 模拟器上的应用流程另列在下一节。

执行完整 `library` 组后，在仓库根目录核对两侧的原始输出。每侧必须有相同顺序的 165 个不同比赛号，且两队比分均与存档一致。

```bash
python3 - "$WORK" <<'PYTHON'
import csv, re, sys
from pathlib import Path
with open('docs/battle/issue-78/results/library.tsv') as f:
    pairs = list(csv.reader(f, delimiter='\t'))[1:]
assert len(pairs) == len(set(r[0] for r in pairs)) == 165
assert all(r[1:3] == r[3:5] for r in pairs)
for side in ('before', 'exported'):
    path = Path(sys.argv[1]) / (side + '-library/library-run-library/stdout.log')
    rows = [re.fullmatch(r'imported actual (\d+) \[(\d+),(\d+)\]', s).groups()
            for s in path.read_text().splitlines() if s.startswith('imported')]
    assert rows == [tuple(r[:3]) for r in pairs]
PYTHON
```

## Android 14 普通兼容性工作流

[运行 52953592334](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/52953592334) · [逐项结果、已发布文件大小、摘要与页面检查](results/android-integration.jsonl) · [复核和反例](recovery.md#android-旧库兼容与当前版本)

| 安装版本和动作 | 通过 | 旧版范围外 |
| --- | ---: | ---: |
| 新版原始 DEM 导入 | 5 | 0 |
| 新版紧凑文件在 WebView 播放 | 23 | 0 |
| 新版连续导入后重新打开第一局 | 1 | 0 |
| v0.6.6 原始 DEM 导入 | 1 | 2 |
| v0.6.6 旧文件在 WebView 播放 | 2 | 1 |

新版 5 局原生解析与同一提交的桌面导出逐局核对 SHA-256。离线安装播放和重新打开共记录 202 条页面检查，含三次使用旧版或已保存文件的播放。v0.6.6 的解析范围只含 `dota_v7053` 和 `dota_v7054`，因此 9168079939、9169499873 的原生导入各单列一次。9169499873 的早期 JSON 还超过该版本 64 MiB 限额。配对计时采用另一套[紧邻重构前的对照](performance.md)，两种版本用途分开。

[标签修正后的第 2 次复测](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/53074685044)基于 `d5c233f4`。同一套检查仍有 32 项通过、3 项超出 v0.6.6 的范围，包含 202 条页面检查。新版 5 局各自核实桌面与 Android 的导出大小和 SHA-256。[逐项结果](results/android-integration-d5c233f4.jsonl)和 9 个日志错误反例均已复核。

[第 3 次兼容性验证](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/53086813404)取自 `01f77483`。Android 14 的导入和离线播放任务均成功。两个阶段共 32 项通过，旧版范围外的 3 项逐项列出原因。共 202 条页面检查，9 个日志错误反例均触发拒绝。[35 条逐项记录](results/android-integration-01f77483.jsonl)中的比赛号、顺序、输入大小、摘要、结果和范围外原因与第 2 次一致。

[第 4 次兼容性验证](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/53097340450)使用 `1d3a35fb`，其解析器、播放器、应用与工作流均与[匿名角标修正](#施法者被遮蔽时的控制角标)后的 `c545a083` 相同。两个 Android 14 任务均成功。5 局新版原始导入和桌面文件逐一比对摘要、大小，全部一致。共 32 项通过，3 项超出 v0.6.6 的支持范围，9 个错误输入均被拒绝。

[最终 35 条记录](results/android-integration-1d3a35fb.jsonl)的比赛、顺序、成功或超范围状态、原因与导出结果均和第 3 次相同。202 条页面记录中，149 条输出全文一致，另外 26 条含跳转与绘制计时、27 条含播放更新和耗时。对应的操作、检查数和通过状态均一致。性能对照使用[单独轮换安装的三次测量](performance.md#android-导入与安装包)。

## 已定位的差异

| 样本与来源 | 原始观测与结论 | 如何复核 |
| --- | --- | --- |
| 9165190982 凤凰 | 原版播放器拒绝第 86 条提示。7 个施法引用比对应射线起点晚 33 毫秒。新版保留射线与施法时间，将这 7 个指向未来的编号置为旧格式的无引用值。 | [逐字节替换、回放和反例](phoenix.md) |
| 9168539206 变体精灵 | 夜魇拉比克施放偷来的技能，夜魇可见，天辉不可见。原测试把夜魇本方的一段位移判成泄露。两版播放器三视角相同。 | [四局和八个反例](#拉比克偷来的波浪形态) |
| 9166909862 风暴之灵 | 原测试按技能原主人的队伍判定敌方，拒绝拉比克己方的轨迹。实际施法者不同，两个播放器输出相同。按真实施法者检查敌方零轨迹并增加双向反例。 | [双主体同刻施法](examples.md#拉比克偷来的球状闪电) |
| 9165539324 `item_red_ledger` | [新版实录检查初跑](results/trace-first.json)中有 1 项失败。09:29.033 连续 3 条状态开始，前两条当刻结束，第三条到 11:18.667 移除。初版新增检查取了第一条去查第三条的移除时间。两版导出及三个状态对象、全选时结束前的图标逐字段一致。 | [本物品验收](../../../battle/items/item_red_ledger/trace.cjs) |

[五个独立实录例子](examples.md)和[测试模块说明](tests.md)提供定点复核命令。版本比较中，原有显示规则优先。新增的观测、计时与反例只用于验收。历史清单中的证据不足项与迁移验证分别记录在[逐项清单](migration.tsv)。

## 凤凰原版复测

[原始与复测逐项记录](results/controls.json)保留两个版本的输入摘要、任务和输出摘要、退出结果与耗时。对照只替换 9165190982 的[七个超前引用](phoenix.md)，保留主线程序和所有其他输入。按原计划逐一找出涉及这局的 12 项任务，全数重新执行。另有一个传送检查与这些任务在同一组，使用另外 133 局，复用同轮的原始输出。

| 复测情况 | 任务数 | 判断依据 |
| --- | ---: | --- |
| 旧版首次拒绝，修复输入后通过 | 6 | 全局场景、林肯法球的法术抵挡、地图单位、凤凰专项、地图单位组传送和物品控制均完成全部原有断言 |
| 两次均通过 | 5 | 每项使用改过引用的完整输入重新执行 |
| 旧版两次都失败 | 1 | 原文件被提示检查拒绝。替换后检查继续执行，停在 9166189909 的 1,562,167 毫秒，原因是[严寒烧灼的开关与飞行](#严寒烧灼的开关与飞行) |

[复测命令](recovery.md#单局修正对整组断言的影响)检查原始 252 个实录任务和 721 个原始证据任务的完整计划。校验参数、同一轮代码、样本次序与文件哈希后，光环项失败仍使复测命令返回状态码 1。按既有显示核对的[光环全组复核](#光环全组复核)单独保留。

## 逐字节检查发现的迁移回归

下面两种问题来自迁移中间版的解析器。先比较完整导出，再按每行的施法编号回查对应技能。[三局原始摘要、中间版差异及修复后结果](results/repaired-exports.json)列出第一条差异、表长和按完整行计算的差异行数。

| 比赛 | 中间版与主线相比 | 处理和反例 |
| --- | --- | --- |
| 9167815374 | 1,768 条飞行记录中缺 60 条、360 条位移中缺 56 条，均属 `shredder_timber_chain`。第 1 号槽位的路径也发生变化。 | [伐木机](../../../battle/heroes/shredder/HeroShredderEvents.java)在等待第一个控制点重新绑定时落入了第四次快照的清理逻辑。恢复原有的接触、销毁与超时条件。[独立断言](../../../battle/heroes/shredder/HeroShredderChainTest.java)覆盖第十次更新后的未命中、重复回调、1,200 毫秒边界和销毁。 |
| 9169499983 | `tinker_keen_teleport` 缺 147 条位移，另有 207 条引导记录不同。第一次出现在 403.133 秒开始的第 294 号施法。 | [原始状态](../../../parser/battle/BattleStatusInput.java)在本包内按状态名和完整技能句柄提供原始终点字段。[修补匠](../../../battle/heroes/tinker/HeroTinkerChannel.java)独立判定传送结束与实际落点。[独立断言](../../../battle/heroes/tinker/HeroTinkerChannelTest.java)加入同名不同句柄、同句柄不同状态、另一施法先结束、缺到达证据、下一包和清表。 |
| 9168934050 | 修补匠第二局，缺 103 条传送位移，另有 145 条引导记录不同。第 257 号施法从 419.133 秒持续到 422.133 秒。 | 沿用上面的同一处修复。额外核对 8 号槽位和完整技能句柄 1360232 的落点。 |

两项新断言分别在修复前的 Java 类上触发失败，在修复后的类上通过。直接从三份原始录像重新解析，按表中顺序分别得到 18,265,009、36,378,810 和 32,075,056 字节，三份均与主线逐字节相同。9166565166 的两位英雄同场，整份导出也与主线一致。测试可一起运行，也可只传入一个类名。

```sh
bash scripts/test-parser.sh HeroShredderChainTest HeroTinkerChannelTest
```

## 正式页面的烟幕倒计时

9165841397 的 24:41.965，全局视角放大 7.2 倍。原测试只数内容恰好等于“烟幕”的文字节点，主线和迁移后的第一次运行都得到 0。两版页面实际都绘制了“烟幕 6.0秒”。主线的 [battle-view.js](https://github.com/fenghanyue/dota2-match-reviewer/blob/13d3fb0411a32e19add21643a75953ef4d528b49/web/battle-view.js#L1605-L1610)在放大 2.1 倍及以上时把名称与一位小数倒计时合成一个标签。实际剩余时间为 5,968 毫秒。

[隐形刺客的页面验收](../../../battle/heroes/riki/page-effects.cjs)检查标签全集、施法编号 1507、实体句柄 15993127、起点、范围、半径和剩余毫秒。九个反例包括空标签、重复、仅名称、错误倒计时、错误编号、半径和一毫秒时间偏差。使用原有相机、筛选和截图步骤，把相同检查分别用在两版页面上，覆盖烟幕、山崩、冰霜新星和蛛纱陷阱。两次初跑与两次复测的三张对应截图分别逐字节一致。

[原报错、逐图摘要与复核结果](results/smoke-caption.json) · [正式页面截图](results/smoke-caption.png)

```sh
node battle/heroes/riki/page-effects.cjs
node scripts/capture-battle.cjs --effects "$WORK/check-effects" "$WORK/exported"
```

## 拉比克偷来的波浪形态

[原测试](https://github.com/fenghanyue/dota2-match-reviewer/blob/13d3fb0411a32e19add21643a75953ef4d528b49/scripts/test-battle-morphling.cjs#L148-L159)以变体精灵的队伍为准，要求另一方看到的波浪形态总数始终为零。9168539206 的第 19 分 10.433 秒，天辉的槽位 3 是变体精灵，夜魇的槽位 8 是拉比克，后者施放了偷来的技能。施法 1622 从 1,150,400 毫秒开始，位移晚 33 毫秒出现，在 1,151,300 毫秒到达 [20547, 13231]。到达后再保留 760 毫秒。全局、天辉和夜魇看到的轨迹数依次为 1、0、1。

[专项检查](../../../battle/heroes/morphling/checks.cjs)保留每个原始时刻，补上落点消失的前一毫秒和消失时刻。从原始位移按施法编号和行动者分别核对三视角的全部轨迹。四局（9165199984、9166599963、9166799954 和 9168539206）合计 257 段位移，256 段来自变体精灵，一段来自拉比克。两版播放器分别在同样的四份原版输入上验收 4,065 个时刻，每个时刻三个视角。另对拉比克的施法顺放、回拖、再次顺放各取七个时刻，核对坐标和落地状态。八个反例覆盖敌方泄露、己方丢失、重复、错误角色、错误编号、提前一毫秒、错误终点和到期残留。

[原始错误、输入摘要、两版相同的验收输出和轨迹坐标](results/morphling-wave.json)。以下命令按[复核环境](recovery.md)约定执行，使用同一个专项分别驱动两个播放器。

```bash
mkdir -p "$WORK/wave"
for id in 9165199984 9166599963 9166799954 9168539206; do
  ln -s "$WORK/before/$id.json" "$WORK/wave/$id.json"
done
node -e 'require("./battle/heroes/morphling/checks.cjs").audit(process.argv[1], require(process.argv[2]).load)' \
  "$WORK/wave" "$OLD/scripts/test-battle.cjs" > "$WORK/wave-before.log"
node -e 'require("./battle/heroes/morphling/checks.cjs").audit(process.argv[1])' \
  "$WORK/wave" > "$WORK/wave-after.log"
cmp "$WORK/wave-before.log" "$WORK/wave-after.log"
```

## 编织者的历史共享冷却

在 [v0.7.0](https://github.com/fenghanyue/dota2-match-reviewer/commit/64d085b204770151779756d2d08436c765ec082c) 和主线基线之间，原来的 133 局逐字段测试有 129 局通过，4 局失败。四份主线导出与本分支分别逐字节一致。差异对应 [v0.7.12 的时光倒流](https://github.com/fenghanyue/dota2-match-reviewer/commit/ff633bba) 与[原专项说明](../full-map/weaver.md)。按钮会在不同采样时刻更新。两个按钮学会后，技能栏按两者当帧实际读数中较大的冷却值显示。

| 比赛 | 英雄槽位 | 总帧数 | 按钮内容变化的帧 | 首个变化的 tick |
| --- | ---: | ---: | ---: | ---: |
| 9166909862 | 6 | 11,028 | 308 | 82,094 |
| 9167069905 | 7 | 12,446 | 796 | 67,590 |
| 9169339888 | 9 | 8,410 | 581 | 66,600 |
| 9169799865 | 9 | 7,963 | 56 | 76,990 |

[编织者的历史预期](../../../battle/heroes/weaver/historical.cjs)只接收旧文件，从压缩帧的位掩码定位两个按钮。逐局断言首帧、首个 tick 与变化数。在 9169339888 的第 71,486 tick，旧文件中自身按钮为 0 秒、友方按钮为 30 秒，状态灯的切换从 71,490 提前到 71,486。该局额外核验这一条状态记录的旧值和新值。

[原有比较函数](../../../scripts/test-map-upgrade.cjs)的函数体保持一致，核对所有原检查字段、行序、压缩形式及 tick。四局合计 39,847 帧的 1,741 帧按钮变化以及一次状态灯变化均与预期一致，帧与事件的暂停时钟差异均为 0。[38 个反例](../../../battle/heroes/weaver/history-checks.cjs)在每侧都被拒绝，含 0.00001 秒误差、错位的按钮、其他英雄数据变化和状态灯偏移 1 tick。每次运行也确认旧文件内存中的原始帧和状态记录完整。[首轮断言错误、输入摘要及复核记录](results/weaver-upgrade.json)保留在回归报告旁。

```bash
for side in before exported; do
  node --expose-gc battle/heroes/weaver/history-checks.cjs \
    "$WORK/legacy/map-upgrade" "$WORK/$side" > "$WORK/weaver-$side.jsonl"
done
cmp "$WORK/weaver-before.jsonl" "$WORK/weaver-exported.jsonl"
node scripts/run-battle-tests.cjs --legacy-suite --root . --stage historical \
  --id 9166909862 --id 9167069905 --id 9169339888 --id 9169799865 \
  --replays "$WORK/before" --legacy "$WORK/legacy" --out "$WORK/before-control-historical"
```

## 三类遗漏的原始证据

旧版和迁移版的首次地图核查在相同位置失败。单独提取三局的 174 个场景，按全图、天辉、夜魇记录施法、飞行、特殊钩爪以及区域。旧版、排序修复前的迁移版与修复后版本输出均为 138,991 字节，逐字节一致。[原始场景压缩包](results/area-frames.jsonl.gz)和[报错、版本摘要及观察点](results/area-standards.json)可复查。

| 比赛、施法行 | 首次失败的原因 | 专项额外验证 |
| --- | --- | --- |
| 9165935939，第 356 行 | 凯的锚点在 321,733 毫秒开始并立即结束。旧断言按已经挂上的钩爪检查，拒绝普通弹道的指向。 | [凯](../../../battle/heroes/kez/claw-launch.cjs)在 321,733 至 321,800 毫秒的左闭右开区间只允许一条发射，核对图标、施法者、完整目标句柄、轨迹两端和视角。 |
| 9166966955，第 2,761 行 | 锚点记录 4,033 毫秒，超过 4,000 毫秒，缺少拉动状态。 | 沿用凯自身的普通发射表现。1,352,700 毫秒出现图标，1,352,733 毫秒确认发射，1,352,800 毫秒弹道消失。可挂接情形继续要求图标隐藏重复指向。 |
| 9167995867，第 1,427 行 | 电炎绝手两片火池的施法行、来源和起点相同，圆心不同。检查第一片消失时误认了第二片。 | [电炎绝手](../../../battle/heroes/snapfire/kisses-overlap.cjs)同时核对该轮 8 片火池的精确圆心、半径、顺序和可见区间。同在 1,345,133 毫秒开始的两片分别在 1,348,600 与 1,348,667 毫秒结束。 |
| 9165935939，第 1,943 行 | 处理第 356 行后，两版均遇到原检查未列出的目标证据 2。扫描 165 局，只有这一次指令单独绑定目标。 | [朗戈](../../../battle/heroes/largo/mechanics.cjs)要求 26 号神符指令、正确时序、唯一粒子和完整句柄一致。第 53,932 tick 的指令和第 53,938 tick 的施法对应 9,947,449 号神符。额外保留[神符移动、获得急速和双方视野断言](../../../battle/heroes/largo/checks.cjs)。该证据单独记账，避免混入日志同名目标。 |

凯和电炎绝手的正式播放器专项共 495 次查询，含反向及反复跳转。每侧分别拒绝 26 个钩爪和 10 个火池错误。朗戈增加 21 个错误，包括相同实体索引的另一序号、过期指令、错位的粒子或重复记录。三份[基线补丁和运行步骤](recovery.md#老播放器的独立断言复核)只用于另一个检出目录的测试。保留初次原样结果。用以下命令核对最小复现。

```bash
cases=(9165935939/356/kez 9166966955/2761/kez 9167995867/1427/kez)
node --expose-gc docs/battle/issue-78/observe-frames.cjs "$OLD/scripts/test-battle.cjs" \
  "$WORK/before" "${cases[@]}" > "$WORK/before-areas.jsonl"
node --expose-gc docs/battle/issue-78/observe-frames.cjs scripts/battle-tests/player.cjs \
  "$WORK/exported" "${cases[@]}" > "$WORK/current-areas.jsonl"
cmp "$WORK/before-areas.jsonl" "$WORK/current-areas.jsonl"
gzip -dc docs/battle/issue-78/results/area-frames.jsonl.gz | cmp - "$WORK/current-areas.jsonl"
node scripts/run-battle-tests.cjs --stage real --only claw-launch.cjs --only kisses-overlap.cjs \
  --only test-battle-largo.cjs --replays "$WORK/exported" --out "$WORK/area-examples"
```

## 暗影萨满与拉比克同时连接帕吉

9169199959 的第 2,724 行是拉比克对敌方帕吉使用的枷锁，第 2,728 行是暗影萨满对同队帕吉使用的枷锁。第 2,335,107 毫秒，友军连接在详情里，地图上显示两个引导和一个剩余 1.6 秒的敌方状态。旧断言检查友军连接时把同技能的所有状态都计入，要求数量为零。

[专项断言](../../../battle/heroes/shadow_shaman/shackles-overlap.cjs)独立核对两位施法者各自的柄、施法行、目标、引导先后与状态结束时刻。所有友军连接都要求地图友方图标为零。上述重叠点还要求恰好一个敌方图标，并检查其完整内容。故意丢弃、错配、重复、颠倒顺序和改变倒计时等 10 个反例逐个拒绝。取 15 个时刻和 3 个视角的[原始场景](observations/shadow_shaman/scenes.json)在两版完全相同。以下命令从仓库根目录执行。

```sh
case_dir=docs/battle/issue-78/observations/shadow_shaman
node "$case_dir/capture.cjs" "$OLD/scripts/test-battle.cjs" "$WORK/before/9169199959.json" | cmp - "$case_dir/scenes.json"
node "$case_dir/capture.cjs" scripts/battle-tests/player.cjs "$WORK/exported/9169199959.json" | cmp - "$case_dir/scenes.json"
node scripts/test-battle-shadow-shaman.cjs "$WORK/exported/9169199959.json"
```

## 美杜莎的石化记录与原始光环

旧光环检查把所有带序号的英雄状态都对应到 `battle.links`。在 9168899845 的 1,564,067 毫秒，原始序号 50178 对应美杜莎自身的石化凝视，播放器从 `battle.medusaGaze` 恢复这条状态。旧断言查错了表。独立的[石化检查](../../../battle/heroes/medusa/auras.cjs)使用这张专用表和[额外观测](../../../battle/heroes/medusa/audit/stone-gaze.txt)，也逐字段复核原光环观察器包含的自身状态。

[取证程序](../../../battle/heroes/medusa/audit/StoneGazeAudit.java)只为测试读取原始的 ActiveModifiers、所选英雄、技能实体、生命值与比赛时钟。先按原始录像摘要验证输入，跟踪状态序号和实体柄，独立观测到 131 次添加、131 次移除和 5 次提前归零。普通大招和魔晶效果使用同一个石化状态名与按钮。专项另外核对反击秘术异蛇的去程、同一毫秒的返程及真实目标，核对分身时保留各自的柄与移动轨迹。

| 比赛 | 状态序号 | 其中米波分身 | 其中反击石化 | 先阵亡 | 三视角查询 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 9168899845 | 11 | 0 | 0 | 0 | 264 |
| 9169499955 | 22 | 6 | 6 | 1 | 528 |
| 9165893347 | 61 | 0 | 0 | 4 | 1,464 |
| 9170969872 | 37 | 0 | 7 | 0 | 888 |

例如 9169499955 的序号 107654，英雄生命值在 2,792,800 毫秒归零，状态表在 2,792,867 毫秒移除。五次提前结束均按阵亡时刻精确比对，保留原移除记录和最多 70 毫秒的独立核查。原有两个样本的光环验收另核对 10 个自身状态和 17 个敌方英雄状态，6 个分身只在自己的地图记录出现。

[旧版场景摘要](../../../battle/heroes/medusa/audit/scenes.json)覆盖每条状态的开始前 1 毫秒、开始、中间、结束前 1 毫秒、结束、结束后 1 毫秒及两次倒拖。两版 3,144 次查询的石化标记、坐标和范围完全相同。[构造测试](../../../battle/heroes/medusa/gaze-test.cjs)逐个拒绝 19 组错误，包括把阵亡后的移除时刻当作结束时刻、混淆分身与本体、替换技能源和漏记。

```sh
case_dir=docs/battle/issue-78/observations/medusa
source_dir=battle/heroes/medusa
python3 -B "$source_dir/audit/observe.py" "$DEMS"
node "$source_dir/gaze-test.cjs"
node --expose-gc "$case_dir/verify.cjs" "$OLD" "$WORK/before"
for id in 9168899845 9169499955 9165893347 9170969872; do
  node --expose-gc "$source_dir/gaze-test.cjs" "$WORK/exported/$id.json"
done
```

## 电炎绝手的霹雳铁手

[已确认的画法](../full-map/snapfire.md)只显示一次开启提示。原通用单位检查却要求每发攻击都出现在最终的弹道图层。对照 16 局，找到 323 次开启对应的 1,789 发小兵目标记录，其中 15 局 1,673 发来自原始单位验收组，额外一局 9167995867 有 116 发。

[逐局清单](../../../battle/heroes/snapfire/shots.json)每行保留发射数量、关联的不同开启行数，以及原始弹道整行、开启行号与时间差按顺序组成的摘要。两版逐条一致。每条记录[校验实际施法槽、实体柄、目标生命周期、提示内容及 759/760 毫秒分界](../../../battle/heroes/snapfire/tracks.cjs)，按全图、天辉、夜魇检查发射和结束前后、中点及回拖。保留原始小兵命中目标核对，要求独立弹道、命中标记和额外攻击提示都为零。

[构造入口](../../../battle/heroes/snapfire/shot-test.cjs)另验拉比克作为实际施法者和 19 组反例。每局再故意删去首发攻击，检验整组摘要能抓住缺失记录。旧版加载器可由命令行显式传入。

```sh
node battle/heroes/snapfire/shot-test.cjs
for id in $(node -p "Object.keys(require('./battle/heroes/snapfire/shots.json')).join(' ')"); do
  node -e 'const {real} = require("./battle/heroes/snapfire/shot-test.cjs")
    real(require(process.argv[1]), require(process.argv[2]).load)' \
    "$WORK/before/$id.json" "$OLD/scripts/test-battle.cjs"
  node battle/heroes/snapfire/shot-test.cjs "$WORK/exported/$id.json"
done
```

## 严寒烧灼的开关与飞行

旧版 `web/battle.js` 第 4,013 行跳过严寒烧灼的开关图标。开关形态从起点显示「飞行」状态，结束时清除。原开关验收按普通技能的开关图标检查，要求在开始后 760 毫秒看到「开」，关闭时看到独立关图标，与[原寒冬飞龙专项](../../../battle/heroes/winter_wyvern/checks.cjs)的既定显示冲突。

[专项检查](../../../battle/heroes/winter_wyvern/flight-switch.cjs)保留原始按钮开关、技能、目标、独立序号、开始与移除时刻、终场及 759/760 毫秒的检查。每次开启核对起点前一毫秒、起点、两个原边界、结束前一毫秒、结束、中点及回拖至起点。每次主动关闭还要核对对应按钮的原始关闭记录。每个时刻按三个视角核对状态、倒计时、目标、视野、缺失或重复图标，另拒绝 12 组错误数据。

| 比赛 | 按钮开启 | 主动关闭 | 实体移除 | 到终场 | 开始与移除最大差 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 9166189909 | 42 | 38 | 41 | 1 | 34 毫秒 |
| 9166249957 | 16 | 15 | 15 | 1 | 34 毫秒 |

[逐次原始预期](../../../battle/heroes/winter_wyvern/flight-switches.json)依次是开启行、关闭行、英雄槽、英雄柄、按钮柄、原始 tick、状态序号、服务器起止毫秒、播放器起止毫秒、掩码和三视角的八个可见位。第一局还有三次按钮关闭属性变动，原记录没有相应的主动施法，单列核对。两版共用相同输入时，各自的 1,392 次飞行时段查询和 159 次主动关闭查询均符合原有显示，完整表格逐字节相同。

```sh
script=docs/battle/issue-78/observations/winter_wyvern/burn.cjs
node --expose-gc "$script" "$OLD/scripts/test-battle.cjs" "$WORK/before" "$WORK/raw" > "$WORK/burn-old.tsv"
node --expose-gc "$script" scripts/battle-tests/player.cjs "$WORK/exported" "$WORK/raw" > "$WORK/burn-new.tsv"
cmp "$WORK/burn-old.tsv" "$WORK/burn-new.tsv"
```

## 同号的矿工光环和锚击粒子

在 147 局独立采集的光环记录中，24 局有 72 个状态序号在同局的 `battle.links` 中对应多行。63 组属于同一技能的不同阶段，另有 9 组能找到不同的来源。仅以数值建表、后行覆盖前行，会将不同命名空间的序号混淆。

9166639742 的第 806 行（从零计数）是 `modifier_eimermole_miners`，状态序号 42840。它从 1,164,933 毫秒持续到 1,168,733 毫秒，战斗日志在 1,168,767 毫秒记录移除。第 1,899 行是 2,172,567 毫秒才创建的锚击粒子，粒子编号同样是 42840。旧断言把它当成第一行的技能来源。

[矿工专项](../../../battle/units/eimermole_miners_aura/miner-serial.cjs)按状态名索引，要求序号对应唯一一行，再逐项比对技能、目标、父实体、施法者、按钮和光环来源。两种行序和 12 个反例见[独立构造](../../../battle/units/eimermole_miners_aura/test.cjs)。原版和本分支各自配对全部 40 个状态和移除，起止最大差均为 34 毫秒，保留原有 70 毫秒上限。

```sh
node battle/units/eimermole_miners_aura/test.cjs
script=docs/battle/issue-78/observations/eimermole_miners_aura/miners.cjs
node --expose-gc "$script" "$OLD/scripts/test-battle.cjs" "$WORK/before" "$WORK/raw" > "$WORK/miners-old.tsv"
node --expose-gc "$script" scripts/battle-tests/player.cjs "$WORK/exported" "$WORK/raw" > "$WORK/miners-new.tsv"
cmp "$WORK/miners-old.tsv" "$WORK/miners-new.tsv"
```

## 臂章图标和混沌骑士本体

9167659908 中第 2,914 条施放（从零计数）是混沌骑士开启臂章。原验收把「英雄存活」当作持续图标显示的充分条件。旧版 `web/battle.js` 第 1,029、1,126 和 4,014 行还会检查本体是否暂时消失。实录中的顺序如下。

| 比赛毫秒 | 一手信号 | 页面检查 |
| ---: | --- | --- |
| 2,384,734 | 按钮 7341962 开启，状态序号 102086 | 战斗日志在 2,384,767 毫秒开始显示施放 |
| 2,385,734 | 混沌骑士幻象，状态序号 102176，阶段表记录同一英雄柄 7078233 | 本体消失，全知视角仍有施放标记 |
| 2,386,217 | 臂章施放开始后 1,450 毫秒 | 施放标记结束，本体仍在消失中 |
| 2,386,267 | 幻象状态移除，阶段结束 | 全知、夜魇在 (22746, 22463) 显示持续图标，天辉隐藏 |
| 2,448,067 | 臂章状态移除 | 三视角都清除，前一毫秒仍核对位置 |

[臂章专项](../../../battle/items/item_armlet/body.cjs)要求服务器状态、对应施放和阶段区间逐项吻合，在原 1,450 毫秒检查点、回返前一毫秒以及回返时分别断言。其余常规开启仍在原检查点显示。两版的 139 个状态序号均配对，起止差最大 34 毫秒。此交互额外查 13 个时刻各 3 个视角，含回拖。独立构造交换阵营再核对 39 次和 16 个反例。

在 147 局原始状态中，另有两次同样的交接落在 9169499895 的天辉混沌骑士身上。第 1,964 条施放的持续图标从 1,707,583 毫秒等到 1,707,800 毫秒，第 2,349 条则从 2,003,717 毫秒等到 2,003,933 毫秒。后者在 2,005,767 毫秒还应出现第 2,356 条关闭提示。前后两版用相同的三视角时刻表复核三次交接，每版共 117 次取景。两局合计 200 个时段，包括 199 个状态配对和 1 个同包开关。

```sh
node battle/items/item_armlet/test.cjs
script=docs/battle/issue-78/observations/item_armlet/armlet.cjs
node --expose-gc "$script" "$OLD/scripts/test-battle.cjs" "$WORK/before" "$WORK/raw" > "$WORK/armlet-old.tsv"
node --expose-gc "$script" scripts/battle-tests/player.cjs "$WORK/exported" "$WORK/raw" > "$WORK/armlet-new.tsv"
cmp "$WORK/armlet-old.tsv" "$WORK/armlet-new.tsv"
```

## 完整重解码和播放器输入

保存[传送落点修复后的逐局读数](results/matrix-stage9h.jsonl)。五个基准样本和其余录像均从原始压缩文件校验、解压，再用独立 Java 进程导出紧凑 JSON。每轮 165 局，合计 4,176,191,824 字节。这里的运行时间受多组并发回归影响，[正式性能对照](performance.md)另行采集。

初轮的 9169591961 在对应原版文件就绪前约三分钟完成导出，所以原始 `equal` 字段保留为空。随后完整比对两份 18,393,116 字节的文件及其播放器输入，SHA-256 都为 `a0aefd7667cc0df7933f012b9b8b975ed8443dd4088eb2cf9b3c19e273d0eea4`。仅 9165190982 使用[凤凰的独立对照输入](phoenix.md)。其余 164 局逐字节和原版一致。

[读数校验](provenance/reparse.py)逐个检查原始文件摘要、比赛号、输出大小与摘要、比较标志、内存和计时字段。运行 `python3 -B docs/battle/issue-78/provenance/test-reparse.py` 可独立复核初轮原始记录及 15 组错误数据。

## 古龙诗集的五级技能

旧版 `scripts/test-battle-edda.cjs` 第 46 行检查所有五级技能的施法图标。原版播放器的 `web/battle.js` 第 4,960 行对严寒烧灼和已关联冰球的碎裂冲击隐藏这类图标。9166189909 的第一次拒绝在 764,133 毫秒，原始状态序号 24211 对应 10,500 毫秒飞行，页面在这一毫秒显示「飞行」。

[古龙诗集](../../../battle/items/item_eldwurms_edda/wyvern.cjs)继续逐帧核对九场录像的英雄、物品栏、英雄等级、三种基本技能等级、免费点数、首次显示、回拖和原始技能升级序列。[八场使用，一场留在物品栏至终场](observations/item_eldwurms_edda/edda.tsv)。两版的完整表格逐字节一致。共 82,451 帧、339 条五级施放。[独立原始记录](../../../battle/items/item_eldwurms_edda/fifth.tsv)每行给出比赛、施放下标、tick、时间、归属、按钮、开关、命令目标、服务器序号或弹道柄、服务器时钟、实际目标和起点。最后三位记录指定视角在边界前一毫秒、边界、后一毫秒的显示。

| 实录信号 | 条数 | [专项检查](../../../battle/items/item_eldwurms_edda/fifth-level.cjs) |
| --- | ---: | --- |
| 定时飞行 | 149 | 核对施放者、技能、原始状态时刻、三视角飞行标记及剩余毫秒 |
| 开启及关闭 | 58 + 53 | 开启时显示飞行，关闭前仍显示，关闭时清除。通过同一状态序号和按钮找到原开启 |
| 出现首球 | 77 | 核对服务器发射、弹道柄、原始目标、起点、出现时刻和队伍可见性 |
| 出现即分裂 | 2 | 核对分裂点、首球柄和冰环半径，禁止额外首球或施法图标 |

飞行行的三位记录对手视角。冰球和冰环行记录己方视角，敌方一律隐藏。79 次发射中，34 次与施法同时发生，7 次晚 1 毫秒，22 次晚 33 毫秒，16 次晚 34 毫秒。施法和实际发射各查一遍，重复时刻只计一次，再回拖到施法前一毫秒并跳转到发射点。每个播放器共 5,448 次三视角查询。另有[独立构造与 30 个反例](../../../battle/items/item_eldwurms_edda/test.cjs)。

9169199981 的第 1,618、3,023 和 3,246 条施放都出现过命令指向与原始发射目标不同。验收分别保留两者，以发射实体核对首球。第 3,534 条施放的弹道 1073766637 指向 10143574。小兵生命表缺少这个实体，在 2,963,134 毫秒只允许全知视角显示。9166249995 的第 2,722 和 2,785 条施放在发射同包分裂。施放下标均从零计数。

```sh
node battle/items/item_eldwurms_edda/test.cjs
dir=docs/battle/issue-78/observations/item_eldwurms_edda
node --expose-gc "$dir/collect.cjs" "$OLD/scripts/test-battle.cjs" "$WORK/before" "$WORK/raw" > "$WORK/fifth.tsv"
cmp "$WORK/fifth.tsv" battle/items/item_eldwurms_edda/fifth.tsv
node --expose-gc "$dir/verify.cjs" "$OLD/scripts/test-battle.cjs" "$WORK/before" "$WORK/raw" > "$WORK/edda-old.tsv"
node --expose-gc "$dir/verify.cjs" scripts/battle-tests/player.cjs "$WORK/exported" "$WORK/raw" > "$WORK/edda-new.tsv"
cmp "$WORK/edda-old.tsv" "$WORK/edda-new.tsv"
```

## 光环全组复核

按原来的 147 个比赛号及同一份原始状态记录重新检查，保留 9165190982 原始提示被拒绝的结果，另用[修复过提示引用的对照输入](phoenix.md)完成整组。两个播放器分别加载同一组输入，再执行修正后的专项断言。[完整输出的 124 行](results/auras-control.tsv)逐字节一致。其中开始时刻与服务器记录最大差 34 毫秒，移除时刻最大差 67 毫秒。

| 类别 | 技能或物品与状态组合 | 状态时段 | 独立序号 | 有移除记录 | 到终场 | 同包开关 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 光环 | 114 | 79,664 | 79,664 | 78,904 | 760 | 0 |
| 开关 | 10 | 6,989 | 6,975 | 6,935 | 40 | 14 |

每类的移除记录数加上保留至终场数等于独立序号数，再加同包短开关数等于状态时段总数。下列命令沿用原光环套件的比赛顺序。新版正式回归的同一项也应与这份记录匹配。

```sh
node --expose-gc docs/battle/issue-78/observations/medusa/verify.cjs "$OLD" "$WORK/before-control" "$WORK/raw" > "$WORK/old-auras.tsv"
cmp "$WORK/old-auras.tsv" docs/battle/issue-78/results/auras-control.tsv
node scripts/run-battle-tests.cjs --legacy-suite --root . --only test-battle-auras.cjs --stage raw \
  --replays "$WORK/before-control" --raw "$WORK/raw" --legacy "$WORK/legacy" --out "$WORK/check-auras"
cmp "$WORK/old-auras.tsv" "$WORK/check-auras/raw-test-battle-auras/stdout.log"
```

## 实时录屏的首尾检查

匿名角标修正前的 `9f2d9ee3` 页面计划中，第 59、65、69 项依赖真实时钟。首批和重跑都在同一台机器上固定到一个处理器。首批给其他录像任务留下另外四个处理器，全部任务共用四核配额。第 65 项的 20 秒录屏通过了帧数检查，在首尾时刻检查失败。原日志把两个端点写在同一条断言里，只能定位到这条断言。复测把其他批处理集中在另外三个处理器上，完整重跑这三项。两个批次的输入内容、命令、代码和环境签名逐项相同。[两次完整记录](results/page-realtime.json)与[核验程序](provenance/realtime.cjs)保留首批失败和复测结果。角标修正后这三项重新执行，最终统计单独列出。

| 序号 | 检查 | 首批 | 重跑 |
| ---: | --- | --- | --- |
| 59 | 艾欧降临的播放、暂停和回拖 | 通过 | 通过 |
| 65 | 30 分 38 秒起的团战 | 端点失败 | 通过，293 帧 |
| 69 | 7 分 12 秒起的地图单位 | 通过，240 帧 | 通过，326 帧 |

帧数为浏览器合成器的原始采样数。两段[录屏检查](../../../scripts/battle-tests/page/video.cjs)仍要求超过 100 帧，首帧严格早于起播后 250 毫秒，末帧严格晚于 19.75 秒。旧版增量测试的同一项也出现过端点失败，[旧版单独复录](results/incremental-realtime.json)通过并捕获 302 帧。比较更新频率和慢帧时使用[专门的三轮测试](performance.md)，与这里的录屏检查分开。

角标修正后，[三份完整回执](results/page-c545a083.json)均通过。核对前后两组的序号、任务、命令、输入文件摘要、轮次和环境，只有代码签名更新。第 65 项和第 69 项分别保留 387、365 个合成器帧。可在仓库根目录重新核验日志、原始输出摘要和计时。

```sh
node - <<'JS'
const assert = require('node:assert/strict');
const {check} = require('./docs/battle/issue-78/provenance/realtime-proof.cjs');
const current = require('./docs/battle/issue-78/results/page-c545a083.json');
const previous = require('./docs/battle/issue-78/results/page-realtime.json').at(-1);
assert.deepEqual(current.map(r => r.number), [59, 65, 69]);
for (const [i, row] of current.entries()) {
  check(row);
  assert.equal(row.result.status, 'passed');
  assert.equal(row.identity.sources, '3ffc38a792befa8ef674cd87746ce10166b5bd09b01cb9d6e6f65c58f0a4716a');
  assert.equal(row.identity.environment, previous[i].identity.environment);
  for (const key of ['number', 'job', 'argv', 'files', 'round']) {
    assert.deepEqual(row[key], previous[i][key]);
  }
}
JS
```

## 施法者被遮蔽时的控制角标

[正式页面和逐帧取证](observations/anonymous-stun/README.md)保留原始失败及独立复测。三个视角轮流播放时，旧版异常还让下一帧沿用了旧按钮次序，共出现 57 处排序差异。逐槽位检查 690 个按钮，各自内容完全相同。仅在旧版临时对照中修复匿名图标后，288 帧连同原顺序完全匹配。

[修正记录](results/stun-visibility.json)包含三份构造检查和一份实录检查的代码摘要、修正前的异常位置以及修正后的输出。四个入口在修正前都触发了 `null.startsWith`。原版 `13d3fb0` 的正式页面同样可以复现。复核时沿用原有的无来源眩晕符号，保留视野判定、持续时间、公开时的图标与标签。匿名角标的样式类、图片、文字中都不带英雄或技能名。[内部角标记录](../../../battle/heroes/alchemist/index.js)仍保留原有的 `mark.detail` 专项名称，用于按类型去重和选择画法。来源隐藏时 `skill`、`key` 均为空，专项把 `✦`、通用样式和倒计时交给页面。诊断工具读取内部记录时仍能看到类型名称。

9168709901 的第 630 号链接（编号从 0 开始）记录炼金术士对米拉娜的眩晕。开始时间 899,867 毫秒，结束时间 902,367 毫秒。正式页面在两种筛选、四档倍率、三种视角、十二个检查点共观察 288 帧。旧版有 72 帧在夜魇视角绘图时报错。修正后这 72 帧显示匿名倒计时，两版的原始角标对象一致。其余 216 帧的角标、文字、类名和图片逐项相同。天辉视角的目标角标始终为空，全图在控制生效时显示原技能。

| 独立入口 | 证据与检查范围 |
| --- | --- |
| [炼金术士](../../../battle/heroes/alchemist/stun-visibility.cjs) | 构造调制和投掷两个来源。实录检查第 630 号链接的完整字段，核对 8 个时刻，三视角前进、倒放、再跳转共 72 次。901.948 秒剩余 0.4 秒，902.366 秒剩余 0.1 秒，902.367 秒消失。 |
| [龙骑士](../../../battle/heroes/dragon_knight/tail-visibility.cjs) | 单独构造神龙摆尾，检查失去视野和恢复视野前后各一毫秒、状态到期、重复拖动及图标。 |
| [恐怖利刃](../../../battle/heroes/terrorblade/fear-visibility.cjs) | 构造缺失施法者的恐惧波记录，与施法者有效的记录对照。目标己方保留原有的恐惧图标。缺失施法者为反例输入，实录另按实际槽位判断。 |

在[提交 c545a083](https://github.com/fenghanyue/dota2-match-reviewer/commit/c545a083f95eb37d2c8f6e489f4c22f60e89c1c5)的 3,161 个场景检查输入中，只有这三位英雄的 `view.js` 和由它们生成的 `battle-draw.js` 改变。原有 199 个离线任务、284 个实录任务、721 个原始证据任务、113 个页面任务的输入、选样和相对顺序全部留存。离线增加 3 项，实录增加 1 项。修正前批次单独存档，新版本从第一项开始执行。

```sh
node battle/heroes/alchemist/stun-visibility.cjs
node battle/heroes/alchemist/stun-visibility.cjs "$WORK/exported/9168709901.json"
node battle/heroes/dragon_knight/tail-visibility.cjs
node battle/heroes/terrorblade/fear-visibility.cjs
```
