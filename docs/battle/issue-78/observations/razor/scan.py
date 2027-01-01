"""Read only the raw link keys that can enter this deferred input batch.

This selects a superset of possible overlaps. Eligibility and visibility
are checked separately by the original and current players.
"""
from collections import defaultdict
from pathlib import Path
import json
import mmap
import sys


def source_for(skill, modifier):
    if modifier != 'modifier_' + skill:
        return
    if skill in ('keeper_of_the_light_will_o_wisp', 'keeper_of_the_light_spirit_form'):
        return 110, 'keeper_of_the_light'
    if skill == 'lina_flame_cloak':
        return 110, 'lina'
    if skill == 'razor_eye_of_the_storm':
        return 110, 'razor'
    if skill == 'alchemist_chemical_rage':
        return 110, 'alchemist'


def field(data, key, offset=0):
    marker = ('"' + key + '":').encode()
    start = data.find(marker, offset)
    if start < 0:
        raise ValueError(key)
    start += len(marker)
    size = 4096
    while True:
        try:
            return json.JSONDecoder().raw_decode(data[start:start + size].decode())[0]
        except (json.JSONDecodeError, UnicodeDecodeError):
            if start + size >= len(data):
                raise
            size *= 2


def packets(path):
    result = defaultdict(list)
    with path.open('rb') as source, mmap.mmap(source.fileno(), 0, access=mmap.ACCESS_READ) as data:
        battle = data.find(b'"battle":{')
        if battle < 0:
            raise ValueError(path)
        names = field(data, 'names', battle)
        roster = field(data, 'heroNames')
        finish = int(field(data, 'duration') * 1000 + 1)
        for i, row in enumerate(field(data, 'links', battle)):
            if not 0 <= row[8] < len(names):
                continue
            skill = names[row[8]]
            group = source_for(skill, names[row[2]])
            if group:
                priority, owner = group
                end = row[9] if len(row) > 9 and row[9] >= 0 else finish
                result[priority].append([i, row[0], end, skill, owner])
    for priority, rows in result.items():
        order = dict.fromkeys(roster + [row[4] for row in rows])
        owners = [owner for owner in order if any(row[4] == owner for row in rows)]
        if len(owners) < 2:
            continue
        overlaps = []
        for i, a in enumerate(rows):
            for b in rows[i+1:]:
                if a[4] == b[4]:
                    continue
                start, end = max(a[1], b[1]), min(a[2], b[2])
                if start < end:
                    swapped = owners.index(a[4]) > owners.index(b[4])
                    overlaps.append([a[0], b[0], start, end, swapped])
        yield dict(match=path.stem, priority=priority, owners=owners, rows=rows, overlaps=overlaps)


def main(directory):
    files = sorted(directory.glob('[0-9]*.json'))
    if len(files) != 165:
        raise ValueError('expected the 165 archived baseline exports')
    for path in files:
        for result in packets(path):
            print(json.dumps(result, separators=(',', ':')))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
