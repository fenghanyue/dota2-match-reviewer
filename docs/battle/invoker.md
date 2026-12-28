# 卡尔切球与元素祈唤

[全场战斗回放](../BATTLE_REPLAY.md) · [17 局逐局核对](invoker.tsv) · [任务 #31](https://github.com/fenghanyue/dota2-match-reviewer/issues/31)

## 怎样回看

打开录像 `9165034472`，选中祈求者（卡尔）。切到全图或天辉视角，状态栏从左到右依次显示最早到最新的元素。点一个球，可以看它从何时开始生效。点「上次祈唤」，可以查看当时的三个元素，并跳回祈唤时刻。

| 时间 | 身上的球 | 当时发生了什么 |
| --- | --- | --- |
| 00:00.000 | 火火火 | 三个球从开局前保留到开局 |
| 00:46.600 | 火火冰 | 最早的火球被冰球替换 |
| 00:47.600 | 冰火火 | 祈唤出熔炉精灵，阳炎冲击移到第二格 |
| 41:34.267 | 冰雷火 | 同一帧先用冰冰雷祈唤幽灵漫步，再换上火球 |

<p align="center">
  <a href="../images/issue31/invoker.png"><img src="../images/issue31/invoker.png" width="35%" alt="41 分 34 秒，手上是冰雷火，上次祈唤是幽灵漫步"></a>
  <a href="../images/issue31/invoker-detail.png"><img src="../images/issue31/invoker-detail.png" width="35%" alt="点开上次祈唤，元素是冰冰雷，可跳回 41 分 34 秒 267 毫秒"></a>
</p>

要在地图上看祈唤结果，打开「地图事件」里的「技能释放」，选中「元素祈唤」，放大到 2 倍或以上。图中的「祈唤 · 幽灵漫步」表示技能进入首格。真正使用幽灵漫步有自己的施放记录。对手视角下，球按当时的可见性显示，祈唤结果和跳转入口只对己方和全图开放。

## 怎么核对

从[固定的 133 局](../../scripts/fixtures/battle/samples.csv)和[追加的 14 局](../../scripts/fixtures/battle/units.csv)中取出有卡尔的全部 17 局，分别占 14 局和 3 局。按战斗日志统计，冰 12,331 次、雷 12,083 次、火 18,947 次，共 **43,361 次切球**。另有 **5,920 次元素祈唤**，其中 5,558 次改变首格，362 次重复祈唤首格技能。覆盖全部十种法术。

- [播放器](../../web/replay.js)按战斗日志顺序处理开局前的球，开局后逐次配对主英雄的施放、移除与添加。表中 Q、W、E 依次表示冰、雷、火。16 局开局已有三个球，另 1 局从空手开始。
- [独立读取器](../../scripts/InvokerAudit.java)直接从原始录像找出玩家选定的主英雄，读取前六个技能槽及每个球的状态序号、所属英雄和技能编号。[测试](../../scripts/test-battle-invoker.cjs)逐帧核对球的次序、两个法术槽，逐次检查祈唤前 1 毫秒、祈唤时刻和阵营视角。
- 865 帧同时发生了祈唤和切球，按帧末三个球计算会错 52 次。对照原有技能栏采样，4,799 次在祈唤时仍保留旧首格，另有 274 次在祈唤前 1 毫秒已显示新首格。现在按祈唤时刻更新法术槽，等级与冷却沿用同一法术当时已有的读数。
- 有 2 帧的原始状态表暂时保留了第四个球，核对了下一次更新中移除的旧序号。另有 1 次切球在同一时刻即被替换。录像 `9166828402` 第 74464 帧连续切冰火火火，战斗日志保留了四次操作，帧末三个球都是火。

适用于 7.42 已适配构建中带有 `battle.version=1` 的回放。沿用已有的战斗日志与技能快照。测试范围为卡尔本人的切球、祈唤与技能槽变化。各个法术施放后的弹道、范围、命中和状态按各自的记录核对。

## 复测

在仓库根目录用 Node.js 运行 `node scripts/test-battle-invoker.cjs`，可检查十种组合、同帧顺序、倒退、视角、旧数据和缺失记录。按[实录准备步骤](full-map/README.md)准备原始录像目录 `DEMS`、工作目录 `WORK`、解析依赖及 `current` 和 `extra` 两组导出后，用 Bash 重建逐局表。

```bash
set -euo pipefail
mkdir -p "$WORK"/{classes,invoker}
javac -proc:none --release 17 -cp "$CLARITY_DEPS_DIR/*" -d "$WORK/classes" \
  parser/{ReplayExport,FrameDelta,Battle*}.java scripts/InvokerAudit.java
files=()
for replay in "$WORK"/{current,extra}/*.json
do
  if ! grep -q '"invoker_invoke"' "$replay"; then continue; fi
  id=$(basename "$replay" .json)
  zstd -fqdc "$DEMS/$id"_*.dem.bz2 > "$WORK/source.dem"
  java -Xmx1g -cp "$WORK/classes:$CLARITY_DEPS_DIR/*" \
    io.github.fenghanyue.dotareplay.InvokerAudit "$WORK/source.dem" > "$WORK/invoker/$id.out"
  files+=("$replay")
done
node scripts/test-battle-invoker.cjs --table "$WORK/invoker" "${files[@]}" > "$WORK/invoker.tsv"
diff -u docs/battle/invoker.tsv "$WORK/invoker.tsv"
```
