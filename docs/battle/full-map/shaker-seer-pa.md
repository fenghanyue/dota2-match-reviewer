# 全场战斗回放 · 撼地者、黑暗贤者和幻影刺客

[任务 #31](https://github.com/fenghanyue/dota2-match-reviewer/issues/31) · [回放说明](../../BATTLE_REPLAY.md) · [字段与视野](../FORMAT.md#撼地者黑暗贤者和幻影刺客) · [复测方法](#复测方法)

用新版解析器重新解析原始录像，在录像库打开比赛，地图事件保留「默认推荐」。下图取自正式的 `web/replay.html`。点击图片可放大，图下标明比赛号与实际截图时刻。旧导出继续使用已有字段，重新解析可以补齐墙体、位移、状态序号和幻象轨迹。

## 撼地者

**沟壑沿墙亮起时，寿命保持不变。** 9165149911 在 18:24.067 砸晕幻刺。粒子两端在地图上相距约 1,455 单位，第 2 号控制点给出 7.5 秒寿命。18:28.267 图腾触发余震，录像同帧给出 0.65 秒和 1.3 秒两条控制、移除和死亡事件，头像随死亡清理。沟壑持续到 18:31.567。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/fissure-form.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fissure-form.jpg" alt="9165149911 18:24.180 初次眩晕"></a>
  <a href="../../images/issue31/shaker-seer-pa/fissure-shock.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fissure-shock.jpg" alt="9165149911 18:28.380 沿墙与脚下余震"></a>
  <a href="../../images/issue31/shaker-seer-pa/fissure-end.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fissure-end.jpg" alt="9165149911 18:31.570 岩脊消失"></a>
</p>

9165149911 18:24.180 初次眩晕 · 9165149911 18:28.380 沿墙与脚下余震 · 9165149911 18:31.570 岩脊消失


**点地起跳，自施原地生效。** 9166522960 在 24:42.433 起跳，24:43.500 落地触发余震并获得强化。25:02.433 持杖自施，25:03.167 强化移除。53 次持杖点地有 52 段实际移动，另一次运动控制结束时位置相同，保留原位。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/totem-leap.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/totem-leap.jpg" alt="9166522960 24:42.970 跳跃中"></a>
  <a href="../../images/issue31/shaker-seer-pa/totem-land.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/totem-land.jpg" alt="9166522960 24:43.590 落地并强化"></a>
  <a href="../../images/issue31/shaker-seer-pa/totem-self.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/totem-self.jpg" alt="9166522960 25:02.530 持杖自施"></a>
</p>

9166522960 24:42.970 跳跃中 · 9166522960 24:43.590 落地并强化 · 9166522960 25:02.530 持杖自施

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/totem-spent.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/totem-spent.jpg" alt="9166522960 25:03.170 强化结束"></a>
  <a href="../../images/issue31/shaker-seer-pa/totem-interrupted.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/totem-interrupted.jpg" alt="9166522960 36:33.840 原位结束"></a>
</p>

9166522960 25:03.170 强化结束 · 9166522960 36:33.840 原位结束


**回音击命中 4 人，余震只晕住齐天大圣。** 9165769863 在 30:18.567 跳刀，30:18.667 回音击伤到莱恩、噬魂鬼、兽和齐天大圣。橙色冲击波半径 700，浅黄虚线余震半径 350。兽和噬魂鬼随后重复受伤，人数保持 4。按本次施法、敌方真英雄位和已发生的正伤害去重。强击图腾沿用独立击飞弹道。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/echo-blink.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/echo-blink.jpg" alt="9165769863 30:18.600 跳刀后"></a>
  <a href="../../images/issue31/shaker-seer-pa/echo-hits.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/echo-hits.jpg" alt="9165769863 30:18.850 四人受伤一人眩晕"></a>
  <a href="../../images/issue31/shaker-seer-pa/echo-late.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/echo-late.jpg" alt="9165769863 30:18.940 后续回音"></a>
</p>

9165769863 30:18.600 跳刀后 · 9165769863 30:18.850 四人受伤一人眩晕 · 9165769863 30:18.940 后续回音


以上三局的 146 次沟壑均有端点，24 次回音击共保留 330 条回音弹道。逐个状态序号记录眩晕，头像显示当前剩余时间最长的一条。岩脊厚度按约 112 单位的岩块间距示意，按缩放限制在 4 到 18 像素。精确阻挡宽度仍需碰撞体半径或边界样本，粒子给出的 225 是视野半径。

## 黑暗贤者

**离子外壳跟着携带者。** 9166522313 在 00:27.100 套住夜魇近战兵，实体句柄为 3834664。00:37 同一路有两名不同携带者。00:47.300 自套，01:22.433 给赏金猎人套壳。地图按单位句柄标紫边，常驻烫伤圈和每跳伤害提示省略。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/shell-creep.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/shell-creep.jpg" alt="9166522313 00:27.200 近战兵携带"></a>
  <a href="../../images/issue31/shaker-seer-pa/shell-two.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/shell-two.jpg" alt="9166522313 00:37.000 同路双壳"></a>
  <a href="../../images/issue31/shaker-seer-pa/shell-self.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/shell-self.jpg" alt="9166522313 00:47.450 自套"></a>
</p>

9166522313 00:27.200 近战兵携带 · 9166522313 00:37.000 同路双壳 · 9166522313 00:47.450 自套

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/shell-ally.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/shell-ally.jpg" alt="9166522313 01:22.500 赏金猎人携带"></a>
  <a href="../../images/issue31/shaker-seer-pa/surge-hit.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/surge-hit.jpg" alt="9166522313 24:35.330 帕吉踩到路径"></a>
  <a href="../../images/issue31/shaker-seer-pa/surge-residue.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/surge-residue.jpg" alt="9166522313 24:35.900 风暴之灵加速结束"></a>
</p>

9166522313 01:22.500 赏金猎人携带 · 9166522313 24:35.330 帕吉踩到路径 · 9166522313 24:35.900 风暴之灵加速结束


**路径逐段消退。** 同局 24:29.867 风暴之灵获得奔腾，24:35.300 帕吉踩中，24:35.867 风暴之灵加速结束。此时路径仍可见，粒子半径 210，每段持续 7 秒。9169999913 在 45:41.900 同时给影魔、炼金术士和黑暗贤者套上奔腾，三人各自计时。

**四人先被拉动，再碰墙。** 9167699873 在 32:00.800 拉动虚无之灵、天涯墨客、电炎绝手和沉默术士。真空半径 610，包含本局的 60 范围加成。32:01.134 施放复制之墙，32:01.167 出现墙伤害，32:01.200 才检测到四个复制体，32:01.400 真空结算。分别在 32:03.600、32:04.267 和 32:06.867 清理四个实体。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/surge-three.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/surge-three.jpg" alt="9169999913 45:42.000 三人奔腾"></a>
  <a href="../../images/issue31/shaker-seer-pa/vacuum-pull.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/vacuum-pull.jpg" alt="9167699873 32:00.920 分别牵引"></a>
  <a href="../../images/issue31/shaker-seer-pa/wall-contact.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/wall-contact.jpg" alt="9167699873 32:01.280 四个复制体"></a>
</p>

9169999913 45:42.000 三人奔腾 · 9167699873 32:00.920 分别牵引 · 9167699873 32:01.280 四个复制体

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/wall-copies.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/wall-copies.jpg" alt="9167699873 32:02.600 各自移动"></a>
  <a href="../../images/issue31/shaker-seer-pa/wall-death.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/wall-death.jpg" alt="9167699873 32:03.610 首个消失"></a>
  <a href="../../images/issue31/shaker-seer-pa/wall-clear.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/wall-clear.jpg" alt="9167699873 32:06.880 本批清空"></a>
</p>

9167699873 32:02.600 各自移动 · 9167699873 32:03.610 首个消失 · 9167699873 32:06.880 本批清空


**普通一拳分开追踪击退、眩晕和幻象。** 9166909862 在 37:29.400 打中幻影长矛手。37:29.667 出现复制体，37:29.967 击退结束，37:30.100 眩晕结束，37:35.667 复制体消失。41:24.760 另一拳击中的是幻象，控制留在挨打的实体上。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/punch-copy.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/punch-copy.jpg" alt="9166909862 37:29.720 击退和复制体"></a>
  <a href="../../images/issue31/shaker-seer-pa/punch-stun.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/punch-stun.jpg" alt="9166909862 37:30.030 击退结束仍眩晕"></a>
  <a href="../../images/issue31/shaker-seer-pa/punch-illusion.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/punch-illusion.jpg" alt="9166909862 41:24.760 击中幻象"></a>
</p>

9166909862 37:29.720 击退和复制体 · 9166909862 37:30.030 击退结束仍眩晕 · 9166909862 41:24.760 击中幻象


以上四局从录像逐项核对了 88 个墙复制体、8 个拳击复制体、90 段真空牵引和 4,427 个奔腾路径粒子。用墙的逻辑实体、技能句柄、复制粒子指向的双方实体、控制者和剩余寿命配对。奔腾每个粒子单独绘制，包含加速移除同帧的最后一段。按当帧及上一帧位置在 100 单位内寻找携带者。多人极近时，具体归属还需粒子直接绑定携带者的字段。

## 幻影刺客

**头像随隐匿切换。** 9166249949 在 09:06.867 开始隐匿，09:07.733 移除隐匿，09:07.800 主动状态结束。下图比较夜魇己方和天辉敌方在隐匿末帧及显形首帧看到的头像。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/blur-own.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/blur-own.jpg" alt="9166249949 09:07.732 己方半透明"></a>
  <a href="../../images/issue31/shaker-seer-pa/blur-hidden.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/blur-hidden.jpg" alt="9166249949 09:07.732 敌方隐匿末帧"></a>
  <a href="../../images/issue31/shaker-seer-pa/blur-exposed.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/blur-exposed.jpg" alt="9166249949 09:07.733 敌方显形首帧"></a>
</p>

9166249949 09:07.732 己方半透明 · 9166249949 09:07.732 敌方隐匿末帧 · 9166249949 09:07.733 敌方显形首帧


**短匕按弹道播放，按受击实体反馈。** 同局 49:12.600 向虚空假面施放，施法索引 2812、技能句柄 11273720 直接对应 3 把。另一个句柄 15681622 同帧从幻刺发出 3 把，轨迹重叠，独立保留。49:12.800 虚空假面和裂魂人受伤，裂魂人两条伤害合成一个反馈。49:12.967 剃刀受伤。裂魂人发出的后续弹道按其本人归属。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/dagger-air.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/dagger-air.jpg" alt="9166249949 49:12.733 三个飞行方向"></a>
  <a href="../../images/issue31/shaker-seer-pa/dagger-two.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/dagger-two.jpg" alt="9166249949 49:12.800 两人受击"></a>
  <a href="../../images/issue31/shaker-seer-pa/dagger-three.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/dagger-three.jpg" alt="9166249949 49:12.967 第三人受击"></a>
</p>

9166249949 49:12.733 三个飞行方向 · 9166249949 49:12.800 两人受击 · 9166249949 49:12.967 第三人受击


**瞬移箭头指向实际落点。** 9169199960 在 15:05.733 跳敌方水晶室女，落在 (15089, 15374)，15:08.233 跳友方末日使者，落在 (15471, 15917)。箭头分别保留 0.6 秒。9165149911 在 02:16.000 跳天辉近战兵，05:21.767 隐匿中跳野怪，34:41.633 影魔跳刀躲避短匕。

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/strike-enemy.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/strike-enemy.jpg" alt="9169199960 15:05.800 红色跳敌"></a>
  <a href="../../images/issue31/shaker-seer-pa/strike-ally.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/strike-ally.jpg" alt="9169199960 15:08.300 绿色跳友"></a>
  <a href="../../images/issue31/shaker-seer-pa/strike-creep.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/strike-creep.jpg" alt="9165149911 02:16.050 跳兵"></a>
</p>

9169199960 15:05.800 红色跳敌 · 9169199960 15:08.300 绿色跳友 · 9165149911 02:16.050 跳兵

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/strike-neutral.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/strike-neutral.jpg" alt="9165149911 05:21.800 中立落点"></a>
  <a href="../../images/issue31/shaker-seer-pa/strike-hidden.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/strike-hidden.jpg" alt="9165149911 05:21.800 敌方视角"></a>
  <a href="../../images/issue31/shaker-seer-pa/dagger-dodge.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/dagger-dodge.jpg" alt="9165149911 34:41.633 跳刀躲避"></a>
</p>

9165149911 05:21.800 中立落点 · 9165149911 05:21.800 敌方视角 · 9165149911 34:41.633 跳刀躲避


**刀阵只向外推进一次。** 9169949906 在 52:16.367 从 (16570, 12613) 施放，粒子核对半径 550，按每秒 1,000 单位推进。破坏倒计时按各人状态的原定时长显示，遇到移除或死亡立即消失。

| 目标 | 破坏开始 | 原定时长 | 实际结束 |
| --- | --- | --- | --- |
| 邪影芳灵 | 52:16.400 | 4.4 秒 | 52:17.100 死亡 |
| 钢背兽 | 52:16.600 | 4 秒 | 52:20.600 移除 |
| 小小 | 52:16.867 | 约 2.948 秒 | 52:18.900 死亡 |

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/fan-first.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fan-first.jpg" alt="9169949906 52:16.400 一人破坏"></a>
  <a href="../../images/issue31/shaker-seer-pa/fan-second.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fan-second.jpg" alt="9169949906 52:16.600 两人破坏"></a>
  <a href="../../images/issue31/shaker-seer-pa/fan-three.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fan-three.jpg" alt="9169949906 52:16.867 三人各自计时"></a>
</p>

9169949906 52:16.400 一人破坏 · 9169949906 52:16.600 两人破坏 · 9169949906 52:16.867 三人各自计时

<p align="center">
  <a href="../../images/issue31/shaker-seer-pa/fan-willow.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fan-willow.jpg" alt="9169949906 52:17.100 邪影芳灵结束"></a>
  <a href="../../images/issue31/shaker-seer-pa/fan-tiny.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fan-tiny.jpg" alt="9169949906 52:18.900 小小结束"></a>
  <a href="../../images/issue31/shaker-seer-pa/fan-end.jpg"><img width="32%" src="../../images/issue31/shaker-seer-pa/fan-end.jpg" alt="9169949906 52:20.600 钢背兽结束"></a>
</p>

9169949906 52:17.100 邪影芳灵结束 · 9169949906 52:18.900 小小结束 · 9169949906 52:20.600 钢背兽结束


以上四局有 129 段隐匿，524 条短匕弹道中 8 条被躲避。414 次突袭记录里有 409 次可还原位移。余下 5 次只有施法或起止重合，保留施法提示。恩赐解脱、飘忽不定、击杀冷却和黑贤先天沿用原有信息。

## 视野和覆盖范围

- 施法、命中及控制分开核对。队伍视角用已知位置表示真空和拳击的当前进度。复制体身份、路径段和沟壑只向全图与施法方展示，敌方看不到由这些标记推回的隐蔽路径。兵线、野怪位置沿用全局显示。隐匿对头像和技能生效，关闭技能图层仍保护位置。
- 实录按各英雄指定的 3、4、4 局分别统计，9165149911 用于两位英雄，总计 10 局。正式录像页截图 68 张，页面为 393 × 852，像素密度为 2。13 组交互检查覆盖三视角、2／4／6／8 倍缩放、推荐／全关／单项／全选、暂停、回拖和 0.25／1／2 倍速重播。
- 模拟用例补充同来源眩晕重叠、多墙并存与重复穿墙、跨瞬移路径、弹道丢失和隐匿时关闭图层。待补同一英雄跨多墙重生、奔腾手动切换与主动驱散、确切归属于一把短匕的单独抵挡实录。抵挡只沿用已确认的物品触发，几何抵达只结束飞行。
- Android 14 运行库检查导入、重启、续播、版本降级保护和损坏数据。Android 14 以下未测试。

## 复测方法

用 Java 21、Node.js、Playwright、Chromium 和离线资源。原始文件按[样本清单](../../../scripts/fixtures/battle/samples.csv)校验。脚本按比赛号读取导出，截图写入指定目录，清单含时刻、镜头中心、视角和页面标记。

```sh
python3 scripts/export-battle-samples.py "$DEMS" "$EXPORTS" \
  --id 9165149911 --id 9166522960 --id 9165769863 --id 9166522313 \
  --id 9169999913 --id 9167699873 --id 9166909862 --id 9166249949 \
  --id 9169199960 --id 9169949906
node scripts/test-battle-fixtures.cjs
for hero in earthshaker dark-seer phantom-assassin; do
  node "scripts/test-battle-$hero.cjs" "$EXPORTS"
  CHROME_BIN=/usr/bin/chromium node scripts/capture-battle-31.cjs "$EXPORTS" "$SHOTS" "${hero//-/_}"
done
node scripts/test-battle.cjs "$EXPORTS"/*.json
ANDROID_TEST_RUNTIME_JAR="$ANDROID14_JAR" bash android/test/run-library.sh "$EXPORTS"/*.json
```
