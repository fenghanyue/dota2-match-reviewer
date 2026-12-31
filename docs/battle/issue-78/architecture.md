# 一局录像经过哪些模块

以火枪的暗杀为例。先到 [sniper](../../../battle/heroes/sniper) 找施法和弹道，顺着该目录的 `index.js`、`status.js`、`view.js` 看到地图，最后在同一目录查测试和实录。偷来的暗杀也走这条路，实际施法单位仍按录像记录。暂停、拖动进度条或看不到目标时的统一信息限制，分别去播放器的播放控制和视野模块处理。

## 改造前

```text
parser/
  ReplayExport.java     录像解码、采样、战报、输出
  BattleExport.java     战斗回调、状态、判定、附表
  BattleRules.java      版本和技能特例
  BattleCatalog.java    范围、释放、天赋等数据
  BattleInnates.java    先天状态
web/
  battle.js             验证、索引、查询、场景
  battle-*.js           八份已有专项文件、目录与视图
  battle-view.js        绘图、筛选、状态
  replay.js             播放页
  data.js、common.js、report*.js、equipment.js
android/
  src/…/ReplayEncoding.java、ReplayLibrary.java
  test/ReplayLibraryTest.java、BattleDevice.java
scripts/
  battle-mechanics.cjs、check-battle-vision.cjs、measure-battle.cjs
  test-battle-*.cjs、audit-*.{cjs,py}
```

```mermaid
flowchart LR
  raw["DEM 文件"] --> decode["Clarity"]
  decode --> replay["ReplayExport<br/>采样与战报"]
  decode --> battle["BattleExport<br/>消息与跨来源判定"]
  rules["BattleRules / BattleCatalog / BattleInnates"] --> battle
  battle --> replay
  replay --> record["复盘 JSON"]
  record --> lib["Android 入库和收藏"]
  record --> shared["battle.js 与八份专项代码"]
  shared --> view["battle-view.js"]
  view --> page["replay.js 与战报页"]
  record --> qa["集中式验收脚本与专项脚本"]
  shared --> qa
```

## 改造后

```text
battle/
  heroes/<英雄内部名>/     机制、面板、展示、样式、实录、测试
  items/item_<物品名>/    已有机制、装备与战报显示、测试
  units/<其他来源>/       地图、非英雄技能及旧记录
  events/<事件>/          世界状态、基础攻击、缺少键的历史数据等
parser/
  ReplayExport.java、BattleExport.java    解码入口与包调度
  replay/                比赛级采样、验证、序列化、计时
  battle/                原始观测、订阅、顺序与存储
  sources.py、source_routes.py            构建时发现与登记
  tests/                 模块输入与接口验证
web/
  battle.js、battle-view.js、replay.js   页面入口
  battle/                时间检索、来源分发、视角、选项
  battle-view/           图层、画笔、标签和坐标
  replay/                录像读取、播放、控制、偏好、战报、录像库
android/
  src/…/library/          文件与字段校验、索引和版本保护
  replay_sources.py      构建期登记来源自己的可选字段
  test/library/、test/device/
scripts/
  build-player.cjs、bundle-*.cjs
  run-battle-tests.cjs、battle-tests/、fixtures/battle/
  benchmark-*.{py,cjs,sh}、profile-player.cjs
```

### 运行时数据流

```mermaid
flowchart TB
  subgraph Source["同一场比赛"]
    dem["原始 DEM、Zstandard 或 bzip2"] --> file["文件头与选手信息"]
    file --> decode["Clarity 一次完整解码"]
    file --> roster["阵容和初始来源"]
    decode --> feed["实体、日志、状态表、粒子与指令"]
    feed --> clock["比赛时钟、暂停与时间换算"]
    feed --> capture["英雄属性、位置、经济、装备、技能栏、视野"]
    feed --> world["兵线、野怪、建筑、眼位与全局事件"]
    capture --> report["战报与统计"]
    clock --> packet["包内有序分发"]
    feed --> packet
    roster --> registry["本局登记和按需启用"]
    capture --> registry
    packet --> registry
    registry --> hero["命中的英雄专项"]
    registry --> item["命中的物品专项"]
    registry --> unit["其他来源及历史事件"]
    hero --> journal["有序记录与字典"]
    item --> journal
    unit --> journal
    report --> output["复盘 JSON"]
    journal --> output
    capture --> output
    world --> output
  end
  subgraph Player["独立的播放会话"]
    output --> library["Android 流式校验、收藏与进度"]
    library --> load["载入与帧展开"]
    output --> load
    load --> score["战报与统计面板"]
    load --> actors["本局来源与时间索引"]
    controls["暂停、倍速、跳转、缩放、视角"] --> query["选取时刻与可见信息"]
    actors --> query
    query --> layers["各来源的场景、状态与显示决策"]
    layers --> draw["公共画笔与图层"]
    draw --> map["正式录像页面"]
  end
  packet -.-> diagnostics["可选诊断"]
  query -.-> diagnostics
  draw -.-> diagnostics
```

