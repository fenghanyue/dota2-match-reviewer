# 录像解析器

桌面入口为 `parser/export-replay.sh`。Android 保持 `ReplayDemImporter` 的文件读取、压缩格式判断、导入进度和大小上限。两端调用 `parser/sources.py` 读取同一批源码和专项目录，生成构建目录内的 `parser.args` 与 `BattleProviders.java`。后者只做名称、数字表与实现之间的注册。正式包不带测试，运行时无需扫描源码或反射查找专项。

## 单局生命周期

`ReplayInput` 读取文件头的地图构建号和文件尾的阵容信息。仅 `dota_v7053` 到 `dota_v7057` 进入战斗回放。完整事件流只交给一个 Clarity `SimpleRunner`。每次导入创建新实例，结束时释放其文件和状态。静态目录提供只读索引。特殊技能规则的输入来自实际施法、实体和事件，初始名单只用于选择本局的英雄模块。

Clarity 在包尾顺序 0 刷新战斗日志。入口保留顺序 1 的帧处理，依次推进时钟、技能点、英雄快照、视野、战斗事件、地图单位和帧输出。最后一包在 `active=false` 后仍处理一次。包中的原始时间先按原精度计算，写入时再按原字段单位取整。输出阶段保持字典和事件的插入顺序。

| 文件或目录 | 读入 | 维护的状态或输出 |
| --- | --- | --- |
| ReplayInput、ReplayFields、ReplayEntities | DEM 文件头、尾、实体和字符串表 | 版本、句柄、阵营资源、坐标和原始名称 |
| ReplayClock | tick、游戏规则、暂停总计 | 开始与结束、暂停区间、比赛秒和毫秒 |
| ReplayRoster | 玩家资源、选定英雄和文件尾 | 十个槽位、选定实体、阵营和经去重的玩家信息 |
| ReplayScores、ReplayStatistics | 玩家资源、队伍统计和帧快照 | 击杀、死亡、助攻、经验、正反补、支援及对手击杀矩阵 |
| ReplayRespawn、ReplayObjectives | 复活倒计时、买活时间、公告及死亡日志 | 倒计时变化、买活、目标事件及原顺序 |
| ReplayEquipment | 原始物品槽和实体 | 背包、装备、中立装备、冷却与物品键。保留每次采样和遍历顺序 |
| ReplayVision | 双方原始可见位、当前英雄 | 各方独立最后可见时刻、等级与装备。位缺失与不可见分开 |
| ReplayAbilities、ReplaySkillLevels | 按钮、等级变化、已用技能点 | 技能栏、升级轨迹、按所属英雄决定的大招状态 |
| ReplayModifiers、ReplayUpgrades | ActiveModifiers 表、完整父实体柄 | 处理表索引复用和无法解码的记录，分发给具体来源，输出升级和永久状态 |
| ReplayCombat、ReplayReport、ReplayStatus | 原始日志及可见性 | 播放事件和战报专用事件。伤害来源、攻击者和实际目标保留各自字段 |
| ReplayFrames、FrameDelta、ReplayOutput | 完整帧、独立数据流 | 时间顺序、原有列位置、增量编码、限额 UTF-8 输出 |
| BattleFeed | 上述模块的只读查询 | 位置、阵容、时钟、可见位、升级状态和原始事件查询 |
| ReplayProfile | 作用域、事件数和模块注册记录 | 单次解析的独立诊断文件 |
| battle/各来源目录 | manifest.json 与原始证据 | 各自的大招判断、状态映射、升级、永久效果、技能与物品机制 |

## 独立运行

在仓库根目录使用 JDK 21、Python 3、Bash 和已固定摘要的 Clarity 依赖。设置 `CLARITY_DEPS_DIR` 可以复用依赖，设置 `REPLAY_TEST_CACHE` 可以复用测试编译结果。后者使用编译器版本、源码、生成的注册文件和依赖内容的摘要作为目录名。每次均执行断言。

