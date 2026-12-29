# 力丸 · 烟幕、闪烁突袭、绝杀秘技与刀光谍影

[全场战斗回放 #31](https://github.com/fenghanyue/dota2-match-reviewer/issues/31) 的正式录像页默认推荐这四项。烟幕圈和攻击圈在「范围」，闪烁标记在「弹道」，沉默、引导和隐身在「受控」。开关只影响地图提示，英雄详情保留背刺、经验和魔晶效果。

## 7.42 实录

按[固定录像清单](../../../scripts/fixtures/battle/samples.csv)与[增补清单](../../../scripts/fixtures/battle/units.csv)核对压缩包的 SHA-256。取力丸本人出场的 13 局，按英雄栏位和技能名数施放，按完整实体句柄核对目标。逐局检查脚本中列出全部比赛号。

- 357 次烟幕对应 357 个固定圈。倒计时取技能实际持续时间，个人沉默取 662 对添加和移除记录，免疫时暂停显示。9165249190 的斧王在 14:15.800 至 14:17.167 沉默，暗影萨满在 14:18.767 至 14:20.000 沉默。
- 722 次闪烁的原始目标栏位为敌方 469、己方 37、其余 216。后者包含普通兵 132、攻城兵 11、野怪 55、魔方 4、肉山 2、幻象 3、米波分身 5、兽王野猪 2、天穹守望者分身 1、熔炉精灵 1。肉山与魔方各有一次缺少有效位移。确认的 720 次分别为敌方英雄 469、队友 37、兵线 143、中立及首领 59、幻象 3、其他 9。起点和落点取闪烁粒子及力丸实体，标记最多保留 420 毫秒，下一跳或绝杀开始就收起。
- 603 次绝杀秘技。旧版 600 条引导、445 个范围。重读原始录像后，601 条引导都有独立范围，合计 602 个范围。9166522945 的 13:35.300 同包取消，9167699894 的 28:38.500 短圈在 28:38.600 消失，引导同包归零。9168466880 的 39:08.433 持续到录像末帧 39:09.200。截断标志会保留。
- 绝杀期间隐藏力丸，攻击圈取实测半径。9167099869 的天涯墨客在 17:34.100、17:34.733、17:35.367 分别短亮，背刺并入同一刀。17:35.433 烟幕出现，17:35.467 引导和攻击圈消失，烟幕留在原地。
- 刀光谍影按来源匹配 2,034 次隐身添加和 2,032 次移除。848 次同帧先移除再添加保持连续。敌方视角按各时刻的视野决定头像、标记与移动轨迹。

## 正式录像页，推荐模式，8 倍

| 比赛 | 前 | 后 |
| --- | --- | --- |
| 9165249190 | [01:46.960 跳敌人](../../images/issue31/riki/blink-enemy.jpg) | [03:15.300 跳远程兵](../../images/issue31/riki/blink-lane.jpg) · [05:46.300 跳队友](../../images/issue31/riki/blink-ally.jpg) |
| 9165249190 | [07:34.767 同帧刷新](../../images/issue31/riki/fade-refresh.jpg) | [07:40.367 破隐](../../images/issue31/riki/fade-break.jpg) · [07:51.400 再隐身](../../images/issue31/riki/fade-again.jpg) |
| 9165249190 夜魇 | [09:35.100 真视下隐身](../../images/issue31/riki/sentry-invisible.jpg) | [09:35.300 破隐](../../images/issue31/riki/sentry-break.jpg) |
| 9165249190 | [14:15.810 斧王](../../images/issue31/riki/smoke-axe.jpg) | [14:18.800 暗影萨满](../../images/issue31/riki/smoke-shaman.jpg) · [20:54.100 魔晶](../../images/issue31/riki/smoke-shard.jpg) |
| 9167099869 | [17:34.100 第一刀](../../images/issue31/riki/tricks-first.jpg) · [17:35.433 丢烟](../../images/issue31/riki/tricks-smoke.jpg) | [17:35.467 提前结束](../../images/issue31/riki/tricks-cancel.jpg) |
| 9165841397 | [20:54.100 闪烁](../../images/issue31/riki/before-tricks.jpg) · [20:55.400 补回范围](../../images/issue31/riki/recovered-area.jpg) | [20:56.500 本体恢复](../../images/issue31/riki/after-tricks.jpg) |
| 9169097400 | [50:34.200 寄宿天怒法师](../../images/issue31/riki/tricks-host.jpg) | [50:34.834 结束](../../images/issue31/riki/tricks-exit.jpg) |

## 补充实录与复测

两局神杖录像单列。9169097400 有一次英雄与四次兵线寄宿。9166019027 在 57:21.534 至 57:24.534 寄宿军团指挥官。德尊血式使攻击范围从 425 扩至 510，带天赋烟幕实测 540。将中立物品、技能等级和天赋与粒子半径交叉核对。

| Valve 原始录像 | 地图 | 压缩包 SHA-256 |
| --- | --- | --- |
| [9169097400](http://replay189.valve.net/570/9169097400_400912808.dem.bz2) | dota_v7056 | `1c4ed871769847db3c23f30237a5e44f88e23fef929393857ec4892beea8296c` |
| [9166019027](http://replay153.valve.net/570/9166019027_1303338546.dem.bz2) | dota_v7053 | `5ef1e64565877dee1ccd0a73286ffecec15eb9c89e5d163244c0b6d9a99d6c64` |

将比赛导出为以比赛号命名的 JSON。第一条命令单跑构造回归，覆盖连续跳跃、中途进入、寄宿目标进入迷雾、其他隐身来源、开关和旧数据。第二条按比赛分组检查三视角与效果起止。

```sh
node scripts/test-battle-riki.cjs
node scripts/test-battle-riki.cjs "$EXPORTS" "$BONUS"
node scripts/capture-battle-riki.cjs "$EXPORTS" "$SHOTS/riki"
node scripts/capture-battle-riki.cjs "$BONUS" "$SHOTS/riki" --host
```