### 依赖与生命周期

下图实线表示构建或运行必须读取的输入，虚线表示只在验收时使用的输入。构建出的登记表是按键分发的目录。任一来源得到的输入都是相应阶段公开的观测或输出端口。

```mermaid
flowchart LR
  folders["每个来源的目录"] --> keys["manifest、signals、metadata 与可选字段"]
  folders --> java["本来源 Java 类"]
  folders --> js["本来源脚本和样式"]
  keys --> gen["sources.py / source_routes.py"]
  keys --> android["android/replay_sources.py"]
  keys --> bundler["build-player.cjs"]
  js --> bundler
  gen --> providers["构建期 BattleProviders"]
  java --> providers
  providers --> host["桌面 JVM"]
  providers --> phone["Android 解析器"]
  android --> validation["Android 入库校验"]
  bundler --> bundles["离线页面资源"]
  bundles --> browser["浏览器与 Android WebView"]
  folders -.-> cases["专项正例、反例与实录断言"]
  sample["录像清单、摘要和交互记录"] -.-> plan["增量或全量测试计划"]
  cases -.-> plan
  host -.-> check["逐局、逐字段及正式页面对照"]
  phone -.-> check
  validation -.-> check
  browser -.-> check
  plan -.-> check
```

| 生命周期 | 模块输入 | 产出与边界 |
| --- | --- | --- |
| 构建 | 各目录内的声明与源文件 | 生成 Java 分发代码、前端脚本与样式。重名或重复路由会在构建或注册时被拒绝 |
| 读入 | 桌面压缩文件或 Android 原始文件 | 检查文件头、支持的地图构建和资源上限。解压一次后交给同一套 Java 源码 |
| 开局 | 文件尾选手、初始实体、已有状态和选人变化 | 建立本局槽位与只读 `BattleFeed`。每场新建 `BattleRegistry`，首次登记一个来源时安装订阅 |
| 包内 | 原始消息、完整句柄、序号、时钟和可见位 | 按键直达单个来源，或按有序订阅快照分发。订阅变更在下一次派发可见。保留同包内的先后顺序和开局已存在的记录 |
| 跨包 | 每个来源自己的对象和仍然打开的事件 | 按原始主键查询和更新。技能和资源分别确定来源，改变操作者、转移物品、复制和反弹都不能覆盖原机制归属 |
| 收尾 | 未关闭观测、战报与原始时间范围 | 专项决定事件结束，`BattleSummary` 汇总一次，`ReplayOutput` 维持原字段、限额、字典和编码顺序 |
| 导入 | 新旧 JSON 及原生文件元信息 | 流式校验，按原路线保护高精度记录、收藏、进度与可选表。桌面页面也可直接加载本地 JSON |
| 打开录像 | 声明的技能、局内按键、装备、事件和旧别名 | 识别实际来源，按来源建立索引。每个模型只持有本局状态，回拖按查询时刻恢复 |
| 绘制 | 可见数据、镜头、画布、来源自己的显示条件 | 按既有图层顺序组合图标、文字和几何形状。原始可见性不足时，专项无法从界面选择反推隐藏信息 |
| 关闭与换局 | 播放位置、筛选与显示偏好 | 播放与局内数据分开管理。旧会话不借用新会话的时钟或状态。持久化沿用原有格式 |

