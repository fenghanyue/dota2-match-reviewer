"""Collect Android's streaming validators without loading the DEM parser.

Android 8+ can inspect JSON on its own. Each owner declares the optional
tables it accepts alongside its Java readers. Only a table encountered in the
file loads the corresponding class. The output is an ephemeral javac argfile.
"""
import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE / 'src/io/github/fenghanyue/dotareplay'
BATTLE = HERE.parent / 'battle'


def name(value):
    if not isinstance(value, str) or not re.fullmatch('[A-Za-z][A-Za-z0-9_]*', value):
        raise ValueError(f'Invalid Android reader name {value!r}')
    return value


def register(target, key, value, source):
    if key in target:
        raise ValueError(f'Duplicate Android handler {key} in {source}')
    target[name(key)] = value


def table(signature, subject, entries, fallback):
    yield f'    static {signature} {{'
    yield f'        switch ({subject}) {{'
    for key, statement in entries.items():
        yield f'            case "{key}": {statement}'
    yield f'            default: {fallback}'
    yield '        }'
    yield '    }'


def write(out, tests=False):
    out.mkdir(parents=True, exist_ok=True)
    files = sorted((APP / 'library').glob('*.java'))
    readers, features, objectives, upgrades, choices, checks = {}, {}, {}, {}, {}, {}
    if tests:
        files.extend(sorted((HERE / 'test/library').glob('*.java')))
    for folder in sorted(BATTLE.glob('*/*/android')):
        file = folder / 'encoding.json'
        key = name(folder.parent.name)
        if not (folder.parent / 'manifest.json').exists():
            raise ValueError(f'Unregistered owner {key}')
        if tests:
            for path in sorted(folder.glob('*Test.java')):
                checks.setdefault(key, []).append(name(path.stem))
                files.append(path)
        if not file.exists():
            if any(not path.stem.endswith('Test') for path in folder.glob('*.java')):
                raise ValueError(f'Missing Android reader declaration in {folder}')
            continue
        data = json.loads(file.read_text(encoding='utf8'))
        reader = name(data['class'])
        if not (folder / (reader + '.java')).exists():
            raise ValueError(f'Missing reader {reader} in {folder}')
        for path in sorted(folder.glob('*.java')):
            if not path.stem.endswith('Test'):
                files.append(path)
        for field, capability in data.get('fields', {}).items():
            register(readers, field, f'{reader}.{name(field)}(json, limits); return;', file)
            if capability is not None:
                if not re.fullmatch('[a-zA-Z0-9]+:[0-9]+', capability):
                    raise ValueError(f'Invalid library capability {capability} in {file}')
                features[field] = f'return "{capability}";'
        for value in data.get('upgradeStates', []):
            register(upgrades, value, f'return {reader}.upgradeState(state);', file)
        for hero in data.get('upgradeOwners', []):
            register(choices, hero, f'return {reader}.choice(hero);', file)
        for objective in data.get('objectives', []):
            register(objectives, objective, f'return {reader}.detail(detail);', file)

    methods = [
        ('void read(String field, android.util.JsonReader json, ReplayChecks limits) throws java.io.IOException',
         'field', readers, 'throw ReplayJson.invalid("battle." + field);'),
        ('String feature(String field)', 'field', features, 'return null;'),
        ('boolean objective(String kind, String detail)', 'kind', objectives, 'return false;'),
        ('boolean upgrade(String state)', 'state', upgrades, 'return false;'),
        ('boolean choice(String hero)', 'hero', choices, 'return false;'),
    ]
    if tests:
        cases = {k: ' '.join(t + '.check();' for t in v) + ' return true;'
                 for k, v in checks.items()}
        methods.append(('boolean test(String owner) throws Exception', 'owner', cases, 'return false;'))
    source = out / 'ReplayExtras.java'
    lines = ['package io.github.fenghanyue.dotareplay;', '', 'final class ReplayExtras {']
    for method in methods:
        lines.extend(table(*method))
    if tests:
        lines.append('    static void testAll() throws Exception {')
        lines.extend(f'        test("{key}");' for key in checks)
        lines.append('    }')
    source.write_text('\n'.join([*lines, '}', '']), encoding='utf8')
    (out / 'android.args').write_text(''.join(json.dumps(str(path), ensure_ascii=False) + '\n'
                                             for path in [*files, source]), encoding='utf8')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out', type=Path)
    cli.add_argument('--tests', action='store_true')
    options = cli.parse_args()
    write(options.out.resolve(), options.tests)
