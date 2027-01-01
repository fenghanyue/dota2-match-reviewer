# 播放器、地图与战报

此页说明 [#78](https://github.com/fenghanyue/dota2-match-reviewer/issues/78) 的前端工作。基线为 [13d3fb0](https://github.com/fenghanyue/dota2-match-reviewer/commit/13d3fb0411a32e19add21643a75953ef4d528b49)，使用同一套 7.42 目录与页面资源。录像格式、视角与场景约束见[解析器](parser.md)和[场景索引](index.md)。

## 谁决定画什么

例如火枪用榴霰弹覆盖同一地点。[火枪的场景逻辑](../../../battle/heroes/sniper/index.js)判断当前视角能看到哪几次施放。[火枪的画法](../../../battle/heroes/sniper/view.js)决定预警、圆圈、弹雨、各自剩余时间和标注位置。两次释放共用落点时，火枪在本帧的私有表里记下画过几次，第二个时钟挪到圆的另一边。重画、暂停后拖回同一时刻，计数都从零开始。画布只看圆心、半径、线条、颜色和要放置的文字。

```mermaid
flowchart LR
    subgraph Old["旧版"]
        O[原始录像] --> P["replay.js 状态、视角、交互和页面"]
        P --> Q["battle.js 和八份附加脚本"]
        Q --> R["battle-view.js 逐个辨认技能和画法"]
        R --> S[地图和图标]
    end
    subgraph Now["专项版"]
        A[同一份录像] --> B["Replay.get 与帧展开"]
        B --> C["每局的状态分发"]
        C --> D["来源自己的 status.js"]
        D --> E["已发布状态和只读附加数据"]
        B --> F["BattleIndex.create"]
        E --> F
        F --> G["来源自己的 index.js"]
        G --> H["当前时刻、视角和图层的场景"]
        H --> I["来源自己的 view.js"]
        I --> J[基本画笔、标签与坐标变换]
        E --> K[受视野约束的英雄卡]
        B --> L["来源的 hud.js 与 metadata.json"]
        L --> K
        B --> M["事件来源的 review.js"]
        M --> N[时间线、战报、收藏与跳转]
        T[播放时钟、镜头与选择] --> H
        T --> K
    end
```

旧版 `replay.js` 与 `battle-view.js` 分别有 2,397 行和 3,314 行。[新播放器入口](../../../web/replay.js)共 9 行，保留经典脚本的数据绑定，连接一个播放实例。[地图入口](../../../web/battle-view.js)共 43 行，挂载这一局的图层面板、画布和头像。`web/replay/player/start.js` 按依赖组装服务。时钟、阵营、进度、播放器、镜头、图标占位等有各自的生命周期。

## 专项目录与接口

以下路径从仓库根目录起算。`<来源>` 表示 `battle/heroes/<内部名>`、`battle/items/item_<物品名>` 或 `battle/units/<单位技能名>`。地图公共事件与历史格式的独立规则在 `battle/events/<事件名>`。

| 文件 | 输入与注册 | 产出与边界 |
| --- | --- | --- |
| `<来源>/manifest.json` | 唯一标识、技能和物品键、页面顺序、已确认的事件天赋 | 生成机制归属字典。按实际技能键查所属专项，保留施法者、实际控制者、所有者、目标和实体句柄 |
| `<来源>/index.js` | 单局原始记录、状态、只读查询和筛选偏好 | 判断显示条件、状态类别、推荐开关、视角附加限制。发布场景表和本来源的定时任务 |
| `<来源>/status.js` | `register(id, metadata, make)`。工厂收到原始字段解码、图片和名称接口，`track` 接收本局记录和私有存储 | 处理开局状态、日志、实体序号、叠层、刷新、驱散和截止时间。`append` 发布记录。`panel` 可补充技能栏或状态。`visible`、`combine`、`statusRemaining` 等决定自身显示 |
| `<来源>/view.js` | 同名注册。按当前帧收到 `area`、`cast`、`flight`、`hit`、`move` 等记录，或按 `layers` 的 `stage`、`order`、`on` 声明接收特定场景表 | 负责范围、方向、颜色、图标、倒计时、遮挡和显示条件。输出画笔操作或局部布局请求，保留旧版叠放顺序 |
| `<来源>/metadata.json` | 旧版已有的名称、别名、状态映射、图标、搜索词、物品策略及顺序 | 构建时合并只读查询数据。按来源精确取值，独立维护物品的排序、注释、隐藏和计数 |
| `<来源>/hud.js` | 该来源的升级图标、永久收益、英雄特殊栏位 | `Replay.hud` 按收益类型、升级类型或英雄名请求图标和说明。数据来自允许观察的装备或战报终局记录 |
| `<来源>/review.js` | 订阅原始事件、目标、全局行号、物品键、筛选器或库存观察 | 发布事件、判定身份和专属文案。原有不朽盾归属、破盾、跳转提前量均由 `item_aegis` 自己处理 |
| `<来源>/styles/*.css` | 当前英雄、物品或事件的私有样式、目标样式表与顺序 | 在页面原有的位置输出本来源已有的头像、武器、状态、图标样式。何时使用这些类由本来源决定 |
| `<来源>/player.cjs`、`paint.cjs`、`paint-replay.cjs` | 原命令行脚本给定的夹具、页面或绘图数据 | 专项自己判断预期。`player.cjs` 中的方法按脚本和用例名分组，`paint.cjs` 可直接执行。场景、实录与设备测试另在同目录维护 |

已有表现的 128 个英雄、171 个物品、81 个单位或地图来源各自拥有 `index.js`、`status.js` 和 `view.js`。其余只登记的名称、图标和配方保留清单与已有显示元数据。计数按文件种类独立计算，同一英雄可出现在多列。

| 来源 | `view.js` | `status.js` | `metadata.json` | `hud.js` | `review.js` | `player.cjs` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 英雄 | 128 | 128 | 67 | 4 | 0 | 22 |
| 物品 | 171 | 171 | 245 | 3 | 1 | 30 |
| 单位和其他来源 | 81 | 81 | 25 | 0 | 0 | 13 |
| 地图、事件与兼容记录 | 2 | 3 | 5 | 1 | 4 | 8 |
| 合计 | 382 | 383 | 342 | 8 | 5 | 73 |

- 199 个物品有独立 `inventory` 声明，其中 134 个已登记的配方显式声明菜单策略。完整物品选择器读取静态目录，浏览某一物品的名称无需启动它的机制处理器。
- 10 个原有专用绘图回调在本英雄 `index.js` 内随其私有场景工厂注册。它们分别属于 `clinkz`、`enchantress`、`enigma`、`kez`、`legion_commander`、`luna`、`magnataur`、`marci`、`mars`、`phoenix`。`drawWhen` 指定本帧所需的数据表，保持旧画布顺序和私有几何数据。该英雄的其他绘图规则仍可在 `view.js` 独立维护。
- `events_attack` 处理没有技能键的一般攻击记录，`events_map` 管理地图单位与这些攻击的画法、无技能键计时及公共事件。`events_replicas` 兼容缺少技能键和来源的分身，读取旧版已保存的控制项，`events_world` 管理肉山，`events_structures` 管理建筑与建筑状态，`events_runes` 管理神符状态，`events_inventory` 管理装备首次入栏、旧键兼容与槽位布局。`events_legacy` 和 `events_status` 保存旧数据缺少来源时的已有画法与状态策略。已知技能经过本来源的独立实现。
- `events_*` 是注册名。原始技能或状态同名时，只靠名字及其前缀无法直接启动内部模块。旧录像的六个神符、四个建筑状态别名在 `status.js` 中显式登记，仍按原顺序优先匹配。`test-player-modules` 在有、无索引的两种环境分别验证了这十个别名、伪造来源名和普通前缀。

## 一局内的执行顺序与约束

1. `Replay.get()` 每个页面只读取一次所选的录像数据（JavaScript Object Notation，JSON），先展开缺省行和增量帧。`recordingIndex` 建立英雄槽位映射。`player/sight.js` 按天辉、夜魇双方各建上次可见帧索引。己方与全图按可见记录读取，敌方受原始掩码和场景可见性共同限制。旧录像的空值、上次可见装备和时间提示继续有效。
2. `ReplayPanels.compileStatuses` 先根据阵容、链接、实际施放、特有附表确定订阅，再只遍历一次事件列表。按技能键、状态别名与明确的变体映射找到所属模块。施法者缺席初始阵容时，记录仍可启动对应专项。原始事件里角色身份和机制身份分别传递。少数旧图标键与实际机制键不同的记录，用不可枚举的 `sourceKey` 单独保留机制身份，`skill` 仍是旧页面的显示键。
3. 每个 `track` 都有自己的活动表与输出队列。状态的路由键是目标槽位、来源实体名、状态名组成的三元组。同名替换由原模块关闭自己持有的记录。缺少来源的移除事件优先回到初次施加的订阅者，只有唯一匹配才按目标与状态回查。每个模块负责进一步核对实体序号和时间。例如玄冥盾牌合成后，新旧物品名称变化仍能移除原状态。多来源同目标可同时存在。
4. 按显式 `order` 执行各模块的收尾步骤，序号处理按原始链接顺序交错。跨来源查询 `statusFacts` 返回按目标整理的只读观测值，缓存按需生成，作用域为当前录像。`battleSupplement(id)` 让场景索引按需读取已发布的附加数据。例如祈求者自己维护元素、祈唤历史与技能投影，给外部的接口只支持 `has` 和 `get`。
5. `BattleIndex.create` 接收原始输入、已发布状态、公共事件、建筑和附加查询。`BattleView.mount` 使用本局 `model.active` 安装绘图订阅。后续事件也能按自己的键找到已注册的其他来源。`owner` 与施法者分开，因此偷取、复制、反弹、幻象和召唤物沿着实际机制键进入处理器。每次 `seek` 只查询当前视角与时刻，级联更新地图及可见面板。
6. 画布按原来的阶段顺序绘制。同一表内按记录顺序分派，图层规则仅在 `on` 有数据时参与，指定全局图层除外。`overlay` 是单帧的屏幕布局数据，包含已占用矩形、实体位置、已绘制标注和待排版的标签。所有者自己决定何时申请占位。熊灵与斧王嘲讽通过实体句柄共享屏幕位置。潮汐猎人和控制效果能声明已绘制的驱散提示以避免重复出现。这些接口的内容在下一帧全部重建。
7. 状态窗保留原始顺序与半开区间 `from <= time < end`，对大列表按区间剪枝。提交英雄卡前再检查双方位掩码、堆叠层的当时可见性以及 `stateAllowed`、`sourceKnown`。只有已获准显示的记录能进入同一来源的合并规则。来源隐藏时，撼地者和拉尔戈各自给出冻结的匿名符号，不把技能键或施法者塞进用于绘制的对象。切换视角会清掉旧的隐藏面板、标注与事件缓存。
8. 图层选择菜单在打开时按当前视角和时间重算，复用 `replay.map.v1` 偏好。播放进度保留旧位置、视角、选中角色、事件定位信息和节流规则。`Review.events` 按录像对象缓存事件列表，先沿原记录顺序生成事件标识，再合并新事件，保证先前保存的收藏和复盘位置仍指向相同事件。

### 机制来源与历史显示键

九个状态变体需要区分机制来源和旧图标。下表左栏只读取自己收到的原始记录，保留右栏显示键以兼容旧页面。每个来源都在自己的 `status.js` 根据原始施放键选择 `sourceKey`，发布后只读，索引优先按这个键接收。右栏提供旧图标名称，左栏的移除、刷新和计时由左栏自己维护。

| 机制来源 | 保留的显示键 |
| --- | --- |
| `item_arcane_boots` | `item_ring_of_basilius` |
| `item_caduceus` | `item_force_staff` |
| `item_devastator` | `item_witch_blade` |
| `item_disperser` | `item_diffusal_blade` |
| `item_foragers_health` | `item_foragers_kit` |
| `item_harpoon` | `item_echo_sabre` |
| `item_tango_single` | `item_tango` |
| `frogmen_congregation_of_the_deep`、`frogmen_tendrils_of_the_deep` | `frogmen_arm_of_the_deep` |

另有几种表现主动读取其他来源的名字。齐天大圣读取实际英雄键和偷取标志，决定复制技能的猴子外观。戴泽的妖术沿用邪恶镰刀图标。侦查守卫、岗哨守卫和组合守卫按实际放下的种类选图。三处均只依赖原始字段或静态图标。技能槽读取时仍过滤引擎保留的 `attribute_bonus`、`generic_hidden*`、`special_bonus*` 和 `ability_*` 占位项。具体英雄自有的空技能及特殊槽位由本来源元数据和技能投影决定。

## 职责表与独立验证

表中的路径相对于每组标题的目录，省略 `.js`。验证列为 `scripts/run-battle-tests.cjs --module` 的模块名，或可在仓库根直接执行的 `node scripts/<名称>.cjs`。这几组能够分别装载与验证。相关接口的输入均为当前文档或本局所持数据。

### 回放控制与视角 · `web/replay/player/`

| 模块 | 输入 | 私有状态和输出 | 验证 |
| --- | --- | --- | --- |
| `start`、`base` | 数据源、页面节点、服务回调 | 组装当前局的服务，提供基本文本和数字操作，注册一次生命周期 | `player-controls` |
| `recording`、`cursor` | 英雄、队伍、事件、帧时钟和 tick | 槽位、比分、终点、当前帧与时刻、同秒多帧定位 | `test-player-modules` |
| `transport`、`seek` | 动画时钟、播放倍速、拖动或逐帧请求 | 持有暂停与按住状态，按场景给出的补帧时间调用唯一的跳转入口 | `test-player-modules`、`test-replay-controls` |
| `selection`、`perspective` | 当前英雄、视角和详情状态 | 更新选择、镜头跟随，清理旧视角缓存，触发重画 | `test-replay-controls` |
| `sight`、`hero-information` | 原始掩码、可见帧历史、装备、技能和场景约束 | 只输出当前允许访问的英雄记录、等级、冷却、装备快照 | `test-player-modules`、`test-replay-cooldown` |
| `status-panel`、`respawn` | 原始状态、来源查询、死亡与复活记录 | 按局发布状态和技能栏补充，按可见性输出复活时间 | `player-status`、`test-respawn` |
| `hero-card`、`roster`、`hero-icons` | 英雄观测、已筛选状态与升级提示 | 渲染详情卡或十人概览，保持滚动和未变化行的缓存 | `test-replay-controls`、`test-replay-backpack`、`test-replay-tp` |
| `timeline`、`highlights`、`nearby` | 当前时刻、记录事件、筛选和选中项 | 时间轴刻度、局部放大范围、定位点、附近事件和回看片单 | `test-replay-controls` |
| `jumps`、`bookmarks`、`progress`、`navigation` | 收藏请求、链接上下文和当前定位点 | 事件跳转、持久进度与离开页面前保存，继续使用原存储兼容键 | `test-replay-controls`、`test-replay-library-route` |
| `camera`、`terrain` | 世界坐标、手势缩放、跟随目标、地图资源 | 计算平移、投影与底图瓦片范围，同步处理版本回退和离开页面时释放 | `test-player-render`、`test-map-tiles`、`test-player-pixels`、`test-player-terrain` |
| `buildings` | 建筑原始观测和当前视角 | 按局索引基础建筑、按帧生成获准显示的图形 | `test-replay-towers` |
| `battle-layer`、`map`、`render` | 时刻、视角、世界模型与投影 | 组合底图、战斗层、头像、时间和当前面板。旧录像可仅渲染基础层 | `player-render` |
| `bindings`、`actions`、`sheets` | 点击、触摸、窗口与页面生命周期 | 分发交互到对应服务，展示已获准的信息 | `test-replay-controls`、`test-mobile-layout` |
| `compatibility` | 旧 WebView、验收脚本与性能夹具访问的入口 | 把旧名字适配到对应实例，例如基准插入的 `seek` 实际替换正在使用的播放回调 | `test-player-modules`、`test-replay-controls` |

### 状态与地图 · `web/replay/`、`web/battle-view/`

| 路径 | 输入 | 私有状态和输出 | 验证 |
| --- | --- | --- | --- |
| `replay/status-catalog`、`status-index` | 来源注册、实际附表、技能和状态名 | 建立本局来源解析、原始行索引、只读交互查询 | `player-status`、`test-player-modules` |
| `replay/status-track`、`status-buttons` | 日志与链接、当前时间、视角、来源规则 | 分发到私有处理器，发布状态行与获准显示的按钮 | `test-status-stacks`、`test-status-visibility`、`test-stun-sources` |
| `replay/time-window`、`timeline-search` | 有序或原顺序的时刻与区间 | 查找最近变化或当前有效项，支持任意方向跳转 | `test-player-modules` |
| `replay/portraits` | 布局空间、可用头像、标注占位 | 屏幕避让、位置和顺序，保存原有投影 | `test-player-render` |
| `battle-view/catalog`、`dispatch` | 来源字典、活动来源和场景 | 查名称颜色，按本局注册订阅，路由记录、图层、徽标和事件 | `test-player-render` |
| `battle-view/geometry`、`labels` | 投影点、半径、线宽、文字、边界和优先级 | 线、带、圆、箭头、阴影线、连接线和文字避让 | `player-render`、`battle/heroes/sniper/paint.cjs` |
| `battle-view/units`、`markers`、`badges`、`pins` | 句柄、头像槽位、已筛选控制标志、占位 | 当前帧的单位前后图层、头像标记、受控徽标和可复用页面节点 | `player-render` |
| `battle-view/painter` | 顺序固定的场景表、投影、画布尺寸和设备像素比 | 统一清屏、缩放、按原顺序调度，各来源输出图形指令 | `test-player-render`、`test-player-compare` |
| `battle-view/settings` | 当前视角、选择、旧偏好和已允许的选项 | 地图快速图层、详情菜单、选择与保存操作 | `test-replay-controls`、`compare-player` |

### 读取、战报和录像库 · `web/replay/`

| 目录和模块 | 输入 | 输出与寿命 | 验证 |
| --- | --- | --- | --- |
| `records/routes`、`recording`、`frames` | 桌面地址或 Android 导入标识、原始或紧凑帧 | 校验来源与帧形状，复用一次加载的结果，提供时刻与原始掩码查询 | `test-frame-deltas`、`test-replay-library-route` |
| `records/start`、`names`、`icons`、`symbols`、`projection` | 本地资源、翻译数据、地图版本 | `Replay` 单页接口、名称、素材、状态图标与地图坐标 | `test-art`、`test-player-metadata` |
| `records/slots`、`lookups`、`hud` | 装备与技能的可见快照、来源自己的显示规则 | 装备栏、防重复标记、技能槽位、升级与永久加成 | `test-inventory-slots`、`test-skills`、`test-gear-row` |
| `common/start`、`storage`、`accounts`、`clips`、`position` | 本地存储或导入桥、当前账号和比赛 | `Review` 接口、身份映射、收藏、播放进度与视角恢复 | `test-review`、`test-replay-controls` |
| `common/catalog`、`feed` | 专项声明、原始事件、回放帧 | 分发事件和过滤请求，单局事件列表按录像对象缓存 | `test-review` |
| `common/elements`、`sheets`、`navigation` | 按钮动作、页面地址、弹层内容 | 复用界面组件、焦点、页面跳转与返回 | `test-library-ui`、`test-report` |
| `report/boot`、`load`、`start`、`screen`、`actions`、`format` | 战报数据、项目链接和页面动作 | 初始化战报，管理页面模式、重绘和事件绑定 | `test-report` |
| `report/score`、`overview`、`ranking`、`options`、`identity` | 分数、阵容、终局数据和用户选择 | 比分、战绩、排名、个人标记和选项 | `test-report` |
| `report/curves`、`chart`、`chart-input`、`chart-positions`、`chart-svg` | 时间序列、触摸和滚动 | 曲线、最近点、交互游标、矢量图绘制 | `test-report` |
| `report/events`、`history`、`clips` | 已发布事件、历史位置和收藏 | 筛选列表与跳转入口，保留原事件定位 | `test-review`、`test-report` |
| `profiles/start`、`roster`、`summary`、`table`、`sheet`、`format`、`matchups` | 终局阵容、对位与表格状态 | 各玩家概览、表格和对位详情 | `test-report`、`test-skill-board` |
| `profiles/items`、`skills`、`trees`、`upgrades` | 背包、技能、天赋和升级记录 | 终局图标、等级与技能树 | `test-skills`、`test-talents`、`test-gear-row` |
| `equipment/records`、`group`、`points`、`clock`、`format`、`controls` | 原始装备观察、时间和选择 | 按玩家分组的装备时间线和跳转 | `test-equipment` |
| `breakdown/start`、`slots`、`periods`、`events`、`sources`、`deaths`、`group`、`metrics`、`format`、`controls` | 伤害来源、时段、角色与受击者 | 伤害归档、死亡分布与视图选择 | `test-breakdown` |
| `library/start`、`catalog`、`screen`、`layout`、`format`、`banner` | 录像库索引、页面尺寸和提示 | 当前文档的列表、布局和错误信息 | `test-library-ui` |
| `library/selection`、`search`、`records`、`record`、`description` | 筛选、搜索词和比赛条目 | 已筛选的匹配项、操作及详情 | `test-library-ui` |
| `library/account`、`menu`、`actions`、`imports`、`clips` | 账号设置、导入动作和收藏 | 请求已有原生桥完成导入，处理定位、返回和账号切换 | `test-library-ui`、`test-replay-library-route` |

## 打包、并行修改和兼容性

[构建入口](../../../scripts/build-player.cjs)会调用四个打包器。前端所有静态脚本与展开后的帧都在本地使用。`scripts/bundle-battle-view.cjs` 生成 `web/battle-draw.js`、`battle-status.js`、`player-controls.js`、`common.js`、`data.js`、`report-player.js`、`library.js`、`equipment.js`、`breakdown.js`、`report.js`。`web/replay/` 与 `web/battle-view/` 一共 132 个源文件。三个页面的依赖按各自脚本顺序装载，浏览器和 Android WebView 使用同一份生成物。`scripts/player-source.cjs` 从 `replay.html` 读取顺序，也支持只载入测试所需服务。

- 维护时编辑源码目录，提交源文件和注册信息。`node scripts/build-player.cjs --if-needed` 根据正式源码与产物内容摘要决定是否重建。测试夹具与 Java 专用数据变化无需重打包。`--check` 会在构建后重新生成预期内容并逐字节核对。
- 并行执行时由带进程身份的写锁协调，一个写者生成临时文件再替换目标。发布缓存前会再次核对输入摘要，变化则重建。构建中断或进程意外退出后，下次运行会识别过期写锁并重检产物。测试覆盖并发修复、构建失败、写入期间改变源文件与废弃锁。
- 全局别名、唯一附表、无键记录、头像样式、战报订阅、过滤器和统一容器等需具有唯一归属。冲突会在打包期报告两个源文件。`boundDetails` 按发出者查找，允许不同来源为同名样式各写自己的规则。多来源的光环提示和只读事实查询也可以分别声明。`test-player-build` 包含 12 组重复声明的反例。
- 原始事件顺序、状态收尾顺序、画布阶段、筛选列表和用户存档是各模块共同遵守的接口。改变这些接口时要覆盖各订阅方。公共层保留基本图形、几何位置、文字避让、受视野约束的观察、时间索引、匿名化与通用交互。跨来源信息通过已发布的事件、只读事实或本帧布局传递。
- 保留 `web/replay/player/compatibility.js` 是为了兼容已有正式页面采样、WebView 用例和旧测试的入口。历史 `invocations` 按需复制，当前调用方按 `battleSupplement(id)` 取只读数据。`frames` 是经典脚本的词法变量，避免与浏览器 `window.frames` 同名对象冲突。

### 样式与旧页面

[样式打包器](../../../scripts/bundle-battle-styles.cjs)按原有层叠顺序还原 `web/art.css`、`web/battle.css`、`web/battle-kez.css` 与 `web/replay.css`。四份结果均与基线逐字节一致。累计 54 个片段，其中 35 份属于 30 位英雄，1 份是回城卷轴的旧样式，3 份属于神符和物品栏，另有 15 份基础布局与画笔在 `web/replay/styles/`。前端使用原有样式链接，桌面端和 Android 端只加载顶层文件。源文件归入自己的专项，所有生成物均由构建命令更新。

在本来源新建 `styles/<目标>.<四位层号>-<用途>.css`，例如[祈求者的元素颜色](../../../battle/heroes/invoker/styles/art.0680-orb-colors.css)。同一来源、同一目标中的层号唯一。不同来源可以独立使用相同层号，构建时按路径稳定排序。新增样式使用本来源的类名限制生效范围。`test-player-styles` 检查顺序、删除单个来源、缺失文件、空白变化和无效层号。

几组原有类名出自最早使用它们的英雄，现在只表示样式。为保留布局、旧页面及截图，沿用以下名称。

| 作用 | 保留的基础样式 | 哪些决定仍由专项负责 |
| --- | --- | --- |
| 状态避让 | `wrRight`、`stormLower`、`stormAbove`、`stormBelow` | 选择是否避让、徽章的文字、样式、可见性与计时。公共排版按屏幕边界和重叠量选位置 |
| 瞄准与倒计时 | `battleFocusTarget`、`battleWardTimer`、`battleRelocatePrep` | 准星的颜色和路径、起止时刻、中断判定与图标。旧类只设置尺寸、字体、对齐与边框 |
| 头像与血条 | `battleShukuchi`、`dazzleSpiritPortrait`、`spiritBearPortrait`、`battleReplica` | 隐身、分身、召唤物或投影何时出现及如何裁剪信息。公共类提供圆形裁切、透明度或短血条 |
| 装备栏 | `events_inventory` 的 `aghLight`、`agh-pair` | 神杖、魔晶及祈求者各自输出路径和说明。装备栏负责左右间距、光照和可用位置 |

### 增补一个英雄或物品

1. 在自己分支的 `battle/heroes/<内部名>` 或 `battle/items/item_<完整名>` 建立或更新清单，核实内部键、实际施法来源、版本和已有展示方案。先在本来源放录制样本与可重现反例。复制旧代码时保留本地副本，后续直接修改自己的文件。
2. 按[解析接口](parser.md)和[索引接口](index.md)登记实际信号和订阅。英雄自己的 `index.js` 输出所需场景。物品同样按物品键处理原始证据，包括转移、消耗等会导致名称或所有者改变的情形。只有显示名称、配方策略的条目可单独交付 `metadata.json`。
3. 有状态时在本来源 `status.js` 注册处理器。需要其他来源的信息时，先约定由谁发布哪份事件或只读事实，独立维护各自的解释与断言。把需要外露的数据限定在获准的时刻和视角。
4. 在 `view.js` 显式选择使用哪些绘图原语、阶段及自身显示条件。需要专有装备栏或战报事件时再登记 `hud.js` 或 `review.js`。需要改变样式时只编辑本来源的 `styles/`。保持自己的排序与公开字段稳定。画布缺少必要原语时，可单独提交与英雄无关的几何接口及其测试。
5. 在本目录维护 `player.cjs` 或单独的绘图验收脚本，在 `scripts/battle-tests/modules/player-*.json` 登记脚本和所属来源。公共测试驱动只提供时钟、输入、页面或指令记录。实录、截图、三视角、反向跳转和故意错误的预期由本来源自己写。
6. 多人并行时按来源划分目录。共享接口与脚本装载由一人集成，先约定输入、输出、顺序和测试范围，再动共同文件。更新到同一提交后重新构建，在增量计划中核对实际交互样本。底层或影响范围难以界定的改动执行完整回归。

两个实际目录展示了不同的切入点。

- **新增英雄时**可以参考[火枪](../../../battle/heroes/sniper)。施放、瞄准与弹道的原始记录在本目录的 Java 类里，`index.js` 过滤场景，`status.js` 处理状态，`view.js` 的 `flight` 与 `drawAimBars` 绘制子弹和瞄准条。改本英雄的标注时，在 `paint.cjs` 复现重叠、不同缩放与时间边界，再用 `paint-replay.cjs` 检查同场重复定位和回拖。
- **新增物品时**可以参考[闪烁匕首](../../../battle/items/item_blink)。清单登记 `item_blink`，`metadata.json` 保留名称。物品的原始记录、推荐开关和地图表现分别进入同目录的 Java 类、`index.js` 和 `view.js`。背包观察与战斗显示在本来源的 `inventory.cjs`、`player.cjs`、`slices.cjs`、`replays.cjs` 中分开核验。各物品只使用自己的状态和已发布的观测。

### 独立运行

在仓库根目录执行。`REPLAYS` 是导出的实录目录，每局一个 `<比赛编号>.json` 文件。前端命令使用 Node.js 及本地资源。浏览器验收另需 Playwright 和 Chromium。

```sh
node scripts/build-player.cjs --check
node scripts/test-player-build.cjs
node scripts/test-player-styles.cjs
node scripts/bundle-battle-styles.cjs --check
node scripts/test-player-modules.cjs
node scripts/test-player-render.cjs
node scripts/test-player-compare.cjs
node scripts/test-player-pixels.cjs
CHROME_BIN=/usr/bin/chromium node scripts/test-player-terrain.cjs
node battle/heroes/sniper/paint.cjs
node battle/heroes/sniper/paint-replay.cjs "$REPLAYS/9165034472.json"
node scripts/run-battle-tests.cjs --module player-status --list
node scripts/run-battle-tests.cjs --module player-render --stage offline --out /tmp/player-render
node scripts/run-battle-tests.cjs --module player-data --stage offline --out /tmp/player-data
node scripts/run-battle-tests.cjs --module player-controls --stage real --replays "$REPLAYS" --out /tmp/player-controls
node scripts/run-battle-tests.cjs --module player-review --stage real --replays "$REPLAYS" --out /tmp/player-review
node scripts/run-battle-tests.cjs --owner sniper --stage offline --plan
node scripts/run-battle-tests.cjs --owner item_blink --stage offline --plan
CHROME_BIN=/usr/bin/chromium node scripts/test-mobile-layout.cjs "$REPLAYS/9165034472.json"
```

按来源运行时，`PLAYER_TEST_OWNERS` 由增量运行器注入。例如 `PLAYER_TEST_OWNERS=sniper node scripts/test-replay-controls.cjs` 运行公共控制检查与火枪自己的页面断言。普通旧命令仍运行该脚本登记的全部规则。对一份由其他来源选中的共享录像，若脚本对应的来源都属于间接依赖，会保留原有验收集合。

### 公共测试中保留的输入

核对公共驱动时，把 7.42 目录的英文键和中文名称与 25 个播放器测试脚本中的字符串、正则和模板文本比对，再逐处查它们用于构造还是判定。下表列出有具体名称的 13 份输入。脚本名省略 `scripts/test-` 和 `.cjs`。同一份页面需要一组可识别的输入，以便走到真实按钮、槽位、图标和报告。具体英雄、物品及事件的预期由 `player.cjs` 提供。

| 共用输入 | 继续放在夹具的原因 | 各自维护的验收例子 |
| --- | --- | --- |
| `art`、`skills` | 使用离线目录名称、图标与角色阵容，校验加载顺序、资源安全和清单完整性 | 兽王与奥术鞋独立核对实体、技能和物品的旧名映射 |
| `equipment`、`gear-row`、`inventory-slots` | 同一行混合空槽、单值、数组、背包、中立物品和未知字段，复现旧档的多种写法 | 格数和升级指示灯由 `events_inventory` 验证，物品自己检查名称、等级与图标 |
| `library-ui`、`review`、`report`、`breakdown` | 复用账号、比赛、事件、伤害行和阵容，验证筛选、收藏、进度、排序与弹窗结构 | 主宰的名称、闪烁匕首的词条、死亡页各伤害来源分别断言 |
| `replay-controls`、`replay-backpack`、`replay-cooldown`、`replay-tp` | 构造同帧多个事件、不同视角、槽位变化与时钟，以相同操作驱动正式播放页 | 火枪自行检查暗杀的图标与冷却可见性。压制之刃、血腥榴弹、诡计之雾和杂技玩具分别核对出现、消失、回拖和敌方视野 |

另有两处单词恰好与目录键相同。`test-mobile-layout.cjs` 通过 `battle-kez.css` 加载现有样式，`test-skill-board.cjs` 输出英文 `branches` 表示天赋树的分支。[本轮测试迁移](https://github.com/fenghanyue/dota2-match-reviewer/commit/d388f323) 调整了 11 个公共驱动，对同一版本播放器在调整前后逐次核对断言。以调用方法和实参文本的 SHA-256 配对，相同值出现多次也逐一计数。页面在相同视口逐次记录 `check` 的检查文本和顺序。保留全部已有检查，并为本次拆出的物品时钟、伤害归属及错误数值增加反例。

| 执行入口 | 脚本数 | 拆出前 | 拆出后 | 原检查缺失 |
| --- | ---: | ---: | ---: | ---: |
| 离线构造 | 10 | 709 | 727 | 0 |
| `9165034472` 实录 | 8 | 6,230 | 6,277 | 0 |
| `9165234123` 补充实录 | 1 | 10 | 10 | 0 |
| 收藏间隔改为 1 毫秒（追加） | 1 | 183 | 183 | 0 |
| 两份实录同时加载 | 2 | 54 | 54 | 0 |
| `9165034472` 移动版布局 | 1 | 3,674 | 3,674 | 0 |

实录命令还会跑各自的构造检查，表内按每组实际执行次数记录。`9165234123` 为三份战斗清单之外的补充样本，状态来源的实录入口为 `node scripts/test-stun-sources.cjs "$SUPPLEMENT/9165234123.json"`，输入文件的 SHA-256 为 `9a863a2df6c7634fb836d2d3bc0ef4a4f01b8fd339662a1ff389b7d3438d26ff`。新增的死亡页检查将英雄名和该行金额配对，在 `9165034472` 上逐一验证宙斯 1,375、虚空假面 913、狙击手 104，并把各自金额替换为零验证会被拒绝。

### 如何重算测试迁移前后的断言数量

[逐项数据](results/player-assertions.json.gz)记录了测试规则移到各来源目录前后，在相同输入上成功执行的断言。每个脚本和样本组合单独成组。[核验脚本](check-player-assertions.cjs)按以下方法计算。

1. Node.js 测试中的 `node:assert/strict` 保留原调用与错误。成功后记录方法名和参数摘要，参数文本用 `util.inspect` 生成，属性名排序，显示深度 16，数组与字符串显示所有内容。存档行包含方法名、参数文本的 SHA-256、原次数、当前次数。每行都要满足当前次数至少等于原次数。
2. 移动页面的 `check` 逐项执行。把提示文本按调用顺序组成一个 JSON 数组，比较总长度和整段摘要，两项都必须相同。
3. 两组测试使用同一台机器、当前播放器和相同的输入。另把两份实录同时传给 `test-status-stacks` 与 `test-status-visibility`，检查多局加载。表内每行按相应入口的实际调用次数计数，包含部分重复进入的构造检查。

另用独立的加载记录器比对 23 组记录。每组方法名、实参摘要和次数或页面检查顺序摘要都相同。丢失一组、重复一行、减少某项的调用次数、调换两次收藏的顺序摘要等 13 个构造反例都触发了校验失败。

**为何另测间隔 1 毫秒。** 一次重复执行时，测试迁移前后收藏列表的 183 项检查都成功，记录器却在第 115、119、120、121 次调用发现参数不同。立即保存两个片段时，系统时钟有时给出同一毫秒，有时前进 1 毫秒。列表按保存时间排序，后一条在两种情况下对应不同的按钮下标。保留了[这次执行的完整顺序摘要和四组参数摘要](results/player-clip-clock.json)。

在临时测试页面中，只为两次保存提供指定的时钟输入，保存后立即还原。第一组让两次保存发生在同一毫秒，计入离线构造。追加组将第二次保存设在下一毫秒。测试迁移前后在两种条件下各有 183 项，分别按原顺序和参数逐项相同。用旧测试的 1 毫秒组和新测试的同毫秒组交叉核对，可以逐项重现四处下标变化。原始页面逻辑和日常运行的测试继续使用真实时钟。

用 Node.js 24.19.0 和 Chromium 154.0.8037.57 录制。直接运行第一条命令重算归档。后续命令可重跑两组测试，脚本只在临时目录中为各自的规则和测试副本加记录器。`prior` 取自拆分前的 `91dea768`。播放器素材与生成文件由当前分支提供。

```sh
node docs/battle/issue-78/check-player-assertions.cjs

prior=$(mktemp -d)
git archive 91dea768 -- 'battle/*/*/player.cjs' scripts/player-cases.cjs \
  'scripts/battle-tests/modules/player-*.json' 'scripts/test-*.cjs' | tar -xf - -C "$prior"
CHROME_BIN=/usr/bin/chromium node docs/battle/issue-78/check-player-assertions.cjs \
  "$prior" "$REPLAYS/9165034472.json" "$SUPPLEMENT/9165234123.json" player-assertions.json.gz
```

### 一次只加载一个来源的页面测试

[独立加载演练](check-player-isolation.cjs)从四组播放器测试登记中取出所有带 `select: "player"` 的入口，逐一设置 `PLAYER_TEST_OWNERS`。每次新建一个 Node.js 进程，调用原脚本，退出时用单独的管道读取该进程实际加载的 `player.cjs` 路径。原脚本要成功退出，路径列表也必须严格等于只含目标文件的一项数组。切换来源不会沿用上一次加载的模块缓存。

| 阶段 | 来源数 | 单独执行次数 |
| --- | ---: | ---: |
| 离线构造 | 70 | 133 |
| `9165034472` 实录 | 45 | 92 |
| 移动页面 | 10 | 10 |
| 合计（来源去重） | 73 | 235 |

[逐次结果](results/player-isolation.jsonl)列出入口、来源、样本与唯一加载的规则文件。一个来源在多份脚本下分别运行。作为反例，在压制之刃的单独检查中通过 `NODE_OPTIONS` 预加载火枪的 `player.cjs`，即使原断言通过，探针仍能检测到多出的第二份规则。这里核对的是规则文件的加载范围，页面自己的生产代码仍按本局全部相关事件工作。

```sh
# 只读已提交的全部结果
node docs/battle/issue-78/check-player-isolation.cjs --read \
  docs/battle/issue-78/results/player-isolation.jsonl

# 单独跑压制之刃的离线规则
node docs/battle/issue-78/check-player-isolation.cjs --stage offline --owner item_quelling_blade

# 重新采样并验证完整集合。每个浏览器都在前一次退出后再启动
CHROME_BIN=/usr/bin/chromium node docs/battle/issue-78/check-player-isolation.cjs \
  --replays "$REPLAYS" > player-isolation.jsonl
node docs/battle/issue-78/check-player-isolation.cjs --read player-isolation.jsonl

# 反例。额外预载火枪，预期断言列出两份文件并以退出码 1 拒绝
NODE_OPTIONS=--require=./battle/heroes/sniper/player.cjs \
  node docs/battle/issue-78/check-player-isolation.cjs --stage offline --owner item_quelling_blade
```

## 两版页面对照方法

[`scripts/compare-player.cjs`](../../../scripts/compare-player.cjs) 按各自 `replay.html` 的实际依赖顺序加载基线和当前页面，给两个独立的 JavaScript 环境提供相同资源、尺寸、测字与画笔记录。使用同一份输入时，先分别展开帧、配对状态并建立场景索引。显式的 `--after` 也可比较不同的导出目录。输入 JSON 文件以比赛编号命名，两份输入各自记录 256 位安全散列算法（Secure Hash Algorithm，SHA-256）的文件摘要。

```sh
node scripts/compare-player.cjs --baseline "$BASELINE" --input "$REPLAYS" \
  --count 165 --profile --out player-frames.tsv
node scripts/compare-player.cjs --baseline "$BASELINE" --input "$CORRECTED" \
  --count 1 --profile --out player-corrected.tsv 9165190982
```

`BASELINE` 指向基线仓库根目录，`REPLAYS` 只放三份清单的 165 场紧凑导出，`CORRECTED` 放已更正的导出。也可追加一组比赛编号分批执行，并把 `--count` 设成该批的精确局数。每完成一局便写入一行。`MATCH` 表示全部对照一致，任一差异返回退出码 1。双方拒绝的记录标为 `BOTH_REJECTED`，只有该类异常时返回退出码 2，以便把异常和实际渲染通过的数量分开。

| 核对对象 | 取样和判定 |
| --- | --- |
| 播放数据 | 逐字段核对已发布状态、附近事件、复活、建筑和附加显示状态，保留数字精度、空值、属性与映射顺序 |
| 时间与镜头 | 默认偏好核对开头、中点、末尾。全选后在释放、动作、区域、弹道、位移、引导、连接、命中八张表上各按技能键取第一条，在开始后 15 和 235 毫秒、有效区间中点核对。加上首尾及返回起点。相同时间不同角色分开，保留原表顺序造成的逆向跳转 |
| 视角与缩放 | 每个位置使用全图、天辉、夜魇三种视角及 1、2、4、8 倍镜头。每局绘制帧数严格等于 `12 × (positions + 3)` |
| 筛选 | 默认和全选各做三视角 × 四页签，每局 24 个完整对话框与快捷层 |
| 实际内容 | 逐帧比较画笔调用、渐变和颜色、标签、位置、头像、底图变换、画布物理尺寸、比分、时间轴、收藏、角色详情或概览，以及所有十个角色的状态栏。比较顺序与参数原值，包括 `-0`、字符串空格 |
| 调度 | 开启新版计时，核对每帧各主要模块恰好调用一次、菜单次数、状态栏最低调用次数。英雄的 `status`、`hud`、`view` 需同时出现在本局来源集合与独立读取原始数据的依赖表 |
| 反例 | `test-player-compare` 故意更改顺序、数值末位、标签、时间、隐藏状态、计时次数或来源证据，要求逐一拒绝 |

这些是确定性画笔与页面输出对照。真实浏览器的字体、瓦片和设备布局另由正式页面测试覆盖。`test-player-render` 使用 62 份已归档场景切片，针对每个视角跳至末尾、前移和再次定位，核对 186 组结果，并在挂载后注入阵容外技能检查动态启用。

### 回归中找出的巨力重击缺图

在五场指定录像之后的首批对照中，裂魂人的两场录像都少了同一组 33 条画笔命令。[首次失败和复测记录](results/player-movement.json)保留对照提交、完整输入摘要、首个差异位置和四档缩放的原始统计。

| 比赛 | 时刻（秒） | 镜头槽位（从 0 起） | 视角与设置 | 首个不同缩放 | 原版指令 | 修复前指令 | 修复后指令 |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| `9165249190` | 293.868 | 1 | 全图、全选 | 2× | 672 | 639 | 672 |
| `9165424925` | 156.715 | 3 | 全图、全选 | 4× | 241 | 208 | 241 |

**原因和修复。** 两版场景都保留了 `spirit_breaker_greater_bash` 的击退。初次迁移只按录像的位移表分配绘图入口，漏掉了本英雄根据状态重建的击退，以及从技能准备记录得到的幽冥一击位移。[裂魂人自己的绘图模块](../../../battle/heroes/spirit_breaker/view.js)现按原有画法投影两个端点，间距达到 4 像素时画起点圆、虚线箭头和落点圆。第一局还有同时发生的回城。关闭本技能后原来两支箭头仅剩一支。用故障版本执行新测试，第一局因只画一支而失败，第二局因缺少唯一一支箭头而失败。

[构造检查](../../../battle/heroes/spirit_breaker/paint.cjs)绕过初始阵容，从实际技能键启动本模块，覆盖刚低于和恰好等于 4 像素的线段、两个技能与重复绘制。[两份实录](../../../battle/heroes/spirit_breaker/paint-replay.cjs)分别核对三视角、四档缩放、毫秒边界、关闭再打开、反向跳转和原地重画。少画或多画一支、在隐藏视角画出箭头、偏移起点 0.001 像素都须失败。[场景到画布的订阅核验](../../../scripts/audit-battle-paint.cjs)另行检查各种记录的接收者，包含 49 个位移来源。

```sh
node battle/heroes/spirit_breaker/paint.cjs
node battle/heroes/spirit_breaker/paint-replay.cjs "$REPLAYS/9165249190.json"
node battle/heroes/spirit_breaker/paint-replay.cjs "$REPLAYS/9165424925.json"
node scripts/audit-battle-paint.cjs
```

### 施法者隐藏时的匿名角标

原始导出 `9168709901` 在夜魇视角的 `901.948` 秒能看到米拉娜受控，施法者已在视野外。旧版在读取空技能图标时抛错。重构后的首版继承了这个问题。[实录与脚本](observations/anonymous-stun/README.md)逐项保存错误、视角、计时、角色角标和画面摘要。[构造反例](regression.md#施法者被遮蔽时的控制角标)覆盖炼金术士、龙骑士和恐怖利刃各自的隐藏条件。

| `901.948` 秒 | 默认 | 全选后的额外角标 |
| --- | --- | --- |
| 全图 | 原技能图标，不稳定化合物 · 眩晕 · 剩余 0.4 秒 | 隐身 `•+1` |
| 天辉 | 目标不可见，角标为空 | 仍为空 |
| 夜魇 | 仅 `✦0.4`，读屏提示为眩晕 · 剩余 0.4 秒 | 隐身 `•+1` |

同一录像、同一默认与全选配置，按 1、2、4、8 倍、三视角各做 12 次跳转。旧版和专项版修正前的 288 次正式页取样都在相同的 72 次夜魇显示中抛错。修正后 288 次均正常，原能显示的 216 次角标和时钟逐项保持一致。起点 `899.867` 秒显示 2.5 秒，`902.366` 秒显示 0.1 秒，`902.367` 秒移除。隐藏来源分支去掉专属图片、类名和技能文案，保留控制类别和剩余时间。

### 同时出现的计时标签

录像 `9168772455` 在 1,101.387 秒同时有两条计时。按原始连接行从 0 开始的下标，9 号位风暴之眼（`links[645]`）先于 1 号位化学狂暴（`links[662]`）。两个事件的处理优先级相同。第一次迁移把它们改成按英雄注册先后插入 `skillTimers`，地图按插入顺序绘制。默认筛选、全图、1 倍时，两个标签的文字与坐标分别保持为“风暴之眼 1.4秒”在 (169, 315)、“化学狂暴 10.8秒”在 (246, 405)，但页面节点顺序对调。标注还会预留布局空间，按旧数据顺序处理可以延续原有的碰撞避让结果。

[索引复核](observations/razor/README.md)说明如何保留相同优先级内的行序。复核时用[原始链接行](observations/razor/windows.jsonl)和[独立查询结果](observations/razor/replay.json)校对技能键、记录顺序、标签与剩余毫秒。[页面复核](observations/razor/page.cjs)把镜头对准 1 号位，依次跳到第 1,101,387、1,101,386、1,101,388、1,101,420、1,101,354、1,101,387 毫秒。默认和全选两种筛选各做三视角及四档缩放。每帧先逐字段查画笔及页面输出，再核对整个画面的摘要。[原始记录](observations/razor/labels.json.gz)保留修复前后各 144 帧的摘要、标签文字与坐标、36 组计时顺序和首个不一致字段。

| 对照 | 全图 1 倍 | 天辉 1 倍 | 夜魇 1 倍 | 其他倍率 | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 首次迁移版差异帧 | 12 | 12 | 0 | 0 | 24 / 144 |
| 恢复行序后差异帧 | 0 | 0 | 0 | 0 | 0 / 144 |

夜魇只能读取风暴之眼的计时。其余两种视角同时收到两条计时。修复后 36 组计时的键、顺序与剩余毫秒均等于基线，两次基线取样的整帧摘要也逐帧相同。

```sh
probe=docs/battle/issue-78/observations/razor/page.cjs
node "$probe"
node "$probe" --baseline "$BASELINE" --input "$REPLAYS" --after "$CURRENT_EXPORTS"
```

如需重现历史差异，可另建临时目录，使用当时的生成物。最后一条命令核对历史差异仍严格发生在相同字段、相同帧。

```sh
old_order=$(mktemp -d)
git archive 5c169c82 -- web battle scripts .gitignore | tar -xf - -C "$old_order"
node "$old_order/scripts/build-player.cjs"
node "$probe" --baseline "$BASELINE" --input "$REPLAYS" --historical "$old_order"
```

### 独立删除与实录回拖

按[索引删除演练](index.md)建立隔离副本，移出马格纳斯和痛苦女王两个目录后构建。这次绘图复核使用 `042ee57d` 的隔离副本，同步至 `0fbaf136` 的绘图实现，依次验证索引、状态、画布与菜单。完整版本和移除后的版本都加载 `9165249190`。[页面结果](player-omitted.tsv)中的 4,008 帧、24 次菜单、40,080 个状态栏、2,473,526 条画笔命令、12,639 个标签和 18,065 枚头像按原顺序精确匹配。按同一演练建立 `sample` 后，可以继续执行下列命令。

```sh
node "$sample/scripts/compare-player.cjs" --baseline "$complete" --input "$EXPORTS" \
  --profile --count 1 --out "$sample/player-omitted.tsv" 9165249190
```

另用 `9165034472` 专门核对火枪榴霰弹。每种视角和缩放都按 514.8、516、519.5、519.5、520.067、525.533、519.5、514.8、516 秒顺序定位。全图与夜魇视角第 516 秒同时出现两层，第 519.5 秒三层。天辉视角的对应数据与标签均为空。两版逐次对照共 108 帧、112,244 条画笔指令，全选时带“预警”或“弹雨”字样的 144 项包括 120 个放大后的榴霰弹时钟和 24 个阳炎冲击预警。另用[火枪专属实录断言](../../../battle/heroes/sniper/paint-replay.cjs)单独开启榴霰弹，逐一核对 1 倍的 40 个紧凑时钟和 2、4、8 倍的 120 个展开时钟，以及每次的施放编号、剩余毫秒、预警与位置。连续重画与反向定位的弹雨、标注完全对应。头像按钮跨可见性变化按旧逻辑保留原有节点，重新出现的节点会追加到末尾。两版每次的页面节点顺序一致，倒退后的按钮内容和坐标也与先前相同时刻相同。

### 同时移出五位英雄和两件物品

另按[解析器的七来源演练](parser.md)重建一次页面。使用 `1bf4bf50` 的隔离目录，同步到 `0fbaf136` 的绘图实现。七份源码和清单整体移出，剩余 831 份机制清单、9 个事件来源，计时目录为 840 项。`battle.css` 只减少沉默术士自己的一段样式（491 字节）。10 个共用或生成的样式表中，其余 9 个摘要都与完整版相同。

这时应看到玩家能选择的项目变少。原始的整页比较在默认设置、全地图、物品菜单的第一个差异位（下标 141,462）停下。完整版在此处显示深渊之刃，移出后已经排到下一件物品。[七来源对照](check-player-omission.cjs)先从被移出的清单和元数据独立列出预期变化，再打开两份本地播放页，每次保留原始页面、去除指定选项后的参考页面和实际页面三者的摘要。只有下列静态选项从参考页的预期内容中移除。

| 页签 | 每份菜单减少的项目 | 核对次数 |
| --- | --- | ---: |
| 全局、技能 | 0 | 各 6 |
| 物品 | 深渊之刃、血精石，共 2 个 | 6 |
| 状态 | 军团指挥官 6 个、帕吉 6 个、沉默术士 4 个，共 16 个 | 6 |

[结果明细](results/player-seven.json)中的完整来源与移除名单按[同一实录](results/removed-with-invoker.json)核对。另与[独立的索引演练](results/index-omitted-seven.json)交叉核对菜单和加载脚本。删掉的条目在每份参考菜单中都必须恰好出现一次。其余按钮、文本、顺序、推荐开关、快捷栏和 4,008 帧的全部输出都逐项一致。对照脚本构造了误删其它选项、忽略重复、保留应删项、改变开关、改变快捷栏五个反例，均可识别。

```sh
sample=$(mktemp -d)
cp -R web battle scripts "$sample/"
for hero in pudge silencer legion_commander magnataur queenofpain
do
  mv "$sample/battle/heroes/$hero" "$sample/$hero"
done
for item in item_abyssal_blade item_bloodstone
do
  mv "$sample/battle/items/$item" "$sample/$item"
done
(cd "$sample" && node scripts/build-player.cjs && node scripts/build-player.cjs --check)
# 先复现完整菜单差异，命令预期退出码为 1
code=0
node "$sample/scripts/compare-player.cjs" --baseline "$PWD" --input "$REPLAYS" \
  --count 1 --profile --out player-menu.tsv 9165249190 || code=$?
test "$code" -eq 1
grep -F 'default/all/item/menu.0 offset 141462' player-menu.tsv

# 再核对准确移除的选项和所有保留内容
node docs/battle/issue-78/check-player-omission.cjs "$sample" "$REPLAYS" > player-seven.json
```

### Chromium 正式页面逐像素核对

[对照脚本](../../../scripts/compare-player-pixels.cjs)分别启动本地基线页和专项页，按各自脚本和样式表加载。需要本机 Chromium、Playwright 与 `pngjs`。两份完整输入放到 `REPLAYS` 和 `AFTER`，命令只写每对截图的摘要与统计。

```sh
CHROME_BIN=/usr/bin/chromium node scripts/compare-player-pixels.cjs \
  "$BASELINE" "$REPLAYS" player-pixels.jsonl --after "$AFTER"
node scripts/compare-player-pixels.cjs --read player-pixels.jsonl
node scripts/test-player-pixels.cjs
```

追加 `--match 9165034472` 可单独核对一局。分批执行时每局使用新输出文件，最后给 `--read` 传入所有文件，覆盖五局全部 120 组才会通过。若要在本机查看异常帧，可使用 `--evidence "$TEMP_DIR"` 留下错误的屏幕、战斗画布、地图瓦片和元素矩形。选择测试目录时注意截图可能包含录像里的玩家信息。公开的[逐组数据](results/player-pixels.jsonl)只保存计数、坐标与摘要。

脚本解码便携式网络图形（PNG）文件，逐点核对红、绿、蓝和透明度四个通道，包括透明战斗画布。任一通道差 1 即失败。`test-player-pixels` 还会改变矩形的小数末位、可见文字、节点顺序、图层和样本集合，验证失败路径。

同一版本 Chromium 154.0.8037.57，视口 393×852，设备像素比为 2，每张截图 786×1,704 像素。取 [五处正式性能场景](../../../scripts/benchmark-battle-suite.sh)指定的时刻和坐标，每局按全图、天辉、夜魇的顺序切换。默认设置和技能、物品全选各取 1、2、4、8 倍。全选同时开启普通攻击弹道。等字体、图片与当前地图瓦片就绪后读取页面。

| 录像 | 秒 | 镜头中心（世界坐标） | 截图对数 | 屏幕像素差 | 战斗画布像素差 | 地图瓦片像素差 | 排版节点差 |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| `9165034472` | 1843.7 | (14282, 18125) | 24 | 0 | 0 | 0 | 0 |
| `9165559999` | 2361.867 | (10048, 19213) | 24 | 0 | 0 | 0 | 0 |
| `9167618065` | 2174.867 | (18830, 22110) | 24 | 0 | 0 | 0 | 0 |
| `9169723650` | 2360.334 | (21664, 20816) | 24 | 0 | 0 | 0 | 0 |
| `9169499873` | 2979.5 | (10390, 12608) | 24 | 0 | 0 | 0 | 0 |

下表按设置合并每局的三个视角。各层像素单独比较。未放大时底图直接显示在整屏里，瓦片层为空。排版核对可见元素的顺序、标识、可访问名称、文本、图标路径和精确矩形。每项用新旧两版相同位置的输出逐一对应，每个有差异的像素只算一次。

| 设置 | 缩放 | 对数 | 屏幕像素 | 战斗画布像素 | 瓦片像素 | 排版节点 | 标签 | 头像 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 默认 | 1 | 15 | 20,090,160 | 7,197,120 | 0 | 10,287 | 22 | 98 |
| 默认 | 2 | 15 | 20,090,160 | 7,197,120 | 7,197,120 | 10,100 | 38 | 83 |
| 默认 | 4 | 15 | 20,090,160 | 7,197,120 | 7,197,120 | 9,916 | 39 | 68 |
| 默认 | 8 | 15 | 20,090,160 | 7,197,120 | 7,197,120 | 9,816 | 34 | 55 |
| 全选 | 1 | 15 | 20,090,160 | 7,197,120 | 0 | 10,469 | 43 | 98 |
| 全选 | 2 | 15 | 20,090,160 | 7,197,120 | 7,197,120 | 10,258 | 58 | 83 |
| 全选 | 4 | 15 | 20,090,160 | 7,197,120 | 7,197,120 | 10,105 | 74 | 68 |
| 全选 | 8 | 15 | 20,090,160 | 7,197,120 | 7,197,120 | 9,954 | 58 | 55 |
| 合计 | 全部 | 120 | 160,721,280 | 57,576,960 | 43,182,720 | 80,905 | 366 | 608 |

#### 同一团战的三组原图

比赛 `9167618065`，时间 2,174,867 毫秒，镜头中心为游戏坐标 `(18830, 22110)`。两版都以 393 × 852 的手机视口、2 倍设备像素比加载正式回放页。下面是原始 786 × 1,704 像素截图，点开可查看原尺寸。全图可看到黑皇杖和寒冰之墙的标注，天辉视角的下方可看到岗哨守卫，夜魇视角中放大的冰墙横穿团战区域。

| 显示条件 | 原版 | 专项版 |
| --- | --- | --- |
| 默认，2 倍，全图 | [<img src="results/player-images/9167618065-2174867-default-2-all-before.png" width="250" alt="原版，默认，2 倍，全图">](results/player-images/9167618065-2174867-default-2-all-before.png) | [<img src="results/player-images/9167618065-2174867-default-2-all-after.png" width="250" alt="专项版，默认，2 倍，全图">](results/player-images/9167618065-2174867-default-2-all-after.png) |
| 全选，4 倍，天辉 | [<img src="results/player-images/9167618065-2174867-all-4-rad-before.png" width="250" alt="原版，全选，4 倍，天辉">](results/player-images/9167618065-2174867-all-4-rad-before.png) | [<img src="results/player-images/9167618065-2174867-all-4-rad-after.png" width="250" alt="专项版，全选，4 倍，天辉">](results/player-images/9167618065-2174867-all-4-rad-after.png) |
| 全选，8 倍，夜魇 | [<img src="results/player-images/9167618065-2174867-all-8-dire-before.png" width="250" alt="原版，全选，8 倍，夜魇">](results/player-images/9167618065-2174867-all-8-dire-before.png) | [<img src="results/player-images/9167618065-2174867-all-8-dire-after.png" width="250" alt="专项版，全选，8 倍，夜魇">](results/player-images/9167618065-2174867-all-8-dire-after.png) |

为留存原图，用[截图命令](capture-player-images.cjs)重跑了这一局的全部 24 组。每组的输入、浏览器、镜头、屏幕、战斗画布、底图、排版与首次通过的记录逐项吻合。归档命令调用原对照脚本的 `capture` 和 `compare`，直接保存 Chromium 返回的 PNG 文件。三对原版和专项版的文件内容也分别相同，脚本在逐字节确认后为同一内容建立硬链接。下表中的 SHA-256 按解码后的红、绿、蓝和透明度字节计算，左右两图的摘要相同。[图片清单](results/player-images/pairs.json)另含各自的原始文件摘要。

| 显示条件 | 每对画面的共同像素摘要 |
| --- | --- |
| 默认，2 倍，全图 | `cd172c0fb45e3fa3857f23956ab6947e2ba01df7a86ee642186d1db5ba6087c6` |
| 全选，4 倍，天辉 | `e04cde912b2b2e840d997074f240c261f5a48b6db54ba5b618207609787af48b` |
| 全选，8 倍，夜魇 | `57130bf150c328703ef6d4819bee20288a1b4789f8496401f73ba4970d3be085` |

```sh
# 只需 pngjs 即可解码归档中的六张图，逐张核对原记录
node docs/battle/issue-78/capture-player-images.cjs --check

# 使用相同的浏览器版本、字体及资源重新录制
CHROME_BIN=/usr/bin/chromium node docs/battle/issue-78/capture-player-images.cjs \
  "$BASELINE" "$REPLAYS" "$AFTER" player-images
node docs/battle/issue-78/capture-player-images.cjs --check player-images
```

#### 为什么要检查每块瓦片的分辨率

首轮查看 `9165034472` 的第七个镜头时，默认设置、4 倍、全图的整屏、战斗画布与排版一致。单独比较底图图层，在右下角发现 596 个像素不同。[保留的原始观察和复现结果](results/player-tile-readiness.json)包含最初差异。

在原版和新版都暂时延后 `4-4.webp`，可以得到与这份异常图层相同的摘要。九块瓦片已有八块达到要求的 384 像素，剩下一块显示 256 像素的占位图。虽然底图已经完全不透明，仍有一块处在加载过程。释放该请求后，两版都恢复到九块全部就绪，图层与冷启动加载的同一镜头逐像素一致。两版 `map-tiles.js` 和这一块地图资源也有相同的文件摘要。

[独立页面反例](../../../scripts/test-player-terrain.cjs)会拒绝这个提前取样的时刻。对照脚本现在等待每一块瓦片达到镜头请求的分辨率，再读取四种输出。页面本身的瓦片加载和所有差异判定都保持原样。上表为最终绘图版本从头执行的 120 组核对。

```sh
CHROME_BIN=/usr/bin/chromium node scripts/test-player-terrain.cjs "$BASELINE"
CHROME_BIN=/usr/bin/chromium node scripts/test-player-terrain.cjs
```

### Android 离线资源

对本地签名的安卓安装包（Android Package，APK），逐一读取 `assets/` 下的文件，并与同版本构建产物逐字节比较。这里对照基线第三轮和专项版第一轮的完整安装包。各页面共用资源，表格按文件路径去重。`python3 scripts/verify-assets.py --apk "$APK"` 另行核对离线素材、清单和允许的包内容。

| 版本 | 文件总数 | 脚本 | 样式 | 页面 | 其他资源 | 回放页脚本 / 样式 | 文件内容有差异 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `13d3fb0` | 1,823 | 21 | 10 | 3 | 1,789 | 15 / 5 | 0 |
| 专项版 | 1,820 | 18 | 10 | 3 | 1,789 | 12 / 5 | 0 |

这两份安装包分别为 38,892,314 字节和 49,852,991 字节，对应 SHA-256 为 `3ddba030e5f00735724add378a26459a1379f65aa39d3df52869d1a2e8da3e6c` 和 `ef0585d4442f1e179ecfaaee7e22c5813539f56fe761cae2bf5942732be03bfd`。以上校验针对离线文件和页面入口。安装、导入和性能结果在[验收总表](README.md)中汇总。

重新载入两版脚本及历史兼容版本 `4c16377b`，检查 `seek` 计时钩子的安装与还原、导入 URL 和各自设备测试所需的操作。新版 39 条设备规则由 31 个来源提供，`device-checks.json` 和四份附件仅进入仪器测试包。性能对照的旧、新驱动分别使用各自版本的状态入口，采用相同的导入与播放计时范围。

### 基线的已知差异

- `9165190982` 的 7 条光束提示引用晚 33 毫秒的释放。基线播放器与新版对原始输入都在 `phoenixCues` 第 86 条触发原有校验。保留该拒绝记录，更正异常引用后再把同一份更正输入同时交给两版。该项单列，速度比较和旧数据校验仍各自使用约定输入。
- 旧战报与装备测试直接读取磁盘中的紧凑行，会把缺省行当成空槽。基线与新版在这种输入下均能复现。正式页面先执行 `Replay.expandFrames`，测试按相同顺序读取，原事件数量、槽位和装备时间断言保留。
- 报告的 `viewOwners` 只统计实际出现 `view`、`status` 或 `hud` 计时项的来源。静态菜单、已激活的索引、某一段时间内实际运行的绘图回调分别计数。缺少时刻或来源的旧记录仍按原有信息边界展示。

### 匿名计时与无效样式检查

- `events_map/view.js`、`events_legacy/view.js` 的匿名计时样式还带有 `m.hot` 的“过热”字样。发条技师在 `rattletrap/index.js` 要求目标和施法者相同，隐藏本人时提前退出。有权显示的过热走自己的 `view.js`，当前输入路径不会生成匿名过热标记。
- `0fbaf136` 折叠了六份控制样式中的恒假分支。祸乱之源、帕吉、暗影萨满、Eul 的神圣法杖、风之杖及旧档兼容入口各自保留原有的图标和标签。露娜的命中标记直接投影记录坐标。

## 可选的性能分析

**默认关闭。** 需要从第一帧开始统计时，在当前录像页地址加 `profile=1` 查询参数。已有查询参数时用 `&profile=1`。也可在开发者工具启动一段较短的统计。下例在本页重新开始，播放或拖动后再停表。

```js
ReplayProfile.start()
```

```js
const result = ReplayProfile.stop()
console.table(result.modules)
console.log(result.active, result.inactive)
```

`start()` 清空本次计数。`snapshot()` 返回当前快照，`stop()` 固定结果并关闭。关掉后热点路径直接调用原操作，跳过计时器、采样对象和参数包装。`scripts/test-replay-profile.cjs` 通过可计数的模拟时钟验证关闭时的读钟次数为零、异常时退栈、重启和父子计时。

| 字段 | 说明 |
| --- | --- |
| `name` | 公共职责用 `player.*`、`view.*` 或 `index.*`。来源用 `hero.<id>.*`、`item.<id>.*`、`unit.<id>.*` 或 `event.<id>.*`，细分状态、索引、逐帧场景、绘图、战报和装备栏等操作 |
| `calls` | 进入该模块的次数。工厂和初始化也会计数 |
| `events` | 模块接收的工作单位。批操作登记实际行数，一次绘图按提交的记录或命中图层的行数记录，普通单次操作为 1，纯构造可为 0。同一条事件可以进入不同职责 |
| `totalMs` | 含被调用模块的累计时间，单位毫秒。适合观察从一个入口到返回的成本 |
| `selfMs` | 本模块的累计时间减去直接子调用的累计时间。按英雄、物品或职责汇总使用这一列，避免父子重复相加 |
| `share` | `selfMs / profiledMs`。`profiledMs` 是所有模块自身时间之和，`elapsedMs` 是本次启停间的实际经过的时间，后者也包含布局、等待等其他时间 |
| `active`、`inactive` | 该采样区间内被激活或实际计时的来源，以及当前页面登记的其余来源。只截取播放片段时，某些仅参与建索引的模块会留在 `inactive`，完整启动样本和片段应分开阅读 |

`player.decodeFrames` 记录紧凑帧展开，`player.prepare` 覆盖槽位、视野、复活、建筑、状态和附近事件。`player.play` 记录每个动画回调，`player.seek` 覆盖有效跳转，`view.page` 含地图和当前面板，`view.map` 下分场景查询、镜头、建筑、头像排布、页面节点更新、画布与标签。`view.statusBar` 只在访问英雄状态时计数。来源在 `view`、`status`、`hud` 等阶段按实际来源标识分列。

`d5c233f4` 登记了 847 个来源，其中 380 个有独立的索引、状态与绘图。录像 `9168562300` 暴露了只在交接给其他玩家时才出现的信使长键。单独登记后，`f5c1699d` 的完整回放页共有 848 个来源。128 个英雄、566 个物品、145 个其他来源共有 839 份清单，另有 9 个系统事件来源。其中 381 个已有地图表现的来源注册了索引、状态与绘图，魔晶另有单独的装备栏模块，9 个事件来源各自承担对应职责。一共 391 个来源具有可执行的前端模块，余下 457 个名称、配方、元数据或预留键也会列在目录里。按某一局、某一时段阅读 `active` 和 `inactive`，区分登记数量与实际执行数量。战报和录像库只登记各自用到的 12 个装备栏及事件来源。

`test-profile-player` 检查每一阶段、每一轮、开启和关闭两组的来源全集相等，并要求所有计时的专项出现于本阶段激活集合。在并发预跑中，这项检查复现了两个只订阅索引的地图事件未触发时漏列的情况。索引在注册阶段提供完整来源集合后，再用新版本采样。

### 复测分析开关的成本

```sh
CHROME_BIN=/usr/bin/chromium node scripts/profile-player.cjs \
  "$REPLAYS/9165034472.json" /tmp/player-profile.jsonl.gz 1843.7 14282 18125 4 3
node scripts/profile-player.cjs --read /tmp/player-profile.jsonl.gz
node scripts/test-profile-player.cjs
```

每轮开、关各使用一个新浏览器文档，顺序为关开、开关、关开。视口 393×852、设备像素比 2，镜头对准世界坐标 (14282, 18125)，4 倍、全图、全选技能和物品及普通攻击。先做 80 次全场往返跳转热身，再从第 1843.7 秒起每秒 30 个固定时点，共 180 帧。每帧 `seek` 后强制布局，保留每次耗时。逐轮按正式基准的口径取帧耗时的第 50 和第 95 百分位数（P50、P95，按升序数组从零计数取下标 90 和 171），再按三轮取中位数。变化率采用 `(开启 / 关闭 − 1) × 100%`。

原始记录分 `startup`、`controls`、`trace` 三个采样区间，分别对应加载、选择与菜单操作、固定时段绘制。`--read` 逐轮核对顺序、清单以及记录内的源码与输入摘要、帧数和各项计数，并按来源汇总每段的自身时间。固定步长用于比较相同工作量。实际播放更新频率和丢帧影响另见正式页面基准。

### 并行回归期间的三轮分析

[逐轮原始数据](results/player-profile-shared.jsonl.gz)为压缩的逐行 JSON，包含全部 1,080 个定长样本，以及启动、控制、绘制三个区间分别启用与未启用的来源、调用次数和耗时。可用上面的 `--read` 命令复查。这里的运行环境共享 4 个逻辑核的配额，脚本在 2 号和 4 号逻辑核上运行。同时在执行解析与回归，开始采样时的一分钟系统负载为 17.46。表格保留每轮实测波动。首次就绪时间取导航开始至阵容可用、再完成两次动画回调。它包含本地读取与调度时间。阶段明细只对已计时模块汇总。

使用 Chromium 154.0.8037.57，比赛 `9165034472` 的原始数据摘要为 `774ff3b67333245b1d56b4eee0db0be546b1d0d7c16463bc7b0465a60469d2f9`。

| 轮次 | 开关 | 首次就绪（毫秒） | 180 帧总计（毫秒） | 单帧中位数（毫秒） | 单帧 P95（毫秒） |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | 关 | 10,481.7 | 9,820.8 | 46.1 | 147.4 |
| 1 | 开 | 10,628.3 | 14,133.2 | 68.7 | 191.7 |
| 2 | 开 | 9,701.8 | 15,079.2 | 75.9 | 205.2 |
| 2 | 关 | 8,101.6 | 11,888.6 | 40.7 | 157.2 |
| 3 | 关 | 12,452.0 | 15,331.5 | 71.7 | 230.6 |
| 3 | 开 | 11,954.7 | 18,905.6 | 81.7 | 292.4 |
| 中位数 | 关 | 10,481.7 | 11,888.6 | 46.1 | 157.2 |
| 中位数 | 开 | 10,628.3 | 15,079.2 | 75.9 | 205.2 |
| 变化 | 开相对关 | +1.4% | +26.8% | +64.6% | +30.5% |

以开启组 180 帧总耗时居中的第 2 轮为例。索引激活 115 个来源。

| 阶段 | 计时总和（毫秒） | 英雄自身 | 物品自身 | 单位自身 | 事件自身 | 基础模块自身 | 激活 | 未激活 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 启动 | 4,756.4 | 594.9 | 340.0 | 274.2 | 318.9 | 3,228.4 | 119 | 728 |
| 选择与菜单 | 1,748.3 | 10.9 | 4.0 | 0.2 | 39.5 | 1,693.7 | 16 | 831 |
| 固定 180 帧 | 12,214.2 | 915.6 | 405.5 | 39.2 | 195.7 | 10,658.2 | 28 | 819 |

下面的明细取自同一轮。`player.seek` 等父调用包含其下的各项，用自身列做汇总。

| 阶段与模块 | 次数 | 处理量 | 含子调用（毫秒） | 自身（毫秒） | 自身占比 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `startup / player.decodeFrames` | 1 | 8,903 | 130.2 | 130.2 | 2.74% |
| `startup / player.prepare` | 1 | 1 | 2,279.8 | 0.7 | 0.01% |
| `startup / player.statuses` | 1 | 24,909 | 1,489.1 | 776.3 | 16.32% |
| `startup / player.visibility` | 1 | 178,060 | 247.1 | 247.1 | 5.20% |
| `startup / index.create` | 1 | 1 | 997.0 | 5.7 | 0.12% |
| `startup / index.dispatch` | 1 | 1 | 712.2 | 123.3 | 2.59% |
| `controls / view.layers` | 4 | 4 | 1,503.0 | 1,287.3 | 73.63% |
| `controls / view.selectHero` | 2 | 2 | 176.3 | 0.7 | 0.04% |
| `trace / player.seek` | 180 | 180 | 12,214.2 | 91.6 | 0.75% |
| `trace / view.page` | 180 | 180 | 12,122.6 | 94.1 | 0.77% |
| `trace / view.map` | 180 | 180 | 11,056.0 | 4,491.1 | 36.77% |
| `trace / view.camera` | 180 | 180 | 34.8 | 34.8 | 0.28% |
| `trace / index.scene` | 180 | 180 | 1,365.0 | 365.8 | 2.99% |
| `trace / view.portraits` | 180 | 1,800 | 331.3 | 309.4 | 2.53% |
| `trace / view.canvas` | 180 | 180 | 4,278.4 | 221.2 | 1.81% |
| `trace / view.labels` | 180 | 180 | 3,272.4 | 3,272.4 | 26.79% |
| `trace / view.roster` | 180 | 180 | 695.4 | 692.4 | 5.67% |
| `trace / hero.faceless_void.view` | 469 | 469 | 179.8 | 179.8 | 1.47% |
| `trace / item.item_arcane_boots.scene` | 959 | 959 | 131.9 | 131.9 | 1.08% |

在这台同时运行多项任务的机器上，开启统计后，180 帧总耗时的三轮中位数增加 3,190.6 毫秒（+26.8%），单帧 P95 增加 48.0 毫秒（+30.5%）。页面就绪增加 1.4%，单帧中位数增加 64.6%。三个配对中，开启统计的 180 帧总耗时均较高。关闭统计时三轮总耗时从 9,820.8 到 15,331.5 毫秒，跨度达 5,510.7 毫秒。评估日常使用的计时开销时，优先参考单独运行的开关对照。
