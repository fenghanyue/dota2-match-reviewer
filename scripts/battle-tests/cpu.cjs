// Node's process.cpuUsage() excludes the processes it waits on. Linux records
// their user and system ticks in fields 16 and 17, including descendants reaped
// by each child. Collect both components around exactly one sequential job.
'use strict';
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');

function readChildren(line) {
  // comm can contain spaces, line breaks and literal closing parentheses.
  const end = line.lastIndexOf(')');
  if (end < 0) return null;
  const fields = line.slice(end + 1).trim().split(/\s+/);
  const ticks = [fields[13], fields[14]].map(Number);
  return ticks.every(v => Number.isSafeInteger(v) && v >= 0) ? ticks : null;
}

function childTicks() {
  try {
    return readChildren(fs.readFileSync('/proc/self/stat', 'utf8'));
  } catch {
    return null;
  }
}

function frequency() {
  if (process.platform !== 'linux') return null;
  const answer = spawnSync('getconf', ['CLK_TCK'], {encoding: 'utf8'});
  const hz = Number(answer.stdout);
  return answer.status === 0 && Number.isSafeInteger(hz) && hz > 0 ? hz : null;
}

function delta(start, end, hz, runner) {
  const complete = Boolean(hz && start && end && end[0] >= start[0] && end[1] >= start[1]);
  const childUserTicks = complete ? end[0] - start[0] : null;
  const childSystemTicks = complete ? end[1] - start[1] : null;
  const userSeconds = complete ? runner.user / 1e6 + childUserTicks / hz : null;
  const systemSeconds = complete ? runner.system / 1e6 + childSystemTicks / hz : null;
  return {
    complete, ticksPerSecond: hz, runnerUserUs: runner.user, runnerSystemUs: runner.system,
    childUserTicks, childSystemTicks, userSeconds, systemSeconds,
    seconds: complete ? userSeconds + systemSeconds : null
  };
}

function meter() {
  // Query the platform once before timing so the helper isn't charged to a job.
  const hz = frequency();
  return () => {
    const start = hz && childTicks(), runner = process.cpuUsage();
    return () => delta(start, hz && childTicks(), hz, process.cpuUsage(runner));
  };
}

module.exports = {meter, readChildren, delta};
