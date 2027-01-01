"""Bind the innate-event observer and test compiler cache to a parser revision."""

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[4]
PARSER = ROOT / 'parser'
SOURCE = ROOT / 'scripts/InnateAudit.java'
sys.dont_write_bytecode = True
sys.path.insert(0, str(PARSER))
from sources import sources  # noqa: E402


def git(*args):
    return subprocess.check_output(['git', '-C', ROOT, *args])


def same_sources(rev):
    paths = ['parser/*.py', 'parser/*.java', 'battle/*.java',
             *(f'battle/*/{name}.json' for name in ('manifest', 'signals', 'feed')), 'scripts/InnateAudit.java']
    git('diff', '--exit-code', rev, '--', *paths)
    added = git('ls-files', '--others', '--', *paths)
    if added:
        raise ValueError(f'Untracked inputs: {added[:200]!r}')
    return git('rev-parse', '--verify', rev + '^{commit}').decode().strip()


def digest(file):
    return hashlib.sha256(file.read_bytes()).digest()


def update(state, name, value):
    state.update(name.encode('utf8') + b'\0')
    state.update(value)


def inventory(inputs, deps):
    # Follow parser/test_classes.py exactly. The compiler may emit startup
    # notices on stderr, so only publish a digest of its full version output.
    banner = subprocess.check_output(['javac', '-version'], stderr=subprocess.STDOUT)
    version, = [line for line in banner.decode().splitlines() if line.startswith('javac ')]
    key = hashlib.sha256(banner)
    ordered = hashlib.sha256()
    jars = sorted(deps.glob('*.jar'))
    for file in [*inputs, *jars, PARSER / 'test_classes.py']:
        value = digest(file)
        update(key, file.name, value)
        update(ordered, file.name, value)
    return {'cacheKey': key.hexdigest(), 'versionOutputSha256': hashlib.sha256(banner).hexdigest(),
            'javac': version, 'orderedInputsSha256': ordered.hexdigest(), 'javaCount': len(inputs),
            'jars': {p.name: digest(p).hex() for p in jars}, 'observerSourceSha256': digest(SOURCE).hex()}


def tree(directory):
    result = {}
    for path in sorted(directory.rglob('*')):
        if path.is_dir():
            continue
        if path.suffix != '.class' or path.is_symlink():
            raise ValueError(f'Unexpected class output {path}')
        data = path.read_bytes()
        if data[:4] != bytes.fromhex('cafebabe'):
            raise ValueError(f'Invalid class file {path}')
        result[path.relative_to(directory).as_posix()] = hashlib.sha256(data).digest()
    if not result:
        raise ValueError(f'Empty class tree at {directory}')
    return result


def describe(classes):
    state = hashlib.sha256()
    for name, value in sorted(classes.items()):
        update(state, name, value)
    return {'files': len(classes), 'sha256': state.hexdigest()}


def compiled(folder, deps, inputs):
    flags = ['javac', '-J-XX:ActiveProcessorCount=1', '-J-Xmx600m', '-proc:none',
             '--release', '17', '-encoding', 'UTF-8', '-classpath']
    parser, audit = folder / 'fresh', folder / 'audit'
    args = folder / 'test.args'
    args.write_text(''.join(json.dumps(str(p), ensure_ascii=False) + '\n' for p in inputs), encoding='utf8')
    jars = str(deps / '*')
    subprocess.run([*flags, jars, '-d', parser, '@' + str(args)], check=True)
    subprocess.run([*flags, str(parser) + ':' + jars, '-d', audit, SOURCE], check=True)
    return tree(parser), tree(audit)


def verify(revision, deps, cache, observer, fresh, folder):
    commit = same_sources(revision)
    inputs = sources(folder, tests=True)
    report = {'revision': commit, **inventory(inputs, deps)}
    selected = None
    if cache:
        actual = cache.resolve()
        if actual.name != report['cacheKey']:
            raise ValueError('Selected cache directory differs from independently calculated input hash')
        selected = tree(actual), tree(observer)
    if fresh:
        rebuilt = compiled(folder, deps, inputs)
        if selected is not None and rebuilt != selected:
            raise ValueError('Recompiled classes and measurement cache differ')
        selected = rebuilt
    if selected is None:
        raise ValueError('Supply a cache and observer, or request a fresh build')
    production, audit = selected
    if set(production).intersection(audit):
        raise ValueError('Observer would shadow a parser class')
    expected = {'io/github/fenghanyue/dotareplay/InnateAudit' + name + '.class' for name in ('', '$Row')}
    if set(audit) != expected:
        raise ValueError('Unexpected observer classes')
    report.update(parserClasses=describe(production), observerClasses=describe(audit))
    return report


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--revision', default='c545a083')
    p.add_argument('--deps', required=True, type=Path)
    p.add_argument('--cache', type=Path)
    p.add_argument('--observer', type=Path)
    p.add_argument('--fresh', action='store_true')
    opt = p.parse_args()
    if bool(opt.cache) != bool(opt.observer):
        p.error('Use --cache and --observer together')
    with TemporaryDirectory() as tmp:
        report = verify(opt.revision, opt.deps.resolve(), opt.cache, opt.observer, opt.fresh, Path(tmp))
    print(json.dumps(report, indent=2, sort_keys=True))


if __name__ == '__main__':
    main()
