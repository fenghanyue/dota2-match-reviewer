register(
  'kez',
  {
    drawOrder: 50
  },
  ({validKey, finite}) => {
    // Kez uses both sets of buttons in one fight. Build independent timelines
    // for weapon, modifier, particle and motion evidence once per replay.
    const overlay = (() => {
      'use strict';

      const swap = 'kez_switch_weapons',
        echo = 'kez_echo_slash',
        claw = 'kez_grappling_claw',
        rush = 'kez_falcon_rush',
        dance = 'kez_raptor_dance',
        veil = 'kez_ravens_veil',
        blade = 'kez_kazurai_katana',
        sai = 'kez_shodo_sai',
        cancel = 'kez_shodo_sai_parry_cancel',
        toss = 'kez_talon_toss';
      const skills = [swap, echo, claw, rush, dance, veil, blade, sai, toss];
      const guard = 'modifier_' + sai + '_parry',
        mark = 'modifier_' + sai + '_mark',
        pull = 'modifier_' + claw + '_movement',
        immune = 'modifier_' + dance + '_immune',
        smoke = 'modifier_' + veil + '_buff',
        blind = 'modifier_' + veil + '_blind',
        rushing = 'modifier_' + rush,
        stab = 'modifier_kez_katana_shard_debuff',
        flutter = 'modifier_' + swap + '_flutter_';
      const active = new Map([
        [guard, sai],
        [mark, sai],
        [pull, claw],
        [immune, dance],
        [smoke, veil],
        [blind, veil],
        [rushing, rush],
        [stab, blade]
      ]);
      const stun = k => k === 'modifier_bashed' || k === 'modifier_stunned';
      function replaces(s) {
        return (
          s.actor === 'kez' &&
          !s.stolen &&
          s.skill !== toss &&
          (s.kind.startsWith('modifier_kez_') || (stun(s.kind) && [blade, sai, veil].includes(s.skill)))
        );
      }
      const valid = h => Number.isInteger(h) && h > 0 && h < 16777215;
      const pt = xy => xy.length === 2 && xy.every(x => Number.isFinite(x) && x > 0 && x < 32768);
      function create({
        rows,
        data,
        b,
        statuses,
        cfg,
        castKey,
        Intervals,
        hero,
        known,
        own,
        visible,
        showCast,
        allowedKey,
        allowed,
        p,
        millis,
        last
      }) {
        const actor = data.heroNames.indexOf('kez');
        if (actor < 0) return;
        const cues = new Intervals(),
          changes = [],
          end = millis(data.duration) + 1,
          states = new Map();
        const live = c => c?.[2] === actor && !(c[10] & (1 | 32 | 256));
        // Sample the exposed ability set, never cooldowns or switch parity.
        // Flutter is an instantaneous switch signal, not the weapon lifetime.
        let prior;
        for (const frame of data.frames) {
          const buttons = frame[2]?.[actor]?.[9];
          if (!Array.isArray(buttons)) continue;
          const sword = buttons.some(r => r?.[0] === echo),
            fork = buttons.some(r => r?.[0] === rush);
          if (sword === fork) continue;
          const weapon = sword ? 'katana' : 'sai';
          if (prior !== weapon) changes.push([Math.max(0, millis(frame[1])), weapon]);
          prior = weapon;
        }
        const family = (j, k) => j + ':' + k;
        function state(target, kind, key, from, to, normal, mask, handle) {
          if (kind === flutter + 'sai' || kind === flutter + 'katana') {
            if (target === actor && key === swap) changes.push([from, kind.slice(flutter.length)]);
            return;
          }
          if (active.get(kind) !== key && !(stun(kind) && (key === sai || key === blade || key === veil))) return;
          if ((target === actor) !== [guard, pull, immune, smoke, rushing].includes(kind)) return;
          if (!key || !(to > from) || ![from, to].every(Number.isSafeInteger)) return;
          const life = b.life[target] || [],
            i = last(life, from);
          if (i >= 0 && life[i + 3] === 0) to = Math.min(to, life[i + 2]);
          const s = {
              target,
              kind,
              key,
              from,
              to,
              normal,
              mask,
              handle
            },
            id = family(target, kind);
          if (!states.has(id)) states.set(id, []);
          states.get(id).push(s);
        }
        for (const r of rows.links) {
          const key = cfg(r[8]),
            kind = cfg(r[2]);
          if (
            r[3] !== actor ||
            !key?.startsWith('kez_') ||
            !data.heroNames[r[1]] ||
            ![r[6], r[7], r[11]].every(valid) ||
            (r[1] === actor) !== (r[6] === r[7])
          )
            continue;
          const stop = r[9] === -1 ? (r[10] > 0 ? Math.min(end, r[0] + r[10]) : end) : r[9];
          state(r[1], kind, key, r[0], stop, r[10], r[12], r[6]);
        }
        // A legacy export can keep the actual log transitions even when the
        // private movement modifier or control-point geometry is unavailable.
        for (const list of statuses)
          for (const s of list) {
            if (s.actor !== 'kez' || s.stolen || !s.skill?.startsWith('kez_')) continue;
            const from = Math.max(0, millis(s.from)),
              to = Number.isFinite(s.end) ? millis(s.end) : end;
            if (states.get(family(s.target, s.kind))?.some(r => r.handle && Math.abs(r.from - from) <= 70)) continue;
            state(
              s.target,
              s.kind,
              s.skill,
              from,
              to,
              Number.isFinite(s.expectedEnd) ? millis(s.expectedEnd) - from : 0,
              s.mask
            );
          }
        changes.sort((a, b) => a[0] - b[0]);
        const weapons = changes.flat(),
          self = k => states.get(family(actor, k)) || [];
        const guards = self(guard),
          pulls = self(pull),
          overlap = (s, t) => s.from <= t && t < s.to;
        const releases = [],
          special = new Map(),
          travel = new Set(),
          rounds = new Map();
        for (const c of rows.casts)
          if (live(c)) {
            const key = castKey(c);
            if (key === cancel) {
              for (const s of guards) if (overlap(s, c[0])) s.to = c[0];
            } else if (key === dance) releases.push(c[0]);
          }
        for (const rows of states.values())
          for (const s of rows) {
            const {target, kind, key, from, to} = s;
            if (kind === mark || kind === guard || kind === pull) continue;
            if (kind === immune && target === actor) {
              // The channel starts on immunity, before the ability log. Its disappearance
              // can pre-empt the channel. A missed cast never schedules strikes.
              const release = releases.find(t => from <= t && t <= from + 1100);
              cues.add('prep', s, from, Math.min(to, release ?? from + 1000));
              continue;
            }
            if (stun(kind) && key === sai) {
              const marked = states
                .get(family(target, mark))
                ?.some(m => m.from === from && (!m.handle || !s.handle || m.handle === s.handle));
              s.parry = !!marked && guards.some(g => overlap(g, from));
            }
            cues.add('state', s, from, kind === blind ? Math.min(to, from + 430) : to);
          }
        for (const z of rows.regions) {
          const c = b.casts[z[2]],
            key = castKey(c),
            origin = z.slice(4, 6),
            axis = z.slice(16, 18);
          if (!live(c) || !(z[9] & 8) || !pt(origin) || z[0] < c[0]) continue;
          const from = z[0],
            radius = z[6];
          if (key === claw && z[9] & 512 && pt(axis) && z[1] > from && z[20] > 0 && z[20] < 8000) {
            const grip = pulls.find(s => s.from >= from && s.from < z[1] + 70 && s.from - from < 1500);
            // Combat and network clocks can differ by a packet. An earlier
            // particle destruction beyond that tolerance breaks the tether.
            const until = grip && grip.to <= z[1] + 70 ? grip.to : z[1];
            if (until <= from || until - from > 4000) continue;
            const target = z[3] === c[7] ? c[3] : -1;
            cues.add(
              'hook',
              {
                key,
                c,
                origin,
                axis,
                target,
                grip,
                z
              },
              from,
              until
            );
            if (grip && until === grip.to && !z[3])
              cues.add(
                'land',
                {
                  key,
                  c
                },
                until,
                until + 340
              );
            travel.add(z[2]);
            special.set(z[2], from);
            continue;
          }
          if (z[3] !== c[5] || !(radius > 0 && radius < 5000) || !(z[9] & 2048)) continue;
          if (key === echo || key === dance) {
            if (key === echo && (!pt(axis) || !(z[9] & 512))) continue;
            const n = rounds.get(z[2]) || 0;
            rounds.set(z[2], n + 1);
            cues.add(
              'wave',
              {
                key,
                c,
                origin,
                axis,
                radius,
                n
              },
              from,
              from + (key === echo ? 285 : 205)
            );
          } else if (key === veil && z[20] > 0 && z[20] < 5000) {
            cues.add(
              'veil',
              {
                key,
                c,
                origin,
                radius,
                speed: z[20]
              },
              from,
              from + Math.ceil((radius * 1000) / z[20])
            );
          } else if (key === sai && pt(axis)) {
            const s = guards.find(x => Math.abs(x.from - from) <= 70);
            if (!s) continue;
            cues.add(
              'guard',
              {
                key,
                c,
                radius,
                vector: axis.map((q, i) => q - origin[i])
              },
              Math.max(from, s.from),
              s.to
            );
          } else continue;
          if (!special.has(z[2])) special.set(z[2], from);
        }
        for (const r of rows.moves) {
          const c = b.casts[r[2]];
          if (
            !live(c) ||
            castKey(c) !== rush ||
            r[3] !== actor ||
            r[0] < c[0] ||
            r[1] <= r[0] ||
            !valid(r[10]) ||
            !pt(r.slice(4, 6)) ||
            !pt(r.slice(6, 8))
          )
            continue;
          if (!self(rushing).some(s => overlap(s, r[0]))) continue;
          cues.add(
            'dash',
            {
              key: rush,
              c,
              r
            },
            r[0],
            r[1] + 250
          );
        }
        function at(out, t, side) {
          const draw = (out.kez = []),
            where = hero(actor, t, side);
          // Keep original log details, Talon Toss and tracked Falcon echoes. Only
          // replace generic drawings whose actual geometry was recovered.
          out.areas = out.areas.filter(a => !special.has(a.cast));
          out.flights = out.flights.filter(a => !travel.has(a.cast));
          out.moves = out.moves.filter(a => a.key !== rush || a.actor !== actor);
          out.channels = out.channels.filter(a => a.key !== dance || a.actor !== actor || !self(immune).length);
          out.casts = out.casts.filter(
            a =>
              a.actor !== actor ||
              (a.key !== cancel &&
                a.key !== swap &&
                !(special.get(a.cast) <= t) &&
                !(a.key === rush && self(rushing).some(s => overlap(s, t))))
          );
          out.hits = out.hits.filter(
            h =>
              h.actor !== actor ||
              (h.key !== blade &&
                h.key !== sai &&
                h.key !== veil &&
                ((h.key !== echo && h.key !== dance) || (p.layers.areas && t - h.at < (h.key === echo ? 285 : 205))) &&
                (h.key !== claw || p.layers.flights))
          );
          for (const h of out.hits)
            if (h.actor === actor && (h.key === echo || h.key === claw)) h.flash = h.kezFlash = true;
          if (where && allowedKey(swap)) {
            const i = last(weapons, t);
            if (i >= 0)
              draw.push({
                kind: 'weapon',
                actor,
                key: swap,
                weapon: weapons[i + 1]
              });
          }
          for (const {kind, row: s, from, end: stop} of cues.at(t)) {
            const {key, c} = s;
            if (!allowedKey(key)) continue;
            if (kind === 'state') {
              const {target, mask} = s,
                point = hero(target, t, side);
              if (
                !p.layers.states ||
                !allowed(p, 'state', s.kind) ||
                !point ||
                (s.kind === smoke && !own(actor, side)) ||
                (!own(target, side) && (!visible(mask, side) || !known(target, from, side)))
              )
                continue;
              const reveal =
                own(actor, side) || (visible(mask, side) && known(actor, from, side) && known(actor, t, side));
              if (!reveal && !own(target, side)) continue;
              const text =
                s.kind === blind
                  ? '致盲'
                  : s.kind === smoke
                    ? '隐身'
                    : s.kind === rushing
                      ? '天隼冲击'
                      : s.kind === stab
                        ? '锁定'
                        : !reveal
                          ? '眩晕'
                          : s.parry
                            ? '招架眩晕'
                            : key === blade
                              ? '背刺眩晕'
                              : '攻击眩晕';
              const remaining = s.normal > 0 && s.kind !== blind ? Math.max(0, s.normal + from - t) : 0;
              draw.push({
                kind,
                key: reveal ? key : null,
                target,
                text,
                remaining,
                from
              });
              continue;
            }
            if (kind === 'prep') {
              if (p.layers.states && where && (own(actor, side) || (visible(s.mask, side) && known(actor, from, side))))
                out.channels.push({
                  key,
                  actor,
                  bar: true,
                  normal: 1000,
                  elapsed: t - from
                });
              continue;
            }
            if (!showCast(c, side, t) || !own(actor, side)) continue;
            const phase = (t - from) / (stop - from);
            if (kind === 'hook') {
              if (!where || !p.layers.flights) continue;
              const {z, grip, target} = s,
                i = last(z[11], t, 4);
              if (z[3] && side !== 'all' && (!visible(z[8], side) || i < 0 || !visible(z[11][i + 3], side))) continue;
              const anchor = target >= 0 ? hero(target, t, side) : i >= 0 ? z[11].slice(i + 1, i + 3) : s.axis;
              if (!anchor || (target >= 0 && !known(target, from, side))) continue;
              const latched = !!grip && t >= grip.from;
              const distance = Math.hypot(anchor[0] - s.origin[0], anchor[1] - s.origin[1]);
              const progress = latched ? 1 : Math.min(1, ((t - from) * z[20]) / 1000 / Math.max(1, distance));
              const tip = anchor.map((q, j) => s.origin[j] + (q - s.origin[j]) * progress);
              draw.push({
                kind,
                key,
                actor,
                cast: z[2],
                where,
                tip,
                latched,
                tree: !z[3],
                target,
                trail: latched ? hero(actor, Math.max(grip.from, t - 150), side) : null
              });
            } else if (kind === 'land') {
              const dest = hero(actor, from, side);
              if (where && dest && p.layers.flights)
                draw.push({
                  kind,
                  key,
                  actor,
                  dest,
                  phase
                });
            } else if (kind === 'dash') {
              const {r} = s,
                target = r[9];
              if (
                !where ||
                !p.layers.flights ||
                (side !== 'all' &&
                  (!visible(r[8], side) || target < 0 || !known(target, from, side) || !known(target, t, side)))
              )
                continue;
              const dest = t >= r[1] ? r.slice(6, 8) : where;
              draw.push({
                kind,
                key,
                actor,
                target,
                origin: r.slice(4, 6),
                dest,
                phase
              });
            } else if (p.layers.areas) {
              if (kind === 'guard') {
                if (where)
                  draw.push({
                    kind,
                    key,
                    actor,
                    origin: where,
                    axis: where.map((q, i) => q + s.vector[i]),
                    radius: s.radius
                  });
              } else if (kind === 'wave') {
                draw.push({
                  kind,
                  key,
                  origin: s.origin,
                  axis: s.axis,
                  radius: s.radius,
                  phase,
                  number: s.n + 1
                });
              } else if (kind === 'veil')
                draw.push({
                  kind,
                  key,
                  origin: s.origin,
                  radius: ((t - from) * s.speed) / 1000,
                  phase
                });
            }
          }
        }
        return {
          at
        };
      }
      function drawChain(path, a, b, tint) {
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          len = Math.hypot(dx, dy);
        if (len < 1) return;
        path([a, b], '#130d0ecc', 3.4);
        path([a, b], tint + 'c4', 1.25);
        const step = 7,
          n = Math.floor(len / step),
          ux = dx / len,
          uy = dy / len,
          pxv = -uy,
          pyv = ux;
        for (let i = 1; i < n; i++) {
          const cx = a[0] + ux * i * step,
            cy = a[1] + uy * i * step,
            lw = i % 2 ? 2.1 : 1.3;
          path(
            [
              [cx - pxv * lw, cy - pyv * lw],
              [cx + pxv * lw, cy + pyv * lw]
            ],
            i % 2 ? '#ffe6d2d8' : tint,
            i % 2 ? 1.25 : 1.05
          );
        }
      }
      function drawHookHead(path, circle, tip, angle, tint) {
        const c = Math.cos(angle),
          s = Math.sin(angle);
        const pt = (x, y) => [tip[0] + x * c - y * s, tip[1] + x * s + y * c];
        const spine = [pt(-7, 0), pt(3.5, 0)];
        const sickle = [pt(3.5, 0), pt(1, 5.2), pt(-4.8, 6.2), pt(-6.2, 3.1)];
        const barb = [pt(1.2, 0), pt(-2.8, -3.8)];
        for (const [stroke, lw] of [
          ['#140d0e', 3.6],
          [tint, 1.85]
        ]) {
          path(spine, stroke, lw);
          path(sickle, stroke, lw);
          path(barb, stroke, lw * 0.9);
        }
        circle(...pt(3.5, 0), 1.5, '#fff4eb');
      }
      function draw({
        scene,
        points,
        ctx,
        px,
        unit,
        size,
        art,
        place,
        reserve,
        free,
        w,
        h,
        pinAnnotation,
        arrow,
        path,
        band,
        circle,
        label,
        zoom
      }) {
        for (const s of scene.kez || []) {
          const pin = points.find(q => q.i === (s.target ?? s.actor));
          if (s.kind === 'weapon') {
            if (!pin || pin.x < 0 || pin.y < 0 || pin.x > w || pin.y > h) continue;
            const sword = s.weapon === 'katana',
              ink = sword ? '#ffcf7b' : '#92f4f7',
              e = size / 2;
            const options = [
              [-e - 20, -e - 3],
              [-e - 20, e - 12],
              [e + 8, e - 12]
            ];
            const spot = options.find(([x, y]) => free(pin.u + x, pin.v + y, 16, 16));
            const shape = sword
              ? 'M3 14L6 11M4 9L8 13M6 10Q13 4 14 2Q14 7 8 11'
              : 'M3 14L10 2M4 6L6 9L10 9M13 14L6 2M12 6L10 9L6 9';
            const html =
              '<svg viewBox="0 0 16 16" role="img" aria-label="' +
              (sword ? '影武长刀' : '翔影之钗') +
              '"><path d="' +
              shape +
              '"/></svg>';
            if (spot) {
              const x = pin.u + spot[0],
                y = pin.v + spot[1];
              place('kezWeapon', x, y, html, 'color:' + ink);
              reserve(x, y, 16, 16);
            } else pinAnnotation(pin, 16, 16, 'kezWeapon', html, 'color:' + ink, false, true);
          } else if (s.kind === 'state' && pin) {
            const value = s.remaining ? ' ' + Math.max(0.1, s.remaining / 1000).toFixed(1) + '秒' : '';
            const ink = s.key === rush ? '#8af5fc' : s.key === veil ? '#d9b8ff' : '#ffcf86';
            const caption = s.text + value,
              icon = s.key ? art(s.key) : '';
            const html = icon + '<b>' + caption + '</b>';
            const width = 12 + (icon ? 20 : 0) + s.text.length * 11 + value.length * 7;
            if (
              !pinAnnotation(
                {
                  ...pin,
                  anchorColor: ink
                },
                width,
                21,
                'battleLabel kezState',
                html,
                '--accent:' + ink,
                false,
                true
              )
            )
              label(s.key || veil, [pin.u, pin.v], 1, -1, icon, caption, ink);
          } else if (s.kind === 'wave') {
            const start = px(s.origin),
              r = s.radius * unit;
            ctx.save();
            ctx.globalAlpha = 1 - s.phase * 0.65;
            if (s.key === echo) {
              const tip = px(s.axis);
              band(start, tip, r, r, s.number === 1 ? '#ffd585' : '#8df7ff');
              if (zoom >= 2) label(echo, tip, 4, 1, '', s.number === 1 ? '首刀' : '回音 ' + (s.number - 1), '#fff3cb');
            } else {
              circle(...start, r, '#ffae4924', '#ffdc86', 2);
              circle(...start, r * (0.6 + 0.37 * s.phase), null, '#fff1c7', 1.2, [5, 4]);
              if (zoom >= 2) label(dance, start, 3, -1.1, art(dance), '猛禽之舞 ' + s.number, '#ffdd9c');
            }
            ctx.restore();
          } else if (s.kind === 'veil') {
            const start = px(s.origin),
              r = s.radius * unit;
            ctx.save();
            ctx.globalAlpha = Math.min(1, (1 - s.phase) * 7);
            circle(...start, r, '#9584e013', '#bfa6ffad', 2.2);
            circle(...start, r * 0.91, null, '#aa98ee72', 2.4, [4, 5]);
            ctx.restore();
          } else if (s.kind === 'guard') {
            const a = px(s.origin),
              b = px(s.axis),
              angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
            const r = Math.max(size / 2 + 8, s.radius * unit);
            ctx.beginPath();
            ctx.moveTo(...a);
            ctx.arc(...a, r, angle - Math.PI / 2, angle + Math.PI / 2);
            ctx.closePath();
            ctx.fillStyle = '#80f1ff3d';
            ctx.fill();
            ctx.strokeStyle = '#84f5ff';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            arrow(a, [a[0] + r * Math.cos(angle), a[1] + r * Math.sin(angle)], '#c0fcff', 1.7);
          } else if (s.kind === 'hook') {
            // On contact, stop at the visible rim of a displaced portrait. The
            // underlying hook and travel samples retain their world coordinates.
            const attached = s.latched && pin,
              body = points.find(q => q.i === s.actor);
            const a = attached && body ? [body.u, body.v] : px(s.where),
              tip = attached ? [pin.u, pin.v] : px(s.tip);
            const ink = s.latched ? '#ffe797' : '#daf7ff',
              angle = Math.atan2(tip[1] - a[1], tip[0] - a[0]);
            const edge = size / 2 + 3,
              head = attached ? [tip[0] - edge * Math.cos(angle), tip[1] - edge * Math.sin(angle)] : tip;
            if (s.trail) arrow(px(s.trail), a, '#ffcc76', 2.2);
            drawChain(path, a, head, ink);
            drawHookHead(path, circle, head, angle, ink);
            if (s.latched) {
              circle(...tip, attached ? edge : 6, attached ? null : '#1d160b63', ink, 1.6);
              if (zoom >= 2) label(claw, tip, 3, -0.9, art(claw), s.tree ? '挂树' : '抓住', ink);
            }
          } else if (s.kind === 'land') {
            circle(...px(s.dest), size / 2 + 4 + s.phase * 8, null, '#ffe797', 1.8, [5, 3]);
          } else if (s.kind === 'dash') {
            const a = px(s.origin),
              b = px(s.dest);
            const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const f = length > size / 2 + 8 ? 1 - (size / 2 + 2) / length : 1;
            path([a, b], '#07383f', 4);
            path([a, b], '#85fcff', 2);
            arrow(
              a,
              a.map((x, i) => x + (b[i] - x) * f),
              '#85fcff',
              2
            );
            if (pin) circle(pin.u, pin.v, size / 2 + 3, null, '#85fcff', 1.4, [4, 3]);
          }
        }
      }
      return {
        skills,
        create,
        draw,
        replaces
      };
    })();
    const recommended = new Set([
      'kez_echo_slash',
      'kez_falcon_rush',
      'kez_grappling_claw',
      'kez_kazurai_katana',
      'kez_raptor_dance',
      'kez_ravens_veil',
      'kez_shodo_sai',
      'kez_switch_weapons',
      'kez_talon_toss'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => preferredState(k) || stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (['modifier_kez_falcon_rush', 'modifier_kez_ravens_veil_buff'].includes(k)) return 'buff';
      if (k === 'modifier_kez_katana_shard_debuff') return 'stun';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (k === 'modifier_kez_talon_toss_silence') return 'silence';
      if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
      if (
        /stun|bashed|shackle|freeze|hexed|sheepstick|cyclone|duel$|tornado$|nightmare$|sleep$|taunt|fear$|knockback/.test(
          k
        )
      )
        return 'stun';
      if (/_silence($|_)|disarm/.test(k)) return 'silence';
      if (/root|ensnare|overgrowth|frostbite|entangle/.test(k)) return 'root';
      return /enrage$|_rage$/.test(k) ? 'buff' : 'other';
    }
    const preferredState = k => k === 'modifier_kez_ravens_veil_blind';
    function open({
      slot,
      visible,
      known,
      frames,
      same,
      millis,
      b,
      allowedKey,
      castKey,
      showCast,
      enhanced,
      data,
      index,
      stateAllowed,
      hero,
      p,
      allowed,
      sourceKnown,
      priority,
      cfg,
      facts,
      worldPoint,
      own,
      decode,
      last,
      sample,
      bearer
    }) {
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstLaunch = new Map();
      function endedEarly([from, end, id, normal, handle, , , source]) {
        return source !== -3 && end - from < normal - 80;
      }
      const targetVisibleUntil = new WeakMap();
      function seenTrackingFlight(row, side, t) {
        const target = row[4],
          from = row[0];
        if (!slot(target) || !visible(row[14], side) || !known(target, from, side) || !known(target, t, side))
          return false;
        if (!targetVisibleUntil.has(row)) {
          let limit = row[1];
          for (
            let i = Replay.frameIndex(frames, from / 1000) + 1;
            i < frames.length && frames[i][1] * 1000 <= limit;
            i++
          )
            if (
              !same(target, side) &&
              (Replay.visible(frames[i][2]?.[target], side) !== true || !known(target, millis(frames[i][1]), side))
            ) {
              limit = millis(frames[i][1]);
              break;
            }
          targetVisibleUntil.set(row, limit); // only ever queried by the caster's team
        }
        return t < targetVisibleUntil.get(row);
      }
      const trackCache = new WeakMap();
      function acceptChannel(r, side) {
        const c = b.casts[r[2]];
        return allowedKey(castKey(c), c[2], c) && showCast(c, side, r[0]);
      }
      function onStatuses(s) {
        const from = millis(s.from);
        if (enhanced && validKey(s.kind)) {
          const end = millis(finite(s.end) ? s.end : data.duration);
          index.add('state', s, Math.max(0, from), end, 0);
          if (s.switchCast != null) {
            switchEnds.set(s.switchCast, end);
            index.add('toggle', s, from + castDuration(s.skill), end, s.switchCast);
          } else if (s.openingSwitch) index.add('toggle', s, 0, end, null);
          if (s.purged && !s.quietPurge && finite(s.removed))
            index.add('purge', s, millis(s.removed), millis(s.removed) + 450);
        }
      }
      function onCasts(c, i) {
        if (!Array.isArray(c) || !castKey(c)) return;
        const at = c[0];
        index.add('cast', c, at, at + castDuration(castKey(c)), i);
      }
      function onActions(a) {
        index.add('action', a, a[0], a[0] + 760);
      }
      function onRegions(r) {
        if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
        index.add('regions', r, r[0], r[1]);
        // A terminal particle proves an effect at a point; it does not
        // prolong the warning or identify any particular victim.
        if (r[9] & 2048) {
          index.add('impact', r, r[0], r[0] + 275);
        } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
      }
      function onFlights(r) {
        index.add('flights', r, r[0], r[1]);
        if (r[5] === 1 && r[6] >= 0) {
          const c = b.casts[r[6]];
          if (
            c[3] < 0 &&
            c[16] === 3 &&
            c[6] > 0 &&
            c[6] < 16777215 &&
            r[7] === c[5] &&
            r[16] === c[6] &&
            r[2] === c[1] &&
            Math.abs(r[0] - c[0]) <= 70
          ) {
            const first = firstLaunch.get(c);
            if (!first || r[0] < first.time)
              firstLaunch.set(c, {
                time: r[0],
                matches: r[8] === c[7]
              });
            else if (r[0] === first.time && r[8] === c[7]) first.matches = true;
          }
        }
      }
      function onHits(r) {
        index.add('hits', r, r[0], r[0] + 360);
      }
      function onMoves(r) {
        const hold = 1450;
        const end = Math.max(r[0], r[1]) + hold;
        index.add('moves', r, r[0], end);
      }
      function onChannels(r) {
        const end = r[1];
        index.add('channels', r, r[0], end);
        if (r[3] > 0 && (end > r[0] || (r[7] === -1 && end === r[0]))) {
          if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
        }
      }
      function paintToggle(ev, frame) {
        const {row: r, extra} = ev;
        const {out, t, side, items} = frame;
        const key = r.skill,
          actor = r.target,
          item = key.startsWith('item_');
        if (!allowedKey(key) || !stateAllowed(r, side, t) || (!r.openingSwitch && !showCast(b.casts[extra], side, t)))
          return;
        const point = hero(actor, t, side);
        if (!point) return;
        if (item) items.add(actor + ':' + key);
        out.toggles.push({
          key,
          actor,
          point,
          item,
          cast: extra
        });
      }
      function paintState(ev, frame) {
        const {kind, row: r} = ev;
        const {out, t, side} = frame;
        if (kind === 'state' && overlay.replaces(r)) return;
        if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
        if (kind === 'purge') {
          if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
          return;
        }
        const reveal = sourceKnown(r, side, t);
        const pr = priority(r.kind, r.flags);
        let holder = out.badges.get(r.target);
        if (!holder) {
          holder = [];
          out.badges.set(r.target, holder);
        }
        const mark = {
          key: reveal ? r.kind : null,
          skill: reveal ? r.skill : null,
          rank: pr,
          benefit: r.benefit
        };
        holder.push(mark);
      }
      function paintAction(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        // Keep autocast and passive triggers private, even if the hero is visible.
        const key = cfg(r[1]),
          actor = r[2];
        if (!allowedKey(key) || (side !== 'all' && !same(actor, side))) return;
        const point = hero(actor, t, side);
        if (point)
          out.actions.push({
            key,
            actor,
            point,
            at: from,
            type: r[5]
          });
      }
      function paintCast(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const c = r,
          k = castKey(c);
        const spiritCast = facts.projectedCast?.(c, from, t, side);
        if (spiritCast === false) return;
        if (!spiritCast && !showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2],
          target = c[3];
        const carrier = facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null;
        {
          const projectionPoint = spiritCast && worldPoint(c.slice(13, 15)) ? c.slice(13, 15) : null;
          const inFlight = facts.castsInFlight?.(c, actor, from, side, t);
          const duringFist = facts.duringDash?.(actor, from);
          const point =
            carrier?.point ??
            projectionPoint ??
            (duringFist && own(actor, side) && worldPoint(c.slice(13, 15)) ? c.slice(13, 15) : null) ??
            (inFlight ? c.slice(13, 15) : hero(actor, t, side)) ??
            (side === 'all' && c[13] > 0 ? c.slice(13, 15) : null);
          if (!point) return;
          const aimAt = c[19] ?? from;
          let aim = null;
          if (t >= aimAt && actor !== target) {
            if (slot(target) && known(target, aimAt, side) && known(target, t, side))
              aim = c[17] > 0 && c[18] > 0 ? c.slice(17, 19) : hero(target, aimAt, side);
            else if (side === 'all' && c[16] > 0 && c[17] > 0 && c[18] > 0) {
              const first = firstLaunch.get(c);
              if (!first || (first.matches && first.time <= t)) aim = c.slice(17, 19);
            }
          }
          const stat = c[20];
          out.casts.push({
            key: k,
            item: false,
            actor,
            point,
            aim,
            origin: c.slice(13, 15),
            at: from,
            cast: extra,
            ...(inFlight
              ? {
                  inFlight: true
                }
              : {}),
            ...(projectionPoint
              ? {
                  spirit: true
                }
              : {}),
            bearer: '',
            toggle: c[10] & 24,
            stat,
            charges: c[21],
            trigger: !!(c[10] & 256),
            switchWard: false
          });
          if (t >= switchEnds.get(extra)) out.casts.at(-1).superseded = true;
          if (c[10] & 24 && c[5] > 0 && c[6] > 0) {
            if (!frame.shownSwitches) frame.shownSwitches = new Map();
            const id = c[5] + ':' + c[6],
              current = out.casts.at(-1),
              prev = frame.shownSwitches.get(id);
            if (prev && (prev.at > from || (prev.at === from && prev.cast > extra))) current.superseded = true;
            else {
              if (prev) prev.superseded = true;
              frame.shownSwitches.set(id, current);
            }
          }
        }
      }
      function paintChannels(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2];
        {
          const place = (side === 'all' || same(actor, side)) && r[5] > 0 ? r.slice(5, 7) : null;
          const dest = r[7] > 0 ? null : place;
          if (r[7] > 0 && place && p.layers.areas && t >= r[8])
            out.areas.push({
              key: k,
              actor,
              cast: r[2],
              point: place,
              radius: r[7],
              warning: true,
              phase: (t - from) / 1000
            });
          const cue = {
            key: k,
            actor,
            cast: r[2],
            dest,
            elapsed: t - from,
            normal: r[3]
          };
          if (r[7] === -3 && t === end - 1) cue.truncated = true;
          out.channels.push(cue);
        }
      }
      function paintInterrupted(ev, frame) {
        const {row: r} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2];
        {
          const cue = {
            key: k,
            actor,
            cast: r[2],
            interrupted: true
          };
          out.channels.push(cue);
        }
      }
      function paintFlights(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const k = cfg(r[2]),
          attack = r[5] === 0;
        const reflected = facts.reflectedFlight?.(r);
        if (
          !p.layers.flights ||
          !(attack ? p.layers.attacks : allowedKey(reflected || k, r[3], reflected ? null : b.casts[r[6]]))
        )
          return;
        const ownTracked =
          side !== 'all' && r[5] === 1 && reflected && same(r[3], side) && seenTrackingFlight(r, side, t);
        if (side !== 'all' && !ownTracked) return;
        const elapsed = (t - from) / 1000;
        let head, tail, cone;
        if (r[5] === 2) {
          const line = s => {
            const v = Math.hypot(r[12], r[13]),
              acc = Math.hypot(r[14], r[15]);
            let dt = s;
            if (acc > 0 && r[17] > 0) dt = Math.min(s, Math.max(0, (r[17] - v) / acc));
            const x = r[12] * s + r[14] * dt * (s - dt / 2),
              y = r[13] * s + r[15] * dt * (s - dt / 2);
            const f = r[16] > 0 ? Math.min(1, r[16] / (Math.hypot(x, y) || 1)) : 1;
            return [r[10] + x * f, r[11] + y * f];
          };
          head = line(elapsed);
          tail = line(Math.max(0, elapsed - 0.24));
          if (p.layers.areas && r[18] > 0 && r[19] > 0 && r[16] > 0) {
            const fraction = Math.min(1, Math.hypot(head[0] - r[10], head[1] - r[11]) / r[16]);
            cone = [r[10], r[11], r[18], r[18] + (r[19] - r[18]) * fraction];
          }
        } else {
          if (!trackCache.has(r)) trackCache.set(r, decode(r[13]));
          const path = trackCache.get(r);
          const follow = at => {
            const i = ownTracked && path ? last(path, at, 4) : -1;
            if (i >= 0 && i + 4 < path.length && !known(r[4], path[i + 4], side)) return [path[i + 1], path[i + 2]];
            return sample(path, at);
          };
          head = follow(t);
          tail = follow(Math.max(from, t - (attack ? 95 : 180)));
        }
        if (head && tail && head.every(finite) && tail.every(finite)) {
          const entry = {
            key: k,
            actor: r[3],
            target: r[4],
            attack,
            head,
            tail,
            cone,
            cast: r[6],
            handle: r[9],
            from,
            targetHandle: r[5] !== 2 && r[4] < 0 ? r[8] : 0,
            ...(reflected
              ? {
                  reflected: true
                }
              : {})
          };
          out.flights.push(entry);
        }
      }
      function paintHits(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const named = cfg(r[1]),
          k = named;
        const reflected = facts.reflectedHit?.(r, k, side, t, from, end, out.hits);
        if (reflected !== undefined) {
          if (reflected) out.hits.push(reflected);
          return;
        }
        if (!allowedKey(k) || !visible(r[4], side) || !known(r[3], from, side) || !known(r[3], t, side)) return;
        if (side !== 'all' && (!known(r[2], from, side) || !known(r[2], t, side))) return;
        out.hits.push({
          key: k,
          actor: r[2],
          at: from,
          target: r[3],
          point: r.slice(5, 7),
          phase: (t - from) / (end - from)
        });
      }
      function paintMoves(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2];
        {
          if (!known(r[3], from, side) || !known(r[3], t, side)) return;
          if (side !== 'all') {
            if (!same(r[3], side) || !same(actor, side)) return;
          }
          const dest = t < r[1] ? hero(r[3], t, side) : r.slice(6, 8);
          if (dest)
            out.moves.push({
              key: k,
              cast: r[2],
              origin: r.slice(4, 6),
              dest,
              actor: r[3],
              ended: t >= r[1],
              ally: slot(actor) && slot(r[3]) && data.teams?.[actor] === data.teams?.[r[3]]
            });
        }
      }
      function paintRegions(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        const replica = r[9] & 32768 ? cfg(r[25]) : null;
        if (!showCast(c, side, t)) return;
        if (replica) {
          if (!p.layers.states || side !== 'all' || !allowed(p, 'state', replica)) return;
        } else if (!allowedKey(k, c[2], c)) return;
        const actor = c[2],
          target = c[3];
        {
          if ((!replica && !p.layers.areas) || t < r[14]) return;
          const unitKey = r[9] & 16 ? cfg(r[25]) : null;
          const change = last(r[11], t, 4);
          const mask = change < 0 ? r[8] : r[11][change + 3];
          if (side !== 'all' && !same(actor, side) && (!visible(mask, side) || !visible(r[8], side))) return;
          if (side !== 'all' && r[9] & 32 && (!known(target, from, side) || !known(target, t, side))) return;
          const wave = last(r[12], t, 4);
          const freshWave = wave >= 0 && (change < 0 || r[12][wave] >= r[11][change]);
          const point = freshWave
            ? r[12].slice(wave + 1, wave + 3)
            : change >= 0
              ? r[11].slice(change + 1, change + 3)
              : r.slice(4, 6);
          if (r[9] & 1024 && t >= r[18]) return;
          const radius = wave >= 0 ? r[12][wave + 3] : t < (r[18] ?? from) ? 0 : r[6];
          if (!point?.every(finite) || !finite(radius) || radius < 0 || radius > 4000) return;
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            owner: r[3],
            point,
            radius: radius,
            replica,
            bearer: replica ? bearer(c) : null,
            warning: t < r[10],
            shape: r[13],
            unit: !!(r[9] & 16),
            unitKey,
            axis: r[16] > 0 && r[17] > 0 ? r.slice(16, 18) : null,
            secondary: !!(r[9] & 256),
            thread: !!(r[9] & 131072),
            reflected: false,
            formation: r[9] & 8192 ? Math.max(0, t - r[10]) * 0.6 : null,
            phase: wave >= 0 ? (t - r[12][wave]) / 1000 : (t - from) / 1000,
            normal: r[7],
            from
          });
        }
      }
      function paintImpact(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2];
        {
          if (!p.layers.areas) return;
          if (side !== 'all' && !same(actor, side)) {
            return;
          }
          const mark = {
            key: k,
            actor,
            cast: r[2],
            owner: r[3],
            point: r.slice(4, 6),
            radius: r[6],
            impact: true,
            phase: (t - from) / (end - from)
          };
          if (r[9] & 512 && r[9] & 2048) {
            if (
              r[13] !== 3 ||
              ![r[4], r[5], r[16], r[17]].every(x => finite(x) && x > 0 && x < 32768) ||
              !finite(r[6]) ||
              r[6] < 0 ||
              r[6] > 4000
            )
              return;
            mark.axis = r.slice(16, 18);
            mark.shape = r[13];
          }
          out.areas.push(mark);
        }
      }
      return {
        on: {
          statuses: onStatuses,
          casts: onCasts,
          actions: onActions,
          regions: onRegions,
          flights: onFlights,
          hits: onHits,
          moves: onMoves,
          channels: onChannels
        },
        paint: {
          toggle: paintToggle,
          state: paintState,
          purge: paintState,
          action: paintAction,
          cast: paintCast,
          channels: paintChannels,
          interrupted: paintInterrupted,
          flights: paintFlights,
          hits: paintHits,
          moves: paintMoves,
          regions: paintRegions,
          impact: paintImpact
        },
        missed: {
          channels: acceptChannel
        }
      };
    }
    return {
      ...overlay,
      defaultSkill,
      stateCategory,
      defaultState,
      drawWhen: ['kez'],
      open
    };
  }
);
