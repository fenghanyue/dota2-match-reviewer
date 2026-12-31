# 怎样从一条原始事件查到画面

每个例子在自己的目录下有两种检查。运行 `test.cjs` 可以构造正例和破坏字段的反例。运行 `evidence-replay.cjs` 可以在真实录像上核对施法、实体、毫秒和三视角的显示。实录检查沿用同一个专项的断言分别驱动基线与当前播放器，前后拖动，再按原时间顺序逐条对照。下面的坐标为录像内的世界坐标，时刻从比赛开始计算。

## 狙击手的暗杀

[实录断言](../../../battle/heroes/sniper/evidence-replay.cjs) · [反例](../../../battle/heroes/sniper/test.cjs) · [29 次发射](results/sniper-example.json)

9165034472 的第一发，在 06:01.867 由夜魇狙击手射向天辉工程师。施法行号 309，弹道句柄 1073744241，目标句柄 2508187。发射点 (10843, 19585)，06:02.367 在 (10504, 18277) 命中，伤害行记录 177。所有行号从零开始。

| 时刻 | 全图 | 天辉 | 夜魇 |
| --- | --- | --- | --- |
| 发射前 1 毫秒 | 无 | 无 | 无 |
| 发射到命中前 1 毫秒的检查点 | 图标、弹道 | 图标 | 图标、弹道 |
| 命中时及 1 毫秒后 | 图标、命中 | 图标、命中 | 图标、命中 |

施法图标保留，方向由第一发真实弹道表达。这里只接受同一施法行、施法者和技能句柄的首发，后续弹道不能补上漏掉的首发。反例包括增加一条重复方向线、移走图标、换掉首发句柄、施法者或目标。

## 百戏大王的逃生技和飞刀

[实录断言](../../../battle/heroes/ringmaster/evidence-replay.cjs) · [反例](../../../battle/heroes/ringmaster/test.cjs) · [12 次开箱](results/ringmaster-example.json)

9168299909 中，12 次开箱共 96 把飞刀。每次校验 8 个不同句柄、原生标记、施法主体、被装入箱中的单位、开箱范围行，以及沿各自方向从圆心偏移 32 个单位的发射点。记录中有 8 把的生成和结束在同一毫秒，保留证据，画面上没有持续帧。各次的开始、开始前后 1 毫秒、每把的结束前 1 毫秒和结束时分别检查。

- 41:19.000 的 8 把中有 3 把在当刻结束，全图和天辉此时显示 5 把。41:19.120 出现对帕吉的开箱命中。
- 44:46.630 的画面同时有 8 把由开箱产生的飞刀和 1 把手动飞刀。手动飞刀的句柄是 20700、施法行为 5453。开箱的施法行为 5449，句柄为 20701 至 20708。夜魇视角隐藏这些轨迹。

## 魅惑魔女的跃动和推进

[实录断言](../../../battle/heroes/enchantress/evidence-replay.cjs) · [反例](../../../battle/heroes/enchantress/test.cjs) · [8 次关联攻击](results/enchantress-example.json)

9167699894 中，8 次命中逐一对齐原始推进伤害和攻击抵达记录。施法者、施法行、目标位、目标句柄、抵达毫秒及抵达类型必须同时吻合。命中时关闭该攻击轨迹，按可见性保留一份命中反馈。检查点包括抵达前 1 毫秒、抵达和 420 毫秒显示区间的结束。

同一次跃动（施法行 1970）于 28:25.800 发出两支攻击，分别在 28:26.400 命中小小、28:26.567 命中巫妖。两次伤害分别为 154 和 60。前一支的起飞可见掩码为 15，后一支为 13。巫妖这支在夜魇起飞视野外，伤害行掩码为 15。夜魇默认筛选隐藏这一命中，全选时可显示普通推进命中，画面仍隐藏起飞来源和跃动附加伤害详情。全图能查到这支攻击来自同一次跃动。

## 独立复核

在仓库根目录设置基线检出目录 `OLD` 以及分别存有两版导出文件的 `WORK/before`、`WORK/exported`。使用与项目相同的 Node 版本。切换来源时，设置 `src` 指向上面的目录。脚本从本目录的 `cases.json` 选择相应实录。

```bash
src=battle/heroes/sniper
node "$src/test.cjs"
node scripts/battle-tests/regression/compare-example.cjs --source "$src" \
  --baseline "$OLD" --before "$WORK/before" --replays "$WORK/exported" > example.json
cmp example.json "docs/battle/issue-78/results/${src##*/}-example.json"
node scripts/run-battle-tests.cjs --stage real --only evidence-replay.cjs \
  --replays "$WORK/exported" --out "$WORK/examples"
```

`sourceSha256` 记录两版逐字节相同的输入。两端用独立对象各加载一次，原版由 `13d3fb0` 的 `scripts/test-battle.cjs` 创建播放器。两个结果摘要基于各自实录脚本输出的单行 UTF-8 JSON，含结尾换行。脚本先校验预期值，再比较两份输出并保留一份明细。
