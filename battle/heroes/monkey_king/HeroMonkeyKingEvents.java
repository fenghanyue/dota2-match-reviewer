package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for monkey_king. */
final class HeroMonkeyKingEvents {
  private static final class Data {
    float springCharge = -1;
  }

  private static Data data(Particle p) {
    return p.local(Data.class, Data::new);
  }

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
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleChannelIndex channelRows;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new HeroMonkeyKingEvents(registry);
  }

  private HeroMonkeyKingEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    channelRows = registry.require(BattleChannelIndex.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry.require(BattleAttributes.class).measure.on("monkey_king", this::measure);
    registry.require(BattleRegions.class).register("monkey_king", Region::new);
    registry.require(BattleCycle.class).reset.on("monkey_king", 0, this::reset);
    registry.require(BattleObjectEvents.class).afterLinks.on("monkey_king", 20, this::afterLinks);
    registry
        .require(BattleObjectEvents.class)
        .afterMotions
        .on("monkey_king", 10, this::afterMotions);
    registry
        .require(BattleCompletion.class)
        .openBeforeAreas
        .on("monkey_king", 70, this::openBeforeAreas);
    registry
        .require(BattleCompletion.class)
        .observedMarks
        .on("monkey_king", 10, this::observedMarks);
    registry.require(BattleModifierEvents.class).carrier.on("monkey_king", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("monkey_king", this::unit);
    registry.require(BattleChannelEvents.class).ongoing.on("monkey_king", this::ongoing);
    registry.require(BattleChannelEvents.class).channelStart.on("monkey_king", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("monkey_king", this::close);
    registry.require(BattleChannelEvents.class).mode.on("monkey_king", this::mode);
    registry.require(BattleParticleEvents.class).control.on("monkey_king", this::control);
    registry.require(BattleParticleEvents.class).advance.on("monkey_king", this::advanceParticle);
  }

  private static final String PERCHED = "modifier_monkey_king_bounce_perch",
      TRANSFORMED = "modifier_monkey_king_transfiguration_hidden",
      LEAP = "modifier_monkey_king_bounce_leap";

  private record MonkeyMark(Modifier mod, int start, Cast cast) {}

  private final MonkeyMark[][] monkeyMarks = new MonkeyMark[10][2];

  private boolean isMonkey(int j) {
    return j >= 0 && j < 10 && "monkey_king".equals(game.heroName(j));
  }

  // Morphling keeps his selected hero handle when he copies these two
  // basic spells. Keep the original hero restriction for ultimate effects.
  private boolean monkeyBasics(int j) {
    return isMonkey(j) || (j >= 0 && j < 10 && "morphling".equals(game.heroName(j)));
  }

  private boolean monkeySpring(Cast c) {
    return c.key().equals("monkey_king_primal_spring")
        && rules.enabled(c.key())
        && (monkeyBasics(c.slot()) || traits.stolenCast(c));
  }

  private void stopMonkeyMark(int j, int kind, int end, boolean confirmedRemoval)
      throws IOException {
    MonkeyMark mark = monkeyMarks[j][kind];
    monkeyMarks[j][kind] = null;
    if (mark == null || end <= mark.start) return;
    journal.add(markers.heroMarks, mark.start, end, j, kind);
    // The start marker can reveal a proposed destination, not the
    // actual swap. The terminal disguise pulse, the hidden modifier's
    // removal and the true hero's two positions must agree.
    if (kind != 1 || !confirmedRemoval || mark.cast == null || actors.previous[j] == null) return;
    Point dest = position(game.hero(j));
    if (dest == null || dest.distance(actors.previous[j]) <= 1) return;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && p.name.equals("monkey_king_disguise")
          && p.owner == mark.mod.parent()
          && p.caster == mark.mod.parent()
          && dest.near(p.origin)) {
        journal.add(
            markers.swaps,
            end,
            end + 800,
            mark.cast.id(),
            j,
            actors.previous[j].x(),
            actors.previous[j].y(),
            dest.x(),
            dest.y());
        actors.instantCuts.add(j);
        break;
      }
  }

  private void monkeyStates(int tick) throws IOException {
    // Match the roster hero's full handle. Soldier and illusion
    // copies may occupy the same class but do not own the annotation.
    for (int j = 0; j < 10; j++)
      if (monkeyMarks[j][0] != null || monkeyMarks[j][1] != null) {
        Entity hero = game.hero(j);
        for (int kind = 0; kind < 2; kind++) {
          MonkeyMark mark = monkeyMarks[j][kind];
          if (mark == null) continue;
          boolean live = awake(hero) && handle(hero) == mark.mod.parent();
          boolean removed = tablesIn.endedMods.contains(mark.mod.serial());
          // The field is absent in older builds. If present, -1 is
          // the actual unperch, including a destroyed tree.
          Number tree = kind == 0 ? n(hero, "m_nPerchedTree") : null;
          if (!live || removed || tree != null && tree.intValue() < 0)
            stopMonkeyMark(j, kind, input.now, live && removed);
        }
      }
    for (Modifier m : tablesIn.pendingMods) {
      int kind = m.name().equals(PERCHED) ? 0 : m.name().equals(TRANSFORMED) ? 1 : -1;
      if (kind < 0
          || m.parent() != m.caster()
          || m.isAura()
          || tablesIn.endedMods.contains(m.serial())) continue;
      int j = input.slot(m.parent());
      Entity hero = input.entity(m.parent());
      if (!awake(hero)) continue;
      Cast c = castIndex.byAbility.get(m.ability());
      if (kind == 0) {
        if (!monkeyBasics(j)
            && !(traits.stolenCast(c)
                && c.source() == m.caster()
                && "monkey_king_tree_dance".equals(c.key()))) continue;
      } else if (!isMonkey(j)) continue;
      String skill = kind == 0 ? "monkey_king_tree_dance" : "monkey_king_transfiguration";
      if (!rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) continue;
      Number tree = kind == 0 ? n(hero, "m_nPerchedTree") : null;
      if (tree != null && tree.intValue() < 0) continue;
      if (monkeyMarks[j][kind] != null) stopMonkeyMark(j, kind, input.now, false);
      if (kind == 0) c = null;
      if (c != null
          && (!c.key().equals(skill)
              || c.slot() != j
              || c.source() != m.parent()
              || c.tick() != tick)) c = null;
      monkeyMarks[j][kind] = new MonkeyMark(m, input.now, c);
    }
  }

  private void boundlessStrike(Particle p, int tick) throws IOException {
    if (p.origin == null
        || p.end == null
        || !good(p.caster)
        || good(p.binding)
        || good(p.victim)
        || !rules.axis(p.name, p.origin.distance(p.end))) return;
    Cast c = castIndex.closest("monkey_king_boundless_strike", p.caster, 0, 100);
    if (c == null || c.tick() != tick || !markers.flashes.add(c.id())) return;
    // CP0/CP1 locate the impact independently of the caster's current
    // position. The particle's visibility radius alone cannot prove
    // hit width. Require agreement with strike_radius and live bonuses.
    int at = Math.max(input.now, c.time()), expected = 150 + traits.areaBonus(c);
    int width = p.fowRadius == expected ? expected : 0;
    int proof =
        BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.VECTOR;
    if (width > 0) proof |= BattleRules.SIZE;
    journal.add(
        journal.regions,
        at,
        at,
        c.id(),
        0,
        p.origin.x(),
        p.origin.y(),
        width,
        0,
        0,
        proof,
        at,
        List.of(),
        List.of(),
        BattleRules.BAND,
        at,
        0,
        p.end.x(),
        p.end.y(),
        at,
        -1,
        p.fowRadius,
        expected,
        input.now,
        input.now,
        -1);
  }

  private record SpringRelease(Channel channel, Object[] row, int end, boolean early, int radius) {}

  private final Map<Integer, SpringRelease> springReleases = new HashMap<>();

  private void finishSpring(Channel ch, int end, int handle) throws IOException {
    Cast c = ch.cast();
    int start = ch.packetStart().time();
    if (end <= start) return;
    Cast early = castIndex.closest("monkey_king_primal_spring_early", c.source(), 0, 70);
    boolean manual =
        early != null
            && Math.abs(early.time() - end) <= 70
            && early.time() >= start
            && early.slot() == c.slot();
    boolean launched = false, interrupted = !awake(input.entity(c.source()));
    for (Modifier m : tablesIn.pendingMods) {
      if (m.parent() != c.source() || tablesIn.endedMods.contains(m.serial())) continue;
      if (m.caster() == c.source() && m.name().equals(LEAP) && !m.isAura()) launched = true;
      else if (BattleRules.control(m.name())
          || switch (m.name()) {
            case "modifier_stunned",
                    "modifier_bashed",
                    "modifier_nevermore_requiem_fear",
                    "modifier_monkey_king_unperched_stunned",
                    "modifier_lion_voodoo",
                    "modifier_shadow_shaman_voodoo",
                    "modifier_sheepstick_debuff" ->
                true;
            default -> false;
          }) interrupted = true;
    }
    // The actual control or death can occur in the same packet as
    // an early command and a one-tick leap. The command alone never
    // proves an outcome; a later landing carries its own evidence time.
    int outcome = interrupted ? 3 : launched && manual ? 2 : 0;
    Object[] row =
        a(
            start,
            end,
            c.id(),
            ch.normal(),
            handle,
            0,
            0,
            0,
            ch.packetStart().tick(),
            outcome,
            outcome == 0 ? 0 : end);
    journal.add(journal.channels, row);
    springReleases.put(
        c.source(), new SpringRelease(ch, row, end, manual, 375 + traits.areaBonus(c)));
  }

  private void expireSpringReleases() {
    for (var it = springReleases.values().iterator(); it.hasNext(); ) {
      SpringRelease release = it.next();
      if (input.now - release.end > 1800) it.remove();
    }
  }

  private void springLand(Particle p) throws IOException {
    SpringRelease release = springReleases.get(p.caster);
    if (release == null
        || p.origin == null
        || p.age > 1
        || !Float.isFinite(data(p).springCharge)
        || data(p).springCharge < 0
        || data(p).springCharge > 1.1
        || input.now < release.end
        || input.now - release.end > 1800) return;
    Cast c = release.channel.cast();
    // Shard-bound Boundless Strike reuses this very particle. A
    // shot launched after our release belongs to a different move.
    Cast boundless = castIndex.closest("monkey_king_boundless_strike", c.source(), 0, 1800);
    if (boundless != null && (boundless.flags() & 4) != 0 && boundless.time() >= release.end) {
      springReleases.remove(p.caster);
      return;
    }
    // A confirmed position belongs to the independent landing packet,
    // not the selected destination. The renderer only has a short
    // instantaneous ring; the normal hits/slows are unchanged.
    int currentRadius = 375 + traits.areaBonus(c);
    if (p.rx != p.ry || p.rx != p.rz || (p.rx != release.radius && p.rx != currentRadius)) return;
    springReleases.remove(p.caster);
    p.used = true;
    if ((int) release.row[9] == 0 || (int) release.row[9] == 3) {
      release.row[9] = release.early ? 2 : data(p).springCharge >= .98f ? 1 : 2;
      release.row[10] = input.now;
    }
    int at = input.now;
    int proof = BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.INSTANT;
    journal.add(
        journal.regions,
        at,
        at,
        c.id(),
        0,
        p.origin.x(),
        p.origin.y(),
        (int) p.rx,
        0,
        0,
        proof,
        at,
        List.of(),
        List.of(),
        0,
        at,
        0,
        0,
        0,
        at,
        -1,
        p.rx,
        (int) p.rx,
        input.now,
        input.now,
        c.clickError(p.origin));
  }

  private int measure(Cast c) {
    if (c.radius() == 0 || !rules.enabled(c.key())) return c.radius();
    int bonus = traits.areaBonus(c);
    if ("monkey_king_wukongs_command".equals(c.key())
        && castIndex
            .talents
            .getOrDefault(c.source(), Set.of())
            .contains("special_bonus_unique_monkey_king_6")) return 1100 + bonus;
    return c.radius() + bonus;
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "monkey_king",
          input.now,
          cast,
          parent,
          serial,
          start,
          duration,
          center,
          flags);
      if ((flags & BattleRules.SUMMON) != 0
          && start - cast.time() > 100
          && BattleRules.initialGroup(cast.key())) evidence |= BattleRules.SECONDARY;
      if (rules.enabled(cast.key())) {
        if (BattleRules.delay(cast.key()) > 0) {
          evidence |= BattleRules.WARNING;
          activated = start + BattleRules.delay(cast.key());
        }
      }
    }

    @Override
    void onSample() throws IOException {
      boolean fixedArmy =
          (evidence & BattleRules.SPECIAL) != 0
              && "monkey_king_wukongs_command".equals(cast.key())
              && (isMonkey(cast.slot()) || traits.stolenCast(cast));
      Entity parentEntity = input.entity(parent);
      if (parentEntity == null) return;
      // For Wukong keep the ring's measured centre stationary;
      // only the thinker's observed team mask can change.
      Point p =
          fixedArmy
              ? center
              : (evidence & BattleRules.FOLLOW) != 0
                  ? position(input.entity(cast.target()))
                  : position(parentEntity);
      int vis = input.mask(parentEntity);
      if (p == null) return;
      append(journal, game, input.now, p, vis);
    }

    @Override
    void onEnd(int end, int castId) throws IOException {
      int packetEnd = end;
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      write(journal, end, castId, rules.shape(cast.key()), packetEnd, cast.clickError(center));
    }

    @Override
    void particleEnd() throws IOException {
      int end = input.now;
      finish(end);
    }

    @Override
    boolean expireClone() throws IOException {
      if (tablesIn.endedMods.contains(serial)
          || tablesIn.deleted.contains(parent)
          || integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      sample();
      return false;
    }

    @Override
    boolean expireBeam(int tick) throws IOException {
      if (!tablesIn.endedMods.contains(serial) && !tablesIn.deleted.contains(parent)) return false;
      finish(input.now);
      return true;
    }

    @Override
    boolean expire() throws IOException {
      if ((serial != 0 && tablesIn.endedMods.contains(serial))
          || tablesIn.deleted.contains(parent)
          || serial == 0 && integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      return false;
    }

    @Override
    void truncateParticle() throws IOException {
      if (axisEnd != null && normal > input.now - from) {
        evidence |= BattleRules.CLIPPED;
        finish(input.now + 1);
      } else journal.note("particleNoEnd");
    }
  }

  private void reset() {
    for (MonkeyMark[] marks : monkeyMarks) Arrays.fill(marks, null);
    springReleases.clear();
  }

  private void afterLinks(int tick) throws IOException {
    monkeyStates(tick);
  }

  private void afterMotions(int tick) throws IOException {
    expireSpringReleases();
  }

  private void openBeforeAreas() throws IOException {
    for (Channel ch : channelRows.openChannels.values())
      if (monkeySpring(ch.cast()) && input.now >= ch.packetStart().time())
        journal.add(
            journal.channels,
            ch.packetStart().time(),
            input.now + 1,
            ch.cast().id(),
            ch.normal(),
            ch.cast().ability(),
            0,
            0,
            -3,
            ch.packetStart().tick(),
            0,
            0);
    for (int j = 0; j < 10; j++)
      for (int kind = 0; kind < 2; kind++) stopMonkeyMark(j, kind, input.now + 1, false);
  }

  private void observedMarks(Map<String, Object> out) throws IOException {
    if ((rules.enabled("monkey_king_tree_dance")
            || rules.enabled("monkey_king_primal_spring")
            || rules.enabled("monkey_king_transfiguration"))
        && game.heroNames().contains("monkey_king")) out.put("heroMarks", markers.heroMarks);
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
    // The point thinker is created during the charge. The eventual
    // landing particle is the effect and may be absent on interruption.
    if (monkeySpring(c) && m.name().equals("modifier_monkey_king_spring_thinker")) return;
    if ("monkey_king_wukongs_command".equals(c.key())
        && (isMonkey(c.slot()) || traits.stolenCast(c))
        && rules.enabled(c.key())
        && "modifier_monkey_king_fur_army_thinker".equals(m.name())) {
      if (c.tick() == tick && m.duration() > 0)
        areaRows.active.putIfAbsent(
            m.parent(),
            areaRows.begin(
                c,
                m.parent(),
                m.serial(),
                input.now,
                m.duration(),
                null,
                BattleRules.ENTITY | BattleRules.SPECIAL));
      return;
    }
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
    areaRows.active.put(m.parent(), z);
  }

  private void ongoing(int id, Channel ch) throws IOException {
    if (monkeySpring(ch.cast()) && !awake(input.entity(ch.cast().source())))
      channelsIn.channelEnd(id);
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    Cast c = castIndex.byAbility.get(id);
    if (c == null || !c.key().equals(k) || input.now - c.time() > 200)
      c = castIndex.closest(k, handle(game.reference(button, "m_hCaster")), id, 200);
    if (c == null) {
      journal.note("unmatchedChannel");
      return;
    }
    Channel old = channelRows.openChannels.get(id);
    if (old != null && old.cast() == c) return;
    channelsIn.channelEnd(id);
    int normal =
        "monkey_king_primal_spring".equals(k) && !monkeySpring(c)
            ? 0
            : BattleCatalog.channel(k, c.level());
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    if (monkeySpring(ch.cast())) {
      finishSpring(ch, input.now, handle);
      return;
    }
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    journal.add(
        journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasSetParticleFowProperties() && "monkey_king_strike".equals(p.name)) {
      var f = m.getSetParticleFowProperties();
      int end = 1;
      if (f.hasFowControlPoint()
          && f.getFowControlPoint() == 0
          && f.getFowControlPoint2() == end
          && f.getFowRadius() > 0
          && f.getFowRadius() < 4000) p.fowRadius = f.getFowRadius();
    } else if (m.hasUpdateParticleTransform()) {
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
      if (i == 2 && v.getX() == v.getY()) p.width = v.getX();
      if (i == 2
          && p.name.equals("monkey_king_spring")
          && v.getX() == v.getY()
          && v.getX() == v.getZ()) data(p).springCharge = v.getX();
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
    if (p.name.equals("monkey_king_spring")
        && springReleases.containsKey(p.caster)
        && rules.enabled("monkey_king_primal_spring")) {
      springLand(p);
      return;
    }
    if (p.name.equals("monkey_king_furarmy_ring") && rules.enabled("monkey_king_wukongs_command")) {
      // Wukong's exact boundary comes from the ring, and its
      // lifetime from the same actor's thinker. The player's order
      // can differ from the real centre, e.g. when cast from a tree.
      Area army = null;
      for (Area z : areaRows.active.values()) {
        if (!"monkey_king_wukongs_command".equals(z.cast.key())
            || z.cast.source() != p.caster
            || (z.evidence & BattleRules.SPECIAL) == 0
            || z.center != null
            || input.now - z.from > 70) continue;
        if (army != null) return;
        army = z;
      }
      if (army != null && p.origin != null) {
        int expected = traits.radius(army.cast);
        if (rules.size(army.cast.key(), p.name, expected, p.rx, p.ry, p.rz) > 0) {
          army.center = p.origin;
          army.observed = army.radiusAt = input.now;
          army.radius = army.expected = expected;
          army.measured = p.rx;
          army.evidence |= BattleRules.PARTICLE | BattleRules.SIZE;
          army.sample();
          p.used = true;
        }
      }
      return;
    }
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
    if ("monkey_king_strike".equals(p.name)) {
      boundlessStrike(p, tick);
      return true;
    }
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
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
}
