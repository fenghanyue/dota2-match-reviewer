package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for antimage. */
final class HeroAntimageEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroAntimageEvents(registry);
  }

  private HeroAntimageEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleReleases.class).accepted.on("antimage", this::accepted);
    registry.require(BattleModifierEvents.class).move.on("antimage", this::move);
    registry.require(BattleControllerEvents.class).ended.on("antimage", this::ended);
  }

  private static final String AM_BLINK = "antimage_blink", MANA_VOID = "antimage_mana_void";

  // The impact effect belongs to the primary victim, even if it dies.
  // CP0 is its position and CP1 supplies the actual radius. A blocked
  // cast has no such particle. Reflections swap both entity handles.
  private void manaVoid(Cast c) throws IOException {
    if (!good(c.source()) || !good(c.target()) || (c.flags() & (32 | 128)) != 0) return;
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || p.used
          || !"antimage_manavoid".equals(p.name)
          || p.origin == null
          || p.binding != p.owner
          || !(p.caster == c.source() && p.owner == c.target()
              || p.caster == c.target() && p.owner == c.source())) continue;
      int base = 350 + 50 * Math.max(1, Math.min(3, c.level()));
      int size = p.end == null ? 0 : p.end.ix() - 16384;
      if (size < 400 || size > 1200)
        size = base + HeroAntimageDefinition.INSTANCE.areaBonus(traits, p.caster);
      int proof =
          BattleRules.ENTITY
              | BattleRules.PARTICLE
              | BattleRules.SIZE
              | BattleRules.SPECIAL
              | BattleRules.INSTANT;
      int vis = input.mask(input.entity(p.owner)) & input.mask(input.entity(p.caster));
      journal.add(
          journal.regions,
          c.time(),
          c.time(),
          c.id(),
          p.owner,
          p.origin.x(),
          p.origin.y(),
          size,
          base,
          vis,
          proof,
          c.time(),
          List.of(),
          List.of(),
          0,
          c.time(),
          0,
          0,
          0,
          c.time(),
          -1,
          0,
          size,
          c.time(),
          c.time(),
          -1);
      p.used = true;
    }
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    int actor = c.slot();
    int source = c.source();
    int time = c.time();
    Point start = c.origin();
    if (MANA_VOID.equals(c.key()) && rules.enabled(c.key())) manaVoid(c);
    boolean blink = AM_BLINK.equals(c.key()) && actor >= 0 && (c.flags() & (32 | 256)) == 0;
    if (rules.enabled(l.name()) && blink) {
      // A clone has no row in the ten selected hero paths. Its own
      // launch particle supplies CP0; the destination remains the
      // observed position of exactly that handle after this packet.
      Point before =
          actor < 0 || blink && actors.previousHeroHandle[actor] != source
              ? null
              : actors.previous[actor];
      int evidence = before == null ? 0 : 1;
      for (Particle p : effects.particles.values()) {
        if (p.age != 0
            || p.caster != source
            || p.used
            || p.origin == null
            || !p.name.equals("antimage_blink_start")) continue;
        if (blink && !p.origin.near(before)) {
          before = p.origin;
          evidence = 0;
        }
        if (before == null) before = p.origin;
        if (before.near(p.origin)) evidence |= 2;
        p.used = true;
        break;
      }
      if (before != null && start != null && before.distance(start) > 1) {
        if (blink) actors.instantCuts.add(actor);
        journal.add(
            journal.moves,
            time,
            input.now,
            c.id(),
            actor,
            x(before),
            y(before),
            x(start),
            y(start),
            input.mask(unit),
            c.clickError(start),
            evidence);
      } else journal.note("blinkNoMotion");
    }
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean push =
        BattleRules.push(c.key())
            && input.now - c.time() < 300
            && (c.target() == m.parent() || c.source() == m.parent())
            && BattleRules.motion(m.name());
    Point startPos = actors.previous[j];
    if ((push) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(), new Motion(c, j, c.time(), origin, input.mask(game.hero(j)), requested));
    }
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    journal.add(
        journal.moves,
        m.start(),
        input.now,
        m.cast().id(),
        m.target(),
        x(m.from()),
        y(m.from()),
        x(p),
        y(p),
        m.visibility() & input.mask(hero));
    return true;
  }
}
