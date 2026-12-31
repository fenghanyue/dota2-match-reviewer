package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.nio.ByteOrder;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for largo. */
final class HeroLargoEvents {
  private static final class Data {
    int song = -1;
  }

  private static Data data(Particle p) {
    return p.local(Data.class, Data::new);
  }

  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroLargoEvents(registry);
  }

  private HeroLargoEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleReleases.class).accepted.on("largo", this::accepted);
    registry.require(BattleCycle.class).reset.on("largo", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeStates.on("largo", 20, this::beforeStates);
    registry.require(BattleCompletion.class).openBeforeAreas.on("largo", 20, this::openBeforeAreas);
    registry.require(BattleLogEvents.class).combat.on("largo", 0, this::combat, "damage");
    registry.require(BattleEntityEvents.class).sound.on("largo", this::sound);
    registry.require(BattleButtonEvents.class).orderType.on("largo", this::orderType);
    registry.require(BattleModifierEvents.class).consume.on("largo", 220, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("largo", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("largo", this::unit);
    registry.require(BattleParticleEvents.class).control.on("largo", this::control);
    registry.require(BattleTableEvents.class).endAt.on("largo", this::endAt);
  }

  private static final String FROGSTOMP = "largo_frogstomp",
      FROG_THROW = FROGSTOMP + "_projectile",
      LICK = "largo_catchy_lick",
      LICK_SELF = LICK + "_self",
      SONG_RING = "largo_amphibian_rhapsody_aoe";

  private static boolean lickParticle(String k) {
    return LICK.equals(k) || LICK_SELF.equals(k) || (LICK + "_rubick").equals(k);
  }

  private final Map<Integer, Point> frogSounds = new HashMap<>();
  private final Map<String, Integer> frogHits = new HashMap<>();
  private final List<Tongue> tongues = new ArrayList<>();

  // The tongue is a cosmetic particle. Its CP2 speed is independent of
  // the target's knockback, which can already be active at cast time.
  private final class Tongue {
    final Cast cast;
    final int target, serial, speed, maskAtStart, runeType;
    final Point origin, tip;
    final boolean rune;
    final List<Integer> track = new ArrayList<>();
    int released;

    Tongue(Cast c, Particle p, int serial) {
      cast = c;
      target = p.victim;
      this.serial = serial;
      speed = Math.round(p.speed);
      origin = p.origin;
      tip = p.end;
      Entity e = input.entity(target);
      rune = e != null && "CDOTA_Item_Rune".equals(name(e));
      runeType = rune ? integer(n(e, "m_iRuneType"), -1) : -1;
      maskAtStart = input.mask(e);
    }

    void sample(Entity e, Point pt) throws IOException {
      int t = Math.max(input.now, cast.time()), vis = input.mask(e), n = track.size();
      if (serial != 0 && released == 0 && tablesIn.endedMods.contains(serial)) released = t;
      if (n > 0
          && track.get(n - 3) == x(pt)
          && track.get(n - 2) == y(pt)
          && track.get(n - 1) == vis) return;
      journal.point();
      track.addAll(List.of(t, x(pt), y(pt), vis));
    }

    void finish(int end) throws IOException {
      if (end <= cast.time()) return;
      trimAfter(track, 4, end - 1);
      Object[] row =
          a(
              cast.time(),
              end,
              cast.id(),
              target,
              x(origin),
              y(origin),
              0,
              speed,
              maskAtStart,
              BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SPECIAL,
              cast.time(),
              track,
              List.of(),
              BattleRules.BAND,
              cast.time(),
              serial,
              x(tip),
              y(tip),
              cast.time(),
              -1,
              0,
              0,
              cast.time(),
              released,
              -1);
      if (rune) {
        row = Arrays.copyOf(row, 27);
        row[25] = journal.key("dota_item_rune");
        row[26] = runeType;
      }
      journal.add(journal.regions, row);
    }
  }

  private void largoCast(Cast c) throws IOException {
    if (LICK.equals(c.key())) {
      for (Particle p : effects.particles.values()) {
        if (p.age != 0
            || p.used
            || !lickParticle(p.name)
            || p.caster != c.source()
            || p.binding != c.source()
            || !good(p.victim)
            || p.origin == null
            || p.end == null
            || !(p.speed >= 100 && p.speed <= 10000)) continue;
        if (c.target() != p.victim) continue;
        int serial = 0;
        for (Modifier m : tablesIn.pendingMods)
          if (m.parent() == p.victim
              && m.caster() == c.source()
              && m.ability() == c.ability()
              && "modifier_largo_catchy_lick_knockback".equals(m.name())) serial = m.serial();
        tongues.add(new Tongue(c, p, serial));
        p.used = true;
        return;
      }
      return;
    }
    // A button log may have no successful beat. CP3 identifies which
    // song actually rang, including two different CP3s on one beat.
    int song =
        switch (c.key()) {
          case "largo_song_fight_song" -> 0;
          case "largo_song_good_vibrations" -> 1;
          case "largo_song_double_time" -> 3;
          default -> -1;
        };
    if (song < 0 || c.origin() == null) return;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && !p.used
          && SONG_RING.equals(p.name)
          && p.caster == c.source()
          && p.owner == c.source()
          && data(p).song == song
          && p.width > 0
          && p.width < 4000) {
        int proof =
            BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL;
        journal.add(
            journal.regions,
            c.time(),
            c.time(),
            c.id(),
            c.source(),
            x(c.origin()),
            y(c.origin()),
            Math.round(p.width),
            0,
            c.mask() & input.mask(input.entity(c.source())),
            proof,
            c.time(),
            List.of(),
            List.of(),
            BattleRules.RING,
            c.time(),
            0);
        p.used = true;
        return;
      }
  }

  private void largoPacket() throws IOException {
    // The sound is emitted once by the ground thinker even on empty
    // ground. A matching damage log refines its clock by up to one tick.
    for (var e : frogSounds.entrySet()) {
      Area z = areaRows.active.get(e.getKey());
      if (z == null
          || !FROGSTOMP.equals(z.cast.key())
          || z.cast.slot() < 0
          || z.center == null
          || !z.center.near(e.getValue())
          || z.radius <= 0) continue;
      int at = frogHits.getOrDefault(game.heroName(z.cast.slot()), input.now);
      if (Math.abs(at - input.now) > 70) at = input.now;
      if (at < z.from || !z.waves.isEmpty() && at <= z.waves.get(z.waves.size() - 4)) continue;
      journal.point();
      if (z.waves.isEmpty()) z.activated = at;
      z.evidence |= BattleRules.WAVE;
      z.waves.addAll(List.of(at, x(z.center), y(z.center), z.radius));
    }
    frogHits.clear();
    frogSounds.clear();
    for (var it = tongues.iterator(); it.hasNext(); ) {
      Tongue tongue = it.next();
      Entity target = input.entity(tongue.target);
      Point pt = position(target);
      if (pt == null
          || tablesIn.deleted.contains(tongue.target)
          || !target.isActive()
          || !tongue.rune
              && (input.now - tongue.cast.time() >= 1500
                  || integer(n(target, "m_lifeState"), 0) != 0)) {
        tongue.finish(Math.max(input.now, tongue.cast.time() + 1));
        it.remove();
      } else tongue.sample(target, pt);
    }
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    int actor = c.slot();
    if (actor >= 0 && c.key().startsWith("largo_") && rules.enabled(c.key())) largoCast(c);
  }

  private void reset() {
    frogSounds.clear();
    frogHits.clear();
    tongues.clear();
  }

  private void beforeStates(int tick) throws IOException {
    largoPacket();
  }

  private void openBeforeAreas() throws IOException {
    for (Tongue tongue : tongues) tongue.finish(input.now + 1);
  }

  private void combat(
      int t,
      CombatLogEntry e,
      String type,
      String actor,
      String target,
      String k,
      boolean realActor,
      boolean realTarget) {
    if (game.active() && realActor && FROGSTOMP.equals(k) && type.equals("damage"))
      frogHits.put(actor, input.logTime(e));
  }

  private void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (m.getSoundeventHash() == 1913843527
        && m.hasSourceEntityIndex()
        && rules.enabled(FROGSTOMP)) {
      Point center = soundPoint(m);
      if (center != null) frogSounds.put(handle(input.index(m.getSourceEntityIndex())), center);
      return;
    }
  }

  private boolean orderType(String k, int type) {
    return type == 26 && LICK.equals(k) && rules.enabled(k);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if ("modifier_stunned".equals(m.name())
        && input.slot(m.parent()) >= 0
        && input.slot(m.caster()) >= 0
        && FROGSTOMP.equals(input.spell(input.entity(m.ability())))
        && rules.enabled(FROGSTOMP)) {
      timedLink(m, input.slot(m.parent()), input.slot(m.caster()), FROGSTOMP, tick);
      return true;
    }
    return false;
  }

  private void carrier(Modifier m, int tick, int j, Cast c, String ability) throws IOException {
    // The modifier's parent must be a selected hero. Do not count
    // illusions, wards, bears or the caster merely standing inside.
    String toggle = m.caster() == m.parent() && !m.isAura() ? rules.toggleSource(m.name()) : null;
    boolean switched =
        toggle != null
            && toggle.equals(input.spell(input.entity(m.ability())))
            && (tick == game.startTick()
                || c != null
                    && c.tick() == tick
                    && c.source() == m.parent()
                    && (c.flags() & 24) == 8
                    && toggle.equals(c.key()));
    if (switched
        || BattleRules.control(m.name())
        || m.isAura() && good(m.aura())
        || m.name().equals("modifier_stunned")
        || m.name().equals("modifier_teleporting")
        || m.name().contains("silence")
        || m.name().endsWith("_root")
        || m.name().endsWith("_hex")
        || m.name().endsWith("_black_king_bar_immune")
        || m.name().endsWith("_active")
        || (c != null
            && c.source() == m.parent()
            && c.source() == m.caster()
            && rules.selfBuff(c.key(), m.name()))) {
      Object[] row =
          a(
              input.now,
              j,
              journal.key(m.name()),
              input.slot(m.caster()),
              m.aura(),
              m.serial(),
              m.parent(),
              m.caster(),
              journal.key(ability),
              -1,
              m.duration(),
              m.ability());
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
    }
  }

  private void unit(Modifier m, int tick, Cast c, Entity parent, String unit) throws IOException {
    if (c == null || c.source() != m.caster() || input.now - c.time() > 4500) return;
    boolean thinker =
        "npc_dota_thinker".equals(unit)
            || (unit == null
                && m.name().endsWith("_thinker")
                && BattleRules.sameCast(c.key(), m.name()));
    if (!thinker) {
      // An inherited buff can be attached before the summon's own
      // creation callback. It must never claim the unit's lifetime.
      String specific = input.definition(parent);
      if (BattleRules.ward(specific) || unitFilters.distinct(specific)) return;
      String creator = rules.summon(unit, specific);
      if (creator != null
          ? !creator.equals(c.key())
          : !BattleRules.mapObject(c.key(), unit, m.name())) return;
      if (handle(game.reference(parent, "m_hOwnerEntity")) != m.caster()) return;
    }
    // The last few units of a short throw are still in flight.
    int start = Math.abs(c.time() - input.now) <= 70 ? c.time() : input.now;
    Area old = areaRows.active.get(m.parent());
    if (old != null) {
      if (old.cast == c && m.name().equals("modifier_kill") && m.duration() > 0)
        old.normal = m.duration();
      return;
    }
    int evidence = BattleRules.ENTITY;
    if (!thinker) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    if (FROGSTOMP.equals(c.key()) && rules.enabled(c.key()) && z.center != null) {
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && FROG_THROW.equals(p.name)
            && p.binding == c.source()
            && p.caster == c.source()
            && z.center.near(p.end)
            && p.width > 0
            && p.width < 4000) {
          z.radius = Math.round(p.width);
          z.measured = p.width;
          z.expected = traits.radius(c);
          z.residual = Math.round(z.center.distance(p.end) * 1000);
          z.evidence |= BattleRules.SPECIAL | BattleRules.PARTICLE | BattleRules.SIZE;
          break;
        }
    }
    areaRows.active.put(m.parent(), z);
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (SONG_RING.equals(p.name) && i == 3) {
        // Red sends the CP3 update with its zero vector omitted.
        float code = cp.getPosition().getX();
        if (code == 0 || code == 1 || code == 3) data(p).song = (int) code;
      }
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (SONG_RING.equals(p.name) && i == 1) p.width = v.getX();
      if (i == 2 && FROG_THROW.equals(p.name)) p.width = v.getY();
      if (i == 2 && lickParticle(p.name)) p.speed = v.getX();
      if (i == 0) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
      }
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 3) p.axis = world(v.getX(), v.getY());
      if (i == 2 && v.getX() == v.getY()) p.width = v.getX();
      if (i == BattleRules.radiusPoint(p.name)) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
      }
    } else if (m.hasUpdateParticleEnt()) {
      var cp = m.getUpdateParticleEnt();
      if (cp.getControlPoint() == 1) {
        p.victim = cp.getEntityHandle();
        if (lickParticle(p.name) && cp.hasFallbackPosition()) {
          var v = cp.getFallbackPosition();
          p.end = world(v.getX(), v.getY());
        }
      }
      if (cp.getControlPoint() == 3) p.chain = cp.getEntityHandle();
      if (cp.getControlPoint() == 0) {
        p.binding = cp.getEntityHandle();
        if (cp.hasFallbackPosition()) {
          var v = cp.getFallbackPosition();
          p.origin = world(v.getX(), v.getY());
        }
      }
    }
  }

  private void timedLink(Modifier m, int j, int actor, String skill, int tick) throws IOException {
    timedLink(m, j, actor, skill, tick, -1);
  }

  private Object[] timedLink(Modifier m, int j, int actor, String skill, int tick, int cast)
      throws IOException {
    int from = statusTime(tick, j, actor, m.name(), true, input.now);
    if (cast >= 0) from = Math.max(from, (int) journal.casts.get(cast)[0]);
    Object[] prior = intervals.heroEffects.get(m.serial());
    if (prior != null) prior[9] = from;
    Object[] row =
        a(
            from,
            j,
            journal.key(m.name()),
            actor,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(skill),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())));
    if (cast >= 0) {
      row = Arrays.copyOf(row, 14);
      row[13] = cast;
    }
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    intervals.register("largo", m);
    return row;
  }

  private int endAt(Object[] link, Modifier exact, int tick) {
    return statusTime(tick, (int) link[1], (int) link[3], exact.name(), false, input.now);
  }

  private int statusTime(
      int tick, int target, int actor, String kind, boolean start, int fallback) {
    if (target < 0 || actor < 0) return fallback;
    if (!intervals.motionTimes.isEmpty()) {
      Integer t =
          intervals.motionTimes.get(
              new MotionStamp(game.heroName(actor), game.heroName(target), kind, start));
      if (t != null && t >= 0 && Math.abs(t - input.now) <= 80) return t;
    }
    for (int i = game.events().size() - 1; i >= 0; i--) {
      Object[] e = (Object[]) game.events().get(i);
      if ((int) e[0] != tick) break;
      if (kind.equals(e[5])
          && Objects.equals(game.heroName(actor), e[3])
          && Objects.equals(game.heroName(target), e[4])
          && (start ? "modifier_add" : "modifier_remove").equals(e[2])) {
        int t = millis(((Number) e[1]).doubleValue() - game.startTime());
        if (Math.abs(t - input.now) <= 80) return t;
      }
    }
    return fallback;
  }

  private static Point soundPoint(
      skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    // SOS packed parameter vector: tag 0x5a7cce4d, vector type 10,
    // uint16 little-endian payload size 12, then three float32 coordinates.
    // Only decode this exact shape for recognised sound events.
    var params = m.getPackedParams().asReadOnlyByteBuffer().order(ByteOrder.LITTLE_ENDIAN);
    if (params.remaining() != 19
        || params.getInt() != 0x5a7cce4d
        || params.get() != 10
        || params.getShort() != 12) return null;
    return world(params.getFloat(), params.getFloat());
  }
}
