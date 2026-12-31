package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.event.Order;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.source.Source;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_ChatEvent;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

@UsesEntities
@UsesStringTable("EntityNames")
public class ReplayExport {
  @Insert private Entities entities;
  @Insert private StringTables tables;
  BattleExport battle;
  BattleCreeps creeps;
  final Progress progress;
  final long parseBytes;

  interface Progress {
    void update(String stage, long completed, long total) throws IOException;
  }

  final String id;
  final int winner, gameMode;

  final ReplayProfile profile;
  final ReplayClock clock = new ReplayClock();
  final ReplayEntities raw = new ReplayEntities(() -> entities, () -> tables);
  final ReplayBuildings buildings = new ReplayBuildings();
  final ReplayRoster roster = new ReplayRoster();
  final ReplayVision vision = new ReplayVision(raw);
  final ReplayScores scores = new ReplayScores();
  final ReplayRespawn respawn = new ReplayRespawn();
  final ReplayStatistics statistics = new ReplayStatistics(roster);
  final ReplaySkillLevels levels = new ReplaySkillLevels(raw, clock);
  final ReplayObjectives objectives = new ReplayObjectives();
  final ReplayEquipment items;
  final ReplayAbilities abilities;
  final ReplayUpgrades upgrades;
  final ReplayFrames frames;
  final ReplayCombat combat;
  final ReplayReport report;

  ReplayExport(
      String id, int winner, int gameMode, Writer framesOut, Progress progress, long parseBytes) {
    this(id, winner, gameMode, framesOut, progress, parseBytes, ReplayProfile.OFF);
  }

  ReplayExport(
      String id,
      int winner,
      int gameMode,
      Writer framesOut,
      Progress progress,
      long parseBytes,
      ReplayProfile profile) {
    this.id = id;
    this.winner = winner;
    this.gameMode = gameMode;
    this.progress = progress;
    this.parseBytes = parseBytes;
    this.profile = profile;
    items = new ReplayEquipment(raw, profile);
    abilities = new ReplayAbilities(roster, raw, profile);
    upgrades = new ReplayUpgrades(raw, roster, profile);
    frames = new ReplayFrames(framesOut, profile, items, abilities, statistics, vision, buildings);
    combat = new ReplayCombat(raw, clock, profile);
    report = new ReplayReport(clock, roster, profile);
  }

  @OnEntityCreated(classPattern = ".*")
  public void created(Entity e) {
    try (var timed = profile.enter("entities.create", 1)) {
      raw.created(e, buildings);
    }
  }

  @OnStringTableClear
  public void clearUpgrades() {
    if (battle != null) battle.reset();
    upgrades.clear();
  }

  @OnStringTableEntry("ActiveModifiers")
  public void upgradeEntry(
      StringTable table, int index, String name, skadistats.clarity.protobuf.ByteString raw) {

    try (var timed = profile.enter("modifiers", 1)) {
      ReplayModifiers.read(this.raw, upgrades, battle, index, raw);
    }
  }

  @OnEntityUpdated(classPattern = ".*Ability.*")
  public void abilityChanged(Entity e, FieldPath[] fields, int count) {

    try (var timed = profile.enter("levels.change", 1)) {
      levels.abilityChanged(e, fields, count);
    }
  }

  @OnMessage(CDOTAUserMsg_ChatEvent.class)
  public void pickup(CDOTAUserMsg_ChatEvent e) {

    if (clock.active) objectives.announce(e, profile);
  }

  @UsesStringTable("CombatLogNames")
  @OnCombatLogEntry
  public void combat(Context ctx, CombatLogEntry e) throws IOException {

    try (var timed = profile.enter("combat", 1)) {
      combat.combat(ctx.getTick(), e, battle, objectives, report);
    }
  }

