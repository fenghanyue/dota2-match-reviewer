package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for lion. */
final class HeroLionEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleLinkIndex beams;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroLionEvents(registry);
  }

  private HeroLionEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    beams = registry.require(BattleLinkIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleCycle.class).reset.on("lion", 0, this::reset);
    registry.require(BattleObjectEvents.class).afterSampling.on("lion", 10, this::afterSampling);
    registry.require(BattleLinkEvents.class).afterActive.on("lion", 0, this::afterActive);
    registry.require(BattleLinearEvents.class).open.on("lion", this::open);
    registry.require(BattleLinearEvents.class).stop.on("lion", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("lion", this::clip);
  }

  // AoE Hex (level 25 talent) emits no separate ground-ring particle. Require
  // the learned talent, a point-cast order, and at least one hexed unit within
  // the expected radius (plus collision hull), rejecting any mismatch.
  private void voodooAreas(int tick) throws IOException {
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() < tick) break;
      if (c.tick() != tick
          || !"lion_voodoo".equals(c.key())
          || !rules.enabled(c.key())
          || c.click() == null
          || good(c.target())
          || c.slot() < 0) continue;
      if (!castIndex
          .talents
          .getOrDefault(c.source(), Set.of())
          .contains("special_bonus_unique_lion_4")) continue;
      int expected = 250 + traits.areaBonus(c);
      Set<Integer> affected = new LinkedHashSet<>();
      for (Modifier m : tablesIn.pendingMods)
        if ("modifier_lion_voodoo".equals(m.name())
            && m.caster() == c.source()
            && m.ability() == c.ability()) affected.add(m.parent());
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && "lion_spell_voodoo_ambient".equals(p.name)
            && p.caster == c.source()
            && good(p.owner)) affected.add(p.owner);
      int within = 0;
      boolean outside = false;
      for (int h : affected) {
        Point pos = position(input.entity(h));
        if (pos == null) continue;
        float d = c.click().distance(pos);
        if (d <= expected + 48) within++;
        else if (d > expected + 64) {
          outside = true;
          break;
        }
      }
      if (within == 0 || outside || !markers.flashes.add(c.id())) continue;
      int at = Math.max(c.time(), input.now);
      int proof = BattleRules.INSTANT | BattleRules.SPECIAL | BattleRules.SIZE;
      journal.add(
          journal.regions,
          at,
          at,
          c.id(),
          0,
          c.click().x(),
          c.click().y(),
          expected,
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
          0,
          expected,
          input.now,
          input.now,
          0);
    }
  }

  // Finger of Death emits one particle per struck unit and a 0.25s delay
  // modifier. CP3 distinguishes the primary beam (CP3==caster) from Scepter
  // splash branches (CP3==primary target). Lotus reflections share the packet.
  private void fingerBeams(int tick) {
    List<Cast> fingers = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() < tick) break;
      if (c.tick() == tick
          && "lion_finger_of_death".equals(c.key())
          && rules.enabled(c.key())
          && c.slot() >= 0) {
        if (fingers == null) fingers = new ArrayList<>();
        fingers.add(c);
      }
    }
    if (fingers == null) return;
    List<Particle> beams = new ArrayList<>();
    Set<String> splashOrigins = new HashSet<>(), struckBy = new HashSet<>();
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || p.used
          || !"lion_spell_finger_of_death".equals(p.name)
          || !good(p.binding)
          || !good(p.victim)
          || !good(p.chain)) continue;
      beams.add(p);
      if (p.chain != p.binding) splashOrigins.add(p.binding + ":" + p.chain);
      else struckBy.add(p.binding + ":" + p.victim);
    }
    for (Particle p : beams) {
      Modifier mod = null;
      for (Modifier m : tablesIn.pendingMods) {
        if (!"modifier_lion_finger_of_death".equals(m.name())
            || tablesIn.endedMods.contains(m.serial())
            || areaRows.beamAreas.containsKey(m.serial())
            || m.caster() != p.binding
            || m.parent() != p.victim) continue;
        mod = m;
        break;
      }
      if (mod == null) continue;
      Cast match = null;
      boolean reflected = false;
      for (Cast c : fingers)
        if (c.source() == p.binding) {
          if (match != null) {
            match = null;
            break;
          }
          match = c;
        }
      if (match == null
          && input.slot(p.binding) >= 0
          && traits.activeEffect(
              BattleProviders.modifierSource("modifier_item_lotus_orb_active"), p.binding)) {
        for (Cast c : fingers)
          if ((c.target() == p.binding || struckBy.contains(c.source() + ":" + p.binding))
              && (p.victim == c.source() || p.chain == c.source())) {
            if (match != null) {
              match = null;
              break;
            }
            match = c;
          }
        reflected = match != null;
      }
      if (match == null) continue;
      boolean splash = p.chain != p.binding;
      Entity castEnt = input.entity(p.binding),
          fromEnt = input.entity(splash ? p.chain : p.binding),
          toEnt = input.entity(p.victim);
      Point pFrom = position(fromEnt), pTo = position(toEnt);
      if (pFrom == null || pTo == null) continue;
      int vis = input.mask(castEnt) & input.mask(fromEnt) & input.mask(toEnt);
      int evidence =
          BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.VECTOR;
      int rad = 0;
      if (splash) evidence |= BattleRules.SECONDARY;
      else {
        boolean scepter =
            reflected
                ? (game.hasUpgrade(p.binding, true)
                    || splashOrigins.contains(p.binding + ":" + p.victim))
                : (match.flags() & 2) != 0;
        if (scepter) {
          rad = 325 + HeroLionDefinition.INSTANCE.areaBonus(traits, p.binding);
          evidence |= BattleRules.SIZE;
        }
      }
      Area z =
          areaRows.begin(
              match,
              mod.parent(),
              mod.serial(),
              Math.max(match.time(), input.now),
              mod.duration(),
              pFrom,
              evidence);
      z.axisEnd = pTo;
      z.radius = rad;
      z.expected = rad;
      z.firstMask = vis;
      if (reflected) z.bindingName = journal.key("item_lotus_orb");
      areaRows.beamAreas.put(mod.serial(), z);
      p.used = true;
    }
  }

  private void reset() {}

  private void afterSampling(int tick) throws IOException {
    voodooAreas(tick);
    fingerBeams(tick);
  }

  private final class DrainLeg implements BattleLinkIndex.Leg {
    final Cast cast;
    final int target, targetSlot, casterSerial, recipient, started, tick;

    DrainLeg(
        Cast cast,
        int target,
        int targetSlot,
        int casterSerial,
        int recipient,
        int started,
        int tick) {
      this.cast = cast;
      this.target = target;
      this.targetSlot = targetSlot;
      this.casterSerial = casterSerial;
      this.recipient = recipient;
      this.started = started;
      this.tick = tick;
    }

    public boolean expire() throws IOException {
      if (tablesIn.endedMods.contains(recipient)
          || tablesIn.deleted.contains(target)
          || tablesIn.deleted.contains(cast.source())) {
        close(input.now, false);
        return true;
      }
      return false;
    }

    public void truncate() throws IOException {
      close(input.now + 1, true);
    }

    @Override
    public void close(int end, boolean clipped) throws IOException {
      if (end > started)
        journal.add(
            beams.connections,
            started,
            end,
            cast.id(),
            target,
            targetSlot,
            casterSerial,
            recipient,
            tick,
            0,
            clipped ? 1 : 0);
    }
  }

  private void afterActive(int tick) throws IOException {
    // Mana Drain attaches one target modifier per drained unit (up to 3
    // simultaneously with Shard). Without Shard there is no caster modifier.
    Map<Integer, Integer> drainImmunity = null;
    for (Modifier m : tablesIn.pendingMods) {
      if (tablesIn.endedMods.contains(m.serial()) || !good(m.ability())) continue;
      if (m.caster() == m.parent() && "modifier_lion_mana_drain_immunity".equals(m.name())) {
        if (drainImmunity == null) drainImmunity = new HashMap<>();
        drainImmunity.put(m.ability(), m.serial());
      }
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (tablesIn.endedMods.contains(m.serial())
          || m.caster() == m.parent()
          || !good(m.ability())
          || !"modifier_lion_mana_drain".equals(m.name())) continue;
      Cast c = castIndex.byAbility.get(m.ability());
      if (c == null
          || !"lion_mana_drain".equals(c.key())
          || !rules.enabled(c.key())
          || c.slot() < 0
          || c.source() != m.caster()
          || c.tick() != tick) continue;
      int casterSerial = drainImmunity == null ? 0 : drainImmunity.getOrDefault(m.ability(), 0);
      BattleLinkIndex.Leg old =
          beams.legs.put(
              m.serial(),
              new DrainLeg(
                  c,
                  m.parent(),
                  input.slot(m.parent()),
                  casterSerial,
                  m.serial(),
                  Math.max(input.now, c.time()),
                  tick));
      if (old != null) old.close(input.now, false);
    }
  }

  private void open(Linear l) throws IOException {
    Cast cast = lineCast(l);
    String k = cast == null ? rules.linear(l.resource()) : cast.key();
    if (k == null) {
      journal.unknown("linearNoSpell", l.resource(), game.unitName(input.entity(l.source())));
      return;
    }
    int actor = input.slot(l.source());
    if (travel.linear.size() > 4096) {
      journal.note("linearOverflow");
      return;
    }
    BattleRules.Width width = cast == null ? null : rules.width(k, l.distance());
    int bonus = width == null ? 0 : traits.areaBonus(cast);
    if (width != null
        && "lion_impale".equals(k)
        && !(l.fowRadius() > 0 && Math.abs(l.fowRadius() - (width.near() + bonus)) <= 1))
      width = null;
    Object[] line =
        a(
            input.now,
            0,
            journal.key(k),
            actor,
            -1,
            2,
            cast == null ? -1 : cast.id(),
            l.source(),
            0,
            l.id(),
            l.origin().x(),
            l.origin().y(),
            l.vx(),
            l.vy(),
            l.ax(),
            l.ay(),
            l.distance(),
            l.maxSpeed(),
            width == null ? 0 : width.near() + bonus,
            width == null ? 0 : width.far() + bonus);
    travel.linearSources.put(l.id(), "lion");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      journal.add(journal.flights, row);
    }
  }

  private void clip(Object[] f) throws IOException {
    Object[] row = Arrays.copyOf(f, 21);
    row[1] = input.now + 1;
    row[20] = BattleRules.CLIPPED;
    journal.add(journal.flights, row);
  }

  private Cast lineCast(Linear l) {
    return matchResource(l.resource(), l.source(), 3500);
  }

  private Cast matchResource(String res, int source, int window) {
    String known = rules.linear(res);
    Cast result = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > window || (good(source) && source != c.source())) continue;
      if (!c.key().equals(known) && !BattleRules.matches(res, c.key())) continue;
      if (result != null && (result.source() != c.source() || result.time() == c.time()))
        return null;
      if (result == null) result = c;
    }
    return result;
  }
}
