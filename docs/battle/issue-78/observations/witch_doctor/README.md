# 死亡守卫与巫毒变身的 513 次守卫攻击

同一个发射包有两层含义。服务器记录的是召唤物发起的一次普通攻击。回放按巫医刚刚施放的技能绘制这枚弹道。把两者配对时，先核对攻击者究竟是谁，再查它对应的施法。

## 原始失败

在 13d3fb0，`scripts/ProjectileAudit.java` 只收集十名英雄本人的普攻。分支的[普攻取证](../../../../../battle/events/events_attack/audit/ProjectileAudit.java)沿用同一范围。[解析器](../../../../../battle/heroes/witch_doctor/HeroWitchDoctorEvents.java)把由具体守卫发出的弹道标为技能，并额外记录守卫与前段编号。这组[已确认的表现](../../../full-map/witch-doctor.md)在两版相同。

147 局原始 `test-battle-projectiles.cjs` 单局输出都以 `PASS` 结束，24 局的内部 `errors` 却带着缺少原始包的记录。两版汇总器检查这些字段，在 9166249993 首次报错 `projectile origin, clock or pairing mismatch`。原始结果和这次失败均随证据保留。

例如 9166249993 的第 41610 tick，比赛时钟为 1,164,467 毫秒。发射 ID 为 1073749963，守卫句柄 10373555，受体 7555544。守卫的拥有者是句柄 5752127 的巫医，守卫创建和死亡守卫施放都在第 41564 tick。两版回放均把这次攻击画为该技能的弹道，起点为 `[16621, 16367]`。

## 独立观察结果

[原始与补证后的逐局记录](proof.json.gz)保留了全部 513 个发射包。每个编号在该局只出现一次。448 条来自死亡守卫，65 条来自巫毒变身。受体为 442 个兵线目标、41 个野怪目标和 30 个攻城车目标，按发射次数计数。每条都带有独立的守卫所有者，创建 tick 与对应施法 tick 的最大差值为 0。每条发射时刻和地图事件的时差为 0 毫秒，起点距离为 0 个地图单位。

## 逐发补证

1. [独立观察器](WardPackets.java)只用编号去原始 DEM 找包，收集所有同号的实体和坐标发射。它读取原始攻击标志、包含序列号的完整句柄、起点、已扣除暂停的时钟、此时可按完整句柄查到的来源与目标、守卫创建 tick、拥有者及十名所选英雄。每个受影响的 DEM 在此独立验收里重读一次。
2. [巫医检查](project.cjs)要求唯一发射和唯一导出。来源必须是巫医的死亡守卫，归属唯一，源句柄等于守卫句柄，前段为 0。施法者、技能、阵营与创建时刻逐项核对。沿用已有的一帧召唤窗口，以及发射时间差至多 70 毫秒、距离至多 1 个地图单位的原限制。受体必须在发射时处于唯一一段兵野生命周期中。
3. [配对复验](capture.cjs)先用两版原脚本和原始取证文件重现 `errors`，再在内存中的独立副本接入这些守卫包。每条保留原始布尔标志 `isAttack=true`。原始普攻取证会将这种攻击编码为 0，地图把守卫弹道编码为技能 1。输入脚本的关联字段取已核实的地图类型 1。发射编号、原始 tick、时钟、来源、受体、技能句柄、速度和起点取自 DEM。两版原始 `check(d,lines)` 均须通过，所有统计逐字段符合预期，序列化结果也须相同。
4. [表格准备](prepare.py)在原目录运行两版汇总器，分别要求出现上述原始错误。它对照原始单局 stdout、原文件摘要、发射与飞行中点总数、各项失败和补证，然后写入独立目录。只有 24 份发射结果会增加对应记录。147 局、全部原始断言与阈值均原样保留。

## 复现

`baseline` 是 13d3fb0 的独立检出，`before` 和 `exported` 为两版 JSON 目录。先按[地图验收说明](../../tests.md#重建地图验收表)分别生成 `map-before` 与 `map-current` 两个输入目录。`raw` 放每局原始的 `evidence.json` 和 `projectiles.gz`，`dem` 放对应的原始录像。以上目录均从仓库根目录解析。

随附的压缩记录可直接核对。重新读 DEM 时先准备与解析器相同的 Java 依赖。可传 `--limit 1` 限制这次读取一局，之后用原命令恢复。恢复时会检查已完成的样本、观察器字节码和原始发射报告摘要。

```bash
audit=docs/battle/issue-78/observations/witch_doctor
node "$audit/archive.cjs" --archive "$audit/proof.json.gz"
node "$audit/test.cjs"
python3 -B "$audit/test_prepare.py"
work=$(mktemp -d)
deps="$work/deps"
bash parser/prepare-parser.sh "$deps" "$work/stage"
bash parser/desktop-deps.sh "$deps"
classes=$(REPLAY_TEST_CACHE="$work/cache" python3 parser/test_classes.py "$work" "$deps")
javac -proc:none --release 17 -encoding UTF-8 -classpath "$classes:$deps/*" \
  -d "$work/classes" "$audit/WardPackets.java"
python3 -B "$audit/observe.py" --maps map-before --dems dem \
  --out "$work/packets" --classes "$work/classes" --classpath "$classes:$deps/*"
node --expose-gc "$audit/capture.cjs" --maps map-before --observations "$work/packets" \
  --raw raw --baseline baseline --before before --current exported --out "$work/checks"
node "$audit/archive.cjs" --input "$work/checks" --archive "$audit/proof.json.gz"
```

在已有完整输入与随附记录时，可独立复验两组 18 张表。每次指定新的输出目录。两版原始失败日志、原始收据和补证后的收据均可查阅。

```bash
for side in before current; do
  python3 -B "$audit/prepare.py" --baseline baseline --side "$side" \
    --input "map-$side" --out "ward-$side"
done
python3 -B docs/battle/issue-78/check-map-tables.py --baseline baseline \
  --before ward-before/verified --current ward-current/verified --out results/map-pair
```