```sh
export CLARITY_DEPS_DIR="$HOME/.cache/dota-clarity"
export REPLAY_TEST_CACHE="$HOME/.cache/dota-parser-tests"
bash scripts/test-parser.sh ReplayClockTest ReplayVisionTest ReplayEquipmentTest
bash scripts/test-parser.sh ReplayStatisticsTest ReplayOutputTest ReplayProfileTest
bash scripts/test-parser.sh
REPLAY_VERIFY_REPORT=1 REPLAY_COMPACT=1 bash parser/export-replay.sh game.dem.bz2 game.json
REPLAY_PROFILE=modules.json REPLAY_COMPACT=1 bash parser/export-replay.sh game.dem.bz2 profiled.json
cmp game.json profiled.json
```

`REPLAY_PROFILE` 对应 Java 系统属性 `replay.profile`。默认关闭。根作用域从读取头部计至输出完成，包含 Clarity 解码和序列化。桌面外部解压、JVM 启动和写入诊断文件本身单独计时。`totalMs` 包括子调用，`selfMs` 扣除直接子调用的整段时间。`share` 是自身耗时除以整段解析时间。`calls` 记录进入次数，`events` 累计传入的批量大小。同一事件可被多个订阅者观察，各模块事件数分别解读。`peakKiB` 读取 Linux 或 Android 的进程驻留内存高水位，系统不可用时保留空值。

### 桌面配对采样

从仓库根目录运行下列命令。`OLD` 为 13d3fb0 基线副本，`DEMS` 为校验过的五局原始压缩包所在目录，`OUT` 为新的结果目录。Linux 上的 `taskset` 用于固定 CPU 亲和性，可按主机实际核号调整。

```bash
taskset -c 0,1 python3 scripts/benchmark-replay-suite.py "$OLD" "$DEMS" "$OUT"
python3 scripts/battle-tests/test_parser_profile.py
```

一次编译两套代码，每局解压一次。程序按轮次轮换基线、新版默认、新版开启统计三个位置，每次都启动独立的 Java 虚拟机，使用两个可见处理器、1 GiB 堆上限与紧凑导出。每局九份输出的 SHA-256 必须相同。`rounds.jsonl` 记录每轮运行顺序、原始文件摘要、秒数、CPU 时间、进程峰值和输出大小。每个 `比赛号-轮次.json.gz` 含独立计时结果，验收时逐项检查耗时求和、启用清单、计数及来源明细。诊断时间开销使用同一场录像三轮开启与关闭的中位数计算。

## 7.42 证据订阅

专项目录的 `signals.json` 声明原始资源、实体或状态名称到来源的映射。构建器拒绝重复订阅和错归其它专项的键。精确名称编译成查表分支，在设备上按输入查找。现有三个资源名前缀及一个状态名前缀以最长匹配优先。每个来源在自己的 `*Definition.java` 中决定粒子尺寸、弹道宽度、天赋、单位匹配、状态和其他条件。只在识别到该来源时装载实现。无机制证据的历史键保留旧读取路径。每次导入的有状态数据与定义分开。

原始资源和日志技能键可能来自不同来源。底层分别传递两者，粒子所属专项先解释已有专属控制点，其余候选交回原技能。例见 [孽主专项反例](../../../battle/heroes/abyssal_underlord/HeroAbyssalUnderlordDefinitionTest.java)。在 `13d3fb0` 与迁移版本间探测 1,683 个键、402 个名称、多个距离和尺寸、已支持和未知版本，36,874 行结果的 SHA-256 均为 `fb1448f59cfb0af621a50b7d2affc7e39ca5927cf68c7f505b150b430e30e458`。

## 原始事件和注册

每局一个 `BattleRegistry`。构建时以专项目录里的 `*Events.java` 生成工厂入口，出现该来源时执行一次 `install`。构造期间从注册表取得声明的输入和输出端口，运行期间只保留该专项所需的引用。重复的初始阵容、物品、技能或原始记录都复用同一个实例。`BattleRoute` 从实际技能键定位处理者，`BattleSignal` 支持一条记录的多个有序订阅。订阅时才排序，派发过程中激活新模块会产生下一次使用的快照。每场结束后丢弃整组实例。测试入口为 `bash scripts/test-parser.sh BattleRegistryTest`。

