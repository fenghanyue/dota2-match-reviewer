# 狼人变身与电炎绝手同毫秒出现

[原版的同一轮关联行遍历](https://github.com/fenghanyue/dota2-match-reviewer/blob/13d3fb0411a32e19add21643a75953ef4d528b49/web/battle.js#L1476-L1499)处理狼人变身、吞噬和没有玩家槽的单位眩晕。这些记录在新分发器中都使用优先级 60，各自的资格与表现由[狼人](../../../../../battle/heroes/lycan/index.js)和[电炎绝手](../../../../../battle/heroes/snapfire/index.js)独立判断。两位英雄写入的数组不同，因此检查器同时记录建表顺序、查询时的回调顺序与完整场景。另一组同优先级问题见[雷泽与炼金术士](../razor/README.md)。

## 人工输入

[构造检查](link-order.cjs)将同一饼干施法影响的两个单位穿插在一次狼人变身前后，另加一条起止时刻不同的吞噬。第一次迁移按两位英雄的登记顺序派发，原始序号 10、11、12、13 变为 11、10、12、13。修正后按原始行序加入索引。用三种同刻排列分别检查两个眩晕的单位句柄、变身与吞噬中的剩余时间、两个阵营权限，含起止点和反复回拖。17 次跳转、默认与全选、三个视角，共[306 个场景](synthetic.json)。

## 录像核对

[逐局扫描](scan.py)按原始技能与修饰器挑选候选行，检查是否存在两个来源的区间重合。165 局中只有 [9169129975](windows.jsonl) 出现这类候选组合。其 `overlaps` 数组列出两条关联行的下标、重合开始和结束毫秒以及原始行顺序与出场顺序是否相反。

- `links[931]` 记录电炎绝手的饼干眩晕，受击者是零基槽位 5 的齐天大圣。该行具有玩家槽且缺少施法行号，玩家的记录不进入无玩家槽的眩晕数组。
- `links[932]` 的施法行号为 3324。狼人变身准备从 1,545,300 毫秒开始，到 1,546,400 毫秒结束。

[实录检查](replay.cjs)固定输入摘要和两条完整原始记录，检查两个区间的起止和重合中点，每个时刻也检查前后各 1 毫秒。对 15 个时刻依次正向、反向、再正向查询。在两种筛选、三个视角下，[270 次完整场景比较](replay.json)一致。记录的摘要包括准备、单位眩晕以及吞噬列表。

## 复现

从项目根目录执行。令 `$BASELINE` 指向 `13d3fb0` 检出，`$EXPORTS` 指向基线 165 份紧凑原始导出。

```sh
set -eu
r=docs/battle/issue-78/observations/lycan
out=$(mktemp -d)
node "$r/link-order.cjs" --baseline "$BASELINE" > "$out/synthetic.json"
cmp "$r/synthetic.json" "$out/synthetic.json"
python3 -B "$r/scan.py" "$EXPORTS" > "$out/windows.jsonl"
cmp "$r/windows.jsonl" "$out/windows.jsonl"
node "$r/replay.cjs" --baseline "$BASELINE" --input "$EXPORTS" > "$out/replay.json"
cmp "$r/replay.json" "$out/replay.json"
```

用[雷泽对照](../razor/README.md#复现)中同一份 `$prior` 历史副本重现插入顺序问题。

```sh
set -eu
code=0
node docs/battle/issue-78/observations/lycan/link-order.cjs --root "$prior" \
  --baseline "$BASELINE" > "$prior/links.log" 2>&1 || code=$?
test "$code" = 1
grep -F 'priority 60 insertion' "$prior/links.log"
```
