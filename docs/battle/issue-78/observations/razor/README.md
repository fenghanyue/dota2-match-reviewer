# 9168772455 的原生计时器顺序

原版在[同一轮遍历原始关联行](https://github.com/fenghanyue/dota2-match-reviewer/blob/13d3fb0411a32e19add21643a75953ef4d528b49/web/battle.js#L1675-L1686)时依次加入计时器。第一轮拆分后，各个来源在相同优先级内按进入调度器的次序登记。炼金术士在阵容的零基槽位 1，雷泽在槽位 9。两者同时显示时，地图上本应先出现的风暴之眼被排在化学狂暴之后。

[修正前的逐局原始结果](initial.tsv)和[对应程序清单](initial-sources.json)保留了当时已运行的 139 局。9168772455 在默认筛选、全图视角的 1,101,387 毫秒触发首个差异。[初次分组的参数与结果摘要](initial-groups.tsv)保留 10 组原始输入顺序。135 局的进程老生代上限为 2,304 MiB，4 局用 550 MiB 老生代与 5 MiB 半空间。4 局的单场峰值中最高为 659,028 KiB。这里的 `wait4` 指对应子进程的最大常驻内存，缺失的原始读数以 `-` 标记。原始 `skillTimers` 是有序映射，第一处不同的键为 `9:modifier_razor_eye_of_the_storm` 与 `1:modifier_alchemist_chemical_rage`。两个标签的文字、坐标和数值相同，顺序影响后续的标签避让。页面和回拖证据见[同时出现的计时标签](../../player.md#同时出现的计时标签)。

| 原始行下标 | 技能 | 开始毫秒 | 结束毫秒 | 查询时剩余毫秒 |
| ---: | --- | ---: | ---: | ---: |
| 645 | 风暴之眼 | 1,072,767 | 1,102,767 | 1,380 |
| 662 | 化学狂暴 | 1,082,233 | 1,112,233 | 10,846 |

## 调度约定

[原始行分发器](../../../../../web/battle/dispatch.js)在把 `links` 分给各来源时保留原表下标。每个来源独立判断原始行能否产生场景。多个来源向同一表、同一优先级写入时，必须同时声明同一张原始表和各自的零基行号。注册阶段验证原始记录与行号的对应，在模型初始化时按输入下标稳定排序。同一行的多个事件沿用本来源登记顺序。事件时间只参与区间筛选。当前有两组跨来源的批次，优先级 110 对应雷泽、炼金术士、莉娜和光之守卫，优先级 60 见[狼人和电炎绝手](../lycan/README.md)。

[底层测试](../../../../../scripts/battle-tests/regression/test-link-order.cjs)使用两个虚构来源、两种注册顺序和两档优先级。验证同一行产生两个事件、同一对象重复输入、相同数值的独立行、时间顺序与输入顺序不同、同毫秒及两次反向查询，共 30 次定位。错误行号、非整数行号、错配的原始对象、无效输入表、两个来源都缺行序、只有一个来源声明行序共六个反例均要求拒绝。

## 专项复核

[人工输入与录像核验](link-order.cjs)在三种同毫秒原始行排列中分别使用全短区间、全长区间与长短混合区间。四个英雄共产生五种技能计时，雷泽另有重叠的第二个风暴之眼，必须合并成同一技能的两个有序倒计时。采用默认、全选和全关筛选以及三视角，逐项检查起止前后 1 毫秒、正反向跳转和重复定位。[九份人工输入](synthetic.json)共检查 4,131 个场景。第一轮程序在 1.000 秒即触发与实录相同的计时问题。

[扫描脚本](scan.py)在 165 局基线中只按源技能和修饰器名挑选候选记录。命中两个及以上计时来源的仅 9168772455。该局 51 条候选记录有 16 对跨来源重合，其中 10 对的原始行顺序与来源登记顺序相反。重合按原始行对计数，两次风暴之眼与同一条化学狂暴重合时保留两对。每组的 `overlaps` 五个字段依次为原始两行下标、重合起止毫秒、是否倒序。

[逐窗口复核](replay.json)将每条关联行起止点、重合起止点及中点的前后 1 毫秒与中心时刻加入集合，另加入触发原始差异的时刻。去重后按正序、倒序和登记顺序检查，默认及全选两种筛选各取三个视角。共 232 个时刻、4,176 次完整场景比较，含映射、属性顺序与完整精度。摘要记录查询时间、模式、视角及计时器序列，完整结论以逐字段比较为准。

## 复现

从仓库根目录执行。令 `$BASELINE` 指向 `13d3fb0` 检出，`$EXPORTS` 指向其 165 份紧凑原始导出。

```sh
set -eu
r=docs/battle/issue-78/observations/razor
out=$(mktemp -d)
node scripts/battle-tests/regression/test-link-order.cjs
node "$r/link-order.cjs" --baseline "$BASELINE" > "$out/synthetic.json"
cmp "$r/synthetic.json" "$out/synthetic.json"
python3 -B "$r/scan.py" "$EXPORTS" > "$out/windows.jsonl"
cmp "$r/windows.jsonl" "$out/windows.jsonl"
node --expose-gc "$r/link-order.cjs" --baseline "$BASELINE" --input "$EXPORTS" \
  --scan "$out/windows.jsonl" > "$out/replay.json"
cmp "$r/replay.json" "$out/replay.json"
```

下列命令使用首轮对应的播放器代码重现问题。历史副本由 `git archive` 创建，测试仅使用本地文件。首个构造在 1.000 秒触发两个计时器的顺序差异。

```sh
set -eu
prior=$(mktemp -d)
git archive 5c169c82d2574793ca2565fb0c837ca0e433b661 web battle scripts | tar -x -C "$prior"
code=0
node docs/battle/issue-78/observations/razor/link-order.cjs --root "$prior" \
  --baseline "$BASELINE" > "$prior/compare.log" 2>&1 || code=$?
test "$code" = 1
grep -F 'default.1000.all.skillTimers.entries.0.0 old=1:modifier_razor_eye_of_the_storm new=0:modifier_alchemist_chemical_rage' "$prior/compare.log"
```
