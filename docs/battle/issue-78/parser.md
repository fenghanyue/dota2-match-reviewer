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
