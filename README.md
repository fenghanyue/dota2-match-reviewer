# Dota 2 录像复盘器

竖屏安卓离线工具。看完赛后战报，点一条击杀回到前 10 秒，再切天辉、夜魇或全图复盘。选人推荐已经停止维护，本仓库默认分支改为录像复盘器；旧项目内容可从 Git 历史查看。

## 录像库与复盘

打开应用先进入录像库。点「添加录像」下载或导入比赛，点卡片看战报，点「继续」恢复该局的时间、选中英雄和阵营视角。按英雄名、常用别名、比赛 ID 或战队标签查找。列表上方可直接切换「全部」「我的比赛」「赛事录像」，右侧可调整排序。

在「设置」里输入 Steam ID 或 Dota 2 好友 ID，多个账号用逗号分隔。本机只在唯一匹配时标出自己的英雄。点卡片「… → 我玩的英雄」可为旧录像手动指定，清除标记后恢复按账号识别。重新解析原始文件可补齐缺失的账号、战队标签和赛事编号。切换复盘视角不会改动身份。

战报分为总览、计分板、图表、明细和事件。点英雄查看出装、加点和与对手的交手记录。点图表选时间，查看前后各一分钟的事件。「明细」支持按对手和时段查看伤害，点阵亡记录可看阵亡前十秒的受伤和控制，再跳回录像。筛选英雄的阵亡或击杀后点进复盘，前后切换保留筛选条件。播放页可放大 30 秒时间段、查看附近事件。点收藏图标为当前时刻命名，回到「收藏片段」即可跳回相同时间与视角。删除库内录像同时清除这局的收藏与进度。

## 基础功能

- 内置示例局 9165034472，附带原始压缩录像，可通过系统文件选择器导出。录像、战报和贴图全部在安装包内。
- 战报可对比团队净资产、经验以及多名英雄的净资产与等级走势。计分板按装备、经济、战斗、辅助分类，可按指标在队内排序。
- 复盘支持时间轴、已导出状态逐帧、倍速、塔状态和阵营视角。视野之外显示最后可见时的装备、等级和时间。
- 增益／减益用图标展示；点开看状态与实际施加者。能确认技能才显示来源技能；能确认结束才给精确倒计时。
- 这是 2D 数据复盘。阵营模式按录像的单位可见性过滤，不计算地图迷雾覆盖或单个玩家的镜头。
- Android 8.0+；Android 8–13 支持下载/导出和导入复盘 JSON。Android 14+ 可离线打开本地原始录像（DEM、bzip2 或 Zstandard 压缩文件），也能导入桌面解析器导出的复盘 JSON。联网后可按比赛 ID 或官方录像直链下载原始录像，完成后自动解析；也能选择只保存原始文件。手机端原始录像解析目前验证了 Source 2 地图构建 dota_v7053 和 dota_v7054，其他构建会提示暂不支持。

## 构建

1. 准备自己的原始录像文件，运行 [parser/export-replay.sh](parser/README.md) 生成 `data/replay.json`。首版打包脚本预置示例文件名；复制压缩包时保留原始字节。示例局的额外结算字段可用 `samples/9165034472-summary.json`，只适用于该局。
2. 先安装 `Pillow==11.3.0`，再运行 `python3 scripts/fetch-assets.py` 准备离线图标与 7.42 地图。生成的游戏图片不纳入源码；运行时不访问图片 CDN。详见[离线图标目录](docs/offline-icon-catalog.md)。其他版本未知时显示坐标示意图。
3. 按 [安卓构建说明](android/README.md) 设置 Android SDK Platform 35、Build Tools 35 和独立签名，再执行 `android/build-apk.sh web data 原始录像路径 dist/Dota2-Replay.apk`。
4. `python3 parser/verify-sample.py data/replay.json` 检查内置样例，`node scripts/test-review.cjs data/replay.json` 核对事件与计分板。运行 `node scripts/test-library-ui.cjs`、`node scripts/test-report.cjs`、`node scripts/test-breakdown.cjs data/replay.json`、`node scripts/test-replay-controls.cjs data/replay.json` 检查各页交互。准备图标和 Chrome 后可用 `node scripts/test-mobile-layout.cjs data/replay.json` 检查竖屏布局。

原始录像、派生全量数据和签名密钥都不放进 Git。签名密钥需要沿用，才能覆盖更新。

## 数据与资源

录像实体、战斗日志由 [Clarity](https://github.com/skadistats/clarity) 读取，样例结算字段与 [OpenDota](https://www.opendota.com/) 核对。地图来自 [gem-dota 的 7.42 地图资料](https://github.com/whanyu1212/gem-dota/tree/main/assets/maps)，坐标使用其公开的 7.42 底图标定。Dota 2 地图、英雄和物品图标归 Valve 或相应权利方所有。本项目与 Valve 无关；代码与游戏素材并非同一授权。

[产品设计](docs/REPLAY_PRD.md) · [GitHub Releases](https://github.com/fenghanyue/dota2-match-reviewer/releases)

## 自动构建和发布

推送到 `main` 后 Actions 验证示例、打包并签名。仅当 `android/AndroidManifest.xml` 的版本名和版本代码均高于上次发布，而且标签尚不存在时才发布；手动运行默认只构建。详见 [CI 说明](android/ci/README.md)。


### v0.6.0

- 录像库把比赛分类放到搜索框下方。复盘页常驻阵营切换，支持重看当前事件，同一时刻可以按视角分别收藏。
- 总览优先展示自己的英雄。计分板新增辅助支出、插眼、排眼和开雾等统计。点击英雄可以查看背包、技能升级和天赋、对位击杀，以及每件装备的购买记录和首次进入主栏时间。
- 图表可同时选择多名英雄，拖动时显示同一时刻的数值和相对首位英雄的差值。事件增加买活和出装筛选，跳回战报时保留筛选和所选事件。
- 伤害明细可追到单次攻击、技能或物品。阵亡分析包含可识别的召唤物、幻象和非英雄来源。无法从日志还原的差额单独提示。
- 旧录像可继续播放。Android 14 及以上可从录像库卡片「…」选择「用本地文件重新解析」，或重新下载并解析以补齐新字段，保留进度和收藏。其他设备可导入新版桌面解析器导出的 JSON。
- 导入录像的每分钟金币和经验使用累计值和实际时长估算。录像中的治疗值有时比 OpenDota 低，详见 [#29](https://github.com/fenghanyue/dota2-match-reviewer/issues/29)。

### v0.3.0

- 两条录像入口：打开本机原始录像，或填比赛 ID 下载并自动解析。下载与解析各有进度条，都可取消。
- 文件支持 DEM、BZip2 和 Zstandard。保留原始文件保存和已解析 JSON 导入。
- 安装要求 Android 8.0+，在手机上解析原始录像需要 Android 14+。目前支持 Source 2 地图构建 `dota_v7053`、`dota_v7054`。

### v0.3.1

- 补齐 7.42 录像里常见的英雄、装备和技能的离线图标与中文名称，包括「贝格至友」。战报、计分板、事件和复盘共用同一份资源。
- 找不到原图的实有装备或技能仍能看名字、点详情、看冷却；与空栏位和状态未知分开显示。地图底图版本识别和技能槽规则不在这次变更中。
