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
| 巨牙海民 | 寒冰碎片 292，雪球 336，手动发动记录 312，神拳 221，飞踢 14，酒友 12 | 雪球载体 326 个。神拳击飞非幻象英雄 178 次、英雄幻象 2 次、其他单位 86 次。飞踢滞空对应 9 次英雄和 4 次其他单位。酒友拉动 18 条，按施放分为 9 对 |
| 剧毒术士 | 瘴气 297，手动瘟疫守卫 1,154，恶性瘟疫 76 | 瘴气在非幻象英雄上有 278 条状态添加。恶性瘟疫的 primary、contagious、secondary 分别有 148、151、104 条，多个状态可以属于同一次感染 |

统计从战斗日志的比赛进行中（5）到比赛结束（6）。逐局表的 `casts` 只计施法者为技能所属英雄且非幻象的施法记录。状态行以 `modifier_` 开头，`heroAdds`、`illusionAdds`、`otherAdds` 分别统计战斗日志中三类目标的状态添加。`serials` 按原始 `ActiveModifiers` 状态序号在局内去重。两种来源各自计数。例如神拳有 266 条状态添加和 265 个状态序号。地图取对应实体的实际受控时段。开局前插棒、魔晶额外插棒以及单位销毁都要看守卫实体，施放次数只用来核对手动操作。

## 正式页与兼容性

在上述 42 局中，选取任务指定的 9 局做地图验收。地图时间用游戏内时钟。下列截图直接来自正式录像页，按每张图检查全图、天辉和夜魇各 2、4、8 倍，共 57 × 3 × 3 = 513 组。另按每个时刻 0.25、1、2 倍速检查暂停、播放和回退，共 171 组。34 个带技能参数的场景还点击了时间轴和推荐、清空、单项、全选按钮，再还原推荐，逐项比对回退前后的地图数据。

| 实录 | 重点画面 | 专项断言 |
| --- | --- | --- |
| 火枪 4 局，26 图 | [三圈重叠](../../images/issue31/sniper/05b-triple.jpg) · [存活取消](../../images/issue31/sniper/16c-alive.jpg) · [五处落点](../../images/issue31/sniper/19-meepo-land.jpg) | 额外核对天辉能见火枪读条时隐藏准星、比赛结束仍有三处预警 |
| 海民 3 局，21 图 | [入球](../../images/issue31/tusk/skywrath.jpg) · [成墙](../../images/issue31/tusk/wall.jpg) · [双拉](../../images/issue31/tusk/pull.jpg) | 89 面冰墙，123 个雪球载体，6 次英雄入球，78 个神拳、11 个飞踢状态序号，18 条酒友拉动 |
| 剧毒 3 局，10 图 | [魔晶蛇棒](../../images/issue31/venomancer/02-shard-wards.jpg) · [六个计时](../../images/issue31/venomancer/08-six-timers.jpg) · [下一轮](../../images/issue31/venomancer/09-next-wave.jpg) | 逐一核对 590 根蛇棒和 2,726 个时刻。火枪与剧毒共用 9169499895 |

旧版取自 `3aa3eb9` 的紧凑导出。9165034472、9166522850、9166999913 和 9169591966 分别通过旧版读取与新版导入检查。原有帧和事件逐项对照，时间变化均为 0 毫秒。旧版里标错来源的四根魔晶蛇棒也按各自的实体时间显示。原始录像重新导入后，安卓会识别新版解析器，既有观看进度继续保留。

## 回归与安卓设备

同步主分支 `9152bc7` 后，在 `e04e667` 上通过项目工作流的 37 条前端检查、7 项构建脚本测试、录像解析、离线素材、录像库及 320、360、393、412 像素宽的布局检查。前端检查包括 62 份实录切片和三位英雄的模拟用例。另用 9 局实录检查全图、天辉、夜魇，按各局抽样时刻去重后合计 14,556 个时刻，覆盖技能边界、受控单位、兵线和野怪。

