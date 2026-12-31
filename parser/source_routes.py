"""Assemble replay source subscriptions as exact-key lookups, per signal type."""
import json
import re

TYPES = {
    'measurement': 'String', 'bonusSource': 'String',
    'connection': 'String', 'pulse': 'String', 'line': 'String', 'summon': 'String',
    'toggle': 'String', 'radiusPoint': 'int', 'attached': 'boolean', 'motion': 'boolean',
    'control': 'boolean', 'ward': 'boolean', 'displacement': 'boolean',
    'talent': 'String', 'equivalent': 'String', 'resourceOwner': 'String'
}


def literal(value, java_type):
    if java_type == 'String':
        if not isinstance(value, str) or not re.fullmatch('[a-z0-9_]+', value):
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
    yield '    static BattleDefinition definition(String id) {'
    yield '        if (id != null) switch (id) {'
    for owner, provider in definitions.items():
        yield f'            case {literal(owner, "String")}: return {provider}.INSTANCE;'
    yield '        }'
    yield '        return UncataloguedDefinition.INSTANCE;'
    yield '    }'
    for event, result in TYPES.items():
        missing = {'String': 'null', 'int': '1', 'boolean': 'false'}[result]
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