| 输入或输出 | 职责 |
| --- | --- |
| BattleInput、BattleEvidence | 原始实体、坐标、出现时刻、句柄、槽位、独立记录类型 |
| BattlePositions | 每个位置序列的时间、可见位和压缩断点 |
| BattleCommands、BattleCombatLog | 保留有序指令、日志和开局包 |
| BattleLaunchInput、BattleStatusInput | 原始发射、线性运动、状态表、移除序号和新建实体 |
| BattleCastIndex | 按按钮查找已观察释放，记录同一句柄已学习的天赋 |
| BattleJournal | 旧格式字典、事件数组、诊断计数、点数和总记录数上限 |

## 战斗消息的顺序

`BattleExport` 仍是 Clarity 监听器。它保留原注解和参数，将消息按类型交给以下独立对象。每个处理对象在本局初始化时拿到所需的端口。事件处理期间使用直接引用。表格按包内依赖排序，跨包只保留未结束的观测、有限时窗和输出所需的序列。

| 模块 | 输入 | 输出与生命周期 |
| --- | --- | --- |
| BattleOrderPackets | 单位命令、按钮自动施放和备用状态位 | 原始指令队列、待选点和按钮变化。释放专项决定某条命令是否可作为证据 |
| BattleCombatPackets | 开局、进行中和结束包的日志 | 暂存原时间和可见位，按原日志顺序分派释放、伤害、治疗、死亡和状态 |
| BattleObjectiveLog | 建筑及肉山实体、生命变化、死亡记录 | 唯一匹配时写入坐标。保留歧义计数，包尾保存上次生命值 |
| BattleCopyPackets | 父句柄、创建者、实际操作者、模型和阵营 | 分派创建、采样与结束，原有幻象和阶段行保持顺序 |
| BattleChannelPackets | 引导字段变化、已删除句柄 | 仅对变化按钮和打开状态投递开始、进行和结束通知 |
| BattleLinkDispatch、BattleModifierPackets | 完整状态表、回收的索引、已结束序号 | 端点证据按原两遍顺序处理。相同状态序号的关闭先于新状态生效 |
| BattleEntityPackets、BattleMotionDispatch | 单位创建、删除、变化、声音、运动观测 | 在发射消息处理后才清除同包已删除实体的最后位置 |
| BattleParticlePackets、BattleRegionDispatch | 粒子编号、控制点、单位位置和可见位 | 包内顺序为采样、移除通知、控制点投递、发射处理、关闭记录。专项掌握判断和结束时刻 |
| BattleProjectilePackets、BattleLaunchDispatch | 发射、原点、速度、躲避和移除消息 | 按技能、资源或原单位标识派发。每个打开句柄仅调用创建者的更新和关闭方法 |
| BattleObjectDispatch | 同一 tick 的事件队列与有序订阅 | 依次协调上面各阶段，最后清空已投递的队列 |
| BattlePositionPackets | 十名英雄的位置、视野、生命及装备槽读数 | 记录轨迹和生命变化，遵循原有装备观察节奏 |
| BattleSummary | 打开记录、原始日志、输出缓冲、字典 | 收尾一次，按原有次序写出字典和可选字段 |

## 专项文件

`manifest.json` 登记键和参数，`signals.json` 登记资源和原始订阅。各专项按需包含下列类。需要共享同一份私有证据的处理函数可在本专项 `Events` 内实现。构建器按源码后缀发现入口。跨专项只传递事实和带来源的事件。

| 后缀 | 本专项决定的内容 |
| --- | --- |
| Definition、Panel | 版本对应的证据、测量、范围、天赋、先天及大招展示 |
| Release、Channel | 订单匹配、实际施法者、延迟指令窗口、引导与中断 |
| Observed、Region | 状态与地图单位绑定、范围的开始、每次采样、终止或截断 |
| Tracker、LinearTrace | 发射证据、追踪或直线运动、消失、命中和落点 |
| ControlPoints、Effect、Contact | 粒子控制点、创建和消失、伤害及治疗日志归属 |
| Events | 该来源特有的状态机、衍生事件和交互 |
| ReleaseTest、ReplayTest 等 | 该来源的构造、边界、反例和旧规则断言 |

