# 全量验收和续跑

用同一套 JDK 21、Python 3.11 或更高版本、固定的 Node 和 Chromium 版本进行两侧实验。准备 `DEMS`、`WORK`、`CLARITY_DEPS_DIR` 三个独立的绝对路径。下列命令在本仓库根目录运行，`OLD` 指向另一个基线检出目录。保留基线和新版各自的 web 资源。使用紧凑导出和相同的 JVM 参数，性能计时单独进行。

## 校验与产出

```bash
git worktree add --detach "$OLD" 13d3fb0411a32e19add21643a75953ef4d528b49
python3 scripts/export-battle-samples.py "$DEMS" --all
python3 scripts/export-battle-samples.py "$DEMS" "$WORK/before" --root "$OLD" --all --resume
python3 scripts/export-battle-samples.py "$DEMS" "$WORK/after" --all --resume
node scripts/run-battle-tests.cjs --stage bytes --full --baseline "$WORK/before" \
  --replays "$WORK/after" --out "$WORK/bytes"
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
      --replays "$WORK/after" --parts "$WORK/parts" --shard "$shard"
  done
  node --expose-gc scripts/measure-battle-parts.cjs --group "$group" \
    --replays "$WORK/after" --parts "$WORK/parts" --merge "$WORK/output-$group"
done
```

每个分片记录自己的输入摘要和逐局时间。脚本签名变化时切换到新的分片目录，保留旧记录做对照。汇总要求完整分母。实录、原始证据、页面、Android 及历史样本仍走各自的验收入口。
