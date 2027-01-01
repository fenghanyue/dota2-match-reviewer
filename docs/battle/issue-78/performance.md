# #78 实测环境与读数

对照组是 [13d3fb0](https://github.com/fenghanyue/dota2-match-reviewer/commit/13d3fb0411a32e19add21643a75953ef4d528b49)。相同的一局同时提供原始录像、地图中心、团战时刻和输出校验。每种设置各跑三轮，在同一场比赛、同一设备、同一设置内取中位数。百分比用未舍入的中位数计算。比较跨局趋势时列出范围和局数，避免长录像掩盖短录像的变化。

| 录像 | 团战起点（秒） | 地图中心 x | y |
| --- | ---: | ---: | ---: |
| 9165034472 | 1843.7 | 14282 | 18125 |
| 9165559999 | 2361.867 | 10048 | 19213 |
| 9167618065 | 2174.867 | 18830 | 22110 |
| 9169723650 | 2360.334 | 21664 | 20816 |
| 9169499873 | 2979.5 | 10390 | 12608 |

## 不同读数对应的操作

| 读数 | 起止点与条件 | 原始数据 |
| --- | --- | --- |
| 桌面解析 | 对原始文件检查摘要后分别解压一次。独立 JVM 从启动到紧凑 JSON 落盘并退出。单独观察开启诊断的开销 | [原版 15 次](results/desktop-baseline.jsonl) |
| Android 导入 | 五台相互独立的 Android 14 模拟器，同一局在同一台上交替安装两版，清空应用数据。按日志中原始 DEM 导入开始到发布成功计时 | [原版 15 次](results/android-baseline.jsonl) · [对照 30 次](results/android-paired.jsonl) |
| 首屏 | 桌面从新页面导航到阵容已出现，再经历两次动画帧回调。Android 从录像库打开录像到页面就绪。两端按各自原有口径比较 | [桌面原版 90 次](results/web-baseline.jsonl.gz) · [Android 对照](results/android-paired.jsonl) |
| 地图播放 | 2、4、8 倍，各有默认和全选两种筛选。正式播放循环持续六秒。更新次数除以实际秒数，逐次计时求 P95 | [桌面入口](../../../scripts/benchmark-battle.cjs) · [Android 入口](../../../android/test/camera/sweep.js) |
| 固定时刻和跳转 | 桌面另做 80 次跨段跳转、同一段团战每秒 30 次共 180 次定位并强制布局。全选模式两次扫描全场各 100 点，在初始和两次扫描后请求回收并记录 JavaScript 堆 | [测量程序](../../../scripts/benchmark-battle.cjs) |
| 进程内存 | 桌面解析使用 Linux 子进程驻留集高水位。Android 采样比例分摊内存（PSS），共享页按比例计入各进程。镜头测试分开记录应用和 WebView 渲染进程 | [Android 步骤和读数](../../../android/ci/README.md) |
| 安装包 | 同版平台、构建工具 35、相同资源，分别构建三次。总量采用本地未签名 APK，模拟器的临时测试签名另列 | [六次构建](results/apk-paired.jsonl) |

桌面环境为 Debian 13 x86-64、AMD EPYC 9V74，容器 CPU 配额为四核，内存 16 GiB。Java 为 Temurin 21.0.13+9，每次解析指定两个可见处理器及 1 GiB 堆上限。Python 3.12.14，Node 24.19.0，Chromium 154.0.8037.57。桌面浏览器使用 393 × 852 触屏视口、设备像素比 2。Android 环境为 [一次性 API 34 模拟器](../../../android/ci/test_webview.sh)，两个虚拟核、3 GiB 内存、590 × 1278、密度 240、Mesa 软件图形。这里的 Android 数值用于同机对照，真机表现会随硬件和系统变化。

## Android 导入与安装包

[最终解析与播放代码的导入对照](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/53081649587)使用 [9a773302](https://github.com/fenghanyue/dota2-match-reviewer/commit/9a773302a648f9e23c87dc9b572b3b24a2ddf54d)。两版各跑 5 局、每局 3 次，[30 条原始读数](results/android-paired.jsonl)的导出字节数和 SHA-256 全部与同局桌面文件一致。

| 比赛 | 导入秒（旧 → 新） | 导入变化 | 导入采样峰值 MiB（旧 → 新） | 首屏毫秒（旧 → 新） |
| --- | ---: | ---: | ---: | ---: |
| 9165034472 | 119.957 → 117.636 | −1.93% | 133.78 → 140.79 | 1,617 → 1,714 |
| 9165559999 | 174.010 → 173.884 | −0.07% | 135.12 → 144.56 | 2,291 → 2,179 |
| 9167618065 | 187.395 → 190.313 | +1.56% | 152.58 → 153.79 | 1,926 → 2,124 |
| 9169723650 | 182.963 → 185.795 | +1.55% | 127.56 → 134.04 | 1,870 → 2,125 |
| 9169499873 | 245.044 → 253.294 | +3.37% | 223.28 → 233.27 | 2,566 → 2,459 |

导入两局缩短、三局增长。五局的导入采样峰值均上升，增幅 0.79% 至 6.98%。首屏两局缩短、三局增长。导入测试附带的六秒回放中，每秒更新次数两局增加、三局减少。更新时长的第 95 百分位数（P95）两局缩短、三局增长。9169499873 的更新频率从每秒 13.47 次增至 13.77 次，P95 从 52.2 毫秒降至 45.9 毫秒。9169723650 从每秒 10.83 次降至 10.46 次，P95 从 51.4 毫秒增至 53.1 毫秒。各轮独立模拟器的绝对读数会波动，导入内存为离散采样，短暂的峰值可能更高。

### 安装包大小

本地 APK 中位数从 38,892,314 字节增至 49,852,991 字节，增加 10,960,677 字节（28.18%）。按第三轮压缩后分项，Android 字节码增加 10,661,888 字节，网页脚本、样式与页面增加 300,808 字节，其余结构减少 2,019 字节。1,820 个离线素材文件逐一比较内容一致。每个专项独立保留实现后，包中需要容纳各自代码，即使一场比赛只执行其中一部分。

## 前序 Android 对照

[首轮导入对照](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/52947037373)使用 0fbaf136。[30 次导出](results/android-paired-0fbaf136.jsonl)全部与桌面逐局匹配字节数和 SHA-256。五局的导入中位数增加 0.9% 到 3.3%，导入采样峰值增加 5.8% 到 12.5%。9169499873 导入时间最长，由 323.07 秒增至 326.98 秒，采样峰值由 215.27 MiB 增至 237.87 MiB。测点之间的短暂峰值可能更高。五局首屏四局变慢，一局持平。9165034472 从 1,673 毫秒增至 2,209 毫秒，增幅最大。

导入后的原有六秒播放段有四局更新频率上升，一局下降。单次更新 P95 在四局缩短，一局变长。9167618065 的更新频率从每秒 14.54 次增至 14.66 次，P95 从 43.20 毫秒增至 48.70 毫秒。播放流畅度需要同时看这两列。另保留[较早的试跑](results/android-pilot.jsonl)，与最终三轮分开存档。

[运行 53069519229](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/53069519229) 使用 [b9c665d3](https://github.com/fenghanyue/dota2-match-reviewer/commit/b9c665d33f5dd3deabbbad587c585a6d95b8e337)。[5 局各 3 轮的 30 条记录](results/android-paired-b9c665d3.jsonl)逐条与同局桌面文件核对，字节数和 SHA-256 全部相同。之后 [7c4ed423](https://github.com/fenghanyue/dota2-match-reviewer/commit/7c4ed423fd227da6b5b343f5319324f240f1d2e4) 修正多个来源在同一时刻出现时的标签顺序。故这组测量单独存档，每次配对只比较同一运行内的新旧读数。

[标签顺序修正后的运行 53072691059](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/53072691059)保存了[单独的三轮读数](results/android-paired-7c4ed423.jsonl)。5 局 30 次导出与同局桌面文件的字节数和 SHA-256 相同。五局导入中位数增加 1.2% 至 4.1%。9169499873 的两版中位数分别为 419.047 秒和 430.194 秒。各次运行使用不同的临时宿主，绝对耗时会随设备负载波动。

## Android 镜头的第一次完整测量

[工作流 52958865910](https://github.com/fenghanyue/dota2-match-reviewer/actions/runs/52958865910)使用 08f2738b。保留[逐轮原始记录](results/android-camera-08f2738b.jsonl.gz)。第一批 4 局完成，9169723650 在构建前下载依赖时返回 HTTP 429，单独重试这局成功。每局分别在两版 APK 中轮换 2、4、8 倍镜头，先默认再全选，三轮共 180 段、13,956 次播放更新。全选时还记录 9,000 次拖动和 9,000 次跳转。

按同一局、镜头和筛选比较各自三轮的中位数。30 组中每秒更新次数有 13 组增加，17 组下降，变化范围为 −5.4% 至 +7.0%。单次更新 P95 有 13 组缩短，17 组增加，变化范围为 −26.1% 至 +19.6%。15 组全选测试中，拖动 P95 有 8 组缩短，跳转 P95 有 9 组缩短。完成最后一次跳转后，应用进程有 13 组、渲染进程有 10 组的 PSS 高于原版。这批数据对应[链锯和传送修复](regression.md#逐字节检查发现的迁移回归)前的解析包，单独存档。

## 复测

在同一机器上按[复核说明](recovery.md)准备两个检出、依赖、原始文件和逐局导出。以下路径均为绝对路径，输出目录使用空目录。压缩数据用 `gzip -dc` 查看。镜头、样本、三次轮换和全选条件由仓库内程序固定。

```bash
taskset -c 0,1 python3 scripts/benchmark-replay-suite.py "$OLD" "$DEMS" "$WORK/desktop-paired"
taskset -c 3 bash scripts/benchmark-battle-suite.sh "$OLD" "$WORK/before" "$WORK/page-paired" "$PWD" "$WORK/exported"
CHROME_BIN=/usr/bin/chromium taskset -c 3 node scripts/profile-player.cjs \
  "$WORK/before/9165034472.json" "$WORK/player-profile.jsonl.gz" 1843.7 14282 18125 4 3
node scripts/run-battle-tests.cjs --module benchmark-tables --out "$WORK/check-tables"
```

[解析器计时说明](parser.md)区分模块自身耗时和包括子调用的累计耗时。运行时用相同输入、独立 JVM 分别测开启与关闭。页面计时和场景查询计时也分开测量。汇总时只累加自身时间，事件经过多个订阅者时按来源分别计数。

[Android 复核命令](../../../android/ci/README.md)将导入与镜头分为两轮独立实验。全量验收和增量验证的脚本耗时只反映测试成本，与单场解析和播放性能分别统计。装备槽及不朽盾检查保留原有读取路径，后续工作见 [#79](https://github.com/fenghanyue/dota2-match-reviewer/issues/79)。
