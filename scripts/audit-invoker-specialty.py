#!/usr/bin/env python3
"""Summarize Invoker-only facts on the pinned 7.42 DEM corpus.

Usage: python3 scripts/audit-invoker-specialty.py NEW_EXPORTS BASELINE_EXPORTS
Counts are evidence rows, not player targets or total ability damage.
"""
from pathlib import Path
import runpy

if __name__ == '__main__':
    runpy.run_path(str(Path(__file__).resolve().parents[1] / 'battle/heroes/invoker/audit/specialty.py'), run_name='__main__')