没有可识别键的原始观测与历史键进入 `battle/events/events_legacy`。例如粒子刚出现时只有资源名，若后续控制点和在场证据识别出来源，后续投递转到实际专项。保留缺失证据的读取行为，避免用阵容猜施法者。

## 诊断口径

按局生成的 JSON 中，`modules` 给出每个阶段，`owners` 汇总每个专项。专项 A 调用 B，B 再调用 A 时，两个 A 的自身时间都计入 A，A 的包含时间只累计最外层区间。调用次数与事件数按每次实际接收计。各行的 `share` 使用未舍入纳秒计算。叠加不同阶段或不同专项的 `totalMs` 会重复计算子调用。

- `observed` 包括从阵容、技能栏、物品、日志或事件识别的来源，包括只有目录记录的来源。
- `installed` 只列出成功进入专项工厂的键，单局对同一键最多一次。
- `executed` 列出安装以外有计时调用的键。按阶段和归属检查次数时可用 `modules`。
- `active` 是上述安装或执行过的键。`inactive` 是登记集合的补集。未知历史事件的耗时单列在 `event.legacy`，不占英雄或物品名额。

## 隔离验证

每个专项在自己的清单里声明技能及天赋。数值天赋可能属于多位英雄。对有独立事件证据的键，在本英雄已列出的 `talents` 中选出并填入 `eventTalents`。上古巨神的 `special_bonus_cleave_40` 是一个例子。重复归属会使构建失败。来源与实际施法者仍然分开。

`check_parser_isolation.py` 检查 Java 代码对其他来源类型的直接引用，跳过注释和原始事件名称。附加 `--without` 后在临时目录创建独立的文件树，仅链接保留的专项目录，重新生成注册表和编译代码，运行所有剩余专项的构造测试、注册、调度及计时测试。传入无关录像和基线导出时还逐字节核对该局。工作区原文件保持原样。

```bash
python3 scripts/battle-tests/check_parser_isolation.py
python3 scripts/battle-tests/check_parser_isolation.py \
  --without queenofpain --without magnataur \
  --dems "$DEMS" --reference "$BEFORE" --id 9165249190
```

在 9165249190 上执行上面的命令时，去掉两个未参与该局的英雄后剩余 837 项。桌面导出与 13d3fb0 的 16,009,242 字节完全相同，[原始结果](results/removed-owners.json)中含比较摘要。

对保留祈求者的同一局，进一步移除帕吉、沉默术士、军团指挥官、深渊之刃和血精石。839 个可登记来源中保留 832 个，重新编译后的剩余单来源测试、启动与订阅测试、计时测试通过。该局导出仍为 16,009,242 字节，[摘要和移除名单](results/removed-with-invoker.json)与基线逐字节比较结果一并保留。需要同时存在多个参与方的交互测试在完整安装上另跑。

```sh
python3 scripts/battle-tests/check_parser_isolation.py \
  --without pudge --without silencer --without legion_commander \
  --without magnataur --without queenofpain \
  --without item_abyssal_blade --without item_bloodstone \
  --id 9165249190 --reference "$BEFORE" --dems "$DEMS"
```

完成信使交接登记后，两组均重新构建解析器并从同一份原始录像导出。相对于[此前移除两个来源](results/removed-owners-838.json)和[移除七个来源](results/removed-with-invoker-838.json)的两次运行，注册数各增加 1，四次输出的大小和 SHA-256 均相同。

### 旧事件路由的反例

[单独核验程序](../../../scripts/battle-tests/ParserRouteAudit.java)按本次[来源清单](sources.tsv)取出 381 个已迁移的战斗来源。在全新会话加载这些来源并检查每个具有历史兼容入口的路由。测试侧读取订阅表，生产代码继续使用普通的按键查询。这个范围固定于本次迁移快照，新增来源可以按自身需要订阅消息。

