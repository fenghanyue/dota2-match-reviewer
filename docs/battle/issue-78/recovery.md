# 全量验收和续跑

用同一套 JDK 21、Python 3.11 或更高版本、固定的 Node 和 Chromium 版本进行两侧实验。准备 `DEMS`、`WORK`、`CLARITY_DEPS_DIR` 三个独立的绝对路径。下列命令在本仓库根目录运行，`OLD` 指向另一个基线检出目录。保留基线和新版各自的 web 资源。使用紧凑导出和相同的 JVM 参数，性能计时单独进行。

## 校验与产出

```bash
git worktree add --detach "$OLD" 13d3fb0411a32e19add21643a75953ef4d528b49
python3 scripts/export-battle-samples.py "$DEMS" --all
python3 scripts/export-battle-samples.py "$DEMS" "$WORK/before" --root "$OLD" --all --resume
python3 scripts/export-battle-samples.py "$DEMS" "$WORK/exported" --all --resume
node scripts/run-battle-tests.cjs --stage bytes --full --baseline "$WORK/before" \
  --replays "$WORK/exported" --out "$WORK/bytes"
```

- 默认选择原 133 局。`--all` 加上地图组 14 局与专项组 18 局。`--id` 可重复指定，或使用 `--group`。每个压缩包的 SHA-256 必须与 `scripts/fixtures/battle` 中的样本表一致。
- `--resume` 每批编译一次。每局用新进程和单独的临时输出。完整文件原子替换后，才写入同目录下的 `.receipts/<比赛号>.json`。程序中断后再次运行原命令即可。
- 复用前重新计算输入摘要、类文件和依赖摘要、启动脚本、JVM 版本、环境选项、导出参数以及现有 JSON 的大小和摘要。缺失或截断的凭据、内容改变或版本变化都会重新导出。只复用导出文件，验收断言每次执行。正式对照的逐轮采样使用全新进程。
- `--root` 和 `--resume` 合用时只指向可信源码。禁止把另一分支的文件直接覆盖到当前工作区。性能诊断、`REPLAY_VERIFY_REPORT` 和批量导出分别运行。
- 字节差异先作为失败逐项核对。保留两边原文件，另外建立只改动已确认字段的对照文件。记录差异的位置、时间、来源、旧值、新值和其余内容一致的证据。两个版本对同一份修正输入重新验收。

## 边界与三视角

下例运行新版 133 局的两个分片。相同的命令可以续跑。旧版增加 `--legacy-suite --root "$OLD"`，并将输入、分片和汇总路径切换到独立目录。对 `units` 和 `extra` 两组各重复一次。分片反序列化、数据格式、输入摘要和脚本锁校验由 `measure-battle-parts.cjs` 执行。

```bash
for group in samples units extra; do
  for shard in 1/2 2/2; do
    node --expose-gc scripts/measure-battle-parts.cjs --group "$group" \
      --replays "$WORK/exported" --parts "$WORK/measure-exported-parts" --shard "$shard"
  done
  node --expose-gc scripts/measure-battle-parts.cjs --group "$group" \
    --replays "$WORK/exported" --parts "$WORK/measure-exported-parts" --merge "$WORK/measure-exported-$group"
done
```

每个分片记录自己的输入摘要和逐局时间。脚本签名变化时切换到新的分片目录，保留旧记录做对照。汇总要求完整分母。实录、原始证据、页面、Android 及历史样本仍走各自的验收入口。


## 逐局报告