更细的接口和独立测试按职责索引到 [解析与 Android 录像库](parser.md)、[战斗检索](index.md)、[播放与绘制](player.md)、[测试依赖](tests.md) 以及 [每个来源的文件](sources.tsv)。

## 文件规模

以下是同名入口在基线与本分支的物理行数。目录见上一节。Android 的两个运行时类位于 `android/src/io/github/fenghanyue/dotareplay`。页面仍按原 URL 读取打包后的资源。

| 入口 | 13d3fb0 | 重构后 | 主要职责去向 |
| --- | ---: | ---: | --- |
| parser/BattleExport.java | 11,723 | 306 | Clarity 回调与生命周期留在入口。原始输入和各来源分别维护 |
| parser/ReplayExport.java | 911 | 352 | replay/ 下的时钟、采样、事件、统计和输出 |
| parser/BattleRules.java | 497 | 241 | 版本及数据接口留在入口，技能与资源判断在各自 Definition 中 |
| parser/BattleCatalog.java | 300 | 94 | 目录数据由本来源的清单生成 |
| parser/BattleInnates.java | 89 | 129 | 复用索引与计数区间，具体先天技能归属在各英雄目录 |
| parser/BattleCreeps.java | 209 | 217 | 采样调度、兵线、野怪和轨迹分别维护 |
| web/battle.js | 5,470 | 159 | battle/ 下的检索、校验与视野，各来源 index.js |
| web/battle-view.js | 3,314 | 43 | battle-view/ 下的画笔和图层，各来源 view.js、status.js |
| web/replay.js | 2,397 | 9 | replay/player/ 下的独立会话和交互 |
| web/report.js | 560 | 构建产物 | replay/report/ 下的战报模块 |
| web/data.js | 553 | 构建产物 | replay/records/ 下的读取和帧还原 |
| ReplayEncoding.java | 996 | 30 | library/ 和各来源 android/ 下的可选表校验 |
| ReplayLibrary.java | 696 | 259 | 文件校验、压缩格式和索引读取 |
| android/test/ReplayLibraryTest.java | 722 | 44 | test/library/ 及各来源 android/ 下的测试 |
| android/test/BattleDevice.java | 711 | 251 | 设备侧导入、播放与断言分别执行 |
| scripts/check-battle-vision.cjs | 1,274 | 55 | 视野安全与各来源 vision.cjs |
| scripts/battle-mechanics.cjs | 735 | 126 | 发现与调用各来源的 mechanics.cjs |
| scripts/battle-evidence.cjs | 377 | 38 | 按来源读取 evidence.cjs |
| scripts/measure-battle.cjs | 760 | 38 | 逐局检查、表格、合并与来源断言 |
| scripts/test-battle-coverage.cjs | 849 | 24 | 来源覆盖与历史证据清单 |
| scripts/test-battle-fixtures.cjs | 793 | 137 | 独立构造和错误注入 |
| scripts/test-battle-mars.cjs | 700 | 4 | 保留原命令，断言在 mars/ |
| scripts/test-battle-magnus.cjs | 644 | 4 | 保留原命令，断言在 magnataur/ |
| scripts/test-battle-luna.cjs | 596 | 4 | 保留原命令，断言在 luna/ |
| scripts/capture-battle-31.cjs | 604 | 97 | 各专项目录的场景与捕获条件 |
| scripts/capture-battle.cjs | 550 | 119 | 画面捕获与专项断言分开 |
| scripts/test-mobile-layout.cjs | 516 | 690 | 同一 360×800 正式页面的跨页面操作，单项验收在相应来源 |

按 Git 中的 Java、JavaScript、CSS、Python 和 Shell 文件统计，计入测试、注释和空白行。构建缓存、临时登记表与打包后的副本按原规则忽略。下表以 `d388f323` 为测量点。后续验收工具可以用下方命令重新计数。

| 范围 | 原文件数 | 原行数 | 新文件数 | 新行数 |
| --- | ---: | ---: | ---: | ---: |
| android | 19 | 4,752 | 46 | 4,901 |
| battle/events | 0 | 0 | 54 | 4,531 |
| battle/heroes | 0 | 0 | 3,111 | 391,095 |
| battle/items | 0 | 0 | 3,500 | 377,387 |
| battle/units | 0 | 0 | 1,328 | 169,453 |
| parser | 16 | 14,721 | 148 | 12,934 |
| scripts | 219 | 32,993 | 337 | 19,441 |
| web | 31 | 17,371 | 168 | 10,986 |
| 合计 | 285 | 69,837 | 8,692 | 990,728 |