- 15 条入口合计 5,715 个直接登记，缺失 0。覆盖施法与订单、区域、引导开始与结束及模式、状态、伤害或治疗、粒子控制点和更新、直线发射与终止及截断、追踪发射。详见[逐路计数](results/parser-routes.tsv)。
- 分别保留英雄、物品、其他单位的目录键，再单独去掉该来源的安装动作。三次均检出对应来源的所有缺失绑定，其他来源保持完整。用这组反例防止误把历史兼容入口当成正常的来源实现。
- 这是订阅是否完整的检查。每个技能如何响应事件、哪些时刻该出现图标或隐藏位置，仍由来源测试及实录核对。

```sh
node scripts/run-battle-tests.cjs --module parser-routes --stage offline --out results/parser-routes
```

## 独立测试入口

在仓库根目录执行单个 Java 类或指定多个类。测试会启用 Java 断言。设置 `REPLAY_TEST_CACHE` 后会按编译器、全部源代码和依赖的内容复用编译结果。校验代码每次都会执行。用 `node scripts/run-battle-tests.cjs --list --module parser-abilities` 查看对应的脚本、依赖文件和实录范围。

```bash
bash scripts/test-parser.sh ReplayAbilitiesTest ReplaySkillLevelsTest
bash scripts/test-parser.sh ItemAghanimsShardTableTest
node scripts/run-battle-tests.cjs --module parser-modifiers --stage offline --out results/modifiers
```

| 模块参数 | 独立测试 | 关注的边界 |
| --- | --- | --- |
| parser-roster | ReplayRosterTest | 实体索引复用、别名、阵营和选中回调 |
| parser-buildings | ReplayBuildingsTest | 建筑身份、稀疏快照、位置、可见位和顺序 |
| parser-respawn | ReplayRespawnTest | 买活瞬间、重复更新、复活倒计时延迟 |
| parser-objectives | ReplayObjectivesTest | 比赛前后、同刻多条日志和多个同名角色 |
| parser-abilities | ReplayAbilitiesTest | 阵容外按钮、隐藏槽和冷却变化 |
| parser-skill-levels | ReplaySkillLevelsTest | 实际更新字段、技能点证据和开局前学习时间 |
| parser-frames | ReplayFramesTest | 首末帧、跳过采样、压缩掩码、空槽和数组长度变化 |
| parser-combat | ReplayCombatTest | 偷取标志、隐藏状态、可见位和开局前 90 秒边界 |
| parser-purchases | ReplayPurchasesTest | 购买值名称、重复合成、实际攻击者和控制者 |
| parser-modifiers | ReplayModifiersTest | 缺失词典、损坏的二进制记录、空值恢复和索引复用 |
| parser-cycle | BattleCycleTest | 开局、正常包、合成末包的回调顺序，删除观察保留到位置采样完成 |
| parser-input | BattleInputTest | 施法单位、控制者、队伍、句柄索引和序号、同名英雄歧义 |
| parser-journal | BattleJournalTest | 名称和诊断字典、记录与采样点上限、下一局空状态 |
| parser-positions | BattlePositionsTest | 四舍五入、共线压缩、170 毫秒分段、视野突变及最终时间回退 |
| parser-modifier-packets | BattleModifierPacketsTest | 重复记录、同一目标上多个来源和表索引复用 |
| parser-order-packets | BattleOrderPacketsTest | 过滤开局前字段、同一按钮多次变化和命令窗口 |
| parser-projectile-packets | BattleProjectilePacketsTest | 原始发射和销毁包、位置精度、缺原点以及躲避消息的实体身份 |
| parser-catalog | BattleCatalogTest | 目录只读性、技能归属索引、地图版本上下限和逐局禁用规则 |
| parser-combat-packets | BattleCombatPacketsTest | 开局与晚到日志、阵容外来源、命中记录保留边界和末包 |
| parser-objective-log | BattleObjectiveLogTest | 同名目标歧义、死亡时的位置及存活区间 |
| parser-particle-packets | BattleParticlePacketsTest | 绑定和控制点分发、销毁去重与包末清理 |

