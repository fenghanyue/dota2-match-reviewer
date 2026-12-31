package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.model.*;

/** Live, read-only views of the source packet. The battle listener owns none of these streams. */
final class BattleFeed {

  private final ReplayEntities raw;
  private final ReplayRoster roster;
  private final ReplayClock clock;
  private final ReplayVision vision;
  private final ReplayUpgrades upgrades;
  private final List<Object> events;
  private final List<String> names;
  final ReplayProfile profile;

  BattleFeed(
      ReplayEntities raw,
      ReplayRoster roster,
      ReplayClock clock,
      ReplayVision vision,
      ReplayUpgrades upgrades,
      ReplayCombat combat,
      ReplayProfile profile) {
    this.raw = raw;
    this.roster = roster;
    this.clock = clock;
    this.vision = vision;
    this.upgrades = upgrades;
    this.events = Collections.unmodifiableList(combat.events);
    this.profile = profile;
    names = Collections.unmodifiableList(Arrays.asList(roster.heroNames));
  }

  Entity rules() {
    return raw.rules;
  }

  String unitName(Entity entity) {
    return raw.unitName(entity);
  }

  Entity reference(Entity entity, String property) {
    return raw.reference(entity, property);
  }

  String entityKey(Entity entity, String kind) {
    return raw.entityKey(entity, kind);
  }

  Entity hero(int slot) {
    return roster.heroes[slot];
  }

  String heroName(int slot) {
    return roster.heroNames[slot];
  }

  Object team(int slot) {
    return roster.teams[slot];
  }

  List<String> heroNames() {
    return names;
  }

  List<Object> events() {
    return events;
  }

  int count() {
    return roster.heroes.length;
  }

  int visibility(Entity entity) {
    return vision.visibility(entity);
  }

  int mask(int slot) {
    return vision.mask(slot);
  }

  boolean hasUpgrade(int handle, boolean scepter) {
    return upgrades.hasUpgrade(handle, scepter);
  }

  boolean active() {
    return clock.active;
  }

  int startTick() {
    return clock.startTick;
  }

  int previousTick() {
    return clock.previousTick;
  }

  int endTick() {
    return clock.endTick;
  }

  double startTime() {
    return clock.startTime;
  }

  double estimatedClock() {
    return clock.estimatedClock;
  }

  double endTime() {
    return clock.endTime;
  }

  double tickMs() {
    return clock.tickMs;
  }
}
