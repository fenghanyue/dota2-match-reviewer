# 自动构建与发布

推送到 `main` 会测试并生成签名 APK。只有 `android/AndroidManifest.xml` 的 `android:versionName` 与 `android:versionCode` **同时超过历史发布**、且目标标签尚未存在时，才新建 GitHub Release。版本名写成 `X.Y.Z`。例如 v0.1.0 之后，可以把两个值从 0.1.0 / 1 改成 0.1.1 / 2。历史 Release 和 APK 不会被覆盖。

手动运行默认只构建。要发布，选择 main 并显式打开 `publish`；同样需要两个版本字段同时前进。若发布中断并留下草稿，先在 GitHub 审核该草稿；任务会拒绝覆盖已有草稿或发布记录。

仓库 Secrets 使用 `DOTA_REPLAY_KEYSTORE_BASE64` 和 `DOTA_REPLAY_STORE_PASSWORD`。只允许本项目原签名证书，指纹固定为：
`38661b7ad95fb976e8443a25b738055b36e08ac7c42141d2628f0de6a291a28f`。
签名文件只在构建临时目录生成，结束后清除。不要把密钥或密码提交到仓库。

流水线从固定的 v0.1.0 APK 恢复测试录像和已有美术资源，校验 APK 与录像哈希，再运行当前的 Clarity 解析器。比赛 `9165034472` 用于解析、战报、复盘和竖屏交互测试。打包命令 `bash android/build-apk.sh web dist/Dota2-Replay.apk` 只接收前端目录与输出路径。签名后运行 `scripts/verify-assets.py` 校验网页和图标，并拦截混入安装包的录像与复盘数据。

每次构建保存 APK、校验和与构建记录，发布也附这三件。构建记录包含提交 ID、签名证书指纹和测试录像的 SHA-256。`test_replay_sha256` 用于复现测试，发布包不含该录像。

## #78 的模拟器对照

仅在开发分支手动触发，使用临时签名和独立的 Android 14 模拟器。五场比赛各使用一台模拟器，每台运行新旧版本各三轮，第二轮交换顺序。每次覆盖安装后清空应用数据。两版分别使用各自提交的页面测试入口和四份相同的构造数据，导入与六秒播放的计时逻辑保持相同。每局先比较桌面导出的完整内容，再要求设备导出的摘要一致。

```bash
gh workflow run dota-replay-android.yml --ref "$BRANCH" -f publish=false -f battle_benchmark=compare
gh run view "$RUN_ID" --log > device.log
python3 android/ci/read_benchmark.py --compare device.log > device.jsonl
python3 -m unittest discover -s android/ci -p test_read_benchmark.py
```

`importMs` 为开始读取原始录像至完成校验、保存和索引的时间，排除测试文件复制。`readyMs` 为已有本地录像进入播放页至十人阵容栏可用的耗时。`importPeakSamplePssKiB` 和 `pagePeakSamplePssKiB` 分别来自两次独立的测试进程，取所有进度打点中按比例分摊共享内存的驻留大小（PSS）最大值。两次打点之间也可能出现更高的瞬时占用。`frameP95Ms` 取六秒播放中每次更新含布局耗时的第 95 百分位，`updatesPerSecond` 取实际更新数除以观测时长。额外的八倍全选播放单列在 `zoom8All` 中。

### 正式页面缩放、拖动、跳转与内存

在同一个开发分支上单独提交镜头任务。先校验五局压缩导出的 SHA-256，再将相同 JSON 导入新旧应用的空资料库。每版每局三轮，默认和全选两种设置，按轮次旋转 2、4、8 倍的先后顺序。三十次独立启动合计应有 180 组播放记录。每组全选播放后操作正式进度条，逐次核对 100 次连续往返、100 次跨时段跳转的落点。每批结束后回到原团战位置，再分别读取应用和唯一 WebView 渲染进程的 PSS。原始数据同时保留进程号、WebView 版本、每次更新和输入处理的耗时。渲染进程切换或存在多个候选会使该轮失败。

```bash
gh workflow run dota-replay-android.yml --ref "$BRANCH" -f publish=false -f battle_benchmark=camera
gh run view "$RUN_ID" --log > camera.log
python3 android/ci/read_camera.py camera.log > camera.jsonl
node scripts/run-battle-tests.cjs --module android-camera
```

`android/test/camera` 仅随临时测试 APK 安装。与原始 DEM 导入计时分开运行，镜头测量范围从已保存录像进入播放页后开始。测试开启标准内存回收，按照每一轮的实际样本求 P95，再取三轮中位数。导入任务沿用原有脚本的 P95 下标 `floor(0.95 × (n - 1))`，镜头任务与桌面播放测试统一用 `min(n - 1, floor(0.95 × n))`，均从零开始。

镜头测试的渲染进程由系统服务采集。API 34 的 `dumpsys meminfo --local PID` 读取内核统计并在系统进程打印同一项 `TOTAL PSS`。这样可以避免默认详细报告请求 WebView 沙箱进程回传堆细节。每次读数前后都查唯一的渲染进程号，发生替换、无进程、多进程或读不到 PSS 时该轮失败。应用进程单独读取 `Debug.getPss()`。两版使用同一个测试 APK 驱动，采样点位于播放和跳转计时之外。