`ReplayPackets` 提供稀疏的 Clarity 输入，测试使用实际 Source 2 字段路径和二进制状态记录。神杖、神杖福佑、魔晶、银月之晶、军团指挥官、帕吉、沉默术士的永久效果断言分别保存在各自目录的 `*TableTest.java` 中。

### 专项参数与初始状态

在 128 位英雄与 15 个有原始参数的物品目录内分别维护 `*ParametersTest.java`。期望值取自 13d3fb0 的 `BattleCatalog` 逐级查询和 `ReplayExport` 的大招名单与冷却判断。每一项都直接写在所属专项的测试里。覆盖 129 个先天技能归属、100 张范围表、29 张引导时间表、13 个天赋加成、123 个主动及 9 个纯被动大招。等级从 -1 到 10，含未学习、越界及单值参数。天赋加成同时检验学会和未学会两种输入。

狙击手另用独立状态包覆盖开局已存在的瞄准镜、自身施加、技能栏归属、层数变化、句柄复用、重置与录像结束。可按下例只运行该英雄的两项测试。

```sh
bash scripts/test-parser.sh HeroSniperParametersTest HeroSniperInnateTest
```

## Android 录像库

Android 8 及以上设备可直接读取 JSON。每份文件创建独立的流式校验会话。验证和摘要读取不加载 Clarity。下表的类在 `android/src/io/github/fenghanyue/dotareplay` 或其 `library` 目录下。

| 模块 | 输入 | 责任与输出 |
| --- | --- | --- |
| ReplayDemImporter | DEM、BZip2 或 Zstandard | 大小限制、解压、Source 读入和取消，复用一次解析 |
| ReplayFileValidator、ReplayJson | JSON 字符流 | 字段、类型、嵌套深度及安全边界 |
| ReplayEncoding、ReplayChecks | 一份文件的记录及前向引用 | 按原错误顺序复核总时长、记录数、采样点与索引 |
| ReplayFrameEncoding、ReplayCreepEncoding | 原始帧、压缩差量与单位轨迹 | 行宽、重复、掩码、生命区间和位置 |
| ReplayBattleEncoding、ReplayMapPickups | 战斗通用字段和地图拾取字典 | 引用有效性、基本行结构和字典绑定，按字段分派可选表 |
| 专项子目录 `android/` | `encoding.json` 与逐行读取器 | 该来源的行结构、边界及降级保护标识。例如熊灵的多段存活区间由德鲁伊读取 |
| ReplayPeople、ReplayUpgradesEncoding、ReplayFeatures | 选手、战绩、升级与目标记录 | 紧凑卡片所需字段和可用功能标识 |
| ReplayIndexReader、ReplayCard | 已校验的导出文件 | 目录卡片及原生版本，保留导入时间 |
| ReplayLibrary | 待发布文件、已存文件和本机偏好 | 原子替换、去重、升级保护、收藏库索引和播放进度 |

`android/replay_sources.py` 按目录生成构建期字段分发表。APK 和设备测试读取相同的声明，测试类仅在 `--tests` 时加入。旧版不含可选表的录像仍按原流程导入。设置 `ANDROID_TEST_RUNTIME_JAR` 为脚本所列 Android 14 Robolectric 运行库，脚本在编译前校验 SHA-256。

```bash
bash android/test/run.sh
bash android/test/run-library.sh --owner sniper --owner item_aegis
bash android/test/run-library.sh --module stream --module frames --owner invoker
bash android/test/run-library.sh "$AFTER/9165034472.json" "$AFTER/9165559999.json"
```

`--module` 与 `--owner` 可以重复和组合。每次只编译一次 Android 录像库。省略两个选项会执行全部构造测试，文件路径参数会追加逐份导入、重启、恢复进度和单局删除校验。

| 独立入口 | 关注点 |
| --- | --- |
| `--module stream` | 流式 JSON 深度、非法标识、时间上限的错误顺序、前向引用、35 万条记录及 260 万个采样点的边界 |
| `--module frames` | 原帧与差量帧、单位轨迹、错误输入、版本范围、升级与降级保护 |
| `--module metadata` | 选手、战绩、队名及比赛索引保真，已知字段的修正与保护 |
| `--module storage` | 旧目录迁移、写入失败、重启恢复、去重与单局操作 |
| `--owner invoker` | 祈求者最终选择和过程记录，包括先读到升级后读到英雄名的情况 |

