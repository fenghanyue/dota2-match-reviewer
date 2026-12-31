package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleCopyIndex.Replica;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for terrorblade. */
final class HeroTerrorbladeEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleCopyIndex copyRows;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroTerrorbladeEvents(registry);
  }

  private HeroTerrorbladeEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    copyRows = registry.require(BattleCopyIndex.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleReleases.class).accepted.on("terrorblade", this::accepted);
    registry.require(BattleCycle.class).reset.on("terrorblade", 0, this::reset);
    registry.require(BattleCycle.class).beforeLogs.on("terrorblade", 30, this::beforeLogs);
    registry.require(BattleCycle.class).beforeCopies.on("terrorblade", 0, this::beforeCopies);
    registry.require(BattleCompletion.class).transitions.on("terrorblade", 10, this::transitions);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("terrorblade", 0, this::combat, "damage", "heal");
    registry.require(BattleTableEvents.class).refresh.on("terrorblade", this::refresh);
    registry.require(BattleModifierEvents.class).consume.on("terrorblade", 170, this::consume);
    registry.require(BattleCopyEvents.class).table.on("terrorblade", 0, this::table);
    registry.require(BattleCopyEvents.class).reflection.on("terrorblade", 0, this::reflection);
    registry.require(BattleCopyEvents.class).explicit.on("terrorblade", 10, this::explicit);
    registry.require(BattleCopyEvents.class).implicit.on("terrorblade", 0, this::implicit);
    registry.require(BattleCopyEvents.class).record.on("terrorblade", this::record);
    registry.require(BattleParticleEvents.class).control.on("terrorblade", this::control);
    registry.require(BattleParticleEvents.class).advance.on("terrorblade", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("terrorblade", this::endAt);
  }

  private static final String TB_IMAGE = "terrorblade_conjure_image",
      TB_REFLECT = "terrorblade_reflection",
      TB_WAVE = "terrorblade_terror_wave",
      TB_META = "terrorblade_metamorphosis",
      TB_SUNDER = "terrorblade_sunder",
      TB_AURA = "modifier_" + TB_META + "_transform_aura",
      TB_SLOW = "modifier_" + TB_REFLECT + "_slow";
  private boolean terrorRoster;
  private final Map<Integer, Integer> mirrors = new HashMap<>();
  private final List<Object[]> sunders = new ArrayList<>();
  private final Set<String> otherHealthChanges = new HashSet<>();
  private final int[] priorHealth = new int[10], priorMax = new int[10];
  private int healthTick = -1;
  private final Map<Integer, Integer> reflectionStart = new HashMap<>();

  private record ExchangeHealth(
      int tick, String actor, String target, boolean copy, int before, int after) {}

  private final List<ExchangeHealth> sunderHealth = new ArrayList<>();

  private void terrorPacket(int tick) {
    if (!mirrors.isEmpty())
      mirrors
          .entrySet()
          .removeIf(
              e ->
                  tablesIn.endedMods.contains(e.getValue())
                      || tablesIn.deleted.contains(e.getKey()));
    for (Modifier m : tablesIn.pendingMods)
      if (m.name().equals("modifier_terrorblade_reflection_invulnerability"))
        mirrors.put(m.parent(), m.serial());
    for (int i = 0; i < 10; i++) {
      priorHealth[i] = integer(n(game.hero(i), "m_iHealth"), 0);
      priorMax[i] = integer(n(game.hero(i), "m_iMaxHealth"), 0);
    }
    healthTick = tick;
    otherHealthChanges.clear();
    sunderHealth.clear();
  }

  // Require the two reciprocal beam bindings in the cast packet. An
  // order, a health change or a visible cast alone could be a blocked spell.
  private void sunder(Cast c) throws IOException {
    if (c.slot() < 0
        || !good(c.ability())
        || !rules.enabled(TB_SUNDER)
        || c.tick() != input.packetTick) return;
    int forward = 0, back = 0;
    for (Particle p : effects.particles.values())
      if (p.age == 0 && p.owner == c.source() && p.name.equals(TB_SUNDER)) {
        if (p.binding == c.source()) {
          if (forward != 0) return;
          forward = p.victim;
        } else if (p.victim == c.source()) {
          if (back != 0) return;
          back = p.binding;
        }
      }
    if (!good(forward)
        || forward != back
        || forward == c.source()
        || good(c.target()) && c.target() != forward) return;
    int target = input.slot(forward);
    Replica copy = copyRows.copies.get(forward);
    if (target < 0 && (copy == null || tablesIn.endedMods.contains(copy.birth.serial()))
        || (target < 0) != ((c.flags() & 128) != 0)) return;
    Entity a = input.entity(c.source()), b = input.entity(forward);
    if (!awake(a) || !awake(b) || !input.sameSource(c.targetName(), b)) return;
    int j = c.slot();
    boolean prior = healthTick == input.packetTick - 1;
    boolean src =
        prior
            && actors.previousHeroHandle[j] == c.source()
            && !otherHealthChanges.contains(game.heroName(j));
    boolean dst =
        prior
            && (copy != null || actors.previousHeroHandle[target] == forward)
            && !otherHealthChanges.contains(c.targetName());
    int prevTargetMask = copy == null ? actors.previousHeroMask[target] : copy.flags & 15;
    int[] sourceHp = exchangeValues(c, a, src ? priorHealth[j] : 0, priorMax[j], false);
    int[] targetHp =
        exchangeValues(
            c,
            b,
            dst ? (copy == null ? priorHealth[target] : copy.hp) : 0,
            copy == null ? priorMax[target] : copy.max,
            copy != null);
    journal.add(
        sunders,
        Math.max(input.now, c.time()),
        c.id(),
        forward,
        copy == null ? 0 : copy.birth.serial(),
        input.mask(a) & actors.previousHeroMask[j],
        input.mask(b) & prevTargetMask,
        sourceHp[0],
        sourceHp[1],
        sourceHp[2],
        sourceHp[3],
        targetHp[0],
        targetHp[1],
        targetHp[2],
        targetHp[3]);
  }

  // Prefer a Sunder-specific health event, especially when a ward hit
  // or heal precedes it in this packet. Never swap rounded percentages.
  private int[] exchangeValues(Cast c, Entity unit, int before, int max, boolean copy) {
    int after = integer(n(unit, "m_iHealth"), 0), endMax = integer(n(unit, "m_iMaxHealth"), 0);
    ExchangeHealth match = null;
    for (ExchangeHealth row : sunderHealth)
      if (row.tick == c.tick()
          && row.copy == copy
          && game.heroName(c.slot()).equals(row.actor)
          && input.sameSource(row.target, unit)) {
        if (match != null) return new int[4];
        match = row;
      }
    if (match != null
        && max == endMax
        && match.before > 0
        && match.before <= max
        && match.after > 0
        && match.after <= max) {
      before = match.before;
      after = match.after;
    }
    return new int[] {before, max, after, endMax};
  }

  // Reflection's hand particles are bound to the caster. As with Lion
  // AoE Hex, corroborate the target order against the actual recipients.
  // The hand effect starts the cast phase. Ignore the stream of new
  // orders during that phase, even orders received on the release tick.
  private void reflection(Cast c) throws IOException {
    if (!rules.enabled(TB_REFLECT) || c.slot() < 0 || !good(c.ability())) return;
    int expected = 400 + traits.areaBonus(c);
    List<Point> victims = new ArrayList<>();
    for (Modifier m : tablesIn.pendingMods)
      if (m.caster() == c.source() && m.ability() == c.ability() && m.name().equals(TB_SLOW)) {
        Point p = position(input.entity(m.parent()));
        if (p != null) victims.add(p);
      }
    int phase = reflectionStart.getOrDefault(c.source(), -1);
    if (phase < 0 || phase > c.tick() || c.tick() - phase > 18) return;
    Point center = null;
    int selected = -1;
    for (Order o : commands.orders) {
      if (o.source() != c.source()
          || o.ability() != c.ability()
          || o.tick() > phase
          || phase - o.tick() > ORDER_TICKS
          || o.type() != 5
          || o.point() == null
          || !TB_REFLECT.equals(o.key())) continue;
      if (selected == o.tick() && !center.near(o.point())) return;
      center = o.point();
      selected = o.tick();
    }
    if (center == null || victims.isEmpty() && selected != phase) return;
    for (Point victim : victims) if (victim.distance(center) > expected + 48) return;
    int at = Math.max(c.time(), input.now);
    journal.add(
        journal.regions,
        at,
        at,
        c.id(),
        0,
        center.x(),
        center.y(),
        expected,
        0,
        0,
        BattleRules.SPECIAL | BattleRules.INSTANT | BattleRules.SIZE,
        at,
        List.of(),
        List.of(),
        0,
        at,
        0);
  }

  private void terrorWave(Particle p) throws IOException {
    if (p.used
        || p.origin == null
        || p.binding != p.owner
        || !good(p.owner)
        || !rules.enabled(TB_WAVE)
        || p.rx < 100
        || p.rx > 4000
        || p.rx != p.ry
        || p.rx != p.rz
        || p.width <= 0
        || p.width > 4000) return;
    Cast c = castIndex.closest(TB_WAVE, p.owner, 0, 900);
    if (c == null || c.slot() < 0 || input.now < c.time() || !markers.flashes.add(c.id())) return;
    p.used = true;
    int duration = millis(p.width / p.rx);
    journal.add(
        journal.regions,
        input.now,
        input.now,
        c.id(),
        p.owner,
        p.origin.x(),
        p.origin.y(),
        p.width,
        duration,
        input.mask(input.entity(p.owner)),
        BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.INSTANT,
        input.now,
        List.of(),
        List.of(),
        BattleRules.RING,
        input.now,
        0);
  }

  private boolean terrorModifier(Modifier m, int tick) throws IOException {
    String key =
        switch (m.name()) {
          case TB_SLOW -> TB_REFLECT;
          case "modifier_terrorblade_fear" -> TB_WAVE;
          case TB_AURA, "modifier_" + TB_META -> TB_META;
          default -> null;
        };
    if (key == null || !key.equals(input.spell(input.entity(m.ability()))) || !rules.enabled(key))
      return false;
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (actor >= 0 && target >= 0) timedLink(m, target, actor, key, tick);
    else if (m.name().equals("modifier_" + TB_META) && m.parent() == m.caster())
      timedLink(m, -1, -1, key, tick);
    return true;
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    if (TB_SUNDER.equals(c.key())) sunder(c);
    if (TB_REFLECT.equals(c.key())) reflection(c);
  }

  private void reset() {
    terrorRoster = false;
    reflectionStart.clear();
    mirrors.clear();
    otherHealthChanges.clear();
    sunderHealth.clear();
    healthTick = -1;
  }

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) terrorRoster = input.slot("terrorblade") >= 0;
  }

  private void beforeCopies(int t) throws IOException {
    if (terrorRoster) terrorPacket(t);
  }

  private void transitions(Map<String, Object> out) throws IOException {
    if (!sunders.isEmpty()) out.put("sunders", sunders);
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
    if (terrorRoster
        && target != null
        && (type.equals("damage") || type.equals("heal"))
        && e.hasValue()
        && e.getValue() > 0) {
      if (TB_SUNDER.equals(k) && e.hasHealth()) {
        int after = e.getHealth(), before = after + (type.equals("damage") ? 1 : -1) * e.getValue();
        sunderHealth.add(new ExchangeHealth(t, actor, target, e.isTargetIllusion(), before, after));
      } else otherHealthChanges.add(target);
    }
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    // A new victim extends the existing aura in place. Preserve the
    // packet that advertised the new total, including non-hero joins.
    if (entry != null
        && TB_AURA.equals(k)
        && old != null
        && old.serial() == entry.getSerialNum()
        && old.parent() == entry.getParent()
        && entry.hasDuration()
        && old.duration() != millis(entry.getDuration())) {
      Modifier next =
          new Modifier(
              old.serial(),
              old.parent(),
              old.caster(),
              old.ability(),
              old.aura(),
              old.name(),
              entry.getAbilityLevel(),
              millis(entry.getDuration()),
              old.isAura());
      tablesIn.modifiers.put(id, next);
      tablesIn.pendingMods.add(next);
      return true;
    }
    return false;
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (terrorRoster && terrorModifier(m, tick)) return true;
    return false;
  }

  private boolean table(String k, CDOTAModifierBuffTableEntry entry) {
    return terrorRoster && "modifier_illusion".equals(k);
  }

  private boolean reflection(int source) {
    return mirrors.containsKey(source);
  }

  private String explicit(int actor, int model, int owner, Birth b, Entity unit) {
    String skill = null;
    if (terrorRoster && skill == null && actor >= 0 && actor == model && actor == owner) {
      for (Modifier m : tablesIn.pendingMods)
        if (m.parent() == b.parent()
            && m.caster() == b.creator()
            && m.name().equals("modifier_terrorblade_conjureimage")
            && TB_IMAGE.equals(input.spell(input.entity(m.ability())))
            && rules.enabled(TB_IMAGE)) skill = TB_IMAGE;
    }
    return skill;
  }

  private boolean implicit(int actor, int model, int owner) {
    return terrorRoster
        && actor >= 0
        && actor == model
        && actor == owner
        && "terrorblade".equals(game.heroName(actor))
        && rules.enabled(TB_IMAGE);
  }

  private final class Image extends Replica {
    final List<Integer> track = new ArrayList<>();
    Point last;
    private int stamp = -1;

    Image(Birth b, int model, int owner, Entity e, String skill, int start) {
      super(
          b,
          model,
          owner,
          skill,
          start,
          integer(n(e, "m_iPlayerID"), -1),
          copyRows.variants.getOrDefault(b.parent(), -1));
    }

    void sample(Entity unit, int t) throws IOException {
      Point pos = position(unit);
      if (pos == null || t < from) return;
      hp = integer(n(unit, "m_iHealth"), 0);
      max = integer(n(unit, "m_iMaxHealth"), 0);
      int state =
          input.mask(unit)
              | (absent(unit) ? 16 : 0)
              | (max > 0 && hp > 0
                  ? Math.min(100, Math.max(1, Math.round(hp * 100f / max))) << 5
                  : 0);
      if (last != null
          && flags == state
          && (last.near(pos) || t - stamp < 64 && last.distance(pos) < 90)) return;
      if (t == stamp) track.subList(track.size() - 4, track.size()).clear();
      else journal.point();
      track.add(t);
      track.add(x(pos));
      track.add(y(pos));
      track.add(state);
      last = pos;
      flags = state;
      stamp = t;
    }

    void close(int end) throws IOException {
      trimAfter(track, 4, end - 1);
      if (!track.isEmpty() && end > from)
        journal.add(
            markers.replicas,
            from,
            end,
            model,
            owner,
            controller,
            birth.parent(),
            birth.serial(),
            journal.key(skill),
            birth.creator(),
            variant,
            track);
    }

    boolean update(Entity unit) throws IOException {
      if (unit == null
          || tablesIn.deleted.contains(birth.parent())
          || tablesIn.endedMods.contains(birth.serial())
          || integer(n(unit, "m_iHealth"), 1) <= 0
          || integer(n(unit, "m_lifeState"), 0) != 0
          || input.slot(integer(n(unit, "m_hReplicatingOtherHeroModel"), 0)) != model) {
        close(input.now);
        return true;
      }
      sample(unit, input.now);
      return false;
    }
  }

  private void record(int actor, int model, int owner, String skill, Entity unit, int tick, Birth b)
      throws IOException {
    if (owner < 0
        || integer(n(unit, "m_iTeamNum"), 0) != integer(n(game.hero(actor), "m_iTeamNum"), -1))
      return;
    Replica old = copyRows.copies.get(b.parent());
    if (old != null && old.birth.serial() == b.serial()) return;
    if (old != null) old.close(input.now);
    int from = input.now;
    if (TB_IMAGE.equals(skill)) {
      Cast c = castIndex.closest(skill, b.creator(), 0, 70);
      if (c != null && c.tick() == tick) from = Math.max(input.now, c.time());
    }
    Replica copy = new Image(b, model, owner, unit, skill, from);
    copyRows.copies.put(b.parent(), copy);
    copy.sample(unit, from);
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (i == 0) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
      }
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 3) p.axis = world(v.getX(), v.getY());
      if (i == 2 && p.name.equals("terrorblade_scepter") && v.getX() != v.getZ()) return;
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

  private void particleStart(int id, Particle p) throws IOException {
    // Some auras attach to an entity without a separate CP0. Their
    // positions must not count as independent center measurements.
    boolean attached = p.origin == null && BattleRules.attached(p.name);
    if (attached) {
      Area parent = areaRows.active.get(p.owner);
      if (parent == null
          || !rules.enabled(parent.cast.key())
          || !rules.particle(p.name, parent.cast.key())) return;
      p.origin = parent.center;
    }
    if (p.origin == null) return;
    Area chosen = null;
    for (Area z : areaRows.active.values()) {
      Cast c = z.cast;
      if (attached && z.parent != p.owner) continue;
      if (!rules.particle(p.name, c.key())) continue;
      if (p.caster != c.source() && p.owner != z.parent && p.binding != z.parent) {
        // A few stationary effects carry no owner handle. Require
        // an unambiguous, co-located, newly created thinker of the
        // same ability. Never relax a conflicting explicit owner.
        if (good(p.caster)
            || good(p.binding)
            || good(p.owner)
            || Math.abs(input.now - z.from) > 100
            || (z.evidence & BattleRules.ENTITY) == 0) continue;
      }
      if (z.center != null ? !z.center.near(p.origin) : !confirmedPoint(c, p.origin)) continue;
      if (chosen != null) {
        journal.note("ambiguousParticle");
        return;
      }
      chosen = z;
    }
    if (chosen == null) {
      // No thinker. Only a CP0 matching one of the actual actor's
      // candidate points can supply a center. Never trust CP1 alone.
      if (p.rx <= 0 || !good(p.caster)) return;
      Cast candidate = null;
      for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (input.now - c.time() > 3000
            || c.source() != p.caster
            || !rules.particle(p.name, c.key())
            || !confirmedPoint(c, p.origin)) continue;
        int r = rules.size(c.key(), p.name, traits.radius(c), p.rx, p.ry, p.rz);
        if (r == 0) continue;
        if (candidate != null) {
          journal.note("ambiguousPoint");
          return;
        }
        candidate = c;
      }
      if (candidate != null) {
        // A late particle can miss the activation window while the
        // real thinker already occupies this point. Never draw both.
        for (Area z : areaRows.active.values())
          if (z.cast == candidate && z.center != null && z.center.near(p.origin)) {
            journal.note("duplicatePoint");
            return;
          }
        chosen =
            areaRows.begin(candidate, 0, 0, candidate.time(), 0, p.origin, BattleRules.PARTICLE);
        chosen.observed = Math.max(candidate.time(), input.now);
        areaRows.particleAreas.put(id, chosen);
      }
    }
    if (chosen == null) return;
    Area z = chosen;
    if (!attached
        && z.residual < 0
        && z.center != null
        && z.center.near(p.origin)
        && (z.evidence & BattleRules.ENTITY) != 0
        && ((z.evidence & BattleRules.PARTICLE) == 0 || (z.evidence & BattleRules.LAUNCH) != 0))
      z.residual = Math.round(z.center.distance(p.origin) * 1000);
    if (z.center == null) {
      z.center = p.origin;
      z.observed = Math.max(input.now, z.from);
    }
    z.evidence |= BattleRules.PARTICLE;
    int expected = traits.radius(z.cast);
    int r = rules.size(z.cast.key(), p.name, expected, p.rx, p.ry, p.rz);
    float measured = rules.candidate(z.cast.key(), p.name, p.rx, p.ry, p.rz);
    if (expected > 0 && measured > 0 && (z.measured == 0 || r > 0 && z.radius == 0)) {
      z.measured = measured;
      z.expected = expected;
    }
    if (r > 0) {
      if (r != z.cast.radius()) z.evidence |= BattleRules.SPECIAL;
      p.used = true;
      if (z.radius == 0) z.radiusAt = Math.max(z.from, input.now);
      z.radius = r;
      z.evidence |= BattleRules.SIZE;
      if (rules.enabled(z.cast.key())
          && BattleRules.impact(z.cast.key())
          && input.now - z.from > 100
          && !p.name.endsWith("_pre")) z.evidence |= BattleRules.TERMINAL;
    }
  }

  private boolean advanceParticle(int id, Particle p, int tick) throws IOException {
    if (p.name.equals("terrorblade_scepter")) terrorWave(p);
    if (p.age == 0 && p.name.equals("terrorblade_reflection_cast") && good(p.owner))
      reflectionStart.put(p.owner, tick);
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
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
    intervals.register("terrorblade", m);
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

  private boolean confirmedPoint(Cast c, Point p) {
    if (p == null) return false;
    for (Order o : commands.orders)
      if (o.type() == 5
          && o.source() == c.source()
          && o.key().equals(c.key())
          && o.tick() <= c.tick()
          && c.tick() - o.tick() <= ORDER_TICKS
          && p.near(o.point())) return true;
    return false;
  }

  private static boolean absent(Entity e) {
    Number state = n(e, "m_nUnitState64");
    return state != null && (state.longValue() & (1L << 33)) != 0;
  }
}
