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

`battle/heroes` 的 128 个英雄、`battle/items` 的 171 个物品、`battle/units` 的 82 个单位或其他来源各自拥有 `index.js`。这 381 个来源覆盖已有实现及其在旧版可接收的记录形态。另有六个事件模块负责实际无主的事件或历史兼容。目录中仅列名、未开发的其他条目继续保留清单。

原解析器可以根据实际日志、实体和粒子为同一来源输出不同形态。例如旧 `BattleExport.java` 第 441–451 行基于按钮变化记录动作，第 10212 行起基于引导开始时间记录引导。场景专项各自保留对施放、动作、区域、飞行、命中、引导和状态的接收能力。其中 47 个来源直接订阅原始表 `moves`，7 个来源直接订阅 `connections`。只有实际输入的记录才会触发相应处理。这样的覆盖也保留了旧版统计表中缺失的美杜莎罗网箭阵区域、散魂剑等物品的命中和帕吉肉钩拖拽。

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

1. 构建时收集每个目录的 `manifest.json` 和手写 `index.js`。清单提供技能键和专属天赋键。普通数值天赋只有在该英雄 `eventTalents` 显式登记时才接收战斗事件。构建时检查它在英雄的 `talents` 中，且事件键无重复。注册声明可补充 `aliases`、`fields`、`globals`、`objectives`、`outputs` 等。构建脚本实际运行注册表，逐个核对完整键、来源及字段冲突，再原子替换离线脚本。播放器加载脚本时只登记元数据与工厂。构建产物由开发、测试和打包入口生成，分支提交包含源码。
2. `BattleIndex.owner(key)` 优先使用完整键。导入的旧修饰器名可按别名和已有前缀回溯。`BattleIndex.involved(data, publicEvents)` 纳入阵容、技能与物品字典、购买、技能学习、伤害、原始表和状态事件。缺字典的旧数据还读取开局及后续帧装备、最后所见、两格中立装备和传送卷轴槽位。`model.active` 记录相关来源，`model.modules` 只列出实际开启的索引实例。两帧之间合成或消耗的物品也能参与索引，单凭购买记录不会产生施法或显示效果。`diagnostics.unassigned` 中未归属的记录保留作测试线索。
3. 同一条施法记录 `c` 用 `names[c[1]]` 决定机制来源。施法者与目标槽位分别是 `c[2]`、`c[3]`。施法实体、能力、目标的完整句柄保留在 `c[5..7]`，控制玩家在 `c[12]`。非选中单位还可有日志对应槽位 `c[22]`、单位名引用 `c[23]` 和所有者槽位 `c[24]`。这些字段保持独立。拉比克偷取、变体精灵复制、反弹、幻象和召唤物都可能使机制来源与实际单位不同。
4. `open()` 每局只为相关来源调用一次。每个来源拿到独立的只读记录列表，`rows.castEntries` 和 `rows.linkEntries` 分别保留施法、关联行在原表中的下标。原始记录作为公共事实读取。需要关联其他技能时使用 `queries` 发布读取函数。调度器拒绝重名，并在分发前冻结 `facts`。状态修正入口 `refine` 和菜单注册限制在所属来源。显示旧图标与真实来源不一致时保留状态的 `sourceKey` 路由。筛选面板逐条调用本局对应实例的 `hideButton(key, cast)`，例如海民滚雪球的二次按钮配对集合只留在海民实例里。
5. 分发顺序沿用旧版的准备阶段、状态、公告、施放、动作、连接、区域、引导、飞行、位移和命中。`index.before()` 指定原生扩展表与这些记录的先后关系。`index.add()` 只登记区间、原始行和所属来源的回调。区间左闭右开，查询依据目标时刻，倒放和重复跳转保持同一结果。
6. 帧循环调用时间命中的回调和本局激活的附加轨迹。专项用 `index.request(frame, phase)` 请求本帧的 `after`、`summary` 或 `finish`。同一请求重复出现只登记一次。谜团与虚空假面分别使用私有区域计数，祸乱之源与寒冬飞龙也只在自己的帧内保存待处理数据。原有专用绘图按 `model.heroRules` 顺序交给显示层，以 `drawWhen` 标明所需非空字段。
7. 换局时建立新模型。旧模型不持有新局的偏好、状态、索引或观测缓存。开启 `?profile=1` 或 `ReplayProfile.start()` 后，`index.*` 记录各职责，`hero.<id>.index`、`item.<id>.scene` 等记录来源的调用次数、事件数、自身与总耗时。跨来源查询记在提供者的 `query`，专项视野限制记在 `visibility`，短区间补帧候选判定记在 `playback`，扩展字段和行级专项校验记在 `validate`。关闭时直接走处理函数。分析目录包括 839 个清单来源和 9 个独立事件。路由测试从磁盘独立列出这 848 项，与装载时、触发 387 个索引来源采样之后及重新启动分析后的已启用和未启用列表逐项比对。

### 阵容外的来源

每局登记的英雄数包括十人阵容和原始记录明确涉及的阵容外来源。下面两局分别展示飞行和状态如何触发登记。

- `9164874958` 没有巨牙海民。原始 `battle.names[101]` 是 `tusk_snowball`，四条飞行使用这个键。第一条飞行从 633,067 毫秒到 633,300 毫秒。记录中的来源槽位、目标槽位与施法引用均为 `-1`。索引按原始键交给巨牙海民，保留这些未知值。
- `9165149911` 没有幽鬼。313.667 秒时卓尔游侠与斧王之间记录了 `modifier_spectre_arcana_kill_effect`。这条原始状态使幽鬼进入登记表。是否出现施法和地图提示则由专项核对实际记录、时间和视角。

### 专项之间交换哪些信息

调度器在开始分发前冻结本局 `facts` 查询表。下表列出所有发布查询的英雄。查询由提供者处理，接收方只读返回值，继续依据自己的输入决定如何绘制。提供者缺席时对应回调缺省。专项之间通过数据和可选查询通信，无需导入其他目录的代码。

| 发布者 | 查询 | 使用的原始信息与返回结果 |
| --- | --- | --- |
| 敌法师 | `reflectedFlight`、`reflectedHit` | 核对反弹轨迹与命中行。返回对应的反弹技能键、可见命中点或抑制结果，读取已发布命中避免叠画 |
| 戴泽 | `projectedCast` | 按施法实体句柄查询灵体，返回是否显示及使用灵体位置的判定 |
| 德鲁伊 | `bearAt`、`isCompanionCast`、`observedCompanion` | 按完整句柄和存活区间核对熊灵及其装备，返回通过视野约束的位置和所属槽位。斧王也可查询受作用的熊灵 |
| 风暴之灵 | `castsInFlight` | 核对施法者、球状闪电飞行时间与视野，返回能否采用该次飞行中的施法位置 |
| 灰烬之灵 | `duringDash` | 按施法者和毫秒查询是否处于无影拳的移动阶段 |
| 恐怖利刃 | `replicaTag` | 核对复制体句柄、变形区间及筛选设置，返回该复制体是否标记变形 |

独立的 `projectFacts('debuffProtection')` 来自状态发布接口。各状态来源依据自己的原始记录发布区间。玛西、魅惑魔女、谜团、露娜、玛尔斯和马格纳斯分别读取这些区间来执行自己的专项判断。公共层保留原行顺序、只读结果及单局缓存。

### 直接读取其他来源的原始证据

场景索引还有以下交互。表中列出的键用于辨认同一实体、施法或受击记录。每个来源在自己的 `index.js` 中决定这些记录怎样影响本专项。多个来源遇到相同交互时各自维护代码。下表与上面的查询表合并阅读。

