# 全场战斗回放 · 狙击手、巨牙海民和剧毒术士

[任务 #31](https://github.com/fenghanyue/dota2-match-reviewer/issues/31) · [数据格式](../FORMAT.md#狙击手巨牙海民和剧毒术士) · [逐局统计](sniper-tusk-venomancer.tsv)

使用 7.42 的原始录像重新解析，在录像库打开比赛，地图事件保留「推荐」。旧版复盘文件可以继续看，重新解析能补上锁定、真实位移、冰墙碎片、乘员、守卫来源和感染实体。下列三页给出正式录像页截图、比赛时钟和逐项检查结果。

| 英雄 | 地图上看什么 | 保留原有展示 |
| --- | --- | --- |
| [狙击手](sniper.md) | 榴霰弹逐圈计时、暗杀锁定到命中、震荡手雷击退与缴械 | 瞄准、爆头、基恩瞄准镜 |
| [巨牙海民](tusk.md) | 寒冰碎片的缺口、雪球乘员、神拳滞空、飞踢落点、酒友双向拉动 | 摔角行家、先天严寒 |
| [剧毒术士](venomancer.md) | 瘴气首击与魔晶生出的蛇棒、每根守卫的生灭、恶性瘟疫逐轮传播 | 毒蛇撕咬、普通毒刺 |

## 42 局原始记录

按[英雄与比赛的对应表](../7.42/innate-status.tsv)选出狙击手 32 局、巨牙海民 9 局、剧毒术士 8 局，按比赛号去重后共 42 局。压缩文件的 SHA-256 逐个核对[原始清单](../../../scripts/fixtures/battle/samples.csv)和[追加清单](../../../scripts/fixtures/battle/units.csv)。下表取自 [Clarity 独立读取脚本](../../../scripts/SkillLogAudit.java)，与地图截图分开统计。

| 英雄 | 正式比赛期间本人施放次数 | 另查的状态 |
| --- | --- | --- |
| 狙击手 | 榴霰弹 1,765，暗杀 462，震荡手雷 44 | 非幻象英雄新增锁定 589 次。锁定起手可以取消。手雷减速的 37 条非幻象英雄记录还要逐人查缴械标志 |
| 巨牙海民 | 寒冰碎片 292，雪球 336，发动 312，神拳 221，飞踢 14，酒友 12 | 神拳击飞非幻象英雄 178 次、英雄幻象 2 次、其他单位 86 次。飞踢滞空对应 9 次英雄和 4 次其他单位。酒友拉动 18 条，按施放分为 9 对 |
| 剧毒术士 | 瘴气 297，手动瘟疫守卫 1,154，恶性瘟疫 76 | 瘴气在非幻象英雄上有 278 条状态添加。恶性瘟疫的 primary、contagious、secondary 分别有 148、151、104 条，多个状态可以属于同一次感染 |

统计从战斗日志的比赛进行中（5）到比赛结束（6）。逐局表的 `casts` 只计施法者为技能所属英雄且非幻象的施法记录。状态行以 `modifier_` 开头，`heroAdds`、`illusionAdds`、`otherAdds` 分别统计战斗日志中三类目标的状态添加。`serials` 按原始 `ActiveModifiers` 状态序号在局内去重。两种来源各自计数。例如神拳有 266 条状态添加和 265 个状态序号。地图取对应实体的实际受控时段。开局前插棒、魔晶额外插棒以及单位销毁都要看守卫实体，施放次数只用来核对手动操作。

## 复测命令

在仓库根目录运行。`raw` 指向原始压缩录像目录，`dem` 是解压后的目录，文件名采用比赛编号和 `.dem` 后缀。`CLARITY_DEPS_DIR` 指向使用 `parser/export-replay.sh` 准备好的依赖。临时编译与结果写入 `work`。

```bash
mkdir -p "$work/classes"
awk -F'\t' '$4~/^(sniper|tusk|venomancer)$/{print $1}' docs/battle/7.42/innate-status.tsv | sort -u > "$work/ids"
files=()
args=()
while read -r id; do
  files+=("$dem/$id.dem")
  args+=(--id "$id")
done < "$work/ids"
python3 scripts/export-battle-samples.py "$raw" "${args[@]}"
javac -proc:none -cp "$CLARITY_DEPS_DIR/*" -d "$work/classes" scripts/SkillLogAudit.java
java -Xmx1g -cp "$work/classes:$CLARITY_DEPS_DIR/*" io.github.fenghanyue.dotareplay.SkillLogAudit sniper,tusk,venomancer "${files[@]}" > "$work/counts.tsv"
diff -u docs/battle/full-map/sniper-tusk-venomancer.tsv "$work/counts.tsv"
```

`current` 和 `old` 分别指向新版与旧版导出目录，文件名采用比赛编号和 `.json` 后缀。`shots` 指向截图目录。浏览器脚本使用正式 `web/replay.html`、本地导入地址和离线素材。

```bash
node scripts/test-battle-fixtures.cjs
for hero in sniper tusk venomancer; do
  node "scripts/test-battle-$hero.cjs" "$current" "$old"
  node "scripts/capture-battle-$hero.cjs" "$current" "$shots/$hero"
done
node scripts/test-battle.cjs "$current"/*.json
node scripts/check-battle-vision.cjs "$current"/*.json
bash android/test/run-library.sh "$current"/*.json
```
