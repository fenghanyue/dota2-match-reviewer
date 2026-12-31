"""Join independent DEM checks and the two measure-battle reports.

Run with WORK and an output directory. WORK contains main/ and units/ reports,
proof/, shots/, echoes/, objects/, connections/, orders/, strikes/ and blocks/
results and clock/ comparisons to v0.7.0.
See docs/battle/full-map/README.md for the reproducible commands.
"""
import argparse
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent / 'battle-tests'))
from map_units.collect import generate
from map_units.registry import Registry


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path, nargs='?')
    parser.add_argument('output', type=Path, nargs='?')
    parser.add_argument('--self-test', action='store_true')
    parser.add_argument('--owner', action='append')
    args = parser.parse_args()
    if args.self_test:
        Registry(args.owner).test()
        return
    if args.owner or not args.output:
        parser.error('Provide the original WORK and OUTPUT directories or use --self-test')
    generate(args.work, args.output)


if __name__ == '__main__':
    main()
