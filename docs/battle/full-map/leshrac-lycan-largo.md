# 拉席克、狼人和朗戈的实录对照

[全场战斗回放](../../BATTLE_REPLAY.md) · [回放格式](../FORMAT.md) · [任务 #31](https://github.com/fenghanyue/dota2-match-reviewer/issues/31)

重新导入原始录像，在「录像」页打开地图，保留默认推荐。下方每个场景都有同局、同一毫秒、同一视角的[改前和改后截图](#截图索引)。旧导出继续按已有记录播放，重新解析后才有每只狼的血量、实测爆发和粒子端点等信息。

| 英雄及选择 | 从哪里开始看 | 逐条核对 |
| --- | --- | --- |
| [拉席克 AAABA](leshrac.md) | 9169526277 第 41 分钟，三轮落点逐次变大。切夜魇可看后两轮预警。 | 56 次成功施放撕裂大地，含 2 次魔晶，各追加 2 轮，共 60 次爆发。636 条闪电粒子中确认 633 段。 |
| [狼人 AAAB](lycan.md) | 9167647966 的 35:49 至 36:24，巨魔和狼人先后变身、各自恢复。 | 普通 175 × 2 加魔晶 206 × 3，共 968 段生命。298 次嗥叫有 7 次遇到临时夜晚。 |
| [朗戈 AABA](largo.md) | 9169723650 的 30:45 至 30:47，连续两拍红绿，接一拍红蓝。 | 457 次蓝、542 次绿、81 次红，合计 1,080 条施放。粒子确认 1,065 首，1,015 次单曲加 25 次双曲，共 1,040 组波纹。 |

## 样本和边界

从项目 7.42 的 147 局中按阵容筛选。拉席克 3 局、狼人 7 局、朗戈 3 局，9167599490 同时包含拉席克和狼人，去重为 12 局。原始压缩包按[样本校验脚本](../../../scripts/export-battle-samples.py)核对。施放按施法者槽位和技能名归组，开关分开计算。状态按生效区间，召唤物按完整句柄和创建时间，波纹按施法者和毫秒去重。

另外从 [9165935939](largo.md#额外实录--急速神符) 取得神符从 18:02.800 开始移动到 18:03.133 拾取的全过程。该局单列，双方可见位均未置位，牵引过程仅全图可见。原始压缩包 SHA-256 为 `252ec910b665b654702231c52c4fc9875d62c087b58577c580165b9eefa13a98`。

- **实录**覆盖破坏、免疫、同包解控、死亡定点、魔法耗尽、非英雄闪电、反隐与标记移除、夜魔和月蚀、重新召狼、双变身、拉动神符、空踩、空拍和双曲。各局施放、状态和实体数量见上表的英雄链接。
- **模拟回归**补充买活后敕令定点、同地点多次施放、变身准备失败、类英雄受益、多个蛙力千钧重叠、高等级天赋变为半秒一次、目标进雾和旧导出。类英雄被咬、准备失败与加快踩踏的天赋仍待专项实录。
- **证据取舍**有 3 个闪电粒子的连续端点或触发来源存在歧义，保留命中。朗戈有 1 次施法日志与操作目标冲突，保留通用记录。15 次乐曲施放缺少成功演奏粒子，地图跳过这些波纹。

## 检查和复测

正式 `web/replay.html?source=import&matchId=…` 页面使用 393 × 852 窗口、2 倍像素密度。77 个时刻逐一检查全图、天辉、夜魇和 2、4、8 倍地图，共 693 组。每个时刻用 0.25、1、2 倍速播放、暂停并回拖，比较直接进入与再次播放的结果，共 231 组。另对 15 个生效中的技能实际点击推荐、清空、单项、关闭、全选与恢复推荐，比较时间轴往返、两队视角与全局兵线和野怪。

本地使用 Android 14 运行库检验原生导入、旧版兼容、非法数据拦截及跨局隔离。设备检查使用仓库的 Android 14 模拟器工作流，含原始录像导入和离线 WebView。**Android 14 以下未测试。**

将按比赛编号命名的紧凑导出放入 `EXPORTS`。三位英雄各自的脚本列出所需比赛编号，朗戈额外读取神符局。以下命令从仓库根目录运行。

```sh
node scripts/test-battle-fixtures.cjs
for hero in leshrac lycan largo; do
  node "scripts/test-battle-$hero.cjs" "$EXPORTS"
  node "scripts/capture-battle-$hero.cjs" "$EXPORTS" "$OUT/$hero"
done
node scripts/test-battle.cjs "$EXPORTS"/*.json
```

## 8 倍地图的播放开销

在同一台四核云主机、Chromium 154、393 × 852、像素密度 2 下，对照 `b6e8703` 和合并候选 `40d4942`。两版分别做三轮冷启动，交替先后顺序。每轮跨全局拖动 80 次，在选定片段等间隔定位 180 次，随后真实播放 6 秒。速度为三轮的中位数，拖动列取三轮共 240 次的第 95 百分位，堆大小取三轮播放结束时的最大值。浏览器帧回调和地图实际更新分开计数。

下表为其他本地回归结束后单独复测的结果。播放栏记录实际时间轴更新与布局操作的第 95 百分位耗时。

| 比赛与取景 | 版本 | 地图更新/秒 | 帧回调/秒 | 拖动 P95（毫秒） | 播放 P95（毫秒） | JavaScript 堆（MiB） |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 9166799960，56:09.967 长局，19:31 起三狼退场 | 改前 | 29.13 | 55.76 | 45.3 | 26.9 | 107.7 |
| 同上 | 改后 | 28.81 | 53.96 | 33.9 | 32.8 | 92.9 |
| 9169723650，30:43 起连续双曲 | 改前 | 28.33 | 53.33 | 31.2 | 28.6 | 77.7 |
| 同上 | 改后 | 28.81 | 55.13 | 54.6 | 24.8 | 81.5 |

另在其他实录回归仍运行时，候选版长局三轮分别更新 166、174、99 次，速度中位数为 27.62 次/秒，双曲为 26.83 次/秒。长局中有一轮降至约 16.5 次/秒。以上为云端桌面浏览器的测量值，Android 14 单独做功能验收。

12 局紧凑导出从 293,366,552 增至 295,488,408 字节，增幅为 2,121,856 ÷ 293,366,552 ≈ 0.72%。这组对比包括同期合入的其他英雄改动。逐局核对原有战斗日志、施法者、技能、目标、句柄与时间。用[基准脚本](../../../scripts/benchmark-battle.cjs)复测时，两个目录各放对应版本的页面和导出。

```sh
node scripts/benchmark-battle.cjs "$OLD/web" "$OLD/9166799960.json" web "$EXPORTS/9166799960.json" 3 1171 22743 15819
node scripts/benchmark-battle.cjs "$OLD/web" "$OLD/9169723650.json" web "$EXPORTS/9169723650.json" 3 1843 17960 13915
```

## 截图索引

改前使用 `b6e8703` 的解析器和页面，改后使用本批页面及新导出。表中的时钟精确到毫秒，地图均为 8 倍。图像保存在 `docs/images/issue31/<英雄名>/`，改前图位于对应的 `before/` 子目录。

### 拉席克

| 比赛编号 | 时钟 | 视角 | 场景 | 对照 |
| --- | --- | --- | --- | --- |
| 9169526277 | 41:01.700 | 全图 | 起手 | [改前](../../images/issue31/leshrac/before/01-windup.jpg) · [改后](../../images/issue31/leshrac/01-windup.jpg) |
| 9169526277 | 41:02.100 | 全图 | 首轮预警 | [改前](../../images/issue31/leshrac/before/02-warning.jpg) · [改后](../../images/issue31/leshrac/02-warning.jpg) |
| 9169526277 | 41:02.334 | 全图 | 首轮命中巨魔 | [改前](../../images/issue31/leshrac/before/03-troll.jpg) · [改后](../../images/issue31/leshrac/03-troll.jpg) |
| 9169526277 | 41:03.567 | 全图 | 巨魔解控 | [改前](../../images/issue31/leshrac/before/04-cleared.jpg) · [改后](../../images/issue31/leshrac/04-cleared.jpg) |
| 9169526277 | 41:07.334 | 全图 | 第二轮命中潮汐 | [改前](../../images/issue31/leshrac/before/05-tide.jpg) · [改后](../../images/issue31/leshrac/05-tide.jpg) |
| 9169526277 | 41:09.000 | 夜魇 | 末轮预警 | [改前](../../images/issue31/leshrac/before/06-repeat.jpg) · [改后](../../images/issue31/leshrac/06-repeat.jpg) |
| 9169526277 | 41:12.334 | 全图 | 末轮命中玛西 | [改前](../../images/issue31/leshrac/before/07-marci.jpg) · [改后](../../images/issue31/leshrac/07-marci.jpg) |
| 9169526277 | 41:12.610 | 全图 | 爆发结束 | [改前](../../images/issue31/leshrac/before/08-finished.jpg) · [改后](../../images/issue31/leshrac/08-finished.jpg) |
| 9169526277 | 02:28.033 | 全图 | 跳到远程兵 | [改前](../../images/issue31/leshrac/before/09-creep.jpg) · [改后](../../images/issue31/leshrac/09-creep.jpg) |
| 9167599490 | 06:27.100 | 全图 | 新星开启 | [改前](../../images/issue31/leshrac/before/10-on.jpg) · [改后](../../images/issue31/leshrac/10-on.jpg) |
| 9167599490 | 06:29.100 | 全图 | 关闭 | [改前](../../images/issue31/leshrac/before/11-off.jpg) · [改后](../../images/issue31/leshrac/11-off.jpg) |
| 9167599490 | 06:30.800 | 全图 | 重新开启 | [改前](../../images/issue31/leshrac/before/12-again.jpg) · [改后](../../images/issue31/leshrac/12-again.jpg) |
| 9167599490 | 12:25.600 | 全图 | 恶魔敕令 | [改前](../../images/issue31/leshrac/before/13-edict.jpg) · [改后](../../images/issue31/leshrac/13-edict.jpg) |
| 9167599490 | 12:30.467 | 全图 | 死后定点 | [改前](../../images/issue31/leshrac/before/14-death.jpg) · [改后](../../images/issue31/leshrac/14-death.jpg) |
| 9167599490 | 12:33.333 | 全图 | 敕令结束 | [改前](../../images/issue31/leshrac/before/15-ended.jpg) · [改后](../../images/issue31/leshrac/15-ended.jpg) |
| 9167599490 | 27:33.167 | 全图 | 冥界亚龙 | [改前](../../images/issue31/leshrac/before/16-viper.jpg) · [改后](../../images/issue31/leshrac/16-viper.jpg) |
| 9167599490 | 27:33.400 | 全图 | 狼人 | [改前](../../images/issue31/leshrac/before/17-lycan.jpg) · [改后](../../images/issue31/leshrac/17-lycan.jpg) |
| 9167599490 | 27:33.667 | 全图 | 寒冬飞龙 | [改前](../../images/issue31/leshrac/before/18-wyvern.jpg) · [改后](../../images/issue31/leshrac/18-wyvern.jpg) |
| 9167599490 | 38:28.200 | 全图 | 虚无主义 | [改前](../../images/issue31/leshrac/before/19-aura.jpg) · [改后](../../images/issue31/leshrac/19-aura.jpg) |
| 9167599490 | 38:28.667 | 全图 | 天穹守望者离开 | [改前](../../images/issue31/leshrac/before/20-out.jpg) · [改后](../../images/issue31/leshrac/20-out.jpg) |
| 9167599490 | 38:28.767 | 全图 | 重新进入 | [改前](../../images/issue31/leshrac/before/21-back.jpg) · [改后](../../images/issue31/leshrac/21-back.jpg) |
| 9167599490 | 38:30.267 | 全图 | 巫妖受影响 | [改前](../../images/issue31/leshrac/before/22-lich.jpg) · [改后](../../images/issue31/leshrac/22-lich.jpg) |

### 狼人

| 比赛编号 | 时钟 | 视角 | 场景 | 对照 |
| --- | --- | --- | --- | --- |
| 9166799960 | 00:14.510 | 全图 | 召唤前 | [改前](../../images/issue31/lycan/before/01-before.jpg) · [改后](../../images/issue31/lycan/01-before.jpg) |
| 9166799960 | 00:15.600 | 全图 | 双狼 | [改前](../../images/issue31/lycan/before/02-pair.jpg) · [改后](../../images/issue31/lycan/02-pair.jpg) |
| 9166799960 | 00:47.000 | 全图 | 残血 | [改前](../../images/issue31/lycan/before/03-low.jpg) · [改后](../../images/issue31/lycan/03-low.jpg) |
| 9166799960 | 00:47.140 | 全图 | 单只存活 | [改前](../../images/issue31/lycan/before/04-alone.jpg) · [改后](../../images/issue31/lycan/04-alone.jpg) |
| 9166799960 | 00:58.040 | 全图 | 重新召唤前 | [改前](../../images/issue31/lycan/before/05-recast.jpg) · [改后](../../images/issue31/lycan/05-recast.jpg) |
| 9166799960 | 00:58.080 | 全图 | 换批 | [改前](../../images/issue31/lycan/before/06-replaced.jpg) · [改后](../../images/issue31/lycan/06-replaced.jpg) |
| 9166799960 | 04:48.050 | 全图 | 白天局部 | [改前](../../images/issue31/lycan/before/07-day.jpg) · [改后](../../images/issue31/lycan/07-day.jpg) |
| 9166799960 | 06:04.250 | 全图 | 夜晚全图 | [改前](../../images/issue31/lycan/before/08-night.jpg) · [改后](../../images/issue31/lycan/08-night.jpg) |
| 9166799960 | 19:11.200 | 全图 | 魔晶三狼 | [改前](../../images/issue31/lycan/before/09-shard.jpg) · [改后](../../images/issue31/lycan/09-shard.jpg) |
| 9166799960 | 19:33.700 | 全图 | 三狼同场 | [改前](../../images/issue31/lycan/before/10-three.jpg) · [改后](../../images/issue31/lycan/10-three.jpg) |
| 9166799960 | 19:33.750 | 全图 | 两只退场 | [改前](../../images/issue31/lycan/before/11-survivor.jpg) · [改后](../../images/issue31/lycan/11-survivor.jpg) |
| 9166799960 | 19:42.310 | 全图 | 最后一只 | [改前](../../images/issue31/lycan/before/12-last.jpg) · [改后](../../images/issue31/lycan/12-last.jpg) |
| 9166799960 | 19:42.360 | 全图 | 新一批 | [改前](../../images/issue31/lycan/before/13-next.jpg) · [改后](../../images/issue31/lycan/13-next.jpg) |
| 9166799960 | 20:38.450 | 天辉 | 微光中的工程师显形 | [改前](../../images/issue31/lycan/before/29-glimmer.jpg) · [改后](../../images/issue31/lycan/29-glimmer.jpg) |
| 9166799960 | 20:38.570 | 天辉 | 标记移除后消失 | [改前](../../images/issue31/lycan/before/30-unmarked.jpg) · [改后](../../images/issue31/lycan/30-unmarked.jpg) |
| 9167647966 | 16:29.180 | 天辉 | 隐身狼进视野前 | [改前](../../images/issue31/lycan/before/14-concealed.jpg) · [改后](../../images/issue31/lycan/14-concealed.jpg) |
| 9167647966 | 16:29.230 | 天辉 | 反隐 | [改前](../../images/issue31/lycan/before/15-observed.jpg) · [改后](../../images/issue31/lycan/15-observed.jpg) |
| 9167647966 | 16:29.290 | 天辉 | 再次隐藏 | [改前](../../images/issue31/lycan/before/16-hidden.jpg) · [改后](../../images/issue31/lycan/16-hidden.jpg) |
| 9167647966 | 23:10.200 | 全图 | 夜魔改变昼夜 | [改前](../../images/issue31/lycan/before/17-darkness.jpg) · [改后](../../images/issue31/lycan/17-darkness.jpg) |
| 9167647966 | 35:50.500 | 全图 | 队友准备 | [改前](../../images/issue31/lycan/before/18-bite.jpg) · [改后](../../images/issue31/lycan/18-bite.jpg) |
| 9167647966 | 35:51.110 | 全图 | 巨魔完成变身 | [改前](../../images/issue31/lycan/before/19-ally.jpg) · [改后](../../images/issue31/lycan/19-ally.jpg) |
| 9167647966 | 35:57.600 | 全图 | 狼人准备 | [改前](../../images/issue31/lycan/before/20-prepare.jpg) · [改后](../../images/issue31/lycan/20-prepare.jpg) |
| 9167647966 | 35:58.200 | 全图 | 双变身 | [改前](../../images/issue31/lycan/before/21-both.jpg) · [改后](../../images/issue31/lycan/21-both.jpg) |
| 9167647966 | 36:16.000 | 全图 | 巨魔即将恢复 | [改前](../../images/issue31/lycan/before/22-expiring.jpg) · [改后](../../images/issue31/lycan/22-expiring.jpg) |
| 9167647966 | 36:16.140 | 全图 | 狼人仍有效 | [改前](../../images/issue31/lycan/before/23-self.jpg) · [改后](../../images/issue31/lycan/23-self.jpg) |
| 9167647966 | 36:23.200 | 全图 | 两人恢复 | [改前](../../images/issue31/lycan/before/24-over.jpg) · [改后](../../images/issue31/lycan/24-over.jpg) |
| 9167647966 | 37:01.200 | 全图 | 再咬巨魔 | [改前](../../images/issue31/lycan/before/25-repeat.jpg) · [改后](../../images/issue31/lycan/25-repeat.jpg) |
| 9167647966 | 37:01.850 | 全图 | 时长延至 32 秒 | [改前](../../images/issue31/lycan/before/26-extended.jpg) · [改后](../../images/issue31/lycan/26-extended.jpg) |
| 9167599490 | 17:58.400 | 夜魇 | 编织者显形 | [改前](../../images/issue31/lycan/before/27-marked.jpg) · [改后](../../images/issue31/lycan/27-marked.jpg) |
| 9167599490 | 18:00.400 | 夜魇 | 编织者消失 | [改前](../../images/issue31/lycan/before/28-lost.jpg) · [改后](../../images/issue31/lycan/28-lost.jpg) |

### 朗戈

| 比赛编号 | 时钟 | 视角 | 场景 | 对照 |
| --- | --- | --- | --- | --- |
| 9168999782 | 00:38.470 | 全图 | 自放 | [改前](../../images/issue31/largo/before/01-self.jpg) · [改后](../../images/issue31/largo/01-self.jpg) |
| 9168999782 | 01:15.460 | 全图 | 伸舌 | [改前](../../images/issue31/largo/before/02-enemy-out.jpg) · [改后](../../images/issue31/largo/02-enemy-out.jpg) |
| 9168999782 | 01:15.650 | 全图 | 接触 | [改前](../../images/issue31/largo/before/03-enemy-contact.jpg) · [改后](../../images/issue31/largo/03-enemy-contact.jpg) |
| 9168999782 | 01:15.820 | 全图 | 收回 | [改前](../../images/issue31/largo/before/04-enemy-back.jpg) · [改后](../../images/issue31/largo/04-enemy-back.jpg) |
| 9168999782 | 06:48.470 | 全图 | 队友钢背兽 | [改前](../../images/issue31/largo/before/05-ally.jpg) · [改后](../../images/issue31/largo/05-ally.jpg) |
| 9168999782 | 12:19.400 | 全图 | 投放 | [改前](../../images/issue31/largo/before/06-warning.jpg) · [改后](../../images/issue31/largo/06-warning.jpg) |
| 9168999782 | 12:19.600 | 全图 | 第一次踩地 | [改前](../../images/issue31/largo/before/07-first-stomp.jpg) · [改后](../../images/issue31/largo/07-first-stomp.jpg) |
| 9168999782 | 12:19.820 | 全图 | 间隔 | [改前](../../images/issue31/largo/before/08-between.jpg) · [改后](../../images/issue31/largo/08-between.jpg) |
| 9168999782 | 12:24.600 | 全图 | 第六次踩地 | [改前](../../images/issue31/largo/before/09-last-stomp.jpg) · [改后](../../images/issue31/largo/09-last-stomp.jpg) |
| 9168999782 | 12:27.650 | 全图 | 开始演奏 | [改前](../../images/issue31/largo/before/10-playing.jpg) · [改后](../../images/issue31/largo/10-playing.jpg) |
| 9168999782 | 12:27.960 | 全图 | 蓝色 | [改前](../../images/issue31/largo/before/11-blue.jpg) · [改后](../../images/issue31/largo/11-blue.jpg) |
| 9168999782 | 12:32.650 | 全图 | 空拍 | [改前](../../images/issue31/largo/before/12-no-beat.jpg) · [改后](../../images/issue31/largo/12-no-beat.jpg) |
| 9168999782 | 12:32.850 | 全图 | 死亡中断 | [改前](../../images/issue31/largo/before/13-off.jpg) · [改后](../../images/issue31/largo/13-off.jpg) |
| 9168999782 | 14:27.440 | 全图 | 绿色 | [改前](../../images/issue31/largo/before/14-green.jpg) · [改后](../../images/issue31/largo/14-green.jpg) |
| 9168999782 | 19:58.320 | 全图 | 灵呱一闪 | [改前](../../images/issue31/largo/before/15-croak.jpg) · [改后](../../images/issue31/largo/15-croak.jpg) |
| 9169723650 | 04:19.990 | 全图 | 远程兵 | [改前](../../images/issue31/largo/before/16-creep.jpg) · [改后](../../images/issue31/largo/16-creep.jpg) |
| 9169723650 | 13:42.480 | 全图 | 野怪 | [改前](../../images/issue31/largo/before/17-neutral.jpg) · [改后](../../images/issue31/largo/17-neutral.jpg) |
| 9169723650 | 30:44.180 | 全图 | 红色 | [改前](../../images/issue31/largo/before/18-red.jpg) · [改后](../../images/issue31/largo/18-red.jpg) |
| 9169723650 | 30:45.250 | 全图 | 红绿同拍 | [改前](../../images/issue31/largo/before/19-duet.jpg) · [改后](../../images/issue31/largo/19-duet.jpg) |
| 9169723650 | 30:46.250 | 全图 | 再次红绿同拍 | [改前](../../images/issue31/largo/before/20-duet-again.jpg) · [改后](../../images/issue31/largo/20-duet-again.jpg) |
| 9169723650 | 30:47.250 | 全图 | 红蓝同拍 | [改前](../../images/issue31/largo/before/21-red-blue.jpg) · [改后](../../images/issue31/largo/21-red-blue.jpg) |
| 9169723650 | 27:02.538 | 全图 | 肉山 | [改前](../../images/issue31/largo/before/22-roshan.jpg) · [改后](../../images/issue31/largo/22-roshan.jpg) |
| 9165935939 | 18:02.820 | 全图 | 急速神符 | [改前](../../images/issue31/largo/before/23-rune.jpg) · [改后](../../images/issue31/largo/23-rune.jpg) |
| 9165935939 | 18:03.020 | 全图 | 拉动神符 | [改前](../../images/issue31/largo/before/24-pull.jpg) · [改后](../../images/issue31/largo/24-pull.jpg) |
| 9165935939 | 18:03.140 | 全图 | 拾取后 | [改前](../../images/issue31/largo/before/25-pickup.jpg) · [改后](../../images/issue31/largo/25-pickup.jpg) |
