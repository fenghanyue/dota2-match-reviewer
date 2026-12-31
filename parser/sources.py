"""Make a javac argument file for desktop, ART and source probes.

Registration is local to each owner. The generated file is build output and
only wires immutable names and providers. No reflection, classpath scanning
or per-tick discovery is required on the phone.
"""
import argparse
import runpy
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


def source_keys(data):
    # Numerical talents can be shared. Only explicitly attributed event keys
    # may act as a route outside the hero's own level changes.
    yield from data['skills']
    declared = data.get('eventTalents', [])
    if not isinstance(declared, list) or len(set(declared)) != len(declared):
        raise ValueError(f"Invalid event talents in {data['id']}")
    talents = data.get('talents', [])
    if any(key not in talents for key in declared):
        raise ValueError(f"Undeclared event talent in {data['id']}")
    for talent in talents:
        if talent.startswith('special_bonus_unique_') or talent in declared:
            yield talent


def manifests():
    owners, rows = {}, {}
    for folder, kind in GROUPS.items():
        for file in sorted((BATTLE / folder).glob('*/manifest.json')):
            data = json.loads(file.read_text(encoding='utf8'))
            key = data['id']
            if key != file.parent.name or key in rows:
                raise ValueError(f'Duplicate/misplaced provider {file}')
            for skill in source_keys(data):
                if skill in owners:
                    raise ValueError(f'{skill} listed under both {owners[skill]} and {key}')
                owners[skill] = key
            unknown = set(data.get('parameters', {})) - set(data['skills'])
            if unknown:
                raise ValueError(f'{file} provides parameters for {unknown}')
            rows[key] = kind, file.parent, data
    return rows


