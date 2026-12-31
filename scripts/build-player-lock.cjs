// One writer per checkout. Publish a nonempty directory atomically so a
// second process never has to guess whether the owner PID is still being
// written. A unique filename prevents an old waiter releasing a newer lock.
'use strict';
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const pause = new Int32Array(new SharedArrayBuffer(4));
const lock = path.resolve(__dirname, '../.battle-player-lock');

function release(directory, token) {
  if (token) {
    try {
      fs.unlinkSync(path.join(directory, token));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  try {
    fs.rmdirSync(directory);
  } catch (error) {
    if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(error.code)) throw error;
  }
}

function owner() {
  let token;
  try {
    [token] = fs.readdirSync(lock);
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  if (!token) return release(lock);
  const found = /^(\d+)-(\d+)-[\w-]+$/.exec(token);
  if (!found) throw Error('Invalid player lock owner in ' + lock);
  const pid = Number(found[1]);
  if (Number(found[2]) < Date.now() - os.uptime() * 1000 - 2000) return release(lock, token);
  try {
    process.kill(pid, 0);
  } catch (error) {
    if (error.code === 'ESRCH') return release(lock, token);
  }
  return pid;
}

function withWriter(callback) {
  const pending = fs.mkdtempSync(lock + '-');
  const token = process.pid + '-' + Date.now() + '-' + path.basename(pending).slice(-6);
  const until = Date.now() + 180000;
  let acquired = false;
  try {
    fs.writeFileSync(path.join(pending, token), '');
    while (!acquired) {
      try {
        fs.renameSync(pending, lock);
        acquired = true;
      } catch (error) {
        if (!['EEXIST', 'ENOTEMPTY', 'EACCES', 'EPERM'].includes(error.code)) throw error;
        if (['EACCES', 'EPERM'].includes(error.code) && !fs.existsSync(lock)) throw error;
        const pid = owner();
        if (!pid) continue;
        if (Date.now() > until) throw Error('Timed out waiting for player build PID ' + pid + ' at ' + lock);
        Atomics.wait(pause, 0, 0, 80);
      }
    }
    return callback();
  } finally {
    release(acquired ? lock : pending, token);
  }
}

module.exports = {withWriter, busy: () => fs.existsSync(lock)};
