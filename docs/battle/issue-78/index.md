# 回放场景索引

场景索引把一局录像已导出的原始记录变成指定毫秒、视角和筛选设置下的地图数据。基线为 [13d3fb0](https://github.com/fenghanyue/dota2-match-reviewer/commit/13d3fb0411a32e19add21643a75953ef4d528b49)。本次沿用 `battle.version === 1`、旧录像缺字段时的兼容行为和已有画法。

## 从集中判定到按来源分发

基线的 `web/battle.js` 同时处理原始表校验、阵容、筛选、可见性、时间索引、几百种实际机制和逐帧输出。另有八份独立脚本，其中一份同时处理玛西、魅惑魔女、谜团。各类事件经过同一批按名字判断的分支。

```mermaid
flowchart LR
    subgraph Before["原版"]
        A[原始表和已配对状态] --> B["battle.js 中的条件分支"]
        C[八份附加脚本] --> B
        B --> D[视角场景]
    end
    subgraph After["专项版"]
        E[一次读取的原始表] --> F[表结构与索引校验]
        H[阵容和实际来源] --> G[本局注册与分发]
        F --> G
        G --> I[英雄自己的 index.js]
        G --> J[物品自己的 index.js]
        G --> K[单位或独立事件的 index.js]
        I --> L[时间与原始记录引用]
        J --> L
        K --> L
        L --> M[当前时刻命中的专项回调]
        N[基础视野约束和播放设置] --> M
        M --> O[按原顺序合成场景]
    end
```

`battle/heroes` 的 128 个英雄、`battle/items` 的 171 个物品、`battle/units` 的 81 个单位或其他来源各自拥有 `index.js`。这 380 个来源覆盖已有实现及其在旧版可接收的记录形态。另有六个事件模块负责实际无主的事件或历史兼容。目录中仅列名、未开发的其他条目继续保留清单。

原解析器可以根据实际日志、实体和粒子为同一来源输出不同形态。例如旧 `BattleExport.java` 第 441–451 行基于按钮变化记录动作，第 10212 行起基于引导开始时间记录引导。场景专项各自保留对施放、动作、区域、飞行、命中、引导和状态的接收能力。47 个来源还处理位移，7 个来源处理连接。只有实际输入的记录才会触发相应处理。这样的覆盖也保留了旧版统计表中缺失的美杜莎罗网箭阵区域、散魂剑等物品的命中和帕吉肉钩拖拽。

## 入口与职责

以下文件名相对于 `web/battle/`，另有完整路径的条目除外。表末的验证名对应下方的直接运行命令。

| 模块 | 输入 | 输出与生命周期 | 独立验证 |
| --- | --- | --- | --- |
| `web/battle.js` | 单局录像、状态、公告、塔和附加观测查询 | 初始化各职责，返回该局模型和保留的播放器接口 | 构造、对照 |
| `registry.js` | 目录键、来源别名、订阅字段、实际阵容和录像字典 | 按键查来源，首次使用时创建无录像状态的定义，逐局建立参与者集合 | 路由 |
| `validation.js` | 原始表、时长和玩家数量 | 校验时间、坐标、记录量和引用，再交给字段所属来源验证扩展数据。失败给出字段与序号 | 构造、切片 |
| `input.js` | 原始表、配对状态和选择的图层 | 解码轨迹，索引原始对应关系、私有计数和公告位置，按局缓存已发布的观测值 | 构造、对照 |
| `timeline.js` | 毫秒区间、采样点、回调 | 按秒分桶，长区间单存，提供二分查询、插值和专项给出的短区间补帧条件 | 路由、切片 |
| `units.js` | 兵线、野怪各次生存期与完整句柄 | 按时间和图层返回原始单位快照，区分句柄复用前后的生命期 | 构造、对照 |
| `visibility.js` | 阵营、原始可见掩码、位置和所属来源追加的限制 | 每局的可见性查询，跨迷雾边界停止插值，敌方不可区分的实体仅以匿名位置参与 | 构造、切片、对照 |
| `settings.js` | 旧偏好、专项声明、已见事件和当前视角 | 保留 `replay.map.v1` 和菜单顺序，调用所属来源的默认值、分类和显示条件 | 构造、对照 |
| `dispatch.js` | 原始记录与配对状态 | 逐局分组、实例化、绑定只读查询并分发。按原始行号交付，按当前帧申请汇总 | 路由、双区域 |
| `scene.js`、`layout.json` | 时间、视角、已发布的图形数据和字段声明 | 创建兼容旧版的输出结构，合并当前帧图层，维持同一时刻的输出顺序 | 双区域、对照 |
| `battle/<目录>/<来源>/index.js` | 该来源的记录与显式提供的查询、筛选和时间接口 | 本来源私有的参数、验收条件、时间窗口、显示内容和帧内状态 | 单来源构造、实录、对照 |
| `scripts/bundle-battle-index.cjs`、`scripts/bundle-labels.cjs` | 源文件、清单和字段布局 | 校验注册、生成静态路由和空场景结构，写出离线脚本 `web/battle-index.js` | 构建、路由 |

### 一局录像如何运行

1. 构建时收集每个目录的 `manifest.json` 和手写 `index.js`。清单提供技能键和专属天赋键，注册声明可补充 `aliases`、`fields`、`globals`、`objectives`、`outputs` 等。构建脚本实际运行注册表，逐个核对完整键、来源及字段冲突，再原子替换离线脚本。播放器加载脚本时只登记元数据与工厂。构建产物由开发、测试和打包入口生成，分支提交包含源码。
2. `BattleIndex.owner(key)` 优先使用完整键。导入的旧修饰器名可按别名和已有前缀回溯。`BattleIndex.involved(data, publicEvents)` 纳入阵容、技能与物品字典、购买、技能学习、伤害、原始表和状态事件。缺字典的旧数据还读取开局及后续帧装备、最后所见、两格中立装备和传送卷轴槽位。`model.active` 记录相关来源，`model.modules` 只列出实际开启的索引实例。两帧之间合成或消耗的物品也能参与索引，单凭购买记录不会产生施法或显示效果。`diagnostics.unassigned` 中未归属的记录保留作测试线索。
3. 同一条施法记录 `c` 用 `names[c[1]]` 决定机制来源。施法者与目标槽位分别是 `c[2]`、`c[3]`。施法实体、能力、目标的完整句柄保留在 `c[5..7]`，控制玩家在 `c[12]`。非选中单位还可有日志对应槽位 `c[22]`、单位名引用 `c[23]` 和所有者槽位 `c[24]`。这些字段保持独立。拉比克偷取、变体精灵复制、反弹、幻象和召唤物都可能使机制来源与实际单位不同。
4. `open()` 每局只为相关来源调用一次。每个来源拿到独立的只读记录列表，`rows.castEntries` 保留原始施法行号。原始记录作为公共事实读取。需要关联其他技能时使用 `queries` 发布读取函数。调度器拒绝重名，并在分发前冻结 `facts`。状态修正入口 `refine` 和菜单注册限制在所属来源。显示旧图标与真实来源不一致时保留状态的 `sourceKey` 路由。筛选面板逐条调用本局对应实例的 `hideButton(key, cast)`，例如海民滚雪球的二次按钮配对集合只留在海民实例里。
5. 分发顺序沿用旧版的准备阶段、状态、公告、施放、动作、连接、区域、引导、飞行、位移和命中。`index.before()` 指定原生扩展表与这些记录的先后关系。`index.add()` 只登记区间、原始行和所属来源的回调。区间左闭右开，查询依据目标时刻，倒放和重复跳转保持同一结果。
6. 帧循环调用时间命中的回调和本局激活的附加轨迹。专项用 `index.request(frame, phase)` 请求本帧的 `after`、`summary` 或 `finish`。同一请求重复出现只登记一次。谜团与虚空假面分别使用私有区域计数，祸乱之源与寒冬飞龙也只在自己的帧内保存待处理数据。原有专用绘图按 `model.heroRules` 顺序交给显示层，以 `drawWhen` 标明所需非空字段。
7. 换局时建立新模型。旧模型不持有新局的偏好、状态、索引或观测缓存。开启 `?profile=1` 或 `ReplayProfile.start()` 后，`index.*` 记录各职责，`hero.<id>.index`、`item.<id>.scene` 等记录来源的调用次数、事件数、自身与总耗时。跨来源查询记在提供者的 `query`，专项视野限制记在 `visibility`，短区间补帧候选判定记在 `playback`，扩展字段和行级专项校验记在 `validate`。关闭时直接走处理函数。

### 公共部分与历史约定

- 可见性底线只依据原始掩码、阵营、轨迹连续性与匿名实体约束。何时隐藏施法者、禁止显示某个状态、控制是否受免疫区间影响等条件放在所属来源的 `policy` 和展示函数中。
- 撼地者的沟壑、余震与[朗戈](../full-map/largo.md)的蛙力千钧沿用同一旧样式名 `shaker-stun`。来源可见时由真实技能选定绘图专项。来源隐藏时两个专项各自提供图标和避让选项，保留匿名「眩晕」与倒计时。两种登记顺序、地图左边界避让、三视角与回拖合计 420 个场景通过检查。隐藏来源时误加非枚举来源名的反例会被拒绝。
- `BattleIndex.create` 的第五个参数可以是按来源查询附加观测的函数。祈求者通过 `supplement('invoker')` 读取既有祈唤结果，同时接受旧页面传入的 `Map`。`model.capabilities` 是由各来源从本局原始表声明的只读能力表，原先可直接读取的字段仍保留。
- 区间、存储、筛选控件和合成器保留旧格式。图层中同一施法实体与同一能力句柄的开关标记按原顺序解决重复，已显示的物品与同槽同技能状态按原界面约定去重。各来源决定写入哪些标记。空数组、空映射、可空字段及顺序属于旧场景的数据合同，例如熊灵字段的缺省值由来源声明提供。
- `battle/events/events_attack` 接收无技能键的普通攻击。`events_replicas` 处理缺少专属来源的复制体，保留旧版缺键时的筛选兼容。`events_world` 处理死亡、塔、兵营、肉山和买活。不朽盾的拾取、掉落和破盾判定归 `item_aegis`。
- `events_structures` 与 `events_runes` 处理没有技能来源的建筑和符文记录。`events_legacy` 仅承接旧数据中没有已注册处理者的记录和未知键的菜单兼容。已注册来源缺少接收函数时，开启分析的对照测试会报告 `unhandled`，避免静默漏掉旧表现。
- 离线脚本仍包含各来源的源文本和元数据，存在加载与编译成本。构建时只在 JavaScript 解析器确认可安全改写的字符串位置使用等值 Unicode 转义。生成副本去掉行首缩进并保留行号，遇到模板、跨行字符串或 Unicode 行分隔符则原样保留。完整字典的菜单查询也会读取当前局外技能的静态配置。战斗实例数与脚本内已登记的定义数分别统计。

## 验证入口

在仓库根目录运行下列命令。构建时校验文件、重复注册与字段冲突。路由测试同时检查两局共存、删除无关模块、开关分析、重复请求和错误归属。精确比较器的反例覆盖对象顺序、空数组槽、浮点数、映射、集合与定长数组类型。

```sh
node scripts/build-player.cjs --check
node scripts/bundle-battle-index.cjs --check
node scripts/test-battle-routing.cjs
node scripts/test-battle.cjs
node scripts/test-battle-fixtures.cjs
node battle/heroes/enigma/areas-test.cjs
node battle/heroes/largo/hidden-stuns.cjs
node scripts/test-battle.cjs --owner faceless_void --owner enigma
node scripts/test-battle-faceless-void.cjs "$EXPORTS"
```

`$BASELINE` 指向 13d3fb0 的独立工作树，`$EXPORTS` 为基线紧凑 JSON 所在的绝对目录。下列命令让两版页面读取完全相同的单局输入。加入 `--after "$CURRENT_EXPORTS"` 可以再比较迁移后的独立导出目录。末尾给出比赛号并对应修改 `--count` 即可只复测指定录像。

```sh
node scripts/compare-battle-index.cjs --baseline "$BASELINE" --catalog
node --max-old-space-size=2304 scripts/compare-battle-index.cjs \
  --baseline "$BASELINE" --input "$EXPORTS" --count 165 --profile \
  --out docs/battle/issue-78/index-scenes.tsv
```

`--catalog` 在独立进程核对筛选，逐局对照仍按实际参与者初始化。取 7.42 清单、原版状态目录、播放器中的修饰器名与归属键的并集，包含样本中出现 0 次的名称。对每个名称比较状态分类、优先级、筛选模式和原版修饰器组合的计时结果。5,239 个名称、267 条状态目录记录及 2,184,560 次查询一致。此检查曾发现 `special_bonus_unique_omniknight_guardian_angel_duration` 旧键的默认分类差异，现由全能骑士专项保留兼容别名。

对照从真实页面加载脚本，先比配对状态、筛选目录、默认值、分类和计时规则。三种视角下分别在开局、末尾和中途重新打开筛选。每局取起止边界、按事件时间分位选出的 240 个附近时刻、均匀分布的 240 个时刻。去重后按固定顺序打乱，再重复最初 10 次查询。默认和全选两种设置均检查三种视角，逐字段比较整个场景和短区间补帧。默认设置下另逐人比较位置、可见性、伪装起点、存活与私有计数。包含兵线和野怪的录像在两种设置的全图视角都比较单位快照。逐帧对象比较使用精确值并保留字段存在性和顺序，覆盖 `Map`、`Set`、`undefined` 和 `-0`。这是场景数据对照，页面绘制与设备帧率另行验收。

`MATCH` 表示所列查询全部一致。`DIFF` 给出首处差异和位置。`BOTH_REJECTED` 单列两版在载入阶段以相同错误拒绝的录像。命令分别以 0、1、2 退出，存在差异时优先返回 1。分析开启时核对建模次数、场景、补帧与菜单查询次数、全部已装入专项的测量记录。重复或缺失的记录都会使对照失败。再用测试侧基于原始记录的来源索引交叉核对阵容外调用，统计对象为索引构造、专项校验、状态跟踪、场景回调、补帧、视野与跨来源查询。

### 独立移除演练

在隔离副本同时移出痛苦女王和马格纳斯的完整目录，再重建播放器。潮汐猎人、裂魂人和祈求者的专项测试均通过。录像 `9165249190` 的阵容和关联记录均无这两位英雄。与同版本完整播放器逐项比较，2,994 个场景、2,994 次补帧查询、74,850 次人物查询和 9 次筛选结果完全相同。移除后的模型实际启用 10 个英雄、51 个物品、22 个其他来源、5 个独立事件模块，无关英雄索引调用为 0。该演练验证前端场景、播放查询和筛选。带专属输出字段的来源连同字段声明一起移除时，已删除来源的静态空字段和菜单也会消失。

以下命令只在新建的临时副本中移出目录，`$EXPORTS` 使用绝对路径。

```sh
node scripts/build-player.cjs --if-needed
complete="$PWD"
sample=$(mktemp -d)
cp -R web battle scripts "$sample/"
mv "$sample/battle/heroes/queenofpain" "$sample/removed-queenofpain"
mv "$sample/battle/heroes/magnataur" "$sample/removed-magnataur"
(
  cd "$sample" &&
  node scripts/build-player.cjs --if-needed &&
  node scripts/test-battle-tidehunter.cjs &&
  node scripts/test-battle-spirit-breaker.cjs &&
  node scripts/test-battle-invoker.cjs &&
  node scripts/compare-battle-index.cjs --baseline "$complete" --input "$EXPORTS" \
    --profile --count 1 --out "$sample/omitted.tsv" 9165249190
)
```

### 既有反例 9165190982

基线紧凑 JSON 的 SHA-256 为 `26b1d87786d77dfbf3d773bebb169eab99502dfeb9256688d683f677cdab8feb`，原始 `9165190982_442603706.dem.bz2` 为 `d904b1e36546904312cc6f795cb34c51079d2c26a6e55644fee43b0cbe13494f`。两版都报告「战斗数据 phoenixCues 第 86 条 损坏，请重新解析」。

`phoenixCues[85]` 的烈日炙烤从 1,077,867 毫秒开始，引用 `casts[999]` 的 1,077,900 毫秒。施法记录晚了 33 毫秒。原版 `parser/BattleExport.java` 第 5742–5747 行用当前时间写入提示，第 5604 行经第 624–633 行按邻近施法查找，原有上限判断允许负时间差。原版 `web/battle-phoenix.js` 第 28–31 行与专项 `battle/heroes/phoenix/index.js` 的 `validate` 都要求施法时间至多为提示开始时间。以下命令可在原版复现。

```sh
(cd "$BASELINE" && node -e "require('./scripts/test-battle.cjs').load(require(process.argv[1]))" "$EXPORTS/9165190982.json")
```

整局共有七条光束在对应施法日志前 33 毫秒开始，来源槽位和句柄均相同。原版已允许烈日炙烤以 `-1` 表示无有效引用。提交 `708a7c06` 的凤凰解析专项使用这一表示。校验规则保持原样。

| 提示序号（从 1 起） | 原施法索引 | 光束首帧（毫秒） | 日志时间（毫秒） | 轨迹采样 |
| ---: | ---: | ---: | ---: | ---: |
| 86 | 999 | 1077867 | 1077900 | 40 |
| 110 | 1318 | 1335467 | 1335500 | 78 |
| 118 | 1375 | 1389000 | 1389033 | 76 |
| 163 | 2113 | 2010067 | 2010100 | 4 |
| 201 | 2375 | 2243934 | 2243967 | 61 |
| 210 | 2413 | 2285400 | 2285433 | 42 |
| 239 | 2883 | 2717700 | 2717733 | 7 |

独立将基线文本中上述七个引用替换成 `-1`，结果与新解析器导出逐字节一致。文件从 23,033,056 变为 23,033,043 字节，308 个轨迹采样完整保留。修正后 SHA-256 为 `23fb33ffc2328ff73d6ca55a56a53e32bc3f14f6f96151d7b2626418e7a0f06a`。两版播放器读取这一份修正后的文件，2,994 个场景、2,994 次补帧、74,850 次人物查询与 9 次筛选完全一致。[单局修正对照](index-corrected.tsv)与原版拒绝记录分开保存。

```sh
node scripts/compare-battle-index.cjs --baseline "$BASELINE" --input "$CURRENT_EXPORTS" \
  --profile --count 1 --out docs/battle/issue-78/index-corrected.tsv 9165190982
node battle/heroes/phoenix/sun-ray-replay.cjs "$CURRENT_EXPORTS/9165190982.json"
```

## 并行开发

新增英雄可从 `battle/heroes/sniper/` 查看一次完整的职责拆分，新增物品可参考 `battle/items/item_rod_of_atos/`。在自己的目录声明技能键和原始扩展字段，编写本来源所需的 `open`、`on`、`paint` 和查询接口。需要新场景字段时在自己的 `outputs` 声明顺序、字段名和容器类型。物品须覆盖只持有、转移、消耗和实际使用的差别。涉及跨来源交互时记录可供验证的原始引用，并补对应双方、隐藏视角、反向跳转和异常数据测试。重建离线脚本后运行所属来源与交互样本。改动共享底层或无法明确影响范围时执行完整回归。
