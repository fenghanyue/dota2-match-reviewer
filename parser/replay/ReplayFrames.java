package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayOutput.json;

import java.io.*;
import java.util.*;
import skadistats.clarity.model.*;

/** Sample one complete snapshot, preserving the positional frame schema and compact delta order. */
final class ReplayFrames {

  private final Writer framesOut;
  private final ReplayProfile profile;
  private final ReplayEquipment equipment;
  private final ReplayAbilities skills;
  private final ReplayStatistics statistics;
  private final ReplayVision vision;
  private final ReplayBuildings buildings;
  private FrameDelta frameDelta;
  private int frameCount;

  ReplayFrames(
      Writer framesOut,
      ReplayProfile profile,
      ReplayEquipment equipment,
      ReplayAbilities skills,
      ReplayStatistics statistics,
      ReplayVision vision,
      ReplayBuildings buildings) {
    this.framesOut = framesOut;
    this.profile = profile;
    this.equipment = equipment;
    this.skills = skills;
    this.statistics = statistics;
    this.vision = vision;
    this.buildings = buildings;
  }

  void compact() {
    frameDelta = new FrameDelta();
  }

  boolean usesDelta() {
    return frameDelta != null;
  }

  int count() {
    return frameCount;
  }

  boolean due(int tick, boolean active) {
    return frameCount == 0 || !active || tick % 15 == 0;
  }

  void sample(int t, ReplayClock time, ReplayRoster roster, ReplayEntities raw) throws IOException {
    int[] groupOffset = new int[4];
    List<Object> rows = new ArrayList<>(10);
    for (int i = 0; i < 10; i++) {
      Entity e = roster.heroes[i];
      int team = integer(roster.teams[i], 0);
      if (e == null || team < 2 || team > 3) {
        skills.trackUltimate(i, t, null);
        rows.add(null);
        continue;
      }
      String pre = "m_vecPlayerTeamData." + SHORT[i] + ".";
      Entity data = raw.td(team);
      String teamPre = "m_vecDataTeam." + SHORT[groupOffset[team]++] + ".";

      Object[] inventory, neutral, teleport;
      List<Object[]> cooldowns;
      try (var timed = profile.enter("equipment.frame", 1)) {
        inventory = equipment.inventory(e);
        neutral = equipment.neutralEquipment(e);
      }
      ReplayStatistics.Sample stats;
      try (var timed = profile.enter("statistics", 1)) {
        stats =
            statistics.sample(
                i, e, data, raw.resource, teamPre, pre, inventory, neutral, time.active);
      }
      List<Object> abilities;
      try (var timed = profile.enter("abilities", 1)) {
        abilities = skills.abilities(e, i, t);
      }
      try (var timed = profile.enter("equipment.cooldowns", 1)) {
        teleport = equipment.teleport(e);
        cooldowns = equipment.itemCooldowns(e);
      }
      rows.add(
          a(
              coord(e, "X"),
              coord(e, "Y"),
              n(e, "m_iHealth"),
              n(e, "m_iMaxHealth"),
              n(e, "m_flMana"),
              n(e, "m_flMaxMana"),
              stats.lvl(),
              vision.mask(i),
              inventory,
              abilities,
              stats.net(),
              stats.xp(),
              stats.k(),
              stats.d(),
              stats.assists(),
              stats.lh(),
              stats.dn(),
              vision.times(i),
              vision.lastKnown(i),
              neutral,
              teleport,
              cooldowns));
    }
    List<Object> ts;
    try (var timed = profile.enter("buildings", 1)) {
      ts = buildings.sample(raw, vision);
    }
    try (var timed = profile.enter("frames.encode", rows.size())) {
      double clock = time.seconds();
      if (frameCount++ > 0) framesOut.write(',');
      json(
          frameDelta == null ? a(t, clock, rows, ts) : frameDelta.frame(t, clock, rows, ts),
          framesOut);
    }
  }
}
