# 7.42 离线图标目录

目录来自 Valve 官方 Dota 2 网站的三份简体中文数据列表：[英雄](https://www.dota2.com/datafeed/herolist?language=schinese)、[物品](https://www.dota2.com/datafeed/itemlist?language=schinese)、[技能](https://www.dota2.com/datafeed/abilitylist?language=schinese)。这些接口返回当前公开数据，不接受历史补丁参数；仓库把验证时的 7.42 名称、编号、已确认别名和原始元数据摘要固定在 `scripts/catalog-7.42.json`，不会在打包时读取接口的最新版本。Steam CDN 文件同样用 SHA-256 锁定，资源变了需要明确更新锁并重新验收。只有能从 Valve CDN 取得并验证的图标才写入锁表，天赋、内部技能、缺少原图的实际槽位使用本地的名称回退。部分配方使用 Valve 通用图纸图标。英雄 `npc_dota_hero_bex`（150）官方简体名为「贝格至友」，英文名为 Bex & Bogg。

## 构建与校验

- 本地安装 `Pillow==11.3.0`（WebP 1.5.0），再执行 `python3 scripts/fetch-assets.py`。脚本通过锁表校验 PNG 原始字节并缩放为本地 WebP，保留旧版既有图标路径和地图。首次下载后可复用目录内已验证的 WebP 或仓库外的 PNG 下载缓存。
- `--seed-apk 路径` 可从已有 APK 恢复锁表中匹配的图标；逐个校验图标 SHA-256。CI 优先恢复按图标锁表与转换脚本分版本的缓存，仅缓存优化后的图标，不缓存用户录像或原始图标。随当前安装包打包资源；手机无需联网加载图片。
- 用 `python3 scripts/verify-assets.py --apk 路径 --replay 路径` 检查最终 APK。它逐项核对图片摘要和包内目录，同时列出指定录像中无原图、使用名称回退的键。录像输入仅用于本地验证。
- 保持各版本的目录、图标锁和地图一起更新。不要把新版数据直接覆盖旧版目录；Valve CDN 路径未按补丁隔离。同一 PNG 若被多个条目使用，仅打包一份。

Dota 2、地图和游戏图标归 Valve Corporation 或各自权利人所有，这些素材不随本项目代码开源。本项目是非商业、非 Valve 官方的录像复盘工具；包内仅保留用于复盘界面的资源，请勿将素材当作可单独分发的素材包。Valve 公布的相关非商业使用条款见 [Steam 订户协议第 2.D 节](https://store.steampowered.com/subscriber_agreement/#2)。可公开访问的 URL 本身不授予额外许可。
