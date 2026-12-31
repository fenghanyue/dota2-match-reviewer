package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for item_tpscroll. */
final class ItemTpscrollEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleChannelIndex channelRows;
  private final BattleUnitEvents unitFilters;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new ItemTpscrollEvents(registry);
  }

  private ItemTpscrollEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    channelRows = registry.require(BattleChannelIndex.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry
        .require(BattleCompletion.class)
        .openBeforeAreas
        .on("item_tpscroll", 30, this::openBeforeAreas);
    registry.require(BattleTableEvents.class).birth.on("item_tpscroll", this::birth);
    registry
        .require(BattleTableEvents.class)
        .withoutAbility
        .on("item_tpscroll", this::withoutAbility);
    registry.require(BattleModifierEvents.class).carrier.on("item_tpscroll", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("item_tpscroll", this::unit);
    registry
        .require(BattleChannelEvents.class)
        .afterButtons
        .on("item_tpscroll", 0, this::afterButtons);
    registry.require(BattleChannelEvents.class).ongoing.on("item_tpscroll", this::ongoing);
    registry
        .require(BattleChannelEvents.class)
        .channelStart
        .on("item_tpscroll", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("item_tpscroll", this::close);
    registry.require(BattleChannelEvents.class).mode.on("item_tpscroll", this::mode);
  }

  private final Map<Integer, Teleport> tpEnds = new HashMap<>();

  // Repeated pauses can separate the tick clock from the combat clock by
  // more than the normal matching window. The last scroll may already
  // have lost m_hCaster, so require the cast, channel change and unique
  // self modifier in one packet, with the full scroll and hero handles.
  private Cast packetTeleport(int id, int tick) {
    Cast c = castIndex.byAbility.get(id);
    Teleport tp = tpEnds.get(id);
    if (c == null
        || c.tick() != tick
        || c.slot() < 0
        || !c.key().equals("item_tpscroll")
        || c.ability() != id
        || !good(id)
        || input.slot(c.source()) != c.slot()
        || tp == null
        || tp.normal() <= 0
        || tp.destination() == null) return null;
    for (Cast other : castIndex.recent)
      if (other != c && other.tick() == tick && other.ability() == id) return null;
    boolean found = false;
    for (Modifier m : tablesIn.pendingMods) {
      if (m.ability() != id || !m.name().equals("modifier_teleporting")) continue;
      if (found
          || m.serial() != tp.serial()
          || m.caster() != c.source()
          || m.parent() != c.source()) return null;
      found = true;
    }
    return found ? c : null;
  }

  // The Ancient can fall while a scroll is still channeling. A live
  // self modifier and its scroll must agree with the open channel.
  // Clip it to the last packet without inferring a landing or a cancel.
  private void terminalTeleports() throws IOException {
    Integer status = journal.names.get("modifier_teleporting");
    if (status == null) return;
    for (Channel ch : channelRows.openChannels.values()) {
      Cast c = ch.cast();
      if (ch.tp() == null
          || ch.tp().destination() == null
          || ch.normal() <= 0
          || !c.key().equals("item_tpscroll")
          || c.slot() < 0
          || c.tick() != ch.packetStart().tick()
          || !good(c.ability())
          || !good(c.source())) continue;
      Object[] link = intervals.heroEffects.get(ch.tp().serial());
      if (link == null
          || !status.equals(link[2])
          || (int) link[1] != c.slot()
          || (int) link[6] != c.source()
          || (int) link[7] != c.source()
          || (int) link[11] != c.ability()
          || (int) link[9] >= 0
          || (int) link[10] != ch.normal()) continue;
      int start = Math.max(ch.start(), (int) link[0]);
      if (start > input.now || input.now - (int) link[0] >= ch.normal()) continue;
      journal.add(
          journal.channels,
          start,
          input.now + 1,
          c.id(),
          ch.normal(),
          c.ability(),
          x(ch.tp().destination()),
          y(ch.tp().destination()),
          -3,
          c.tick(),
          ch.tp().serial());
    }
  }

  private void openBeforeAreas() throws IOException {
    terminalTeleports();
  }

  private void birth(String k, CDOTAModifierBuffTableEntry entry) {
    if (entry != null && "modifier_teleporting".equals(k) && entry.hasVEnd()) {
      var v = entry.getVEnd();
      tpEnds.put(
          entry.getAbility(),
          new Teleport(
              world(v.getX(), v.getY()), millis(entry.getDuration()), entry.getSerialNum()));
    }
  }

  private boolean withoutAbility(String k) {
    return "modifier_teleporting".equals(k);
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
        || m.name().equals("modifier_teleporting")
        || BattleRules.control(m.name())
        || m.isAura() && good(m.aura())
        || m.name().equals("modifier_stunned")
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
    areaRows.active.put(m.parent(), z);
  }

  private void afterButtons() {
    tpEnds.clear();
  }

  private void ongoing(int id, Channel ch) throws IOException {
    if (ch.tp() != null && tablesIn.endedMods.contains(ch.tp().serial())) channelsIn.channelEnd(id);
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    Cast c = castIndex.byAbility.get(id);
    if (c == null || !c.key().equals(k) || input.now - c.time() > 200)
      c = castIndex.closest(k, handle(game.reference(button, "m_hCaster")), id, 200);
    boolean delayed = c == null && k.equals("item_tpscroll");
    if (delayed) c = packetTeleport(id, tick);
    if (c == null) {
      journal.note("unmatchedChannel");
      return;
    }
    Channel old = channelRows.openChannels.get(id);
    if (old != null && old.cast() == c) return;
    channelsIn.channelEnd(id);
    int normal = BattleCatalog.channel(k, c.level());
    // TP time can vary with other teleports. A fixed base time is
    // not a promise that this specific channel finishes in 3 seconds.
    Teleport tp = tpEnds.remove(id);
    if (k.equals("item_tpscroll")) normal = tp == null ? 0 : tp.normal();
    // A delayed destination becomes visible on the modifier clock.
    channelRows.openChannels.put(
        id, new Channel(delayed ? input.now : c.time(), c, normal, tp, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = ch.tp() == null ? null : ch.tp().destination();
    if (ch.tp() != null && ch.start() > ch.cast().time())
      journal.add(
          journal.channels,
          ch.start(),
          end,
          ch.cast().id(),
          ch.normal(),
          handle,
          x(dest),
          y(dest),
          -2,
          ch.packetStart().tick(),
          ch.tp().serial());
    else
      journal.add(
          journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
    if (ch.tp() != null && ch.cast().slot() >= 0 && ch.cast().origin() != null && dest != null) {
      Entity hero = game.hero(ch.cast().slot());
      Point p = position(hero);
      if (p != null && p.distance(dest) < 300 && ch.cast().origin().distance(p) > 300)
        journal.add(
            journal.moves,
            input.now,
            input.now,
            ch.cast().id(),
            ch.cast().slot(),
            x(ch.cast().origin()),
            y(ch.cast().origin()),
            x(p),
            y(p),
            input.mask(hero));
    }
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }
}
