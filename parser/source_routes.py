"""Assemble replay source subscriptions as exact-key lookups, per signal type."""
import json
import re

TYPES = {
    'particleSource': 'String', 'linearSource': 'String', 'launchSource': 'String', 'measurement': 'String', 'bonusSource': 'String',
    'connection': 'String', 'pulse': 'String', 'line': 'String', 'summon': 'String',
    'toggle': 'String', 'radiusPoint': 'int', 'attached': 'boolean', 'motion': 'boolean',
    'control': 'boolean', 'ward': 'boolean', 'displacement': 'boolean',
    'soundSource': 'String', 'distinctUnit':'String', 'observedResource': 'String', 'entitySource': 'String', 'modifierSource': 'String',
    'talent': 'String', 'equivalent': 'String', 'resourceOwner': 'String'
}


def literal(value, java_type):
    if java_type == 'String':
        if not isinstance(value, str) or not re.fullmatch('[a-zA-Z0-9_]+', value):
            raise ValueError(f'Invalid resource name {value!r}')
    elif type(value) is not {'boolean': bool, 'int': int}[java_type]:
        raise ValueError(f'{value!r} is not {java_type}')
    return json.dumps(value)


def routes(rows):
    definitions, named = {}, {k: {} for k in TYPES}
    prefixes = {k: {} for k in TYPES}
    for key, (kind, folder, data) in rows.items():
        providers = list(folder.glob('*Definition.java'))
        if providers:
            if len(providers) != 1:
                raise ValueError(f'Ambiguous rules for {key}')
            definitions[key] = providers[0].stem
        signals = folder / 'signals.json'
        if not signals.exists():
            continue
        for event, cases in json.loads(signals.read_text(encoding='utf8')).items():
            table = prefixes if event.endswith('Prefix') else named
            name = event.removesuffix('Prefix')
            if name not in TYPES:
                raise ValueError(f'Unknown signal {event} in {folder}')
            for resource, target in cases.items():
                if resource in table[name]:
                    raise ValueError(f'Ambiguous {event} subscription to {resource}')
                if TYPES[name] == 'String' and target != key and target not in data['skills']:
                    raise ValueError(f'Misplaced {event} subscription to {resource} in {folder}')
                table[name][resource] = target
    changed = [k for k, v in named["entitySource"].items() if rows[v][2].get("observeUpdates")]
    pattern = "(?:" + "|".join(changed) + ")" if changed else "(?!)"
    yield f'    static final String UPDATE_CLASSES = {json.dumps(pattern)};'
    watches = [(key, meta['watchInventory']) for key, (_, _, meta) in rows.items()
               if 'watchInventory' in meta]
    if len(watches) > 1:
        raise ValueError('Multiple watchers for one dedicated inventory channel')
    owner, item = watches[0] if watches else (None, None)
    yield f'    static final String WATCH_OWNER = {json.dumps(owner)}, WATCH_SLOT = {json.dumps(item)};'
    yield '    static BattleDefinition definition(String id) {'
    yield '        if (id != null) switch (id) {'
    for owner, provider in definitions.items():
        yield f'            case {literal(owner, "String")}: return {provider}.INSTANCE;'
    yield '        }'
    yield '        return UnknownDefinition.INSTANCE;'
    yield '    }'
    for event, result in TYPES.items():
        missing = {'String': 'null', 'int': '1', 'boolean': 'false'}[result]
        if event == 'soundSource':
            yield '    static String soundSource(int hash){'
            yield '        switch(hash){'
            for key, value in named[event].items():
                code = int(key)
                if not 0 <= code < (1 << 32):
                    raise ValueError(f'Invalid sound code {key!r}')
                yield f'            case (int){code}L: return {literal(value, "String")};'
            yield '            default: return null;'
            yield '        }'
            yield '    }'
            continue
        yield f'    static {result} {event}(String name) {{'
        yield f'        if (name == null) return {missing};'
        for keyword, value in sorted(prefixes[event].items(), key=lambda item: -len(item[0])):
            yield f'        if (name.startsWith({literal(keyword, "String")})) return {literal(value, result)};'
        yield '        switch (name) {'
        for keyword, value in named[event].items():
            yield f'            case {literal(keyword, "String")}: return {literal(value, result)};'
        yield f'            default: return {missing};'
        yield '        }'
        yield '    }'