```sh
for ref in 13d3fb0 d388f323 HEAD
do
  git grep -I -c '^' "$ref" -- '*.java' '*.js' '*.css' '*.cjs' '*.py' '*.sh' |
    awk -F: -v ref="$ref" '{lines += $NF} END {print ref, NR, lines}'
done
```

总量上升的主要原因是保留独立实现。已有战斗来源需要各自处理同一版本可能产生的多种原始记录，即使有些记录在当期样本里出现很少。不同目录内的相同逻辑均可单独演进。代价包括编译输入、安装包体积、离线资源读入、构建缓存以及日后统一修复底层协议错误的审计成本。部分单英雄的逻辑仍集中在本目录，例有玛尔斯的 `index.js` 1,392 行、马格纳斯的 `index.js` 1,319 行和巫医的 `HeroWitchDoctorEvents.java` 1,064 行。它们分别维护本英雄的时序与相互约束。若同一英雄要由多人同时扩展，可再按该英雄的技能拆分私有文件。

## 公共逻辑、剩余依赖及理由

| 边界 | 为何保留 | 防止耦合的限制 |
| --- | --- | --- |
| 文件读取、Clarity、时钟与位置 | 同一包只能有一套句柄、时间与可见性 | 实际释放条件、命中、位置推断和显示时刻由来源判定 |
| 比赛级英雄、经济、装备、技能、建筑和地图单位采样 | 战报、地图与原生端都需要这些原始记录 | 字段解释和实体查询分别归各采样模块。装备扫描、不朽盾观察点与原有顺序保持一致，热点由 #79 跟踪 |
| BattleCatalog、BattleRules | 固定读取版本、级别和声明数据的接口 | 公共入口查表或调用数据所有者。天赋树、技能升级、物品特殊加成在目录内 |
| BattleRegistry、信号、键路由和句柄索引 | 支持阵容外事件、实体复用、同一受击目标和相同毫秒内的多个来源 | 安装时绑定需要的端口，运行期按键或订阅顺序派发。句柄只把更新和终止返回创建者 |
| BattleJournal、原始记录与附表序列化 | 既有格式对数组列、字典顺序、引用和大小有要求 | 变更列、截断时机、可选字段或顺序时要复测两端读写、旧文件和所有观察者 |
| 旧事件、无主事件与世界事件 | 部分旧记录只有序号或资源，基础攻击和世界状态可能缺技能键 | 各自放在 events/ 下。可归属的键走对应目录。旧记录保留现有显示范围，避免根据初始阵容猜测。按实际录像核查遗漏的键 |
| 原始视野和信息安全 | 同一信息在多个图层、菜单和详情中均须满足相同的访问限制 | 专项定义特殊可见性，公共层限制可读信息。天辉和夜魇视角分别验证 |
| 播放会话、设置及画笔 | 一个页面需要一致的时钟、镜头、布局、图层顺序和原有偏好 | 专项给出菜单条件、画法与时段。页面装载会读取静态目录，逐帧查询只走本局来源和时段 |
| 测试运行器、设备和样本管理 | 样本摘要、启动流程、错误坐标、泄露、重复和格式有统一约束 | 各自保留原规则、正确示例和错误示例。涉及真实交互时共同检查同一份输入 |

仍须协调的改动包括对一次包内顺序的变更、回放字段增删、跨来源证据协议、图层顺序、旧设置迁移与应用签名流程。它们的影响范围通过完整集成回归确认。Java 的包内类型在语言层能互相访问，使用 [所有权检查](../../../scripts/battle-tests/check_parser_isolation.py) 拦截直接引用。公共解析、播放和 Android 代码另用 [名称检查](../../../scripts/battle-tests/check_runtime_boundaries.py) 防止重新加入已知来源分支。两项均可用下列入口执行。