  @UsesStringTable("ModifierNames")
  // Clarity 5.1 flushes combat entries at OnTickEnd order 0. Tied
  // listeners can run in opposite orders on ART and the desktop JVM.
  // Bind casts, modifiers and newly created effects in the same packet.
  @Order(1)
  @OnTickEnd
  public void tick(Context ctx, boolean synthetic) throws IOException {
    int t = ctx.getTick();
    if (t > 500000) throw new SizeLimit();

    if ((t & 1023) == 0) progress.update("parse", 0, parseBytes);
    if (t < 0 || raw.resource == null || raw.rules == null) return;
    ReplayClock.Packet packet;
    try (var timed = profile.enter("clock", 1)) {
      packet = clock.advance(t, ctx.getMillisPerTick(), raw.rules);
    }
    if (packet == ReplayClock.Packet.ENDED) return;
    if (packet == ReplayClock.Packet.PREGAME) {
      levels.trackSkills(t);
      return;
    }
    int pickup = objectives.flush(t, clock.seconds());
    try (var timed = profile.enter("levels.sample", 1)) {
      levels.trackSkills(t);
    }
    boolean update = frames.due(t, clock.active);
    scores.reset();
    try (var sampling = profile.enter("roster", roster.heroes.length)) {
      for (int i = 0; i < roster.heroes.length; i++) {
        Entity e = roster.select(i, raw, profile);
        try (var timed = profile.enter("upgrades", 1)) {
          upgrades.trackUpgrades(i, t, e);
        }
        if (e == null) continue;
        int team = roster.team(i, e);
        if (team == 0) continue;
        String playerPre = "m_vecPlayerTeamData." + SHORT[i] + ".";
        try (var timed = profile.enter("respawn", 1)) {
          respawn.trackRespawn(i, t, playerPre, raw.resource, clock);
        }
        scores.observe(team, raw.resource, playerPre);
        try (var timed = profile.enter("vision", 1)) {
          if (vision.observe(i, t, e, items)) update = true;
        }
      }
    }
    if (battle != null)
      try (var timed = profile.enter("battle.tick", 1)) {
        battle.tick(t, pickup, synthetic);
      }
    if (creeps != null && (!clock.paused() || !clock.active))
      try (var timed = profile.enter("creeps", 1)) {
        creeps.tick(clock.millis());
      }
    if (!clock.active) upgrades.readPermanentBuffs();
    if (scores.changed(t, clock)) update = true;
    if (update)
      try (var timed = profile.enter("frames", 1)) {
        frames.sample(t, clock, roster, raw);
      }
  }

  private static String teamTag(String tag) {
    String s = tag.trim();
    return s.matches("[\\p{L}\\p{M}\\p{N} ._+()!#@/·:\\-]{1,32}") ? s : null;
  }

  void finish(File name, File framesFile, long outputLimit, String mapBuild, CDotaGameInfo info)
      throws IOException {
    if (frames.count() < 2
        || clock.startTick < 0
        || clock.endTick < 0
        || !Double.isFinite(clock.endTime)
        || !Double.isFinite(clock.startTime)
        || combat.events.isEmpty()
        || Arrays.stream(roster.heroNames).anyMatch(Objects::isNull))
      throw new IOException("Missing complete match clock, events or heroes");

    double duration = clock.endTime - clock.startTime;
    List<Object> output;
    try (var timed = profile.enter("report", combat.events.size())) {
      output = combat.finish(report);
      objectives.finish(clock, roster);
      report.prepareReport();
      levels.finish();
      roster.matchPlayers(info);
    }
    Integer[] scores = statistics.scores();
    Map<String, Object> res = new LinkedHashMap<>();
    res.put("schema", 1);
    res.put("id", id);
    res.put("duration", Math.round(duration * 1000) / 1000d);
    res.put("startTick", clock.startTick);
    res.put("endTick", clock.endTick);
    res.put("frameStep", 0.5);
    res.put("tickMs", clock.tickMs);
    res.put("gameMode", gameMode);
    res.put("winner", winner);
    res.put("heroNames", roster.heroNames);
    res.put("teams", roster.teams);
    res.put("scores", scores);
    res.put("scoreEvents", this.scores.scoreEvents);
    res.put("respawnEvents", respawn.respawnEvents);
    res.put("summary", statistics.summary);

    if (battle != null)
      try (var timed = profile.enter("battle.finish", output.size())) {
        res.put("battle", battle.finish(output));
      }
    if (creeps != null) res.put("creeps", creeps.finish((int) Math.round(duration * 1000)));
    if (frames.usesDelta()) res.put("frameDeltas", 1);
    res.put("steamIds", roster.steamIds);
    res.put("kda", statistics.kda());
    res.put("playerNames", roster.playerNames);
    res.put("permanentBuffs", upgrades.permanentBuffs);
    res.put("objectives", objectives.objectives);
    if (hasSupportedMap(mapBuild)) {
      res.put("aghanimUpgrades", upgrades.aghanimUpgrades);
      res.put("aghChanges", upgrades.aghChanges);
      res.put("ultChanges", abilities.ultChanges);
    }
    res.put("purchases", report.purchases);
    res.put("extraDamage", report.extraDamage);
    res.put("skillUpgrades", levels.skillUpgrades);
    statistics.support(res);
    res.put("teamTags", a(teamTag(info.getRadiantTeamTag()), teamTag(info.getDireTeamTag())));
    res.put("leagueId", info.getLeagueid() > 0 ? info.getLeagueid() : null);
    if (mapBuild != null) res.put("mapBuild", mapBuild);
    res.put("towers", buildings.towerSpec);
    res.put("fountains", buildings.fountainSpec);
    res.put("pauses", clock.pauses);
    res.put("itemKeys", items.itemKeys);
    res.put("skillKeys", abilities.skillKeys);
    try (var timed = profile.enter("output", output.size())) {
      ReplayOutput.write(name, framesFile, outputLimit, res, output, progress);
    }
    System.out.printf(
        "id=%s duration=%.3f ticks=%d..%d tickMs=%.4f winner=%d scores=%s frames=%d events=%d"
            + " pauses=%s heroNames=%s towers=%d items=%d skills=%d%n",
        id,
        duration,
        clock.startTick,
        clock.endTick,
        clock.tickMs,
        winner,
        Arrays.toString(scores),
        frames.count(),
        output.size(),
        clock.pauses.size(),
        Arrays.toString(roster.heroNames),
        buildings.towerSpec.size(),
        items.itemKeys.size(),
        abilities.skillKeys.size());
  }

