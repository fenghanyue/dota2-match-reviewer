# Dota 2 录像复盘器

竖屏安卓离线工具。看完赛后战报，点一条击杀回到前 10 秒，再切天辉、夜魇或全图复盘。选人推荐已经停止维护，本仓库默认分支改为录像复盘器；旧项目内容可从 Git 历史查看。

## 0.1.0

- 内置示例局 9165034472，附带原始压缩录像，可通过系统文件选择器导出。录像、战报和贴图全部在安装包内。
- 战报含总览、计分板和经济／经验图表。图表点时间可跳到复盘，计分板可点英雄展开统计。
- 复盘支持时间轴、已导出状态逐帧、倍速、塔状态和阵营视角。视野之外显示最后可见时的装备、等级和时间。
- 增益／减益用图标展示；点开看状态与实际施加者。能确认技能才显示来源技能；能确认结束才给精确倒计时。
- 这是 2D 数据复盘。阵营模式按录像的单位可见性过滤，不计算地图迷雾覆盖或单个玩家的镜头。
- Android 7.0+。手机能导入由桌面解析器导出的复盘 JSON。联网后可按比赛 ID 或官方录像直链下载原始录像，再由系统文件选择器保存；直接在手机解析新的 DEM 和版本地图自动匹配留待后续。

## 构建

1. 准备自己的原始录像文件，运行 [parser/export-replay.sh](parser/README.md) 生成 `data/replay.json`。首版打包脚本预置示例文件名；复制压缩包时保留原始字节。示例局的额外结算字段可用 `samples/9165034472-summary.json`，只适用于该局。
2. 运行 `python3 scripts/fetch-assets.py` 准备离线资源。脚本下载游戏图标与 7.42 地图；`web/assets/` 中的生成素材不纳入源码。其他版本未知时显示坐标示意图。
3. 按 [安卓构建说明](android/README.md) 设置 Android SDK Platform 35、Build Tools 35 和独立签名，再执行 `android/build-apk.sh web data 原始录像路径 dist/Dota2-Replay-v0.1.0.apk`。
4. `python3 parser/verify-sample.py data/replay.json` 检查内置样例，`node --check web/data.js && node --check web/report.js && node --check web/replay.js` 检查脚本。

原始录像、派生全量数据和签名密钥都不放进 Git。签名密钥需要沿用，才能覆盖更新。

## 数据与资源

录像实体、战斗日志由 [Clarity](https://github.com/skadistats/clarity) 读取，样例结算字段与 [OpenDota](https://www.opendota.com/) 核对。地图来自 [gem-dota 的 7.42 地图资料](https://github.com/whanyu1212/gem-dota/tree/main/assets/maps)，坐标使用其公开的 7.42 底图标定。Dota 2 地图、英雄和物品图标归 Valve 或相应权利方所有。本项目与 Valve 无关；代码与游戏素材并非同一授权。

[产品设计](docs/REPLAY_PRD.md) · [GitHub Releases](https://github.com/fenghanyue/dota2-match-reviewer/releases)

## 自动构建和发布

推送到 `main` 后 Actions 验证示例、打包并签名。仅当 `android/AndroidManifest.xml` 的版本名和版本代码均高于上次发布，而且标签尚不存在时才发布；手动运行默认只构建。详见 [CI 说明](android/ci/README.md)。
