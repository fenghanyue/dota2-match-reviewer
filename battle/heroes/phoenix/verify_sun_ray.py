"""Byte audit for the seven forward Sun Ray references in 9165190982.

Input one is the original compact 13d3fb0 export. Compare the revised export
to that exact byte stream with only the seven invalid cast indices unbound.
Do not rewrite keys, coordinates, floating point values or the timeline.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

MATCH = '9165190982'
BASE = '26b1d87786d77dfbf3d773bebb169eab99502dfeb9256688d683f677cdab8feb'
# Zero-based cue index, original cast id, point count.
REFERENCES = [
    (85, 999, 40), (109, 1318, 78), (117, 1375, 76), (162, 2113, 4),
    (200, 2375, 61), (209, 2413, 42), (238, 2883, 7),
]


def compact(row):
    return json.dumps(row, separators=(',', ':')).encode('utf8')


def verify(before, actual):
    if sha256(before).hexdigest() != BASE:
        raise ValueError(f'Expected the unmodified 13d3fb0 compact export of {MATCH}')
    battle = before.index(b'"battle":')
    decoder = json.JSONDecoder()

    def field(name):
        tag = compact(name) + b':'
        offset = before.index(tag, battle) + len(tag)
        return decoder.raw_decode(before[offset:].decode('utf8'))[0]

    cues, names, casts = field('phoenixCues'), field('names'), field('casts')
    if len(cues) != 243:
        raise ValueError('Missing Phoenix observations')
    changes = []
    cursor = before.index(b'"phoenixCues":', battle)
    expected = bytearray(before[:cursor])
    for index, row in enumerate(cues):
        if row[2] != 1 or row[3] < 0:
            continue
        cast = casts[row[3]]
        if cast[0] <= row[0]:
            continue
        if (names[cast[1]] != 'phoenix_sun_ray' or cast[0] - row[0] != 33
                or row[4] != cast[2] or row[5] != cast[5] or len(row[10]) % 6):
            raise ValueError(f'Unexpected forward reference in cue {index + 1}')
        original = compact(row)
        start = before.index(original, cursor)
        prefix = compact(row[:3])[:-1] + b','
        link = start + len(prefix)
        end = link + len(str(row[3]))
        if before[link:end + 1] != str(row[3]).encode('ascii') + b',':
            raise ValueError(f'Unexpected cast index encoding at {link}')
        expected.extend(before[cursor:link])
        expected.extend(b'-1')
        cursor = end
        changes.append(dict(index=index, fromMs=row[0], endMs=row[1], ref=row[3],
                            castMs=cast[0], actor=row[4], handle=row[5], skill=names[cast[1]],
                            samples=len(row[10]) // 6, trackSha=sha256(compact(row[10])).hexdigest()))
    expected.extend(before[cursor:])
    if [(c['index'], c['ref'], c['samples']) for c in changes] != REFERENCES:
        raise ValueError('Unexpected Sun Ray evidence')
    if expected != actual:
        raise ValueError(f'Expected only the seven unbound indices, actual SHA-256 {sha256(actual).hexdigest()}')
    return dict(id=MATCH, bytesBefore=len(before), bytesAfter=len(actual), shaBefore=BASE,
                shaAfter=sha256(actual).hexdigest(), otherBytesEqual=True, changes=changes)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline', type=Path)
    parser.add_argument('exported', type=Path)
    args = parser.parse_args()
    print(json.dumps(verify(args.baseline.read_bytes(), args.exported.read_bytes()), separators=(',', ':')))