`ReplayUpgradeDetail` 仅声明验证方法与索引标识的返回值。可选升级状态由相应的 `android/encoding.json` 登记。遇到祈求者的特殊状态时，`HeroInvokerEncoding` 验证英雄名并返回原有精度标识。通用读入器按槽位暂存验证器引用，等到英雄表、升级表都到齐后再做交叉校验。

### 原始样本的专项验收

`parser/verify-sample.py` 验证 9165034472 的文件大小、时间顺序、身份、单位生命周期与整局统计，按专项加载同名的 `verify_9165034472.py`。每个专项自备 `verify(replay)` 和 `invalid(replay)`。完整检查对照 [原验收清单](../../../samples/9165034472-owners.txt)，遗漏任意既有检查会失败。可按内部名独立执行或组合执行。

```bash
python3 parser/verify-sample.py "$AFTER/9165034472.json"
python3 parser/verify-sample.py "$AFTER/9165034472.json" --owner sniper --owner item_blink
node scripts/test-battle-inventory.cjs --owner item_blink --owner item_ward_dispenser
```

[旧版和新版反例对照](results/fixture-contrasts.tsv) 使用同一份 8,903 帧、24,909 条事件的实录。先在内存展开差量帧，逐项替换一个专项的观测值，分别交给 13d3fb0 和当前完整校验器。两者都接受原样本，均拒绝 10 位英雄和 16 件物品各自构造的损坏数据。每次构造均保留原样本，整轮检查前后再次比对摘要。

每件物品另有 `inventory.cjs`，按旧版实际输出分别记录排序、筛选、购买说明、目录在线与离线的名称和图标。省略 `--owner` 逐项跑完 566 件物品的正例与反例。物品在战斗地图上的既有表现由同目录的战斗测试单独验证。

### 状态归属、升级和专用栏的诊断

世界事件的原始记录可带有正负标记而缺少施法者。`battle/events/events_runes`、`events_structures` 和 `events_status` 分别在 `feed.json` 声明 2、2、4 个标记。构建期与专项状态放在同一个按原始键查询的索引里，重名会报错。只有明确记录施法来源的数据才能归到英雄或物品。三个目录分别持有正例、错误后缀和空键反例。

`upgradePanel` 统计本局英雄对神杖、魔晶面板的处理，`hasUpgrade` 单独归到相应物品。英雄和物品保留各自的永久效果记录方法，`permanent` 在确实收到所属状态时计时。传送卷轴的专用槽位读取在匹配物品后才记入 `slot`，空格、失效句柄和其他物品均不触发该计时。原始槽位请求次序由 `ReplayEquipmentTest` 逐一比对。

```sh
bash scripts/test-parser.sh HeroInvokerReplayTest ItemUltimateScepter2ReplayTest ItemTpscrollSlotTest
bash scripts/test-parser.sh InventoryInteractionsTest
bash scripts/test-parser.sh WorldRunesFeedTest WorldStructuresFeedTest WorldStatusFeedTest
```

`InventoryInteractionsTest` 按旧套件的同一组输入验证六种并存的永久记录、神杖赠送与消耗、祈求者的两个选择以及普通英雄状态。单项断言只依赖自己的输入，交互断言在完整集成和相应来源的增量测试中执行。

### 防止规则回流

`node scripts/run-battle-tests.cjs --module parser-isolation --stage offline --out "$WORK/isolation"` 同时运行两项静态检查。第一项核对 Java 类是否跨专项互相引用。第二项从各专项目录提取英雄、技能、物品、事件天赋和相应修饰器的完整键，在公共 Java 和 JavaScript 运行文件内查找写死的字符串。构建产物、静态天赋数据、测试夹具和纯原始格式标识分别用构建检查、天赋校验和测试用例核对。拼接出来的名字与只涉及数值的判定仍需要代码复查、删除演练及真实录像验证。
