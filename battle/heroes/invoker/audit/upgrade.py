"""Invoker's Scepter can be active before an orb has been selected."""
COLUMN = '祈求者待选'


def needs_probe(flags, now):
    return bool(flags & 2) and (flags ^ now) == 2


def explain(data, cast, observation):
    if observation != ('true', '0'):
        return None
    skill = data['battle']['names'][cast[1]]
    return f'{skill}@{cast[0]}#{cast[8]}'