每版每阶段用独立的输出目录。下例使用 [tests.md](tests.md#完整回归与恢复) 的 `--full` 和完整样本选择。旧版用 `before-<阶段>`，新版用 `exported-<阶段>`。阶段包括 `offline`、`real`、`raw`、`historical`、`page`、`library`。字节检查只需一份，目录名为 `bytes`。旧版三视角分片存在 `measure-before-parts`，汇总目录为 `measure-before-<组名>`。首次严格比较使用原件，另一个目录保留按专项证据重建的对照组。

```bash
node scripts/run-battle-tests.cjs --module parser-results --out "$WORK/receipt-tests"
python3 scripts/battle-tests/regression/report.py "$DEMS" "$WORK" "$WORK/receipts" \
  --directory exported-bytes=bytes --control units
```

- `--control units` 只用于已按[凤凰的逐项核验](phoenix.md)建立独立对照的地图组。旧版在 `before-control` 下读取等价输入，分片与汇总分别为 `measure-before-control-parts` 和 `measure-before-control-units`。只允许存在差异的组使用此选项。两版对照输入需逐字节相同。原始输出大小、摘要和严格比较状态始终保留。
- 使用 `--repeat 阶段` 附加 `before-control-<阶段>` 的整组重测，`--directory 名称=目录` 指向独立的归档位置。各版计划须包含完整范围。报告逐行核对顺序、输入、进程返回值、CPU 时间、总数和问题清单。
- `regression-games.tsv` 对应每个原件的摘要、导出及三视角观测时刻。两个 CPU 字段仅记录逐局验收所用的处理器秒数。实际播放与导入的配对测量在独立试验中进行。`regression-tables.tsv` 对应三组各 22 份表格。`regression-suites.tsv` 和 `regression-jobs.jsonl.gz` 保留阶段和单项原始结果。日志只登记摘要，避免将本地路径或大份实录打入仓库。
- `regression-checkpoints.json` 在按组汇总前对每场完整比较 20 类中间数据，包括逐键计数、样本归属、最早时间和证据。保留新旧压缩分片的摘要，两边分别反序列化后做深度相等检查。这样即使两处归属错误使总数刚好相同也能定位到具体场次和类别。
- 同一命令增加 `--check` 可以复核已生成的文件。失败和缺样会保留原始状态并使报告命令返回非零，即使额外专项反例或对照轮通过也一样。

## 单局修正对整组断言的影响

保留 `before-real` 与 `before-raw` 完整原始结果。在单独目录中复制原输入，按[凤凰原始字节检查](phoenix.md)核对后仅替换 9165190982。下面使用与[完整测试](trials.md)一致的环境和 `record` 数组，在两次调用中分别运行原来的逐局检查和完整多局检查。第二次同一脚本的另一组 133 局检查照常执行。

```bash
mkdir "$WORK/before-control"
cp "$WORK"/before/*.json "$WORK/before-control/"
python3 battle/heroes/phoenix/verify_sun_ray.py "$WORK/before/9165190982.json" "$WORK/exported/9165190982.json"
cp "$WORK/exported/9165190982.json" "$WORK/before-control/"
args=(--root "$OLD" --legacy-suite --round 1 --replays "$WORK/before-control" \
  --legacy "$WORK/legacy" --raw "$WORK/raw" --stage real --stage raw)
"${record[@]}" "${args[@]}" --out "$WORK/before-control-A" --id 9165190982 \
  --only test-battle.cjs --only test-battle-falcon.cjs --only test-battle-blocks.cjs \
  --only test-battle-aim.cjs --only test-battle-units.cjs --only test-battle-projectiles.cjs \
  --only test-battle-objects.cjs
"${record[@]}" "${args[@]}" --out "$WORK/before-control-B" \
  --only test-battle-phoenix.cjs --only test-battle-curiosity.cjs \
  --only test-battle-teleports.cjs --only test-battle-auras.cjs --only test-battle-item-controls.cjs
node scripts/battle-tests/regression/test-repeats.cjs
taskset -c 4 node scripts/battle-tests/regression/compare-repeats.cjs \
  --match 9165190982 --replays "$WORK/exported" \
  --original "$WORK/before-real" --original "$WORK/before-raw" \
  --repeat "$WORK/before-control-A" --repeat "$WORK/before-control-B" > "$WORK/controls.json"
```

校验器读取直接运行的凭据，逐项检查版本、参数、轮次、原始输入和样本顺序。只有目标局的导出摘要可以变化，且须与独立的新导出完全相同。原始结果与复核结果分别列出。任何一项复核失败仍然返回非零状态。完整归并的 18 张单位相关表再使用这两个目录作为 `--retry` 输入。如果原有表格作业已通过，脚本还要求整份表格相同。

## Android 旧库兼容与当前版本

配对性能测试用迁移前的 13d3fb0。另一个普通 Android 工作流还使用更早的 v0.6.6 检查旧库兼容性。在 GitHub Actions 的同一轮中，分别下载 `webview (import)` 和 `webview (webview)` 作业的完整文本日志，保留每个作业内的行序。设置 `IMPORT_LOG` 与 `PAGE_LOG` 指向这两份文件。

```bash
python3 -B scripts/battle-tests/regression/test_android.py "$IMPORT_LOG" "$PAGE_LOG"
python3 -B scripts/battle-tests/regression/android.py "$IMPORT_LOG" "$PAGE_LOG" "$WORK/exported" > "$WORK/android-integration.jsonl"
```

检查清单从工作流取样。当前版本的 5 次原始导入、23 次 WebView 回放和导入后再打开第一局均要通过。逐局复核实际发布的比赛号、Android 读到的字节数和摘要、桌面本地文件及播放结果。旧版因早期构建范围或文件大小限制而跳过的记录独立列为 `unsupported`。测试流程将重复日志与下一次实际导入分开，验证 9 种改错情况，包括缺局、重复、摘要错误、错误退出和回放没有更新。

## 老播放器的独立断言复核

先用原始的 `$OLD` 执行完整回归，保留原始退出码和逐局日志。三份补丁用于另一个检出目录，只给旧版测试加入[凯的两次普通发射、电炎绝手同刻火池和朗戈神符的原始证据](regression.md#三类遗漏的原始证据)。补丁以外的目录、旧播放器和录像输入都由原始摘要单独校验。下面的 `$CHECK` 与 `$OLD` 分开使用。

```bash
CHECK="$WORK/reviewed-baseline"
git worktree add --detach "$CHECK" 13d3fb0411a32e19add21643a75953ef4d528b49
git -C "$CHECK" apply "$PWD"/battle/heroes/{kez,snapfire,largo}/audit-13d3fb0.patch
test "$(git -C "$CHECK" diff --name-only)" = scripts/battle-mechanics.cjs
echo "00a2fb44a174e06713c4e41f27f1e81f4189ea49f97469bb84dca21aa58f663b  $CHECK/scripts/battle-mechanics.cjs" | sha256sum -c -
```

复核使用上面按凤凰原始观测单独构造的 `before-control`。165 局中 164 个输入文件和主线相同。按组使用同一份脚本，运行中的检查点由 `sources.lock` 区分。第一次的检查点和表格保存在其他目录，汇总目录需为空。

```bash
for group in samples units extra; do
  label="before-$group"
  if [[ "$group" == units ]]; then label=before-control-units; fi
  check=(node --expose-gc scripts/measure-battle-parts.cjs --legacy-suite --root "$CHECK"
    --group "$group" --replays "$WORK/before-control" --parts "$WORK/measure-before-control-parts")
  "${check[@]}"
  "${check[@]}" --merge "$WORK/measure-$label"
done
```

运行[汇总命令](#全量验收和续跑)时，用 `--old-parts "$WORK/measure-before-control-parts"` 指向复核凭据。新版分片使用独立目录，可通过 `--new-parts` 指定。`--control units` 只标记导出内容确有变化的组。每侧三组的脚本摘要必须相同。

### 核对旧版两次验收的差异

第一次先用未改动的旧检出与原始导出执行三组分片。保留 `$WORK/measure-before-parts` 下的成功检查点和逐次失败日志。`samples` 组正常汇总到 `measure-before-samples-13d3fb0`。`units` 组另用未改动的旧检出与修正 7 处引用的输入做对照。下面复用另外 13 局旧检查点，读取时会校验脚本摘要、录像摘要、边界开关与检查点摘要。

```bash
original="$WORK/measure-before-parts/units"
fixed="$WORK/measure-before-repaired-original-parts"
mkdir -p "$fixed/units"
cp "$original"/{sources.lock,*.json,*.v8.gz} "$fixed/units/"
units=(node --expose-gc scripts/measure-battle-parts.cjs --legacy-suite --root "$OLD"
  --group units --replays "$WORK/before-control" --parts "$fixed")
"${units[@]}"
"${units[@]}" --merge "$WORK/measure-before-control-units-13d3fb0"
python3 -B docs/battle/issue-78/provenance/test-reference.py
python3 -B docs/battle/issue-78/provenance/reference.py "$WORK" --check
```

[对照程序](provenance/reference.py)只接受 `scripts/battle-mechanics.cjs` 的指定变更。它核实原先失败的比赛号和具体报错，逐字节比较前两组 44 张汇总表，逐局检查两次都有结果的 20 类中间数据。第三组原先中止的三局只能单独列出复核凭据及[独立观测](regression.md#三类遗漏的原始证据)。省略 `--check` 可在独立检出生成本次对照的存档。