| 负责的来源 | 读取的事实 | 在本来源中的用途 |
| --- | --- | --- |
| 敌法师、虚空假面、风暴之灵 | 同一单位的闪烁、时间漫游、反时间漫游和球状闪电位移行 | 分别按时间和施法行号截断自己的上一段箭头。风暴之灵还核对拉比克施放的球状闪电 |
| 敌法师、莉娜、莱恩 | 法术反制触发、神灭斩、清莲宝珠的反弹来源与受击句柄 | 敌法师避免给神灭斩额外画指向线，莉娜和莱恩分别判定自己的反弹标记 |
| 酒仙、美杜莎、沉默术士、狙击手、巨牙海民、剧毒术士 | 米波的本体槽位、复制体证据和实体句柄 | 各自确定命中、减益、位移或雪球乘客属于哪个实体，防止把分身效果再归给本体 |
| 谜团 | 同一时刻黑洞牵引的增加与移除记录、谜团受到的控制，包括潮汐猎人毁灭 | 仅在即时中断证据齐全时标记打断 |
| 露娜 | 獸的捶对露娜的携带状态、旧录像中的先知灵摆延迟伤害计数 | 携带时按可见位置校正露娜的区域和对应抓取线的终点。旧格式按同一时刻与受击者排除延迟伤害造成的重复闪光 |
| 齐天大圣 | 变体精灵施放的乾坤之跃和被窃取技能的记录 | 仍按乾坤之跃的机制接收移动证据，保留原施法者 |

### 跨来源调用的影响范围

修改一个技能的自有参数，通常只改这一份实现。修改其对外发布的结果，可能改变有实际交互的其他技能。下表按当前代码中**写有调用的来源目录**计数。实际调用次数随每局原始记录和当前时刻变化。

