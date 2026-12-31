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