```sh
node scripts/run-battle-tests.cjs --module parser-isolation --stage offline --out results/isolation
```

`attribute_bonus` 和 `special_bonus_attributes` 是旧版技能槽及属性点编码，帧解码与升级序列继续识别它们。通用数值天赋可以出现在多棵天赋树中，事件归属按清单的明确声明处理。旧字段名、样式名和相关的原始事件契约见[索引兼容约定](index.md#公共部分与历史约定)、[绘制兼容约定](player.md#打包并行修改和兼容性)。

## 新增专项与多人并行

[英雄和物品示例](player.md#增补一个英雄或物品)从正式页面回溯到源文件。以下顺序可以从解析端开始。

1. 取一份可复核的原始观测和一份原行为。把需要的时间精度、三视角、实际施法者与控制者、图层和边界写入本来源的正反例。检查已有键的归属和别名。
2. 新英雄加入 `battle/heroes/<id>`，清单登记所有已支持键、面板顺序、筛选和参数，按需增加 `talents.json`、`signals.json`。参考 [sniper](../../../battle/heroes/sniper)。只为要处理的消息增加 [Java 实现](parser.md#专项文件)，单局实例保存本来源跨包状态。订阅函数只读观测，按协议输出结果。在对应的 `*Test.java` 写本来源的独立检查。
3. 新物品加入 `battle/items/item_<id>`。用完整内部名登记清单、`metadata.json` 和 `inventory.cjs`。参考 [item_blink](../../../battle/items/item_blink)。有解析行为时增加对应的 Java 类。分别验证转手、掉落、消耗、合成和已有状态，使用实体、所有者、控制者和事件时间匹配。涉及可选导出表时在本来源的 `android/` 声明校验器与反例。
4. 有战斗表现时在来源内实现 `index.js`、`status.js`、`view.js` 等实际需要的入口。将断言、样本和实录依赖放在来源内。构建工具按目录发现清单，独立运行器读取 `cases.json` 和相关脚本。修改全局协议时另写兼容测试、完整运行所有样本。
5. 先运行以下对应的入口，再按[测试说明](tests.md)从变更路径选取实际交互样本。确认同源事件只记录、统计和绘制一次。保存原始回执及代码提交号，最后复核旧录像及真实页面。

```sh
node scripts/build-player.cjs --check
python3 scripts/battle-tests/test_talent_sources.py --owner sniper
bash scripts/test-parser.sh HeroSniperReleaseTest HeroSniperParametersTest
bash scripts/test-parser.sh ItemBlinkReleaseTest
node scripts/test-battle-inventory.cjs --owner item_blink
node scripts/run-battle-tests.cjs --owner sniper --stage offline --out results/sniper
node scripts/run-battle-tests.cjs --owner item_blink --stage offline --out results/blink
```

| 并行任务 | 主要修改路径 | 需要对齐的接口 |
| --- | --- | --- |
| 单英雄或单物品 | 自己的来源目录及所需实录登记 | 已发布的原始事件、附表字段和交互事实 |
| 装备读取 | parser/replay/ReplayEquipment.java 与本模块测试 | 槽位顺序、完整句柄、可见性和采样时点 |
| 战争迷雾 | ReplayVision、web/battle/visibility.js 及对应安全检查 | 原始可见位、时间边界、允许向专项发布的数据 |
| 小兵和野怪 | ReplayLaneUnits、ReplayNeutralUnits、ReplayMapTracks、web/battle/units.js | 单位生存期、断点、压缩和正式地图查询 |
| 播放器 | web/replay/player/、web/battle-view/ | 画笔、时钟、镜头、样式装载与图层次序 |
| 战报 | ReplayStatistics、ReplayReport、web/replay/report/、web/replay/breakdown/ | 统计范围、事件顺序、去重及归属字段 |
| 集成 | 登记规则、生成工具和跨域测试 | 启动与关闭、冲突检查、缓存摘要、旧版兼容和验收数据 |

优先使用独立分支和工作树。约定接口后各自只提交所负责的路径。涉及多方的顺序、可见性或格式变更先给最小输入、期望输出和回归用例，再由一人整合。最后从干净目录构建，重新跑影响范围内的组合测试。发布包和全量清单由集成者统一生成。