| 入口 | 何时可能跨来源 | 影响和复核方法 |
| --- | --- | --- |
| [可选查询](../../../web/battle/dispatch.js) | 381 个已实现场景的来源及 `events_legacy` 各自在自己的施法处理中查询灵体、熊灵、球状闪电与无影拳，在飞行和命中处理中查询反弹。提供者参与本局时才绑定 | 既要复测提供者，也要复测同一单位携带的其他技能或物品。例如[拉比克施放的球状闪电](examples.md#拉比克偷来的球状闪电)需要按实际阵营判定。只有斧王直接调用 `bearAt`，14 个复制体来源可调用 `replicaTag` |
| [身份与显示权限](../../../web/battle/visibility.js) | 两个来源可按所有者声明施法检查，七个来源可声明状态来源检查，19 个来源可声明状态显示限制。规则分别遇到受托施法、被隐去的施加者和特定状态时生效 | 另由 [input.js](../../../web/battle/input.js) 查询实际施法者的 `isStolen` 与单位键所属来源的 `companion`。拉比克负责是否窃取，德鲁伊负责熊灵身份。改动这两项时要复测同一主体的其他按钮和装备 |
| [状态配对](../../../web/replay/status-track.js) | 相同目标、施加者和状态名再次出现时，调度器通知先前来源关闭自己的记录。移除或层数行可由八个来源按原始证据声明优先接收 | 384 份状态模块均可按实际驱散键查询 `quietPurge`，仅朗戈、暗影恶魔与潮汐猎人提供该判定。莱恩、帕吉、Eul 的神圣法杖、风之杖与邪恶镰刀还会在反弹证据不足时查询原有清莲宝珠状态 |
| [公开状态区间](../../../web/replay/status-index.js) | 主宰、噬魂鬼、莱恩和黑皇杖可以发布 `debuffProtection`。13 份状态模块和 6 份场景模块读取，露娜两处均用，合计 18 个不同来源 | 改动发布端后重新核对同时命中、解除时间与三视角。状态发布顺序、首帧和同刻事件也会影响读到的结果 |

[注册器](../../../web/battle/registry.js)给查询与可见性回调记录提供者的计时。调度器冻结查询表，状态模块冻结已投影的观察区间。原始行和当前帧的图层仍保留对象引用，开发者必须把输入视为只读。例如敌法师的 `reflectedHit` 可用已显示的命中列表排重，返回结果由调用者决定是否写入。这类边界用[冻结输入、多个模型并存](#多局模型同时保留)、[移出完整目录](#独立移除演练)与实际交互录像一起验证。

公共层还有以下与旧格式相关的处理，修改时应运行完整回归。

- [场景合成](../../../web/battle/scene.js)按已显示物品的槽位和技能键去掉重复徽标，维持优先级与图标顺序。空场景保留旧字段。每帧还会读取德鲁伊声明的唯一一项 `nullable` 配置，用保存的图层与筛选开关决定是否省略空 `spiritBear`。这项固定读取在德鲁伊缺席时也执行，计入合成开销。
- [可见性](../../../web/battle/visibility.js)将敌方无法区分的本体和复制体统一匿名排序。复制体轨迹的可见掩码一致、间隔至多 100 毫秒且相邻点距离小于 90 时才允许插值。[地图单位索引](../../../web/battle/units.js)只将已显示弹道的目标句柄与同一次生存期匹配，标记 `targeted`，避免单位复用句柄后继承旧提示。
- [建筑记录](../../../web/replay/player/buildings.js)按塔名与阵营匹配公开倒塔事件。遇到同名塔或旧文件缺名时，要求 15 个 tick 内有唯一一次从存活到零血的变化。[伤害汇总](../../../web/replay/breakdown/events.js)读取原始伤害与额外伤害行的归属槽位、幻象和攻击标志。缺少具体技能时，[战报标题](../../../web/replay/breakdown/format.js)保留幻象、召唤单位、普通攻击等原有分组。

下面的独立核对只统计当前约定写法的调用点。改写调用语法时应同步核对这里的匹配式。

```sh
python3 - <<'PY'
from pathlib import Path
import re

def sources(filename):
    return {p.parent.name: p.read_text() for p in Path('battle').glob('*/*/' + filename)}

def callers(files, pattern):
    check = re.compile(pattern)
    return {name for name, text in files.items() if check.search(text)}

index = sources('index.js')
status = sources('status.js')
receivers = {k for k in index if not k.startswith('events_')} | {'events_legacy'}
assert len(index) == 387 and len(receivers) == 382 and len(status) == 384
for field in ('projectedCast', 'isCompanionCast', 'observedCompanion', 'castsInFlight',
              'duringDash', 'reflectedFlight', 'reflectedHit'):
    assert callers(index, r'\bfacts\.' + field + r'(?:\?\.)?\(') == receivers, field
assert callers(index, r'\bfacts\.bearAt\b') == {'axe'}
assert len(callers(index, r'\bfacts\.replicaTag\b')) == 14
assert len(callers(index, r'\bpolicy\.status\(')) == 19
assert len(callers(index, r'\bpolicy\.source\(')) == 7
assert callers(index, r'\bpolicy\.caster\(') == {'lone_druid', 'vengefulspirit'}
assert callers(index, r'\bnullable:') == {'lone_druid'}
assert callers(status, r'\bquietPurge\(') == set(status)
assert callers(status, r'\bfunction quietPurgeSource\(') == {'largo', 'shadow_demon', 'tidehunter'}
assert len(callers(status, r'\bhasStatus\(')) == 5
assert len(callers(status, r'\breserves\(')) == 8
assert len(callers(status, r'\bfunction debuffProtection\(')) == 4
panels = callers(status, r"\bfacts\('debuffProtection'\)")
scenes = callers(index, r"\bprojectFacts\('debuffProtection'\)")
assert len(panels) == 13 and len(scenes) == 6 and panels & scenes == {'luna'}
print(len(index), len(status), len(receivers), len(panels | scenes))
PY
```

### 公共部分与历史约定

- [小兵索引](../../../web/battle/units.js)按时间、完整句柄和连续生存期读取目标。只有当前可见的飞行轨迹指向这一生存期的单位，场景才标记该单位被选中。[雪球的七局复核](observations/tusk/README.md)分别检查实际施法者、原始追踪记录和最终画面。
- 可见性底线只依据原始掩码、阵营、轨迹连续性与匿名实体约束。何时隐藏施法者、禁止显示某个状态、控制是否受免疫区间影响等条件放在所属来源的 `policy` 和展示函数中。
- 撼地者的沟壑、余震与[朗戈](../full-map/largo.md)的蛙力千钧沿用同一旧样式名 `shaker-stun`。来源可见时由真实技能选定绘图专项。来源隐藏时两个专项各自提供图标和避让选项，保留匿名「眩晕」与倒计时。两种登记顺序、地图左边界避让、三视角与回拖合计 420 个场景通过检查。隐藏来源时误加非枚举来源名的反例会被拒绝。
- `BattleIndex.create` 的第五个参数可以是按来源查询附加观测的函数。祈求者通过 `supplement('invoker')` 读取既有祈唤结果，同时接受旧页面传入的 `Map`。`model.capabilities` 是由各来源从本局原始表声明的只读能力表，原先可直接读取的字段仍保留。
- 区间、存储、筛选控件和合成器保留旧格式。图层中同一施法实体与同一能力句柄的开关标记按原顺序解决重复，已显示的物品与同槽同技能状态按原界面约定去重。各来源决定写入哪些标记。空数组、空映射、可空字段与字段顺序沿用旧场景格式。
- `battle/events/events_attack` 只处理找不到技能归属的普通攻击行（`r[5] === 0`）。全图视角且打开相应图层时，按原始轨迹采样头部和至多 95 毫秒的尾部。追踪和直线弹道由各自来源接收。内部 `events_*` 名称只用于调度，来源注册的真实别名仍可用。故意把两个弹道的原始名字写成 `events_attack` 和 `events_attack_extra` 时，它们按未知旧键处理，各保留原本的形状。
- 复制体有明确来源时交给对应的 12 个英雄或幻影斧。原始行缺少技能键时，混沌骑士、恐怖利刃和幻影长矛手各自在索引声明 `replicaKey`。其余历史行由 `events_replicas` 接收。若同时缺少技能键和专属默认键，则保留[旧版第 1104 行](https://github.com/fenghanyue/dota2-match-reviewer/blob/13d3fb0411a32e19add21643a75953ef4d528b49/web/battle.js#L1104)的偏好约定，读取用户保存的 `skill:phantom_lancer_juxtapose` 开关或当前筛选模式。该偏好只影响筛选，输出的 `key` 保持空值。专项测试用这类记录单独建模，只启动 `events_replicas`。敌方看到的匿名复制体只携带公开模型、坐标和血量。
- `events_world` 处理死亡、塔、兵营、肉山和买活。不朽盾的拾取、掉落和破盾判定归 `item_aegis`。
- `events_structures` 与 `events_runes` 处理没有技能来源的建筑和符文记录。`events_legacy` 仅承接旧数据中没有已注册处理者的记录和未知键的菜单兼容。已注册来源缺少接收函数时，开启分析的对照测试会报告 `unhandled`，避免静默漏掉旧表现。
- 离线脚本仍包含各来源的源文本和元数据，存在加载与编译成本。构建时只在 JavaScript 解析器确认可安全改写的字符串位置使用等值 Unicode 转义。生成副本去掉行首缩进并保留行号，遇到模板、跨行字符串或 Unicode 行分隔符则原样保留。完整字典的菜单查询也会读取当前局外技能的静态配置。战斗实例数与脚本内已登记的定义数分别统计。

### 公共播放器中的名称检查

[名称检查](check-index-literals.py)扫描本次提交中 `web/` 下 147 个受版本控制的 JavaScript 源文件。按清单中的来源、技能、独有天赋和产生战斗事件的数值天赋去重，共 2,734 个键。129 个匹配中，128 个来自[离线天赋表](../../../web/talents.js)中的英雄名，另一个来自[技能槽](../../../web/replay/records/slots.js)的 `attribute_bonus`。后者是引擎的属性加点占位项，保留原有的技能栏过滤规则。

在仓库根目录运行下面的命令。检查会识别直接名称、常见驼峰方法名、修饰器前缀和生成后缀，并跳过整行注释。按每行不同的写法计数。实际运行时出现的键另见[实录键归属](#键归属与实际状态)和[场景核对](#验证入口)。

```sh
python3 -B docs/battle/issue-78/check-index-literals.py
```

## 验证入口

在仓库根目录运行下列命令。构建时校验文件、重复注册与字段冲突。路由测试同时检查两局共存、删除无关模块、开关分析、重复请求和错误归属。精确比较器的反例覆盖对象顺序、空数组槽、浮点数、映射、集合与定长数组类型。

```sh
node scripts/build-player.cjs --check
node scripts/bundle-battle-index.cjs --check
node scripts/test-battle-routing.cjs
node scripts/battle-tests/regression/test-link-order.cjs
node scripts/audit-battle-fallback.cjs --self-test
node scripts/test-battle.cjs
node scripts/test-battle-fixtures.cjs
node battle/events/events_attack/test.cjs
node battle/events/events_replicas/test.cjs
node battle/heroes/enigma/areas-test.cjs
node battle/heroes/largo/hidden-stuns.cjs
node battle/heroes/elder_titan/cleave-hits.cjs "$EXPORTS/9166599963.json"
node scripts/test-battle.cjs --owner faceless_void --owner enigma
node scripts/test-battle-faceless-void.cjs "$EXPORTS"
```

`$BASELINE` 指向 13d3fb0 的独立工作树。`$EXPORTS` 是基线解析器导出的紧凑 JavaScript 对象表示法（JSON）文件目录，`$CURRENT_EXPORTS` 是当前解析器的独立导出目录。三个变量都使用绝对路径。

为了单独核对播放器，原始逐局表的两版页面读取同一份基线输入。附加的阵容外、边界与目录核对使用下列 `$INDEX_EXPORTS`，只替换两版都拒收的凤凰这一局。其余录像沿用基线字节。伐木机的 `9167815374` 和修补匠的 `9169499983` 也按原始输入复核，每局 2,994 个场景和同量补帧查询结果一致。[解析器对照](parser.md)另行核对导出内容的变化。

```sh
INDEX_EXPORTS=$(mktemp -d)
for file in "$EXPORTS"/[0-9]*.json
do
  name=${file##*/}
  if [ "$name" = 9165190982.json ]; then
    file="$CURRENT_EXPORTS/$name"
  fi
  test -r "$file" && ln -s "$file" "$INDEX_EXPORTS/$name" || exit 1
done
```

下面的场景对照命令生成原始逐局表。末尾指定比赛号并对应修改 `--count` 即可只复测指定录像。另行加入 `--after "$CURRENT_EXPORTS"` 并改用独立的输出路径，可以对照两份解析器导出分别播放时的差异。

```sh
node scripts/compare-battle-index.cjs --baseline "$BASELINE" --catalog
node --max-old-space-size=2304 scripts/compare-battle-index.cjs \
  --baseline "$BASELINE" --input "$EXPORTS" --count 165 --profile \
  --out docs/battle/issue-78/index-scenes.tsv
```

`--catalog` 在独立进程核对筛选，逐局对照仍按实际参与者初始化。取 7.42 清单、原版状态目录、播放器中的修饰器名与归属键的并集，包含样本中出现 0 次的名称。对每个名称比较状态分类、优先级、筛选模式和原版修饰器组合的计时结果。5,241 个名称、267 条状态目录记录及 2,185,394 次查询一致。新增的两个核对名称是信使交接指令的完整键 `courier_transfer_items_to_other_player` 和按同一方式构造的 `modifier_courier_transfer_items_to_other_player`。两者各核对 417 次。此检查曾发现 `special_bonus_unique_omniknight_guardian_angel_duration` 旧键的默认分类差异，现由全能骑士专项保留兼容别名。

对照从真实页面加载脚本，先比配对状态、筛选目录、默认值、分类和计时规则。三种视角下分别在开局、末尾和中途重新打开筛选。每局取起止边界、按事件时间分位选出的 240 个附近时刻、均匀分布的 240 个时刻。去重后按固定顺序打乱，再重复最初 10 次查询。默认和全选两种设置均检查三种视角，逐字段比较整个场景和短区间补帧。默认设置下另逐人比较位置、可见性、伪装起点、存活与私有计数。包含兵线和野怪的录像在两种设置的全图视角都比较单位快照。逐帧对象比较使用精确值并保留字段存在性和顺序，覆盖 `Map`、`Set`、`undefined` 和 `-0`。这是场景数据对照，页面绘制与设备帧率另行验收。

`MATCH` 表示所列查询全部一致。`DIFF` 给出首处差异和位置。`BOTH_REJECTED` 单列两版在载入阶段以相同错误拒绝的录像。命令分别以 0、1、2 退出，存在差异时优先返回 1。分析开启时核对建模次数、场景、补帧与菜单查询次数、全部已装入专项的测量记录。重复或缺失的记录都会使对照失败。再用测试侧基于原始记录的来源索引交叉核对阵容外调用，统计对象为索引构造、专项校验、状态跟踪、场景回调、补帧、视野与跨来源查询。

### 场景写入与画笔订阅

两个实录时刻暴露了场景与绘图之间的一处漏接。全选并打开普通攻击后，`9165249190` 在 293.868 秒、全图视角、槽位 1、2 倍地图，以及 `9165424925` 在 156.715 秒、全图视角、槽位 3、4 倍地图，均比旧版少 33 条画笔命令。两份索引在这两个时刻都有巨力重击的击退行，分别从 293,600 和 156,567 毫秒开始。以每个时刻为中心，另外向前、向后各查 1、33、66、99 和 500 毫秒，再重复查询中心时刻，在默认与全选、三视角下各得到 72 个逐字段相同的场景。缺口在裂魂人的 `view.js`。提交 `d2d589a8` 恢复了该来源的移动绘制。

[独立结构检查](../../../scripts/audit-battle-paint.cjs)从源码读取场景写入点、图层和输出声明，用实际注册器和绘图分发器把每个来源的输出送到观察函数。直接事件须恰好进入本来源的对应绘制方法。无来源攻击、全局事件、头像、复制体、驱散和未知旧键按各自的入口核对。切换类记录还要有状态来源实际写出 `switchCast` 或 `openingSwitch`。另外核对每个图层的订阅阶段和私有画笔的 `drawWhen` 条件。此处只检查送达，图形内容由[页面复核](player.md)验证。

[结构检查结果](results/index-paint.json)覆盖 387 份索引、383 份绘图和 384 份状态源码。按现有点号写法共找到 4,436 处直接数组追加、24 处别名追加、437 处映射写入、385 处集合写入和 55 处赋值，与本轮单独的 JavaScript 语法树清点一致。按来源、字段和接收方法合并后直接检查 2,792 条路由，其中 49 个来源写入移动，10 个来源写入连接。移动包括原始位移表的 47 个专项订阅、裂魂人依据阶段和击退轨迹生成的移动，以及旧格式入口。连接除了原始连接表的 7 个订阅，还包括蝙蝠骑士、雷泽和风行者利用各自的状态、阶段或附加表生成的连线。再对这些来源的登记键核对 17,383 个键与方法组合，并检查 465 个图层入口和 8 个私有字段。这些数字表示接口连接，真实使用次数以录像测量为准。若引入新的字段写法，需同步更新写入点识别和自检。

```sh
node scripts/audit-battle-paint.cjs
node scripts/run-battle-tests.cjs --module battle-paint --out "$(mktemp -d)"
```

每次运行还在独立的观察函数表中移出一个移动方法，要求检查能拒绝该缺口。可用以下命令复现修正前的实测失败。将 `--root` 指向可信代码副本，命令会执行其中的注册代码。

```sh
prior=$(mktemp -d)
git archive 042ee57d battle web/battle-view web/replay/portraits.js web/battle/registry.js |
  tar -x -C "$prior"
result=0
node scripts/audit-battle-paint.cjs --root "$prior" >"$prior/check.log" 2>&1 || result=$?
test "$result" -eq 1 &&
  grep -F 'spirit_breaker.moves missing spirit_breaker.move' "$prior/check.log"
```

### 关联行原序与计时器

第一轮核对的 [139 局原记录](observations/razor/initial.tsv)中，137 局完全相同。凤凰一局两版均拒绝。另有 9168772455 在默认筛选、全图、1,101.387 秒的风暴之眼与化学狂暴计时器顺序颠倒。原始 `links` 表中，雷泽记录的下标为 645，炼金术士记录的下标为 662。当两个来源按各自的注册顺序加入同一批次时，先进入模型的炼金术士被排到了雷泽前面。原始行和所有下标从零算起。

[分发器](../../../web/battle/dispatch.js)现为该表保留 `rows.linkEntries` 中的 `[offset, row]`。两个及以上来源共用同一表和优先级时，使用 `index.before(table, priority, kind, row, from, end, extra, 'links', offset)` 声明原始表和行号。建模时核对原始对象并按行号稳定排序。同刻记录、同一对象多次出现、同一行产生多个事件全部保留。各来源独立判断哪些记录会出现，并决定绘制内容。

[传输与排序验证](../../../scripts/battle-tests/regression/test-link-order.cjs)检查两种来源顺序、两档优先级、重复行、正反回拖和六个错误输入。[四个原生计时来源](observations/razor/README.md)的 9 组人工输入共比较 4,131 个场景。逐局筛查全部 165 份 `links` 后，另复核 16 对真实重合记录的 4,176 个场景。[狼人和电炎绝手](observations/lycan/README.md)另有 306 个人工场景和一次候选重合的 270 个实录场景。两组修复后均逐字段一致。

清点 387 份索引源码，其中 38 个来源共有 72 处 `index.before()` 调用。按目标表和优先级合并为 39 组，跨来源的只有上述两组。优先级 60 的三处和优先级 110 的四处均声明了关联表下标。另有两对同阶段的帧回调。其中德鲁伊、恐怖利刃分别写入熊灵与魔化徽记，风暴之灵、寒冬飞龙分别核对拉扯移动与诅咒连线，写入的字段各自独立。以下命令按当前调用语法复核延迟登记的分组，电炎绝手有两处调用。

```sh
python3 - <<'PY'
from collections import defaultdict
from pathlib import Path
import re

groups = defaultdict(list)
for path in Path('battle').glob('*/*/index.js'):
    text = path.read_text(encoding='utf-8')
    calls = re.findall(r"\bindex\.before\(\s*'([a-zA-Z]+)',\s*(\d+),", text)
    assert len(calls) == text.count('index.before('), path
    for table, priority in calls:
        groups[table, int(priority)].append(path.parent.name)
shared = {key: names for key, names in groups.items() if len(set(names)) > 1}
print('Sites', sum(map(len, groups.values())), 'batches', len(groups))
print('Owners', len({name for names in groups.values() for name in names}))
for key, names in sorted(shared.items()):
    print(*key, sorted(names))
PY
```

### 阵容外来源与实际调用

[阵容外核对](../../../scripts/battle-tests/check_index_outside.cjs)读取场景对照表，逐个将启用英雄数与原始阵容的不同英雄数、表中阵容外来源数交叉核对。原始录像被两版拒绝的那一行须由已通过的修正对照补齐。这里和下方的目录核对均读取 `$INDEX_EXPORTS`，即在基线输入的副本中将凤凰这一局替换为修正导出的文件。对明确涉及阵容外来源的每局，再核对输入摘要，在独立播放器中重建模型，逐一验证启用清单、测试侧原始依据和实际调用。

阵容外复查会逐局创建新的隔离环境。首次尝试在单个 Node.js 进程运行时，设置的 1,170 MiB 堆上限在第 14 局触发了内存错误。下面把涉及阵容外来源的录像按每组最多 5 局分开复查，并按程序及输入摘要复用已完成的记录。最后再次读取整张表，核对每局的阵容与修正行，检查分组结果拼接后与汇总逐字节相同。

```sh
set -eu
work=$(mktemp -d)
index=docs/battle/issue-78/index-scenes.tsv
out=docs/battle/issue-78/results/index-outside.jsonl
check=scripts/battle-tests/check_index_outside.cjs
awk -F '\t' -v dir="$work" '
  NR == 1 { header=$0; for(i=1;i<=NF;i++) col[$i]=i; next }
  $(col["status"]) == "MATCH" && $(col["outsideRosterHeroes"]) != "" {
    name=sprintf("%s/part-%03d.tsv",dir,int(count / 5)+1)
    count++
    if (!used[name]++) print header > name
    print $0 > name
  }
' "$index"
for part in "$work"/part-*.tsv
do
  node --expose-gc --max-old-space-size=1170 "$check" \
    --input "$INDEX_EXPORTS" --cache "$work/cache" --index "$part" \
    --count "$(($(wc -l < "$part") - 1))" --out "${part%.tsv}.jsonl"
done
node --expose-gc --max-old-space-size=1170 "$check" \
  --input "$INDEX_EXPORTS" --cache "$work/cache" --index "$index" \
  --corrected docs/battle/issue-78/index-corrected.tsv --count 165 --out "$out"
cat "$work"/part-*.jsonl | cmp - "$out"
```

- `uniqueRows` 按单局和原始表中的行计数。同一行即使有多个有效键或关联两个来源，全局只计一次。每个来源的 `rows` 对同一行各计一次，`keys` 保留该行涉及的不同键。字典、战斗记录、原始状态、其他原始事件和已发布状态分栏统计。状态配对前的原始行与配对后发布的状态分别看待。
- `calls` 记录分析器在该英雄名下统计的调用次数。首次建模为 `load`，查询可选项为 `menu`，按逐字段对照表的时间表执行场景、补帧和人物等查询为 `play`。省略的计时项为 0。基础的元数据查表独立于这些专项方法。
- 短暂的飞行有时落在两次定时抽样之间。`boundaries` 单独启动一次分析，在全选和三视角下检查所有相关时刻。每条记录取起点及前后 1 毫秒，有终点的飞行等区间再取中点向下取整、终点和终点前后 1 毫秒。按局去重并限制在录像时长内，保留全部取样毫秒值。每次都同时查场景与前一秒内的补帧，结果与定时抽样分列。

`9164874958` 的 4 条飞行使巨牙海民在建模时获得 5 次索引调用。常规 2,994 个场景都在短暂的飞行窗口以外，另查 84 个边界场景时有 48 次场景回调。`9165149911` 有幽鬼外观状态的 11 次增加和 11 次移除，载入时调用状态专项 24 次、索引 1 次，常规场景和另查的 198 个边界场景中该专项调用均为 0。`9166189874` 同时涉及这两个来源，合并时间点后查了 477 个边界场景和 477 次补帧，巨牙海民有 36 次场景回调，幽鬼为 0。回调数包含专项检查后决定隐藏的情形。

核对入口内置了同一原始行含两个来源、同一来源多个键以及重复键的反例。另在独立副本里从结果表删去 `9164874958` 的阵容外登记、篡改输入摘要或把缓存内飞行数从 4 改成 3，三次均按预期拒绝。缓存是可选项，`--cache` 指向本机临时目录时按程序和输入摘要复用已完成的记录。

### 阵容外事件的三视角输出

[边界核对](check-index-boundaries.cjs)从原始字典、飞行、状态记录和已发布状态重建每局的采样时刻。逐条检查来源计数、原始行数和所有毫秒值。脚本按本次实录中出现的事件形态重建时刻。以后遇到其他形态时，记录数检查会提示补齐对应取样。每个时刻查询全图、天辉和夜魇三种视角，使用默认与全选两种设置。先正向再倒序查询，每次均比较两版的完整场景和前一秒内的短区间补帧，倒序结果还需与当时保留的正向快照一致。

`distinctFlights` 按技能、来源和目标槽位、施法引用、弹道句柄和开始毫秒追溯到唯一原始行。`sampledEntries` 统计这些行在正向采样产生的标记次数。同一条飞行可以跨越多次采样。输出还包含各来源槽位、目标槽位、施法引用为 `-1` 的计数，原始状态与已发布状态分列。程序会拒绝有歧义的飞行身份、遗漏的原始行和采样时刻。

例如 `9164874958` 和 `9166189874` 各有 4 条和 3 条阵容外雪球飞行。默认与全选的全图视角下，两局各有 16 和 12 个采样标记。天辉与夜魇各为 0。`9165149911` 和 `9166189874` 合计 68 条幽鬼外观状态增减，发布状态为 0。三局共查 3,036 个正反向场景和同量补帧，结果一致。

```sh
set -eu
node docs/battle/issue-78/check-index-boundaries.cjs --self-test
parts=$(mktemp -d)
split -l 5 docs/battle/issue-78/results/index-outside.jsonl "$parts/samples-"
for file in "$parts"/samples-??
do
  node --expose-gc --max-old-space-size=1700 docs/battle/issue-78/check-index-boundaries.cjs \
    --baseline "$BASELINE" --input "$INDEX_EXPORTS" \
    --outside "$file" --out "$file.jsonl"
done
cat "$parts"/samples-??.jsonl > docs/battle/issue-78/results/index-boundaries.jsonl
```

### 无关英雄的开销和分析开关

运行以下命令复测五局密集团战。每局起点取自[正式页面基准](../../../scripts/benchmark-battle-suite.sh)，全选所有事件并打开普通攻击弹道。每个视角连续 6 秒，每秒 30 个时刻，合计 540 个场景及 540 次补帧查询。

```sh
node scripts/audit-battle-idle.cjs --self-test
nice -n 3 node --max-old-space-size=1450 --expose-gc scripts/audit-battle-idle.cjs \
  --input "$INDEX_EXPORTS" --out docs/battle/issue-78/results/index-profile.jsonl
```

先用测试侧的依赖查询独立读取阵容、技能和物品字典、原始事件与附加表，再与实际启用的索引实例交叉检查。在隔离环境内，分别给创建英雄专项定义的函数和定义上的方法加调用计数器。计数覆盖脚本装载、建模、团战播放、三视角各三次菜单数据查询、两次打开完整状态筛选和恢复播放。完整状态筛选使用播放器的 `mountLayerControls`，网页元素由接收超文本标记语言（HTML）内容的测试节点代替。

五局各启用 10 位英雄。其余 118 位英雄在脚本装载、建模、播放、查询可选集合和恢复播放时，创建定义与调用定义方法的次数均为 0。脚本本身仍有传输、编译与元数据登记开销。打开「增益和减益」时需按旧版规则为整份状态目录分类并计算勾选状态，首次打开会按需创建局外英雄的静态定义。再次打开沿用相同定义，仍需重新计算当前筛选值。下表的启用索引总数包括英雄、物品、其他技能和独立事件。菜单调用只计局外英雄的方法。采样次数是开启分析后每次回放片段涉及的所有索引层级与专项的调用总数，三轮逐项相同。

| 录像 | 起点（秒） | 启用索引总数 | 首次开菜单创建的局外英雄定义 | 每次菜单调用 | 每轮采样次数 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 9165034472 | 1843.7 | 115 | 41 | 1008 | 37,537 |
| 9165559999 | 2361.867 | 117 | 47 | 1312 | 19,606 |
| 9167618065 | 2174.867 | 121 | 46 | 1232 | 42,292 |
| 9169723650 | 2360.334 | 112 | 47 | 1248 | 43,608 |
| 9169499873 | 2979.5 | 152 | 46 | 1176 | 45,690 |

每帧还要创建旧场景格式。构建时把 19 个基础字段和各专项声明的 64 个字段展开成 `emptyBattleScene()`。每次调用分配 63 个空数组、16 个 `Map`、2 个 `Set` 并写入 2 个 `null`，随后依照筛选设置决定是否保留熊灵字段。即使该帧没有相关英雄记录，仍有这部分固定成本。上述 0 次统计衡量专项代码的调用次数。

另起隔离环境加载原样脚本，五局串行执行。对同一模型先分别预热关闭和开启两种状态，随后连续三轮按「关、开」「开、关」「关、开」顺序查询。计时段仅包括生成场景和查询跨过的短区间。每次计时后与预先复制的参考结果逐字段比较，避免把核对、读取计时明细和写文件算入耗时。启用时还校验场景、区间、补帧三项分别有 540 次采样，并核对参与处理的每位英雄。

[逐轮记录](results/index-profile.jsonl)按局保存输入文件与播放器脚本的 256 位安全散列算法（SHA-256）摘要、计数和每个模块的分析结果。表内是三轮的中位数，单位毫秒。进程占用中央处理器（CPU）的时间等于用户态与系统态微秒之和除以 1,000。变化率为开启中位数除以关闭中位数再减 1。墙钟时间还包括同机全量回归带来的调度等待，完整页面更新频率和绘制开销见页面基准。

| 录像 | 关闭 CPU | 开启 CPU | CPU 变化 | 关闭墙钟 | 开启墙钟 | 墙钟变化 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 9165034472 | 362.36 | 411.30 | +13.51% | 2,885.64 | 3,324.22 | +15.20% |
| 9165559999 | 103.26 | 145.87 | +41.26% | 791.29 | 1,128.90 | +42.67% |
| 9167618065 | 573.13 | 700.35 | +22.20% | 2,254.71 | 2,888.27 | +28.10% |
| 9169723650 | 305.83 | 345.44 | +12.95% | 2,697.92 | 3,018.98 | +11.90% |
| 9169499873 | 477.46 | 756.14 | +58.37% | 3,343.51 | 2,770.47 | -17.14% |

五局共核对 16,200 个计时场景和 16,200 次补帧，全部一致。开启分析后，五局进程 CPU 时间的中位数变化率为 +12.95% 至 +58.37%，五个变化率的中位数为 +22.20%。分析默认关闭。测试进程使用 Node.js `v24.19.0`，与同机任务共享四核 CPU 配额。

`9169499873` 在开启分析时墙钟时间下降 17.14%，同时实际 CPU 时间增加 58.37%。两项读数按原样保留，墙钟变化包含同期其他任务的调度等待。

本表使用 `0fbaf136` 对应的脚本组合，摘要为 `c95c3c591604e99bf5a071872ba0aef893d5f6398d110895669b9d5097430d8c`。原始记录还保留[初次试跑](https://github.com/fenghanyue/dota2-match-reviewer/blob/682db77578386b32e74b8a17172f7dc886b57c95/docs/battle/issue-78/results/index-profile.jsonl)和[移动绘制补齐前](https://github.com/fenghanyue/dota2-match-reviewer/blob/93e34be6ea8fcf5d8cd257c1bd70f5a5d6f4afb4/docs/battle/issue-78/results/index-profile.jsonl)的样本。实验需要读取真实筛选菜单，因而载入 `battle-draw.js`。修正画笔后在同一组录像上重新进行了三轮。前后各阶段的局外调用次数、实测启用清单、计时区间内的模块名称、调用次数和事件数逐项相同。

### 补齐实录中的信使交接

检查完整的 165 份实录时，`9168562300` 出现了目录外的 `courier_transfer_items_to_other_player`。以往会匹配短键 `courier_transfer_items`，实际进入旧档兼容逻辑。全图选中这条指令后，交接会在 2,749.400 秒显示 760 毫秒。现由完整长键的独立来源处理。旧目录中的短键继续保留自身身份。详见[施法、筛选和三视角证据](observations/courier/README.md)。

### 核对只登记目录的来源

对 395 个物品和 63 个其他技能来源，逐项区分静态筛选、物品字典、购买、原始战斗记录、发布的状态和实际进入旧显示路径的区间。物品字典用于索引曾出现的装备，购买行记录真实购买次数。这两类数据本身都不会触发战斗提示。对只有目录记录的键，旧格式兼容入口仍接受用户导入的历史战斗行。若某来源后续录得真实战斗行，核对命令会列出它并返回失败，开发者需将对应表现接入该来源。

```sh
python3 -B docs/battle/issue-78/check-index-fallback.py
out=$(mktemp -d)
node --max-old-space-size=1160 scripts/audit-battle-fallback.cjs \
  --input "$INDEX_EXPORTS" --count 165 --cache "$out/cache" --out "$out/records.tsv"
cmp "$out/records.tsv" docs/battle/issue-78/index-fallback.tsv
python3 -B docs/battle/issue-78/check-index-fallback.py \
  --cache "$out/cache" --sources --inputs "$INDEX_EXPORTS"
```

[逐局原始记录](results/index-fallback-rows.jsonl.gz)按局号排列，每行包含本局是否需要建模、各来源分项计数和无法识别的键。[运行记录](results/index-fallback-run.json)保留输入、两个核对脚本、九个播放器文件的摘要，以及本次运行的时长和进程峰值内存。[第一条命令](check-index-fallback.py)只用归档数据即可按来源重建整表，逐字节核对表格中的计数和逐局名单。后续命令还会重读 165 局实录，对照本地脚本、输入摘要及每份原始缓存。核对脚本使用 Python 3.11 或更高版本。

脚本复用一个隔离的播放器环境。先检查所有原始行，只对包含相关战斗信号的录像运行状态配对与场景建模。同一个事件的修饰器和技能键指向同一来源时只计一次。若有旧路由区间，分别在起点、起点后 1 毫秒、中点和结束前 1 毫秒取样，去重后对三视角、默认与全选两种设置逐一检查。每次只暂停一个候选回调，再比较同一时刻的完整场景，记录该回调实际改变的场景数。自检会故意向一个仅有目录记录的来源插入施法行，捕获 1 条旧路由、24 次绘制回调和 12 个发生变化的场景。

#### 目录核对结果

[逐来源清单](index-fallback.tsv)覆盖 165 局、458 个仅登记元数据的来源。若某个来源有原始战斗行、发布出的状态、依实际事件新增的筛选项或进入旧显示路径的区间，均算作需要追查的漏转。[汇总结果](results/index-fallback-summary.json)中上述四项各为 0，可追溯的漏转来源为 0/458，战斗表存在名字却无法识别的键为 0 个。对应旧路径的绘制回调与场景变化次数也都是 0。

395 个物品中有 261 个保留静态可选项，其余 134 个沿用目录隐藏规则。另有 63 个其他技能来源。全部录像中有 181 个来源进入物品字典，共 10,682 行。有 159 个来源出现购买记录，共 37,741 行。按来源去重后有 194 个在原始输入中出现。

逐条复查两种信号。技能字典的一条记录来自 9169199960 的碎土傀儡（`mud_golem_rock_destroy`，编号 5667）。下标从 0 起算，解开原始差分帧后，这项技能仅出现在末日使者的技能槽 4，帧 3889 至 4235 共 347 次，值始终为等级 1、冷却 0。帧时间从 1,048.267 到 1,142.067 秒，与 [7.42 目录](../7.42/inventory.tsv)所列首次出现时刻相符。保留技能栏原始读数即可。地图上有过旧版提示的信使交接已在[独立专项](observations/courier/README.md)完成接管，完整内部名不再进入本表。

驱邪护符（`item_grisgris`，编号 1441）的信号需要建模复查。在 29 局中有 20,964 条层数更新和 25 条移除记录，增加记录为 0。逐局执行原有状态配对、菜单和索引构建，结果为 0 条可发布状态、0 条地图提示。因此这些目录保留查表与静态选项，若以后有确切的战斗记录再接入自己的专项。

#### 键归属与实际状态

[逐局结果](results/index-keys.tsv)把表字段、事件和状态分开计数。每局只读一份输入。先核对 2,606 个登记键与前端归属表，再用[原始记录读取器](../../../scripts/battle-record-coverage.cjs)沿实际键或施法索引找到技能。最后经正式页面的 `Replay.expandFrames`、`ReplayPanels.compileStatuses` 和 `panel.source(state)` 核对每条已发布状态的处理者。[运行与汇总](results/index-keys-run.json)保留脚本与结果表的摘要、各列合计及进程数据。

| 范围 | 行数 | 带键行 | 核对项 |
|---|---:|---:|---|
| 战斗数据 12 张表 | 3,575,077 | 3,086,487 | 978 个不同键全部有归属和对应索引 |
| 原始事件 | 5,190,428 | 4,691,656 | 4,706,060 个键位置，按事件去重后含两种机制来源的有 14,223 行 |
| 已发布状态 | 896,306 | 778,391 | 48,466 条状态的实际来源和显示图标键不同，已按实际来源检查 |

战斗表和原始事件中的技能键共指向 370 个已实现来源，以及上文仅登记目录的驱邪护符。所有键均能按清单精确匹配。`9168562300` 是唯一带有信使交接完整键的录像。表中 `owners` 列记录 `courier_transfer_items_to_other_player`，短键 `courier_transfer_items` 属于另一条指令。

其余 11 个来源为 `item_chasm_stone`、`item_dezun_bloodrite`、`item_force_boots`、`item_ofrenda_shovel`、`item_seer_stone`、`item_trusty_shovel`、`rune_arcane`、`rune_doubledamage`、`rune_haste`、`rune_invis`、`rune_regen`。这项计数只看上述两类记录里的技能键。每局实际启用清单还涉及阵容、道具、修饰器名等输入，见[阵容外来源核对](#阵容外来源与实际调用)。

战斗表中的空键分布在 486,301 条飞行、1,884 条原始关联和 405 条衍生单位记录。原始事件采用从 0 起算的下标。施法、伤害、物品行读取 `e[5]`，状态行读取施加技能 `e[9]` 和驱散技能 `e[13]`。两个键相同只计一次。两个键不同时分别核对归属，每条原始事件仍只占一行。

逐条查看缺键的原始行，并将统计写入 `unnamed.*` 列。这里按行和目录能力统计归属，画面上实际出现的次数另受时间和视野限制。

| 原始行 | 归属与数量 |
|---|---|
| 飞行 | 486,301 条均为普通攻击型。仅靠施法引用补出技能键的行数为 0 |
| 状态关联 | 751 条可按修饰器定位，1,133 条只保留原始序号供查询 |
| 衍生单位 | 405 条可按所属英雄登记的旧字段规则定位，0 条沿用无键兼容路径 |
| 已发布状态 | 117,079 条可按状态类型定位索引，836 条交由历史记录入口 |

带键的状态全部由对应机制来源处理。836 条经匿名兼容入口的状态都是缺少技能键的击退，逐局行数与下一节的独立统计一致。`skillSlots` 列另列仅有目录登记的技能槽，按玩家、槽位和原值划分连续帧，保留起止帧与秒数。

```sh
checker=docs/battle/issue-78/check-index-keys.cjs
node "$checker" --self-test
out=$(mktemp -d)
node --max-old-space-size=700 "$checker" --input "$INDEX_EXPORTS" --out "$out/index-keys.tsv"
cmp "$out/index-keys.tsv" docs/battle/issue-78/results/index-keys.tsv
```

#### 没有技能键的击退

[原始行按局统计](results/index-world-status.tsv)单列以参赛英雄为目标、技能键为空的 `modifier_knockback` 增加记录。165 局中有 163 局出现，共 836 条。记录中的施加单位分别为天辉基地 390 条、夜魇基地 381 条、肉山 65 条。这里按原始行计数，与画面中标记出现的次数分开。

无对应技能键的基础击退沿用[独立状态事件的击退图标](../../../battle/events/events_status/metadata.json)。同名修饰器带有来源技能时，状态发布和场景索引优先交给该来源处理。例如[火枪](../../../battle/heroes/sniper/index.js)结合自己的技能键检查击退轨迹。

```sh
out=$(mktemp -d)
python3 - "$INDEX_EXPORTS" > "$out/status.tsv" <<'PY'
from collections import Counter
from pathlib import Path
import json, re, sys

paths = sorted(Path(sys.argv[1]).glob('[0-9]*.json'))
assert len(paths) == 165
actors = ['npc_dota_goodguys_fort', 'npc_dota_badguys_fort', 'npc_dota_roshan']
print('match', *actors, sep='\t')
for path in paths:
    # Compact files place events last. Load only that list and the roster.
    raw = path.read_bytes()
    heroes = json.loads(re.search(rb'"heroNames":(\[[^]]*\])', raw)[1])
    events = json.loads(raw.rsplit(b'"events":', 1)[1][:-1])
    counts = Counter(e[3] for e in events
                     if e[2] == 'modifier_add' and e[4] in heroes
                     and e[5] == 'modifier_knockback' and not e[9])
    assert set(counts).issubset(actors), path.stem
    print(path.stem, *(counts[a] for a in actors), sep='\t')
PY
cmp "$out/status.tsv" docs/battle/issue-78/results/index-world-status.tsv
```

### 只移出一个专项实现的反例

在 `042ee57d` 的独立副本中，保留全部清单、状态和绘图代码，每次只移出一个 `index.js`。两个输入均取自已有实录切片。下标 4 是 `9167599923` 的斯温风暴之拳，包含 1 次施放、1 条弹道、2 条状态关联和 2 条命中。下标 8 是 `9167099869` 的闪烁匕首，包含 1 次施放和 1 次位移。

| 副本状态 | 待查来源数 | 审计定位的漏转来源 | 可追溯战斗行 | 旧路径区间 | 回调次数 | 改变场景的次数 | 退出码 |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 完整 | 458 | 无 | 0 | 0 | 0 | 0 | 0 |
| 移出斯温 | 459 | `sven` | 6 | 6 | 144 | 128 | 1 |
| 移出闪烁匕首 | 459 | `item_blink` | 2 | 2 | 48 | 8 | 1 |
| 全部还原 | 458 | 无 | 0 | 0 | 0 | 0 | 0 |

[各次汇总和完整表的摘要](results/index-fallback-removal.tsv)中，可追溯战斗行只计能追到待查来源的原始记录。完整副本里两组记录均由已登记的专项接收。回调次数按区间、时刻、视角与设置分开计算。相同时刻可有多个区间，逐个暂停时分别计数。两次移出均只报告缺失的一项，全部还原后汇总表与完整副本逐字节一致。

```sh
sample=$(mktemp -d)
git archive 042ee57d web battle scripts | tar -x -C "$sample"
(
  set -eu
  cd "$sample"
  mkdir input
  node - <<'JS'
const fs = require('node:fs')
const slices = require('./scripts/fixtures/battle/scenes.json')
for (const n of [4, 8]) fs.writeFileSync('input/' + slices[n].id + '.json', JSON.stringify(slices[n]))
JS
  audit_missing_owner() {
    node scripts/audit-battle-fallback.cjs --input input --count 2 --out "$1.tsv"
  }
  audit_missing_owner control
  for path in heroes/sven items/item_blink
  do
    id=${path#*/}
    mv "battle/$path/index.js" "$id-removed.js"
    code=0
    audit_missing_owner "$id" || code=$?
    mv "$id-removed.js" "battle/$path/index.js"
    test "$code" = 1
  done
  audit_missing_owner restored
  cmp control.tsv restored.tsv
  sha256sum control.tsv sven.tsv item_blink.tsv restored.tsv
)
```

### 普通天赋产生的命中

上古巨神的 `special_bonus_cleave_40` 是 7.42 清单中的普通数值天赋。按名字前缀只识别专属天赋时，它产生的命中会走旧录像兼容入口。现由上古巨神清单显式登记，命中与绘图均由自己的专项接收。

实录 `9166599963` 中，第 9 号槽在 1,026,467 毫秒学习该天赋，分别于 1,846,300 和 2,152,033 毫秒命中巫医与水晶室女。原版与新版在每次命中前 1 毫秒至命中后 360 毫秒之间逐毫秒检查，三视角、四种技能筛选共 8,688 次。两个命中点仅在全选技能时可见，各持续 360 毫秒。专项实录测试另含反向跳转与重复查询，核对命中点位置、淡出、绘图调用归属和篡改可见掩码的反例。

### 多局模型同时保留

[模型并存测试](../../../scripts/audit-battle-models.cjs)把[已有实录切片](../../../scripts/fixtures/battle/scenes.json)依次装入同一播放器，保留 33 局的 62 个模型。切片沿用各专项的 `slices.cjs` 登记，覆盖 33 个来源、36 个机制键和 74 条施放、动作或先天记录。[逐项结果](index-models.tsv)列出比赛、技能、事件时间、筛选模式、实际查询时刻和记录数。切片下标从 0 起。

每个模型完成帧展开和状态配对后，冻结输入与状态记录，共 14,503 个对象。刻意改写每个切片的技能字典都触发了写入错误。按切片顺序循环使用默认、全选、全关和大招模式，交替打开普通攻击图层。在首尾帧前后各 1 毫秒、首尾帧、中点、切片边界及每条事件的时刻分别取三种视角，保留中点重复查询。结果即刻序列化，逐项保留映射顺序和数值精度。

最后从第 62 个模型倒序回查到第 1 个，逐个逆序比较。每查完一个模型就关闭它的筛选项、切换图层、写入本模型专有的开关，随后再核对全部开关归属。2,082 个场景、2,082 次补帧和 2,082 次筛选查询都与切换前一致。以下两种入口均通过。

```sh
node scripts/audit-battle-models.cjs --out docs/battle/issue-78/index-models.tsv
node scripts/run-battle-tests.cjs --module battle-models --out "$(mktemp -d)"
```

[双输入隔离实录](observations/weaver/README.md)复查了 `9166249995` 在 72.100 秒的缩地。当前记录显示天辉编织者的原生状态在 72.133 秒结束，历史导出的日志在 72.100 秒已结束。两个独立的加载器保留各自的证据。重构前后比较 84 个场景，己方在 72.100 秒仍可看到该状态，夜魇看不到目标和徽记。故意给夜魇注入徽记时，原有视野断言拒绝了该帧。若先加载当前录像、再用同一加载器打开历史输入，当前模型的地图场景仍属当前录像，但通过页面全局变量读取的状态证据已切到历史输入，从而复现测试中的己方状态误报。

### 独立移除演练

在提交 `042ee57d` 的隔离副本同时移出痛苦女王和马格纳斯的完整目录，再重建播放器。分析目录从 847 项减为 845 项，已登记的场景索引从 386 项减为 384 项。[逐项对照记录](index-omitted.tsv)保留输入摘要与所查字段的统计。路由测试和潮汐猎人、裂魂人、祈求者的专项测试均通过。录像 `9165249190` 的阵容和关联记录均无这两位英雄。与同版本完整播放器逐项比较，2,994 个场景、2,994 次补帧查询、74,850 次人物查询和 9 次筛选结果完全相同。移除后的模型实际启用 10 个英雄、51 个物品、22 个其他来源、5 个独立事件模块，无关英雄索引调用为 0。[同一场次的画面验证](player.md#独立删除与实录回拖)另行核对了 [4,008 帧、2,473,526 条绘制命令](player-omitted.tsv)。带专属输出字段的来源连同字段声明一起移除时，已删除来源的静态空字段和菜单也会消失。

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
  node scripts/test-battle-routing.cjs &&
  node scripts/test-battle-tidehunter.cjs &&
  node scripts/test-battle-spirit-breaker.cjs &&
  node scripts/test-battle-invoker.cjs &&
  node scripts/compare-battle-index.cjs --baseline "$complete" --input "$EXPORTS" \
    --profile --count 1 --out "$sample/omitted.tsv" 9165249190
)
```

另取同版独立副本，只移出 `battle/heroes/phantom_lancer` 后重建，分析目录变为 846 项。使用 `2103c7d8` 的 `events_attack` 和 `events_replicas` 测试，普通攻击、伪造技能键、缺失来源复制体的筛选、句柄复用和敌方匿名视角均通过。即使幻影长矛手专项已经移除，旧存档里的同名筛选开关仍有效。

#### 同时移出五位英雄和两件物品

沿用[解析器的七个移出目录](parser.md#隔离验证)，在仍保留祈求者的 `9165249190` 上重建离线资源。临时副本以 `1bf4bf50` 为基础，绘图代码与完整版本一同更新至 `0fbaf136`。索引读取的脚本组合及原始录像摘要见[独立对照明细](results/index-omitted-seven.json)。

[普通逐字段比较](results/index-omitted-seven-raw.tsv)先报告 `settings.targetedChannels.keys.length old=3 new=2`，退出码为 1。移出帕吉后，肢解的定向引导说明也随之移出。完整界面还多出军团指挥官、帕吉与沉默术士各自声明的 6、6、4 个静态状态，以及深渊之刃和血精石两个物品选项。沉默术士的 `silencerStates` 与 `spellAlerts` 是来源自己声明的两个输出字段。

[专项移除检查](../../../scripts/battle-tests/check_index_isolation.cjs)先从完整版本读取指定目录的字段、菜单和状态声明，并用测试侧独立依赖表确认该录像没有用到被移出的来源。每一帧均须证明两项旧输出分别为空映射和空数组，才按已声明的结构差重建预期结果。保留字段按原顺序逐项比较，沿用数值精度。脚本还会故意插入非空旧数据、缺字段、多字段、改变顺序和数值等反例。

临时副本的索引声明从 386 项减为 379 项，分析登记从 847 项减为 840 项。两版仍启用相同的 88 项，包括 10 位英雄、51 件物品、22 个其他来源和 5 个独立事件。静态效果表从 271 项变为 255 项。首次筛选的状态选项从 276 项变为 260 项，物品从 565 项变为 563 项。首帧场景从 83 个字段变为 81 个字段。上述结构差经过逐项核对。其余 2,994 个场景、2,994 次补帧、74,850 次人物查询、998 次单位查询和 9 次筛选的结果完全一致。两侧分析中 256 个条目的名称、调用次数和事件数也逐项一致，两侧各记录 178,562 次调用。[同一副本的页面核对](player.md#同时移出五位英雄和两件物品)另外比较了三种视角、两种设置下的 24 个菜单和 4,008 帧的完整输出。

下面的命令沿用上一节的 `$sample` 临时副本。先在其中再移出五个指定目录，然后回到完整仓库运行独立检查。

```sh
for name in pudge silencer legion_commander; do
  mv "$sample/battle/heroes/$name" "$sample/removed-$name"
done
for name in item_abyssal_blade item_bloodstone; do
  mv "$sample/battle/items/$name" "$sample/removed-$name"
done
(
  cd "$sample" &&
  node scripts/build-player.cjs --if-needed &&
  node scripts/compare-battle-index.cjs --baseline "$complete" --input "$EXPORTS" \
    --profile --count 1 --out "$sample/omitted-seven-raw.tsv" 9165249190
) || test "$?" -eq 1
grep -F 'settings.targetedChannels.keys.length old=3 new=2' "$sample/omitted-seven-raw.tsv"
node scripts/battle-tests/check_index_isolation.cjs --subset "$sample" \
  --id 9165249190 --input "$EXPORTS" --out "$sample/omitted-seven.json" \
  --without pudge --without silencer --without legion_commander \
  --without magnataur --without queenofpain \
  --without item_abyssal_blade --without item_bloodstone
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

### 接入一个场景索引

按[新增专项的流程](architecture.md#新增专项与多人并行)确定原始证据和预期画面后，只在对应目录手写 `index.js`。以[火枪](../../../battle/heroes/sniper/index.js)和[阿托斯之棍](../../../battle/items/item_rod_of_atos/index.js)为例。

| 时机 | 接口 | 写在这里的内容 |
| --- | --- | --- |
| 构建注册 | `register(id, metadata, make)` | 单个文件登记一次，`id` 等于目录名。用 `fields` 订阅原始扩展表，`aliases` 补充已有的历史键。需要新字段时在 `outputs` 写出顺序、名称和容器类型。例如火枪以 `[49, 'crosshairs', 'list']` 声明准星列表 |
| 第一次使用定义 | `make` | 仅留本来源的静态定义。火枪用 `defaultSkill` 决定技能初始勾选，阿托斯之棍用 `defaultItem` 决定物品初始勾选 |
| 打开录像 | `open` | 每局重新创建缓存，读取本来源的 `rows` 与原始记录。额外的视野限制在这里用 `policy` 登记。火枪为暗杀锁定目标登记状态显示条件 |
| 接收原始行 | `on` | 表名指向本来源的处理函数。使用 `index.add(kind, row, from, end, extra)` 登记整数毫秒区间。用原始行号关联施放与命中，保留施法者、所有者和目标的区别 |
| 播放和跳转 | `paint`、`missed` | `paint[kind]` 读取本帧的时刻与视角，按本来源的显示条件写入场景。需要跨过短区间时补帧的记录还要提供 `missed[kind]`。写入的字段由本来源的绘图模块消费 |

### 独立检查筛选键

构建时会把各英雄的面板顺序、推荐项和大招键合入旧格式目录。以下命令逐个检查三组键都属于本人的 `skills` 且组内无重复，再在内存里分别写入另一个英雄的键，要求三组反例均被拒绝。本次核对 128 位英雄、743 个面板键、241 个推荐项和 131 个大招键，全部通过。

```sh
node - <<'JS'
const fs = require('node:fs')
const assert = require('node:assert/strict')
const root = 'battle/heroes'
const lists = ['panel', 'recommended', 'ultimates']
const heroes = fs.readdirSync(root).sort().map(id => {
  const hero = JSON.parse(fs.readFileSync(root + '/' + id + '/manifest.json'))
  assert.equal(hero.id, id)
  return hero
})
function check(hero) {
  const skills = new Set(hero.skills)
  for (const name of lists) {
    assert.equal(new Set(hero[name]).size, hero[name].length, hero.id + '.' + name)
    for (const key of hero[name]) assert(skills.has(key), hero.id + '.' + name + ' outside owner ' + key)
  }
}
for (const hero of heroes) check(hero)
for (const name of lists) {
  const key = heroes[1].skills[0]
  assert.throws(() => check({...heroes[0], [name]: [key]}), /outside owner/)
}
console.log(heroes.length, ...lists.map(k => heroes.reduce((n, h) => n + h[k].length, 0)))
JS
```
