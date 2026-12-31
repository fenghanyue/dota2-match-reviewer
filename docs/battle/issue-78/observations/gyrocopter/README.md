# 矮人直升机的七局历史样本

[专项原双参数脚本](../../../../../battle/heroes/gyrocopter/checks.cjs)先比较整场所有来源的施法和命中，再测地图及视野。其第二个参数是 `e56506a6` 导出的七局历史数据。[样本登记](../../../../../scripts/fixtures/battle/legacy.csv)固定了七个编号与完整提交号。全量和增量运行都保留双参数脚本的原始结果。下面的独立核验用于定位历史差异，补齐原脚本中断后的各项检查。

## 字典与原始行

在 9166249995 的 452.533 秒，零基施法第 383 行对应天穹守望者。原脚本只还原技能索引。两个版本的 `BattleExport.java` 都在扩展行中记录了施法实体名索引。

| 零基列 | 含义 | e56506a6 | 13d3fb0 |
| --- | --- | ---: | ---: |
| 1 | 技能名 `arc_warden_flux` | 37 | 39 |
| 20 | 动力鞋属性 | -1 | -1 |
| 23 | 实体名 `arc_warden` | 73 | 78 |

[逐局参考](reference.json)保留两版文件 SHA-256、原比较结果、同时还原两处名字的结果以及按键列出的全部剩余差异。原比较下仅 9168999782 的全场施法数组完全相同。两列名字都还原后，另有三局的施法数组也逐项相同。七局的命中数组均有历史变化。

| 记录 | e56506a6 行数 | 13d3fb0 行数 | 两边内容相同的行 | 仅旧侧 | 仅 13d3fb0 | 其中直升机逐项同序 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 施法 | 22,184 | 22,184 | 22,099 | 85 | 85 | 948 |
| 命中 | 43,020 | 43,629 | 42,930 | 90 | 699 | 5,688 |

以上总表按逐行完整内容计数，重复行保留次数。全场数组和直升机的专项数组分别按原有顺序做整表比较。直升机由其 [manifest.json](../../../../../battle/heroes/gyrocopter/manifest.json) 的技能键识别，转手和阵容外施放一并计入。七局的直升机行全部同序且所有列精确相同。重构后的核验还要求七份导出逐字节等于 `13d3fb0`，涵盖所有来源的全部数据。

| 两个历史版本之间的差异 | 对应提交 |
| --- | --- |
| 戴泽及其装备的 75 条施法，剧毒之触、暗影波和薄葬新增 192 条命中 | `62d056ec` 戴泽投影 |
| 军团指挥官压倒性优势 10 条施法起点，克林克兹炽烈火雨新增 415 条命中 | `d252ba61` 军团指挥官、凯与克林克兹 |
| 发条技师发射钩爪的命中旧侧独有 9 条、后侧独有 11 条 | `5f7e6dd6` 钩爪接触 |
| 暗影萨满 7 条命中和百戏大王 58 条命中的第 12 列标志 | `179b2705`、`2189a78d` |
| 斧王 5 条命中的第 12、13 列，潮汐猎人 11 条命中的第 13 列 | `5608b4c1`、`96d1b1a2` |

## 独立运行

在项目根目录运行。用 `baseline` 指向 `13d3fb0` 检出，`before`、`exported` 和 `legacy/gyrocopter` 分别为原版、本次及 `e56506a6` 导出目录。

```bash
g=docs/battle/issue-78/observations/gyrocopter
python3 -B "$g/test_history.py"
node "$g/test-report.cjs"
python3 "$g/history.py" --legacy legacy/gyrocopter --before before --current exported

mkdir -p results/gyro-before results/gyro-current
REPLAY_BOUNDARY_VISION=1 node baseline/scripts/test-battle-gyrocopter.cjs before > results/gyro-before/real.log
REPLAY_BOUNDARY_VISION=1 node scripts/test-battle-gyrocopter.cjs exported > results/gyro-current/real.log
node "$g/legacy.cjs" --root baseline --legacy legacy/gyrocopter > results/gyro-before/legacy.jsonl
node "$g/legacy.cjs" --root . --legacy legacy/gyrocopter > results/gyro-current/legacy.jsonl
node "$g/report.cjs" --before results/gyro-before --current results/gyro-current
```

两次单参数命令都直接运行原来的地图和三视角断言。另两次 `legacy.cjs` 各自读取七份老导出，在 221.25 秒调用正式引擎，并保留 9166249995 的导弹必须存在这一条件。报表核对两版逐局波次、命中、高射火炮、三视角视野统计和导弹数，缺行、重复、错序及任一字段变化都会报错。