Android 14 模拟器分开检查两条路径。[离线录像页](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/52482446143/job/162360147026)中，本批技能断言覆盖 9165034472、9166999913、9169499895、9169591966。[原始录像导入](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/52482446143/job/162360147579)把 9165034472、9168079939、9169499873 的端上解析结果和桌面导出的 SHA-256 摘要逐一比对，再重启应用打开已保存的 9165034472。Android 14 以下未测试。

### 合并前复测

主分支随后合入了恐怖利刃等英雄以及潮汐猎人。同步至 `96d1b1a` 后，候选版 `42f0027` 再次通过 37 条前端检查、解析与素材校验、安卓录像库、新旧录像对照、安装包构建及签名校验。正式页重新截取了上表 57 张图，并复测全部视角、缩放、变速、回退和筛选场景。9 局三方视野抽查合计 14,563 个时刻。与前一节的 `e04e667` 相比，9165034472 从 1,399 个时刻变为 1,407 个，9169129975 从 1,678 个变为 1,677 个，其余 7 局相同。

- 9169129975 同时核对狼人和海民。49 次常规召唤产生 98 只狼，15 次变身完成。37:51.567 狼人被海民踢飞，37:52.567 落地。
- 另取同批 42 局内的两局交叉检查。9169469888 核对火枪 25 次锁定、拉比克 21 次窃取和恐怖利刃换血。9170099896 的火枪有 4 次锁定、3 次施放暗杀，敌方视角隐藏准星，同局核对潮汐猎人的 690 个技能边界。
- Android 14 模拟器的[离线回放](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/52491412951/job/162390585470)与[原始录像导入](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/52491412951/job/162390586250)使用 `42f0027`。仓库已有版本 v0.7.16 保持原样。

## 播放性能

Linux 上用 Chromium 154.0.8037.57 打开正式页，视口 393 × 852，像素密度 2 倍。每轮在新页面跳转 80 次，按每秒 30 步固定检查 180 次，再实际播放 6 秒。下表按实际播放时地图更新次数除以 6 计算每秒更新次数。单次耗时包括页面布局，内存取各轮结束时 JavaScript 堆占用的最大值。

| 实录与起点 | 镜头 | 每轮 6 秒更新次数 | 每秒更新次数（多轮取中位数） | 单次耗时中位数 / 第 95 百分位 | 结束时内存 |
| --- | --- | --- | ---: | ---: | ---: |
| 9169239061，82 分 56 秒长局的 41:16 | 默认 | 118 | 19.7 | 17.9 / 80.6 毫秒 | 135.8 MiB |
| 9169591966，33:57 魔晶瘴气 | 8 倍，中心 (22700, 19800) | 115 | 19.2 | 15.3 / 56.8 毫秒 | 63.9 MiB |
| 9169499895，46:18 米波连续传播 | 8 倍，中心 (19200, 21900) | 82、105、73 | 13.7 | 28.3 / 116.7 毫秒 | 91.9 MiB |

长局使用额外一份紧凑导出做播放压力测试。后两局分别有最多 13、16 根蛇棒同时存活。多轮传播的首次单独测量仅更新 45 次，随后固定同一份 28,517,024 字节导出、镜头与素材，交替测主分支和本批各三轮。主分支三轮为 69、66、84 次，单次耗时中位数 29.7 毫秒，第 95 百分位 150.1 毫秒，结束时内存最大 99.8 MiB。两版在 8 倍密集团战中均有偶发停顿。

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
bash android/test/run-library.sh "$current"/*.json
bash android/test/run-library.sh "$old"/*.json
for id in 9165034472 9166522850 9166999913 9169591966; do
  node scripts/test-map-upgrade.cjs "$old/$id.json" "$current/$id.json"
done
```

复测多轮传播时，`baseline` 指向 `9152bc7` 的检出目录，两边准备相同的 `web/assets`。

```bash
node scripts/benchmark-battle.cjs "$baseline/web" "$current/9169499895.json" web "$current/9169499895.json" 3 2778 19200 21900
```
