"""A resumable compact export. Every batch compiles the selected parser once.

Receipt keys are based on the actual class files, dependencies, Java version,
input digest and export options. A partial output is never a checkpoint.
"""
import hashlib
import json
import os
from pathlib import Path
import runpy
import subprocess
import tempfile
import time

SCRIPTS = Path(__file__).resolve().parent.parent
BENCH = runpy.run_path(str(SCRIPTS / 'benchmark-replay-export.py'))


def digest(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def signature(classes, jars, settings):
    inventory = dict(java=subprocess.check_output(['java', '-version'], stderr=subprocess.STDOUT).decode(),
                     settings=list(settings), launcher=digest(Path(__file__)),
                     environment={key: os.getenv(key, '') for key in
                                  ('_JAVA_OPTIONS', 'JAVA_TOOL_OPTIONS', 'JDK_JAVA_OPTIONS')},
                     classes={str(file.relative_to(classes)): digest(file)
                              for file in sorted(classes.rglob('*.class'))},
                     jars={file.name: digest(file) for file in sorted(jars.glob('*.jar'))})
    if not inventory['classes'] or not inventory['jars']:
        raise ValueError('Missing parser classes or dependencies')
    return hashlib.sha256(json.dumps(inventory, sort_keys=True).encode()).hexdigest()


def verified(receipt, output, identity):
    if not receipt.is_file() or not output.is_file():
        return False
    try:
        saved = json.loads(receipt.read_text(encoding='utf8'))
    except (OSError, ValueError):
        return False
    return (isinstance(saved, dict) and saved.get('identity') == identity
            and saved.get('bytes') == output.stat().st_size
            and saved.get('sha256') == digest(output))


def unpack(source, temp):
    with source.open('rb') as stream:
        header = stream.read(8)
    if header == b'PBDEMS2\0':
        return source
    if header.startswith(b'BZh'):
        tool = 'bzip2'
    elif header.startswith(b'\x28\xb5\x2f\xfd'):
        tool = 'zstd'
    else:
        raise ValueError(f'Unrecognized replay header {source}')
    raw = temp / 'replay.dem'
    with raw.open('wb') as out:
        subprocess.run([tool, '-dc', '--', source], check=True, stdout=out)
    return raw


def export(root, output, inputs, archives, work):
    if os.environ.get('REPLAY_PROFILE') or os.environ.get('REPLAY_VERIFY_REPORT') == '1':
        raise ValueError('Run profile and report probes separately from receipt-based exports')
    deps = Path(os.getenv('CLARITY_DEPS_DIR') or work / 'deps').resolve()
    parser = root.resolve() / 'parser'
    subprocess.run(['bash', SCRIPTS.parent / 'parser/desktop-deps.sh', deps], check=True)
    classes = work / 'classes'
    classes.mkdir()
    BENCH['compile_exporter'](parser, classes, str(deps / '*'))
    settings = ['-XX:ActiveProcessorCount=2', '-Xmx1g', '-Dreplay.compact=true']
    if os.environ.get('REPLAY_DISABLE_RULES'):
        settings.append('-Dreplay.disableRules=' + os.environ['REPLAY_DISABLE_RULES'])
    build = signature(classes, deps, settings)
    receipts = output / '.receipts'
    receipts.mkdir(exist_ok=True)
    for match, source in inputs.items():
        identity = dict(id=match, parser=build, archive=archives[match])
        dest = output / (match + '.json')
        receipt = receipts / dest.name
        if verified(receipt, dest, identity):
            print(json.dumps(dict(status='verified', **identity)), flush=True)
            continue
        with tempfile.TemporaryDirectory(dir=output) as path:
            temp = Path(path)
            raw = unpack(source, temp)
            data = temp / dest.name
            start = time.monotonic()
            subprocess.run(['java', *settings, '-classpath', os.pathsep.join([str(classes), str(deps / '*')]),
                            'io.github.fenghanyue.dotareplay.ReplayExport', raw, data],
                           check=True, stdout=subprocess.DEVNULL)
            elapsed = time.monotonic() - start
            record = dict(identity=identity, bytes=data.stat().st_size,
                          sha256=digest(data), seconds=round(elapsed, 3))
            saved = temp / 'receipt.json'
            saved.write_text(json.dumps(record, sort_keys=True) + '\n', encoding='utf8')
            data.replace(dest)
            saved.replace(receipt)
            print(json.dumps(dict(status='collected', **record)), flush=True)
