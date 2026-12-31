"""Packet-level validation for the nine original Winter Wyvern games."""
from pathlib import Path
import tempfile

STREAM = 'edda'
HELP = 'Read packet changes for all nine Winter Wyvern matches into a separate directory'
MATCHES = '9166189909 9166249957 9166249995 9166522882 9166799954 9167091610 9167599490 9169039906 9169199981'.split()


def save(directory, match, text):
    lines = [line.split('\t') for line in text.splitlines()]
    if not lines or any(len(r) != 17 or r[0] != match for r in lines):
        raise ValueError(f'Unexpected packet changes for match {match}')
    (directory / (match + '.tsv')).write_text(text, encoding='utf8')
    print(match, len(lines), 'Wyvern changes', flush=True)


def test():
    match = MATCHES[0]
    record = '\t'.join([match, *map(str, range(16))]) + '\n'
    with tempfile.TemporaryDirectory() as folder:
        out = Path(folder)
        save(out, match, record)
        for bad in ['', record.rstrip().rsplit('\t', 1)[0], record.replace(match, MATCHES[1]), record + '\n']:
            try:
                save(out, match, bad)
            except ValueError:
                continue
            raise AssertionError('Malformed book evidence accepted')
        if (out / (match + '.tsv')).read_text(encoding='utf8') != record:
            raise AssertionError('Packet stream changed')
