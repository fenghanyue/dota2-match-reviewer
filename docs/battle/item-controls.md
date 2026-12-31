# 羊刀、吹风和大吹风

[全场战斗回放](../BATTLE_REPLAY.md) · [逐局核对表](item-controls.tsv) · [任务 #31](https://github.com/fenghanyue/dota2-match-reviewer/issues/31)

在「地图事件 → 物品使用」里搜索「羊刀」「吹风」或「大吹风」。保持「物品」和「受控」图层开启。物品图标标出谁用了道具，倒计时跟着实际受到影响的英雄。点英雄详情里的状态图标，可以看施加者、物品和开始时间。

<p align="center">
  <a href="../images/issue31/item-hex.png"><img width="31%" src="../images/issue31/item-hex.png" alt="食人魔魔法师、斧王和电炎绝手同时变羊，施法者身旁标有反弹"></a>
  <a href="../images/issue31/item-cyclone.png"><img width="31%" src="../images/issue31/item-cyclone.png" alt="裂魂人使用吹风，幻影刺客被吹起，剩余 2.1 秒"></a>
  <a href="../images/issue31/item-wind-waker.png"><img width="31%" src="../images/issue31/item-wind-waker.png" alt="裂魂人用大吹风自吹，蓝线标出已经经过的位置"></a>
</p>

| 比赛和时间 | 看哪里 |
| --- | --- |
| `9166522899` 40:00.150 | 食人魔魔法师用羊刀点斧王，多重施法又羊了电炎绝手。斧王身上的清莲宝珠把变羊弹回给食人魔魔法师。三个人分别计时。 |
| `9166249949` 24:41.200 | 裂魂人使用吹风，幻影刺客身旁显示「吹起 2.1秒」。24:43.300 落地。 |
| `9166249949` 52:57.767 | 裂魂人用大吹风自吹。蓝线随他移动，52:58.233 标出落点。全图和目标一方可见移动轨迹。 |
| `9167699957` 60:38.667 | 帕吉用大吹风救昆卡，昆卡身旁显示「队友吹起」。 |
| `9168289932` 51:35.200 | 天穹守望者的分身接上本体的羊刀。第一段在 51:35.500 结束，冥魂大帝持续变羊到 51:38.000。 |

倒计时按每次状态生效时记录的时长计算。遇到驱散，播到驱散那一刻才撤下倒计时。目标阵亡时撤下控制提示。分身被羊或被吹时，本体保持自己的状态。来源藏在战争迷雾中时，能看见受控目标的一方只看得到通用角标。

## 147 局怎样核对

使用 7.42 的 [133 局固定样本](../../scripts/fixtures/battle/samples.csv)和 [14 局补充样本](../../scripts/fixtures/battle/units.csv)。共有 91 局使用了这三件物品。同一局可以使用多种物品，合计按比赛编号去重。

| 物品 | 使用局数 | 使用及触发 | 目标在十名主英雄外或不明 | 目标同帧触发林肯且未受到直接控制 | 同刻驱散 | 反弹增加 | 主英雄实际受控时段 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 邪恶镰刀 | 34 | 411 | 47 | 8 | 0 | 3 | 359 |
| Eul的神圣法杖 | 78 | 648 | 13 | 2 | 1 | 3 | 635 |
| 风之杖 | 7 | 38 | 1 | 0 | 1 | 0 | 36 |
| 合计 | 91 | 1,097 | 61 | 10 | 2 | 6 | 1,030 |

1,097 次使用及触发中，扣除 61、10 和 2 次，再加上反弹产生的 6 段额外控制，得到 1,030 段。两种吹风共 363 段自吹，风之杖另有 2 段吹起队友。14 段生效后提前驱散，计入实际受控时段。

播放器按同一录像帧、时间、物品、施放者、目标和状态记录配对。另用 [AuraAudit](../../battle/events/events_status/audit/AuraAudit.java) 从原始录像独立读取状态序号和单位编号。多重施法和反弹可能使用临时物品编号，单独按实际施放者、目标和状态核对。1,030 段起点均有对应序号，最大偏差 34 毫秒。1,025 段查到移除，最大偏差 67 毫秒。其余 5 段持续至录像结束。

每段取开始、中点和结束前，共 3,090 个时刻逐个查询全图、天辉和夜魇。另查生效前、结束边界、倒退重播、隐藏来源和切换图层。

## 复测

运行 `node scripts/test-battle-item-controls.cjs` 检查 10 段实录。按[整局样本准备步骤](full-map/README.md)准备原始录像、依赖和两组导出后，在仓库根目录用 Bash 重建逐局表。

```bash
set -euo pipefail
mkdir -p "$WORK"/{classes,item-controls}
python3 scripts/build-battle-audits.py "$WORK"
javac -proc:none --release 17 -encoding UTF-8 -cp "$CLARITY_DEPS_DIR/*" -d "$WORK/classes" @"$WORK/audits.args"
for replay in "$WORK"/{current,extra}/*.json
do
  id=$(basename "$replay" .json)
  zstd -fqdc "$DEMS/$id"_*.dem.bz2 > "$WORK/source.dem"
  java -Xmx1200m -cp "$WORK/classes:$CLARITY_DEPS_DIR/*" \
    io.github.fenghanyue.dotareplay.AuraAudit "$WORK/source.dem" --item-controls > "$WORK/item-controls/$id.out"
done
node --expose-gc scripts/test-battle-item-controls.cjs --table "$WORK/item-controls" \
  "$WORK/current" "$WORK/extra" > "$WORK/item-controls.tsv"
diff -u docs/battle/item-controls.tsv "$WORK/item-controls.tsv"
```
