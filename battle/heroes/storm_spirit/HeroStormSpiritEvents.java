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

/** Match-local evidence and event handlers for storm_spirit. */
final class HeroStormSpiritEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroStormSpiritEvents(registry);
  }

  private HeroStormSpiritEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleReleases.class).origin.on("storm_spirit", this::origin);
    registry.require(BattleReleases.class).accepted.on("storm_spirit", this::accepted);
    registry.require(BattleCycle.class).reset.on("storm_spirit", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("storm_spirit", 40, this::beforeStates);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("storm_spirit", 0, this::combat, "damage", "modifier_add", "modifier_remove");
    registry.require(BattleEntityEvents.class).sound.on("storm_spirit", this::sound);
    registry.require(BattleModifierEvents.class).consume.on("storm_spirit", 230, this::consume);
    registry.require(BattleUnitEvents.class).spawn.on("storm_spirit", this::spawn);
  }

  private static final String BALL = "storm_spirit_ball_lightning",
      BALL_MOD = "modifier_" + BALL,
      VORTEX = "storm_spirit_electric_vortex",
      VORTEX_PULL = "modifier_" + VORTEX + "_pull",
      REMNANT = "storm_spirit_static_remnant",
      REMNANT_THINKER = "modifier_" + REMNANT + "_thinker",
      REMNANT_UNIT = "npc_dota_stormspirit_remnant";
  private static final int REMNANT_SOUND = 1514823966, VORTEX_SOUND = 2069496485;

  private record StormMove(Modifier mod, Motion move, Object[] link) {}

  private final Map<Integer, StormMove> stormMoves = new LinkedHashMap<>();
  private final Map<String, Integer> stormStarts = new HashMap<>(), stormEnds = new HashMap<>();
  private final Map<Integer, Point> vortexSounds = new HashMap<>(), remnantSounds = new HashMap<>();
  private final Set<Integer> remnantBursts = new HashSet<>();
  private final Map<String, Integer> remnantDamageTime = new HashMap<>();

  private void clearStormPacket() {
    stormStarts.clear();
    stormEnds.clear();
    vortexSounds.clear();
    remnantSounds.clear();
    remnantBursts.clear();
    remnantDamageTime.clear();
  }

  private void stormSound(
      skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (!m.hasSourceEntityIndex()) return;
    Point p = soundPoint(m);
    if (p == null) return;
    int i = m.getSourceEntityIndex();
    if (m.getSoundeventHash() == VORTEX_SOUND) {
      int h = handle(input.index(i));
      if (input.slot(h) >= 0) vortexSounds.put(h, p);
    } else if (p.near(remnantSounds.put(i, p))) {
      // 7.42 sends one sound on expiry, two at the same point on
      // detonation. The sound index still needs a live full handle.
      remnantBursts.add(i);
    }
  }

  private boolean stormModifier(Modifier m, int tick) throws IOException {
    int actor = input.slot(m.caster()), victim = input.slot(m.parent());
    if (actor < 0 || m.isAura()) return false;
    Cast c = castIndex.byAbility.get(m.ability());
    if (!"storm_spirit".equals(game.heroName(actor))
        && !(traits.stolenCast(c)
            && c.source() == m.caster()
            && (BALL.equals(c.key()) || REMNANT.equals(c.key())))) return false;
    if (REMNANT_THINKER.equals(m.name())) {
      Entity e = input.entity(m.parent());
      if (!rules.enabled(REMNANT)
          || !REMNANT_UNIT.equals(input.definition(e))
          || handle(game.reference(e, "m_hOwnerEntity")) != m.caster()
          || !REMNANT.equals(input.spell(input.entity(m.ability())))) return false;
      // Auto remnants have no cast log. Associate them only with a
      // live native flight and the actual talent, never a previous Q.
      boolean manual =
          c != null && c.tick() == tick && c.source() == m.caster() && REMNANT.equals(c.key());
      if (!manual) {
        if (!castIndex
            .talents
            .getOrDefault(m.caster(), Set.of())
            .contains("special_bonus_unique_storm_spirit_4")) return false;
        c = null;
        for (StormMove move : stormMoves.values())
          if (move.mod.parent() == m.caster() && BALL_MOD.equals(move.mod.name()))
            c = move.move.cast();
        if (c == null) return false;
      }
      Area z =
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              manual ? c.time() : input.now,
              m.duration(),
              position(e),
              BattleRules.ENTITY | BattleRules.SUMMON | (manual ? 0 : BattleRules.SECONDARY));
      z.bindingName = journal.key(REMNANT_UNIT);
      areaRows.active.put(m.parent(), z);
      return true;
    }
    boolean flight = BALL_MOD.equals(m.name());
    if (victim < 0
        || flight != (m.caster() == m.parent())
        || c == null
        || c.source() != m.caster()
        || c.tick() != tick
        || !(flight ? BALL : VORTEX).equals(c.key())
        || !rules.enabled(c.key())) return false;
    int from = Math.max(c.time(), stormStarts.getOrDefault(game.heroName(victim), c.time()));
    int vis = input.mask(input.entity(m.parent()));
    Point origin = flight ? c.origin() : actors.previous[victim];
    Object[] link =
        a(
            from,
            victim,
            journal.key(m.name()),
            actor,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(c.key()),
            -1,
            m.duration(),
            m.ability(),
            vis,
            c.id());
    journal.add(journal.links, link);
    if (flight && origin != null) actors.paths[victim].at(from, origin, vis, false);
    stormMoves.put(
        m.serial(), new StormMove(m, new Motion(c, victim, from, origin, vis, null), link));
    return true;
  }

  private void finishStormPacket() throws IOException {
    for (var it = stormMoves.values().iterator(); it.hasNext(); ) {
      StormMove s = it.next();
      Modifier mod = s.mod;
      Motion m = s.move;
      // The combat-log removal can lead the entity deletion by one
      // packet. The caster may already have walked by that next tick.
      Integer removed = stormEnds.get(game.heroName(m.target()));
      if (removed != null && removed <= m.start()) removed = null;
      if (removed == null
          && !tablesIn.endedMods.contains(mod.serial())
          && !tablesIn.deleted.contains(mod.parent())
          && game.active()) continue;
      it.remove();
      int end = removed != null ? removed : game.active() ? input.now : input.now + 1;
      s.link[9] = end;
      Entity unit = input.entity(mod.parent());
      Point to = position(unit);
      if (m.from() == null
          || to == null
          || end <= m.start()
          || input.slot(mod.parent()) != m.target()) continue;
      if (BALL.equals(m.cast().key()) && game.active() && end <= input.now + 70)
        actors.paths[m.target()].at(end, to, input.mask(unit), false);
      journal.add(
          journal.moves,
          m.start(),
          end,
          m.cast().id(),
          m.target(),
          x(m.from()),
          y(m.from()),
          x(to),
          y(to),
          m.visibility());
    }
    if (!remnantSounds.isEmpty())
      for (int h : tablesIn.deleted) {
        Area z = areaRows.active.get(h);
        if (z == null
            || z.serial <= 0
            || !tablesIn.endedMods.contains(z.serial)
            || !Objects.equals(journal.names.get(REMNANT_UNIT), z.bindingName)) continue;
        int i = h & 0x3fff;
        Point point = remnantSounds.get(i);
        // A moving remnant can travel one more sample before deletion.
        // Use the final sound position, not the last sampled location.
        if (point == null || z.lastMask < 0 || point.distance(new Point(z.lastX, z.lastY)) > 45)
          continue;
        Integer damage = remnantDamageTime.get(game.heroName(z.cast.slot()));
        int at = damage != null ? damage : input.now;
        if (!remnantBursts.contains(i) && !(damage != null && remnantSounds.size() == 1)) {
          journal.note("stormRemnantNoBurst");
          continue;
        }
        int size = 300 + traits.areaBonus(z.cast);
        journal.add(
            journal.regions,
            at,
            at,
            z.cast.id(),
            h,
            point.x(),
            point.y(),
            size,
            0,
            z.lastMask,
            BattleRules.ENTITY
                | BattleRules.SPECIAL
                | BattleRules.SIZE
                | BattleRules.INSTANT
                | (z.evidence & BattleRules.SECONDARY),
            at,
            List.of(),
            List.of(),
            0,
            at,
            z.serial,
            0,
            0,
            at,
            -1,
            0,
            size,
            input.now,
            input.now,
            -1,
            z.bindingName);
      }
  }

  private Point origin(Log l, int actor, int source, int flags, int ability, Point start) {
    if (actor >= 0
        && ("storm_spirit".equals(l.actor())
            || BALL.equals(l.name())
                && "rubick".equals(l.actor())
                && (flags & (1 | 32)) == 1
                && good(ability))
        && rules.enabled(l.name())) {
      // The launch particle precedes movement. The Vortex sound
      // records the caster at release, even inside Ball Lightning.
      if (BALL.equals(l.name()))
        for (Particle p : effects.particles.values())
          if (p.age == 0
              && p.owner == source
              && p.binding == source
              && p.origin != null
              && "stormspirit_ball_lightning".equals(p.name)) {
            start = p.origin;
            break;
          }
      if (VORTEX.equals(l.name()) && vortexSounds.containsKey(source))
        start = vortexSounds.get(source);
    }
    return start;
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    int source = c.source();
    int time = c.time();
    int flags = c.flags();
    Point start = c.origin();
    if (VORTEX.equals(c.key())
        && c.slot() >= 0
        && "storm_spirit".equals(l.actor())
        && (flags & 2) != 0
        && (flags & (1 | 32 | 256)) == 0
        && start != null
        && rules.enabled(VORTEX)) {
      int size = 475 + traits.areaBonus(c);
      journal.add(
          journal.regions,
          time,
          time,
          c.id(),
          source,
          start.x(),
          start.y(),
          size,
          0,
          c.mask() & input.mask(unit),
          BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.INSTANT,
          time,
          List.of(),
          List.of(),
          0,
          time,
          0);
    }
  }

  private void reset() {
    stormMoves.clear();
    clearStormPacket();
  }

  private void beforeStates(int tick) throws IOException {
    finishStormPacket();
    clearStormPacket();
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
    if (game.active() && realActor && ("storm_spirit".equals(actor) || "rubick".equals(actor))) {
      if (type.equals("damage") && REMNANT.equals(k) && e.getValue() > 0)
        remnantDamageTime.put(actor, input.logTime(e)); // includes creeps and neutrals
      if (realTarget && (BALL_MOD.equals(k) || VORTEX_PULL.equals(k))) {
        if (type.equals("modifier_add")) stormStarts.put(target, input.logTime(e));
        if (type.equals("modifier_remove")) stormEnds.put(target, input.logTime(e));
      }
    }
  }

  private void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (m.getSoundeventHash() == REMNANT_SOUND || m.getSoundeventHash() == VORTEX_SOUND) {
      stormSound(m);
      return;
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if ((BALL_MOD.equals(m.name())
            || VORTEX_PULL.equals(m.name())
            || REMNANT_THINKER.equals(m.name()))
        && stormModifier(m, tick)) return true;
    return false;
  }

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null) return;
    Cast c = castIndex.closest(ability, owner.getHandle(), 0, 2000);
    if (c == null || BattleRules.samePacketSpawn(ability) && c.tick() != tick) return;
    int life = 0;
    Area z =
        areaRows.begin(
            c,
            handle,
            0,
            Math.max(c.time(), input.now),
            life,
            position(e),
            BattleRules.ENTITY | BattleRules.SUMMON);
    if (specific != null) z.bindingName = journal.key(specific);
    areaRows.active.put(handle, z);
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