  static class SizeLimit extends IOException {
    SizeLimit() {
      super("Normalized replay exceeds configured limit");
    }
  }

  interface SourceFactory {
    Source open() throws IOException;
  }

  static void export(SourceFactory source, File output, long outputLimit, Progress progress)
      throws IOException {

    String path = System.getProperty("replay.profile");
    ReplayProfile profile = ReplayProfile.configured(path);
    if (profile.enabled() && output.getCanonicalFile().equals(new File(path).getCanonicalFile()))
      throw new IOException("Profile must be separate from replay output");
    try (var whole = profile.enter("export", 1)) {
      parse(source, output, outputLimit, progress, profile);
    }
    profile.write(path);
  }

  private static void parse(
      SourceFactory source, File output, long outputLimit, Progress progress, ReplayProfile profile)
      throws IOException {
    final String mapBuild;
    try (Source header = source.open()) {
      mapBuild = readMapBuild(header);
    }
    final var fileInfo = ReplayInput.readInfo(source);
    final var info = fileInfo.getGameInfo().getDota();
    if (!info.hasMatchId() || info.getMatchId() == 0)
      throw new IOException("Replay has no Dota match ID");
    File frameFile =
        File.createTempFile("dota-frames-", ".tmp", output.getAbsoluteFile().getParentFile());
    try {
      ReplayExport parser;
      try (Writer frameOut =
              new BufferedWriter(
                  new OutputStreamWriter(
                      new ReplayOutput.BoundedOutputStream(
                          new FileOutputStream(frameFile), outputLimit),
                      StandardCharsets.UTF_8),
                  64 * 1024);
          Source replay = source.open()) {
        parser =
            new ReplayExport(
                Long.toUnsignedString(info.getMatchId()),
                info.getGameWinner(),
                info.getGameMode(),
                frameOut,
                progress,
                0,
                profile);
        // On-device imports use the compact transport even for short matches.
        // Keep the desktop fixture readable by existing analysis tools.
        if (outputLimit != Long.MAX_VALUE
            || fileInfo.getPlaybackTime() > 54 * 60
            || Boolean.getBoolean("replay.compact")) parser.frames.compact();

        for (var player : info.getPlayerInfoList())
          profile.activate(keyCombat(player.getHeroName()));
        try (var timed = profile.enter("decode", 1)) {
          if (hasSupportedMap(mapBuild)) {
            var feed =
                new BattleFeed(
                    parser.raw,
                    parser.roster,
                    parser.clock,
                    parser.vision,
                    parser.upgrades,
                    parser.combat,
                    profile);
            parser.battle = new BattleExport(feed, mapBuild);
            for (var player : info.getPlayerInfoList())
              parser.battle.enable(keyCombat(player.getHeroName()));
            // Observe existing reads. No extra entity lookups or additional slot scans.
            parser.roster.onSelected(parser.battle::selected);
            parser.items.onFirstSource(parser.battle::enable);
            parser.abilities.onFirstSource(parser.battle::enable);
            parser.report.onPurchase(parser.battle::enable);
            parser.levels.attach(parser.battle);
            parser.creeps = new BattleCreeps();
            new SimpleRunner(replay).runWith(parser, parser.battle, parser.creeps);
          } else new SimpleRunner(replay).runWith(parser);
        }
      }
      progress.update("write", 0, frameFile.length());
      parser.finish(output, frameFile, outputLimit, mapBuild, info);
      progress.update("write", frameFile.length(), frameFile.length());
    } finally {
      frameFile.delete();
    }
  }

  static String readMapBuild(Source source) throws IOException {
    return ReplayInput.readMapBuild(source);
  }

  static String mapBuildFromDirectory(String directory) {
    return ReplayInput.mapBuildFromDirectory(directory);
  }

  static boolean hasSupportedMap(String build) {
    return ReplayInput.hasSupportedMap(build);
  }

  public static void main(String[] args) throws Exception {
    if (args.length != 2)
      throw new IllegalArgumentException("Usage: ReplayExport file.dem replay.json");
    export(
        () -> new MappedFileSource(args[0]),
        new File(args[1]),
        Long.MAX_VALUE,
        (stage, done, total) -> {});
  }
}
