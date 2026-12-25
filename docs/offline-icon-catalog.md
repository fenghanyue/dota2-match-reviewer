# 7.42 离线图标目录

目录来自 Valve 官方 Dota 2 网站的三份简体中文数据列表：[英雄](https://www.dota2.com/datafeed/herolist?language=schinese)、[物品](https://www.dota2.com/datafeed/itemlist?language=schinese)、[技能](https://www.dota2.com/datafeed/abilitylist?language=schinese)。这些接口返回当前公开数据，不接受历史补丁参数；仓库把验证时的 7.42 名称、编号、已确认别名和原始元数据摘要固定在 `scripts/catalog-7.42.json`，不会在打包时读取接口的最新版本。Steam CDN 文件同样用 SHA-256 锁定，资源变了需要明确更新锁并重新验收。只有能从 Valve CDN 取得并验证的图标才写入锁表，天赋、内部技能、缺少原图的实际槽位使用本地的名称回退。部分配方使用 Valve 通用图纸图标。英雄 `npc_dota_hero_bex`（150）官方简体名为「贝格至友」，英文名为 Bex & Bogg。

## 道具覆盖

用与原目录 SHA-256 一致的 Valve 物品列表逐项核对：566 个编号，556 项收录。原目录已有 529 个有名称的条目，这次给另外 27 个可关联成品的无名合成条目补了中文名称和官方通用图纸。10 个无名内部或未启用条目单独列出；另外 4 个非当前中立掉落池的命名条目保留中文，本次核对的官方图标地址没有图片。四档 48 件可选中立装备和接口登记的 27 种附魔全部有离线图标。明细在 `scripts/items-coverage-7.42.json`；打包时逐项检查，录像里的装备和附魔分别从各自槽位读取。

## 构建与校验

- 正式构建从 `scripts/vendor/dota7.42-verified-icons-seed.zip` 恢复已经验收的 WebP，先校验资源快照整体 SHA-256，再用锁表校验每个图标的字节。构建不依赖不同地区的 Valve CDN 节点返回完全相同的 PNG；原始录像另由既有样本流程处理，不在图标包内。
- 更新资源时，以明确的版本目录和图标锁重新生成图标；安装 `Pillow==11.3.0`（WebP 1.5.0），运行 `python3 scripts/fetch-assets.py` 从已锁定的官方来源生成。也可传 `--seed-apk 路径` 从匹配的已签名 APK 或构建资源 ZIP 恢复逐项校验过的图标。手机无需联网加载图片。
- 用 `python3 scripts/verify-assets.py --apk 路径 --replay 路径` 检查最终 APK。它逐项核对图片摘要和包内目录，同时列出指定录像中无原图、使用名称回退的键。录像输入仅用于本地验证。
- 保持各版本的目录、图标锁和地图一起更新。不要把新版数据直接覆盖旧版目录；Valve CDN 路径未按补丁隔离。同一 PNG 若被多个条目使用，仅打包一份。

Dota 2、地图和游戏图标归 Valve Corporation 或各自权利人所有，这些素材不随本项目代码开源。本项目是非商业、非 Valve 官方的录像复盘工具；包内仅保留用于复盘界面的资源，请勿将素材当作可单独分发的素材包。Valve 公布的相关非商业使用条款见 [Steam 订户协议第 2.D 节](https://store.steampowered.com/subscriber_agreement/#2)。可公开访问的 URL 本身不授予额外许可。
