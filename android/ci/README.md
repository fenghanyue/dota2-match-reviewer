# 自动构建与发布

推送到 `main` 会测试并生成签名 APK。只有 `android/AndroidManifest.xml` 的 `android:versionName` 与 `android:versionCode` **同时超过历史发布**、且目标标签尚未存在时，才新建 GitHub Release。版本名写成 `X.Y.Z`。例如 v0.1.0 之后，可以把两个值从 0.1.0 / 1 改成 0.1.1 / 2。历史 Release 和 APK 不会被覆盖。

手动运行默认只构建。要发布，选择 main 并显式打开 `publish`；同样需要两个版本字段同时前进。若发布中断并留下草稿，先在 GitHub 审核该草稿；任务会拒绝覆盖已有草稿或发布记录。

仓库 Secrets 使用 `DOTA_REPLAY_KEYSTORE_BASE64` 和 `DOTA_REPLAY_STORE_PASSWORD`。只允许本项目原签名证书，指纹固定为：
`38661b7ad95fb976e8443a25b738055b36e08ac7c42141d2628f0de6a291a28f`。
签名文件只在构建临时目录生成，结束后清除。不要把密钥或密码提交到仓库。

流水线从固定的 v0.1.0 APK 恢复测试录像和已有美术资源，校验 APK 与录像哈希，再运行当前的 Clarity 解析器。比赛 `9165034472` 用于解析、战报、复盘和竖屏交互测试。打包命令 `bash android/build-apk.sh web dist/Dota2-Replay.apk` 只接收前端目录与输出路径。签名后运行 `scripts/verify-assets.py` 校验网页和图标，并拦截混入安装包的录像与复盘数据。

每次构建保存 APK、校验和与构建记录，发布也附这三件。构建记录包含提交 ID、签名证书指纹和测试录像的 SHA-256。`test_replay_sha256` 用于复现测试，发布包不含该录像。
