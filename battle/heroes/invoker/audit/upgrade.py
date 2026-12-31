"""Invoker's Scepter can be active before an orb has been selected."""
from pathlib import Path

COLUMN = '祈求者待选'


def needs_probe(flags, now):
    return bool(flags & 2) and (flags ^ now) == 2


def explain(data, cast, observation):
    if observation != ('true', '0'):
        return None
    skill = data['battle']['names'][cast[1]]
    return f'{skill}@{cast[0]}#{cast[8]}'


def observations():
    with Path(__file__).with_name('choices.tsv').open(encoding='utf8') as stream:
        if next(stream).strip() != 'id\ttick\tslot\tunit\thas_scepter\torb_id':
            raise ValueError('Unexpected Invoker observation columns')
        for line in stream:
            match, tick, slot, unit, active, choice = line.rstrip('\n').split('\t')
            if active != 'true' or choice != '0':
                raise AssertionError(f'Wrong orb selection at {match} tick {tick}, {slot}/{unit}')
            yield match, line.rstrip('\n')
