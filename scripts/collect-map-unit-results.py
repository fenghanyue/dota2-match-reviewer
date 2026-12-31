"""Assemble measure-map-units.py inputs from complete, recorded runner jobs."""
import argparse
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent / 'battle-tests'))
from map_units.stage import collect


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--samples', type=Path, required=True, help='merged 133-match measure tables')
    parser.add_argument('--units', type=Path, required=True, help='merged 14-match measure tables')
    parser.add_argument('--results', type=Path, action='append', required=True,
                        help='runner output with plan.json and results.ndjson, repeat for raw/real/historical')
    parser.add_argument('--retry', type=Path, action='append', default=[],
                        help='explicit repeats of unsuccessful jobs, keeping the exact same ids')
    parser.add_argument('--out', type=Path, required=True, help='new work directory')
    args = parser.parse_args()
    audit = collect({'samples': args.samples, 'units': args.units}, args.results, args.retry, args.out)
    print('Collected', audit['counts'], 'explicit repeats', len(audit['retries']))


if __name__ == '__main__':
    main()
