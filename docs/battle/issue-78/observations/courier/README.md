# 信使向另一名玩家交接物品

## 实录与入口

第 `9168562300` 局的旧导出中，`battle.names[218]` 为 `courier_transfer_items_to_other_player`。完整名称出现在 `battle.casts[3879]`，两个下标都从 0 起算。两版输入同为 SHA-256 `28559aad4346b7e252d30154cd8dec3fa64de6b0ef1733a53f505ac9295329d8`。原录像校验值见[样本目录](../../../../../scripts/fixtures/battle/extra.csv)。[逐字段记录](current.json)保留了全部 25 个施法字段和该局生成的地图对象。

7.42 的[能力身份表](../../../7.42/identity.tsv)只登记短名 `courier_transfer_items`，编号 5206，[目录](../../../7.42/inventory.tsv)将其标为「运送物品」。长名和短名是两个独立的路由键。重构第一版沿用[逐段匹配名称](../../../../../web/battle/registry.js)处理旧档的规则，长名匹配到了短名。短名只有目录元数据，因此[调度器](../../../../../web/battle/dispatch.js)把该次施法交给了 `events_legacy`。逐项审计发现了一条可见的既有表现。

精确登记[完整长名](../../../../../battle/units/courier_transfer_items_to_other_player/manifest.json)后，由该目录的 [index.js](../../../../../battle/units/courier_transfer_items_to_other_player/index.js)、[view.js](../../../../../battle/units/courier_transfer_items_to_other_player/view.js) 和 [status.js](../../../../../battle/units/courier_transfer_items_to_other_player/status.js) 分别持有行为。短名保持原目录和筛选键。两版都保留原长名和旧版缺图展示。

## 显示与验证

- 指令于 2,749,400 毫秒出现，施法槽位为 -1，目标为 2。全图会把完整键加入槽位 -1 的其他来源菜单。回拖到 2,749,399 毫秒时条目消失。
- 默认和大招模式隐藏该指令。全选或单勾完整键后，按原施法点 `[9624, 9888]` 与目标点 `[10792, 10233]` 生成记录。2,750,159 毫秒仍在，2,750,160 毫秒结束。勾选短名不改变这个结果。
- 双方视角均隐藏此指令及其菜单项。受件人的栏位与施法者分开记录，双方只按各自可见的原始信息显示。箭头、标签的绘图指令和镜头检查见[播放器记录](../../player.md#信使交接物品)。
- [实录用例](../../../../../battle/units/courier_transfer_items_to_other_player/trace.cjs)在施法开始、箭头停止、施法结束时各查一次，并核对每个时点前后 1 毫秒。九个时点先正向再反向校验。另将施法者替换成受件人、篡改坐标、换用短键、重复一条施法或强行泄露到队伍视角，均须被拒绝。[构造用例](../../../../../battle/units/courier_transfer_items_to_other_player/test.cjs)同时检查事件订阅、三视角筛选、两个键的独立性和旧档显式技能来源。

下表以原播放器 `13d3fb0` 为参照。[双引擎对照](verify.cjs)比较 26 次正反跳转，覆盖 3 个视角、8 组筛选，共 624 个场景。另查开局前、录像结束和再回拖共 29 个查询时点，每个视角一次，共 87 次完整菜单查询。保留了同毫秒重复查询。

| 版本 | 施法路由 | 完整场景差异 | 菜单差异 | 旧路径调度 | 旧路径试画 | 去掉旧回调后场景改变 |
|---|---|---:|---:|---:|---:|---:|
| [补登记前](previous.json) | `events_legacy` | 0 | 0 | 1 | 24 | 4 |
| [独立来源](current.json) | 完整长名 | 0 | 0 | 0 | 0 | 0 |

旧路径审计单独使用区间首毫秒、第二毫秒、中点和末毫秒，结合两种筛选与三种视角，共 24 次对照。逐次跳过同一个旧路径回调，恰好四次全选全图的结果不同。[原始审计表](previous.tsv)里短键名下还有 1 次战斗记录和 1 个新增菜单项，审计以退出码 1 发现事先遗漏的来源。[补登记后审计表](current.tsv)中该来源由完整长键的专项接管，短名六项计数均回到 0，审计退出码为 0。[控制台结果](audit.json)保留两次结果及短名之外的差异检查。

## 重现

以下命令在项目根目录执行。`BASE` 指向 `13d3fb0` 源码，`PRE` 指向 `18b5b157` 源码，`BEFORE` 指向原导出目录。两版分开加载，测试用例均取自本次提交。旧路径审计对补登记前的版本预期返回 1。设置 `SHOW_MODULES=1` 可在标准错误输出看到逐项启用清单，完整名称的登记让该局启用的来源从 156 个增加到 157 个。

```sh
set -eu
D=docs/battle/issue-78/observations/courier
OUT=$(mktemp -d)
mkdir "$OUT/solo"
ln -s "$(realpath "$BEFORE/9168562300.json")" "$OUT/solo/9168562300.json"
node scripts/build-player.cjs --if-needed
node "$PRE/scripts/build-player.cjs" --if-needed
node "$D/verify.cjs" --root "$PRE" --test "$PWD" --baseline "$BASE" --input "$OUT/solo" --old-route > "$OUT/previous.json"
node "$D/verify.cjs" --baseline "$BASE" --input "$OUT/solo" > "$OUT/current.json"
status=0
node "$PRE/scripts/audit-battle-fallback.cjs" --input "$OUT/solo" --count 1 --out "$OUT/previous.tsv" || status=$?
test "$status" = 1
node scripts/audit-battle-fallback.cjs --input "$OUT/solo" --count 1 --out "$OUT/current.tsv"
for f in current.json previous.json current.tsv previous.tsv
do
  cmp "$OUT/$f" "$D/$f"
done
node battle/units/courier_transfer_items_to_other_player/test.cjs
```
