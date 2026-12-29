# 恐怖利刃、昆卡和拉比克的全场战斗回放

[地图说明](README.md) · [数据格式](../FORMAT.md) · [任务 #31](https://github.com/fenghanyue/dota2-match-reviewer/issues/31)

## 在正式录像页复看

打开 7.42 原始录像的新导出，保持「地图事件」的默认推荐，切全图，按下表拖动。每位英雄的实录页都列出了比赛编号、时间、原图和逐项规则。

| 实录 | 在地图上看什么 |
| --- | --- |
| [恐怖利刃 BAAA](terrorblade.md) | 9169469888 的 [25:47.120](../../images/issue31/terrorblade/06-before.jpg) 和 [25:47.380](../../images/issue31/terrorblade/07-sunder.jpg) 对照换血前后。再看 [25:53.560](../../images/issue31/terrorblade/08-reflection.jpg) 的一个落点、三枚倒影计时和 [29:10.420](../../images/issue31/terrorblade/11-wave-image.jpg) 的怵潮与新分身。 |
| [昆卡 AABAB](kunkka.md) | 9166249957 的 [20:18.930](../../images/issue31/kunkka/08-hulls.jpg) 两船同航。[26:25.800 天辉](../../images/issue31/kunkka/11-warning.jpg) 和 [同刻夜魇](../../images/issue31/kunkka/12-enemy.jpg) 对照己方洪流预警。[58:03.280](../../images/issue31/kunkka/17-fleets.jpg) 区分两位施法者的航线。 |
| [拉比克 AAAA](rubick.md) | 9165658871 的 [27:35.400](../../images/issue31/rubick/09-golem-two.jpg) 追踪能流经过的两只野怪。9166599927 的 [09:41.840](../../images/issue31/rubick/14-acquired.jpg) 看获得裂地尖刺的提示，[09:42.600](../../images/issue31/rubick/15-held.jpg) 提示已消失，技能栏仍有该技能，[09:43.500](../../images/issue31/rubick/16-target.jpg) 看实际施放。 |

## 拉比克施放偷来的技能

地图按一次施放的编号查施法者、单位句柄、技能实体和偷取标记。范围、弹道、位移、引导和连线继续跟随这一条记录。技能换槽后，已发出的船照常航行。两名施法者同时放船时，青色和黄绿色各有自己的起止和撞击。筛选页的单项开关沿用技能内部名，同时更新两个英雄栏的同名开关。推荐模式会显示已经实际施放且当前视角可见的偷来技能。

- 在 9166599927 的 09:43.300 和 10:52.667，对应点人和点地的两次裂地尖刺各有一段直线弹道。23:10.167 的肉钩分别核对去程和回程。
- 在 9167699957 的 17:29.867，擎天一击沿实录方向画出，采用粒子记录的半径。22:11.200 乾坤之跃开始引导，比施放日志早 33 毫秒。按引导记录中的技能实体和帧号对齐。
- 在 9166249957 的 58:01.767，拉比克施放神杖幽灵船。两次撞击的实测半径分别是 606 和 612，直接使用实测值。炮弹仍可在原始记录中核查。

## 实录和统计口径

按仓库 [录像清单](../../../scripts/fixtures/battle/samples.csv) 和 [补充清单](../../../scripts/fixtures/battle/units.csv) 中的 147 局，结合 OpenDota 阵容筛选，逐个用清单里的 SHA-256 校验压缩录像。[入选的比赛](../../../scripts/fixtures/battle/tb-kunkka-rubick.csv)有恐怖利刃 4 局、昆卡 9 局、拉比克 32 局。9169469888、9166249957、9167699957 各有两位入选，去重得到 42 局。仓库基准局 9165034472 另算。

本人技能按施法者和该英雄的技能内部名统计，剔除幻象来源和偷取标记。拉比克的窃取施放、确认获得、偷来的技能实际施放分开统计。子技能和开关都是施放集合中的子集。原始飞行段按施放编号逐条计数，含回程和被地图过滤的炮弹。

复用统计取全图、默认推荐。在每次施放及其后 100 毫秒、关联记录起点和区间中点查询正式地图模型。由同一施放编号命中的范围、弹道、位移、引导、连线或按实体句柄和区间确认的墓碑归为「有地图过程」，其余按是否读到施放提示拆成「仅施放」和「缺关联画面」。独立状态、普攻、单位和击中日志保留自己的显示规则。这个口径只给能关联到施放编号的过程计数。

## 复测方法

从仓库根目录运行。将新解析的 42 份紧凑导出放到 `$current`，旧导出放到 `$old`，文件名用比赛编号加 `.json`。正式页截图脚本使用 Playwright 和 Chromium。三份英雄文档分别列出了模拟边界和待补实录。Android 14 以下未测试。

```bash
node scripts/test-battle-fixtures.cjs
node scripts/test-battle-terrorblade.cjs "$current"
node scripts/test-battle-kunkka.cjs "$current" "$old"
node scripts/test-battle-rubick.cjs "$current" "$old"
node scripts/test-battle-stolen-casts.cjs "$current"
node scripts/test-battle-rubick-page.cjs "$current"
node scripts/test-battle.cjs "$current"/*.json
node scripts/test-battle.cjs "$old"/*.json
node scripts/audit-stolen-casts.cjs "$current" docs/battle/full-map
bash android/test/run-library.sh "$current"/*.json
for hero in terrorblade kunkka rubick; do
  node "scripts/capture-battle-$hero.cjs" "$current" "docs/images/issue31/$hero"
done
```
