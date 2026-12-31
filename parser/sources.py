"""Make a javac argument file for desktop, ART and source probes.

Registration is local to each owner. The generated file is build output and
only wires immutable names and providers. No reflection, classpath scanning
or per-tick discovery is required on the phone.
"""
import argparse
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
BATTLE = HERE.parent / 'battle'
GROUPS = {'heroes': 'hero', 'items': 'item', 'units': 'unit'}


def identifier(key):
    if not isinstance(key, str) or not re.fullmatch('[a-z0-9_]+', key):
        raise ValueError(f'Invalid provider key {key!r}')
    return json.dumps(key)


def strings(keys):
    return 'new String[]{' + ','.join(identifier(x) for x in keys) + '}'


def values(raw):
    if raw is None:
        return 'null'
    entries = raw if isinstance(raw, list) else [raw]
    if not entries or not all(type(x) is int for x in entries):
        raise ValueError(f'Invalid level table {raw!r}')
    return 'new int[]{' + ','.join(map(str, entries)) + '}'


def manifests():
    owners, rows = {}, {}
    for folder, kind in GROUPS.items():
        for file in sorted((BATTLE / folder).glob('*/manifest.json')):
            data = json.loads(file.read_text(encoding='utf8'))
            key = data['id']
            if key != file.parent.name or key in rows:
                raise ValueError(f'Duplicate/misplaced provider {file}')
            for skill in data['skills']:
                if skill in owners:
                    raise ValueError(f'{skill} listed under both {owners[skill]} and {key}')
                owners[skill] = key
            unknown = set(data.get('parameters', {})) - set(data['skills'])
            if unknown:
                raise ValueError(f'{file} provides parameters for {unknown}')
            rows[key] = kind, file.parent, data
    return rows


def catalog(rows):
    for key, (kind, folder, data) in rows.items():
        owner = identifier(key)
        yield f'catalog.register({owner}, "{kind}", {strings(data["skills"])});'
        for name, meta in data.get('parameters', {}).items():
            parameters = (identifier(name), owner if meta.get('innate') else 'null',
                          values(meta.get('radius')), values(meta.get('channel')),
                          strings(meta.get('talentRadius', {})),
                          values(list(meta['talentRadius'].values())) if meta.get('talentRadius') else 'null',
                          str(bool(meta.get('activeUltimate'))).lower(),
                          str(bool(meta.get('passiveUltimate'))).lower())
            yield f'catalog.define({", ".join(parameters)});'


def sections(name, signature, arguments, statements):
    """Bound dex/javac method sizes independently of the number of owners."""
    lines = list(statements)
    calls, parts = [], []
    for i in range(0, len(lines), 100):
        part = name + str(i // 100)
        calls.append(f'        {part}({arguments});')
        parts += [f'    private static void {part}({signature}) {{',
                  *('        ' + line for line in lines[i:i + 100]), '    }']
    return [f'    static void {name}({signature}) {{', *calls, '    }', *parts]


def providers(directory, rows):
    target = directory / 'BattleProviders.java'
    source = ['package io.github.fenghanyue.dotareplay;', '', 'final class BattleProviders {']
    source.extend(sections('load', 'BattleCatalog catalog', 'catalog', catalog(rows)))
    target.write_text('\n'.join(source + ['}', '']), encoding='utf8')
    return target


def sources(directory, tests=False):
    rows = manifests()
    files = [HERE / 'ReplayExport.java', HERE / 'FrameDelta.java', *sorted(HERE.glob('Battle*.java'))]
    for part in ('battle', 'replay'):
        files.extend(sorted((HERE / part).rglob('*.java')))
    for _, folder, _ in rows.values():
        files.extend(p for p in sorted(folder.glob('*.java')) if tests or not p.name.endswith('Test.java'))
    if tests:
        files += [HERE / 'ReplayReportTest.java', *sorted((HERE / 'tests').rglob('*.java'))]
    files.append(providers(directory, rows))
    return files


def write_args(directory, tests=False):
    directory = Path(directory).resolve()
    directory.mkdir(parents=True, exist_ok=True)
    argfile = directory / 'parser.args'
    argfile.write_text(''.join(json.dumps(str(p), ensure_ascii=False) + '\n'
                               for p in sources(directory, tests)), encoding='utf8')
    return '@' + str(argfile)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('--tests', action='store_true')
    args = parser.parse_args()
    write_args(args.directory, args.tests)
