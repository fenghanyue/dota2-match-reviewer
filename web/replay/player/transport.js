// Animation frames, playback speed, pause and frame stepping. Time changes go through seek.
function playbackTransport(record, match, cursor, selection, world, seek, resume) {
  let timer = null,
    speed = 1;
  function stop() {
    if (timer !== null) cancelAnimationFrame(timer);
    timer = null;
    $('#play').innerHTML = icon('play');
    $('#play').setAttribute?.('aria-label', '播放');
  }
  let pressed = null;
  function play() {
    if (timer !== null) {
      stop();
      resume.persistResume(true);
      return;
    }
    if (cursor.time >= match.endTime()) seek(0);
    const start = performance.now(),
      base = cursor.time;
    let lastFrame = start;
    $('#play').innerHTML = icon('pause');
    $('#play').setAttribute('aria-label', '暂停');
    function runTick(now) {
      if (pressed === null && now - lastFrame >= (world.model?.enhanced ? 28 : 80)) {
        const to = base + ((now - start) / 1000) * speed;
        lastFrame = now;
        seek(world.model?.playbackTime(cursor.time, to, selection.side) ?? to);
        if (cursor.time >= match.endTime()) {
          stop();
          resume.persistResume(true);
          return;
        }
      }
      timer = requestAnimationFrame(tick);
    }
    function tick(now) {
      if (!ReplayProfile.enabled) return runTick(now);
      const token = ReplayProfile.enter('player.play');
      try {
        return runTick(now);
      } finally {
        ReplayProfile.leave(token);
      }
    }
    timer = requestAnimationFrame(tick);
  }
  function frameStep(delta) {
    stop();
    if (world.model?.enhanced) {
      const rate = 1000 / record.data.tickMs;
      if (valid(rate) && rate > 0) {
        seek(Math.round(((Math.round(cursor.time * rate) + delta) * 1000) / rate) / 1000);
        return;
      }
    }
    const i = clamp(cursor.index + delta, 0, record.frames.length - 1);
    seek(record.frames[i][1], i);
  }
  function hold(pointer) {
    pressed = pointer;
  }
  function release(pointer) {
    if (pressed === pointer) pressed = null;
  }
  function rate(n) {
    speed = n;
    setText('#speed', speed + '×');
  }
  function chooseRate() {
    stop();
    review.show(
      '播放倍速',
      '<div class="speedpicker">' +
        [0.25, 0.5, 1, 2].map(x => review.btn(x + '×', 'rate:' + x, '', speed === x ? 'primary' : '')).join('') +
        '</div>'
    );
  }
  return {
    get seeker() {
      return seek;
    },
    set seeker(next) {
      seek = next;
    },
    stop,
    play,
    frameStep,
    hold,
    release,
    chooseRate,
    rate,
    get timer() {
      return timer;
    },
    get speed() {
      return speed;
    },
    set speed(n) {
      speed = n;
    }
  };
}
