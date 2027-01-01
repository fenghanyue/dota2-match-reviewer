# 27 局天生技能观察器的版本核对

实录对照需要同时固定输入录像、解析器和额外的观察器。主表按 27 个比赛编号保留每局的原始记录行数和 SHA-256，便于逐局核对。每一次都用同一组观察参数执行 Clarity。

## 缓存目录名怎样生成

`b1cb2ecff891f4785036abde5e4e34104969e38f43ae00293e9352197ff3fb5a` 是 [test_classes.py](../../../../parser/test_classes.py) 使用的**编译输入缓存键**。先把 `javac -version` 的标准输出和错误流原始合并字节交给 SHA-256。然后按以下顺序遍历文件。每个文件依次追加文件名的 UTF-8 字节、一个零字节和文件内容 SHA-256 的 32 个原始字节。

1. [sources.py](../../../../parser/sources.py) 调用 `sources(work, tests=True)` 返回的 4,627 项 Java 输入，含构建时生成的注册和测试入口。
2. 依赖目录内按文件名排序的 8 个 JAR。该次运行使用桌面与 Android 共用的依赖目录，其中包括 R8。
3. 计算缓存键的 `parser/test_classes.py`。

[最终编译收据](../results/innate-classes.json)对应 `c545a083`。对照 `9a773302` 以后所有解析器输入，唯一新增的 Java 文件是只用于单独取证的 [StoneGazeAudit.java](../../../../battle/heroes/medusa/audit/StoneGazeAudit.java)。它在来源的 `audit/` 目录中，独立于解析器构建。实际编译的文件和摘要由 `sources(work, tests=True)` 逐一确认。重建的 5,708 个解析器与测试 class 和 2 个观察器 class 分别与实测缓存逐字节一致。

`9a60cfa815bc5a4f6215625a4d3363868404e0b643e020b4891f759ad0e5cbdf` 是[信使转交物品长键补录前的试跑收据](../results/innate-classes-pilot.json)中的缓存键，来自 `d5c233f4` 对应的 4,616 个 Java 输入和相同版本的编译器。单独保留该次试跑的来源和输出。27 局完整观察采用上面的最终收据。

`scripts/InnateAudit.java` 单独编译到另一个目录，运行时类路径依次为观察器目录、上述编译缓存、相同依赖目录。核验时检查观察器和主缓存的类名完全分离。可以先运行以下命令，查看解析器相关目录里新增的独立观察器。

```bash
git diff --name-only 9a773302 c545a083 -- \
  'parser/*.py' 'parser/*.java' 'battle/*.java' 'battle/*/manifest.json' \
  'battle/*/signals.json' 'battle/*/feed.json' scripts/InnateAudit.java
```

## 怎样交叉验证

[classes.py](classes.py) 单独核算上述缓存键，再核对所有 class 的相对路径和内容。对每一棵 class 目录按相对路径排序，依次汇入带正斜杠的 UTF-8 相对路径、一个零字节、对应文件的 32 字节内容摘要。由此可分别核对解析器及其测试类、观察器的编译结果。

下面的命令适用于可访问 `c545a083` 的 Git 检出和 JDK 21。原始核对使用 `javac 21.0.13`，Java 目标版本 17，依赖按 [prepare-parser.sh](../../../../parser/prepare-parser.sh) 和 [desktop-deps.sh](../../../../parser/desktop-deps.sh) 固定的 SHA-256 核对。请给 `work` 使用新建目录。已有测试缓存和观察器时，可直接传入实际的两个目录。

```bash
work=$(mktemp -d)
deps="$work/deps"
bash parser/prepare-parser.sh "$deps" "$work/stage"
bash parser/desktop-deps.sh "$deps"
classes=$(REPLAY_TEST_CACHE="$work/cache" python3 parser/test_classes.py "$work" "$deps")
javac -proc:none --release 17 -encoding UTF-8 -classpath "$classes:$deps/*" \
  -d "$work/observer" scripts/InnateAudit.java

dir=docs/battle/issue-78/clock
python3 -B "$dir/test_class_receipts.py"
python3 -B "$dir/classes.py" --revision c545a083 --deps "$deps" \
  --cache "$classes" --observer "$work/observer" --fresh > "$work/verified.json"
```

`--fresh` 在新临时目录重编主缓存和观察器，逐个比对所有 class 路径及文件内容摘要。文件缺失、多出文件、相对路径变化、内容变化、缓存键不符或观察器覆盖解析器类名都会触发错误。原来的 27 局观察记录仍由同一组已登记的缓存文件产生。

Java 启动器有时在版本信息前输出本机环境变量提示，原缓存键包含这部分字节。报告另列 `versionOutputSha256`、只计算有序输入文件的 `orderedInputsSha256`、实际 JAR 列表、`observerSourceSha256` 以及两棵 class 目录的独立摘要。这样能定位不同环境中的编译器输出与实际字节差异。