def catalog(rows, factories):
    for key, (kind, folder, data) in rows.items():
        owner = identifier(key)
        present = 'true' if factories[key] else 'false'
        yield f'catalog.register({owner}, "{kind}", {strings(source_keys(data))}, {present});'
        for name, meta in data.get('parameters', {}).items():
            parameters = (identifier(name), owner if meta.get('innate') else 'null',
                          values(meta.get('radius')), values(meta.get('channel')),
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


def lookup(rows, declaration, selector, cases, fallback='return null;', nullable=True):
    lines = [f'    static {declaration} {{']
    if nullable:
        lines.append(f'        if ({selector} == null) {{ {fallback} }}')
    lines.append(f'        switch ({selector}) {{')
    for key, (kind, folder, data) in rows.items():
        for label, body in cases(key, folder, data):
            lines.append(f'            case {label}: {body}')
    return lines + [f'            default: {fallback}', '        }', '    }']


def provider(folder, suffix):
    found = [p.stem for p in folder.glob('*' + suffix + '.java')]
    if len(found) != 1:
        raise ValueError(f'Expected one {suffix} provider in {folder}, found {found}')
    return found[0]


def enum_constant(label):
    if not re.fullmatch('[A-Z][A-Z0-9_]*', label):
        raise ValueError(f'Invalid enum label {label!r}')
    return label


def components(folder):
    # Resolve once for both the metadata index and the lazy switch.
    files = sorted(p.stem for p in folder.glob('*.java'))
    result = []
    for suffix in ('Events', 'Release', 'Region', 'Observed', 'Channel', 'Contact',
                   'Tracker', 'LinearTrace', 'ControlPoints', 'Effect'):
        found = [name for name in files if name.endswith(suffix)]
        if len(found) > 1:
            raise ValueError(f'Ambiguous {suffix} providers in {folder}: {found}')
        result.extend(found)
    return result


def installations(rows, factories):
    """A factory is referenced only by a matching source. Never construct the entire catalog."""
    def install(key, folder, data):
        if factories[key]:
            calls = [name + '.install(registry);' for name in factories[key]]
            yield identifier(key), ' '.join(calls) + ' return;'

    yield from lookup(rows, 'void install(String id,BattleRegistry registry)', 'id', install, 'return;')


def event_annotations(rows):
    """World observations have a known sign but no attributed skill."""
    result = rows.copy()
    known = {k: owner for owner, (_, _, info) in rows.items() for k in info.get('feed', {})}
    for path in sorted((BATTLE / 'events').glob('*/feed.json')):
        id_ = path.parent.name
        if id_ in result:
            raise ValueError(f'Duplicate feed source {id_}')
        effects = json.loads(path.read_text(encoding='utf-8'))
        entries = {}
        for key, positive in effects.items():
            if key in known:
                raise ValueError(f'{key} already registered by {known[key]}')
            if not isinstance(positive, bool):
                raise ValueError(f'Expected a status sign for {key} in {path}')
            known[key] = id_
            entries[key] = (positive, None)
        result[id_] = ('event', path.parent, {'feed': entries})
    return result


def replay(rows):
    def panel(key, folder, data):
        if 'panel' in data:
            yield identifier(key), f'return {provider(folder, "Panel")}.INSTANCE;'

    def alias(key, folder, data):
        if 'entityAlias' in data:
            yield identifier(data['entityAlias']), f'return {identifier(key)};'

    annotations = event_annotations(rows)

    def feed(key, folder, data):
        owner = 'null' if annotations[key][0] == 'event' else identifier(key)
        for effect, (positive, icon) in data.get('feed', {}).items():
            icon = 'null' if icon is None else identifier(icon)
            yield identifier(effect), f'return new ReplayStatus.Annotation({owner}, {json.dumps(positive)}, {icon});'

    def permanent(key, folder, data):
        for modifier in data.get('permanent', []):
            call = provider(folder, 'Permanent')
            yield (identifier(modifier),
                   f'try (var scope = profile.owner({identifier(key)}, "permanent", 1)) {{'
                   f' {call}.record(effects, stacks); }} return;')

    def upgrade(key, folder, data):
        for modifier in data.get('upgrades', []):
            yield identifier(modifier), f'return UpgradeSource.Channel.{enum_constant(data["upgradeChannel"])};'

    def new_source(key, folder, data):
        if 'upgradeChannel' in data:
            yield enum_constant(data['upgradeChannel']), f'return new {provider(folder, "Upgrades")}();'

    def equipped(key, folder, data):
        if 'equipped' in data:
            yield identifier(data['equipped']), 'return true;'

    def benefit(key, folder, data):
        if 'benefit' in data:
            yield enum_constant(data['upgradeChannel']), f'return effects.containsKey({identifier(data["benefit"])});'

    def announcement(key, folder, data):
        if 'announcement' in data:
            yield enum_constant(data['announcement']), f'return {provider(folder, "Announcement")}.read(message, profile);'

    def function(signature, selector, entries, fallback='return null;', nullable=True):
        return lookup(rows, signature, selector, entries, fallback, nullable)

    yield from function('HeroPanel panel(String key)', 'key', panel)
    yield from function('String entityName(String key)', 'key', alias, 'return key;')
    yield from lookup(annotations, 'ReplayStatus.Annotation feed(String key)', 'key', feed)
    mapping = 'java.util.Map<String,Integer> effects'
    yield from function(f'void permanent({mapping},String key,int stacks,ReplayProfile profile)', 'key', permanent, 'return;')
    yield from function('UpgradeSource.Channel upgrade(String key)', 'key', upgrade)
    yield from function('UpgradeSource newSource(UpgradeSource.Channel channel)', 'channel', new_source)
    yield from function('boolean equipped(String key)', 'key', equipped, 'return false;')
    yield from function(f'boolean benefit(UpgradeSource.Channel channel,{mapping})', 'channel', benefit, 'return false;')
    message = 'skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_ChatEvent'
    yield from function(f'ReplayAnnouncement announcement({message} message,ReplayProfile profile)',
                        'message.getType()', announcement, nullable=False)
    yield '    static Object[] dedicatedSlot(ReplayEntities raw,skadistats.clarity.model.Entity hero,'
    yield '                                java.util.Set<String> items, java.util.function.Consumer<String> firstSeen,ReplayProfile profile){'
    slots = [p.stem for _, folder, _ in rows.values() for p in folder.glob('*Slot.java')]
    if len(slots) > 1:
        raise ValueError(f'Two owners for the dedicated slot {slots}')
    yield ('        return ' + slots[0] + '.read(raw,hero,items,firstSeen,profile);') if slots else '        return null;'
    yield '    }'


def providers(directory, rows):
    target = directory / 'BattleProviders.java'
    source = ['package io.github.fenghanyue.dotareplay;', '', 'final class BattleProviders {']
    factories = {key: components(folder) for key, (_, folder, _) in rows.items()}
    source.extend(sections('load', 'BattleCatalog catalog', 'catalog', catalog(rows, factories)))
    source.extend(replay(rows))
    source.extend(installations(rows, factories))
    source.extend(runpy.run_path(str(HERE / "source_routes.py"))["routes"](rows))
    target.write_text('\n'.join(source + ['}', '']), encoding='utf8')
    return target


def owner_tests(directory, targets, rows):
    runner = directory / 'BattleOwnerTest.java'
    # Registration and profiling probes use live providers. Removing a particular
    # hero or item must not require editing an unrelated infrastructure test.
    heroes = [key for key, (kind, folder, meta) in rows.items()
              if kind == 'hero' and len(meta['skills']) > 1 and components(folder)]
    item = next(key for key, (kind, folder, meta) in rows.items()
                if kind == 'item' and meta['skills'] and components(folder))
    first, foreign, temporary = heroes[0], heroes[-1], heroes[1]
    fixtures = dict(ROSTER=first, FOREIGN=foreign, COPY=temporary, ITEM=item,
                    FOREIGN_A=rows[foreign][2]['skills'][0], FOREIGN_B=rows[foreign][2]['skills'][1],
                    ITEM_KEY=rows[item][2]['skills'][0])
    lines = ['package io.github.fenghanyue.dotareplay;', '', 'final class BattleOwnerTest {']
    lines.extend(f'    static final String {name} = {identifier(key)};' for name, key in fixtures.items())
    lines.append('    public static void main(String[] args) throws Exception {')
    for target in targets:
        if not re.fullmatch('[a-zA-Z][a-zA-Z0-9]*Test', target.stem):
            raise ValueError(f'Invalid test class {target}')
        lines.append(f'        {target.stem}.main(args);')
    lines += ['    }', '}', '']
    runner.write_text('\n'.join(lines), encoding='utf8')
    return runner


def sources(directory, tests=False):
    rows = manifests()
    files = [HERE / 'ReplayExport.java', HERE / 'FrameDelta.java', *sorted(HERE.glob('Battle*.java'))]
    for part in ('battle', 'replay'):
        files.extend(sorted((HERE / part).rglob('*.java')))
    for _, folder, _ in rows.values():
        files.extend(p for p in sorted(folder.glob('*.java')) if tests or not p.name.endswith('Test.java'))
    files.extend(sorted((BATTLE / 'events' / 'events_legacy').glob('Unknown*.java')))
    if tests:
        files.append(owner_tests(directory, [p for p in files if p.name.endswith('Test.java')], rows))
        # World event and cross-source scenarios are independent integration
        # entries. The reduced installation still runs every installed owner.
        files.extend(sorted((BATTLE / 'events').glob('*/*Test.java')))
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
