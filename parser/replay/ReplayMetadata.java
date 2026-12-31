package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

/**
 * Fixed schema fields and completeness checks, separate from event processing and stream writes.
 */
final class ReplayMetadata {
  static String teamTag(String tag) {
    String s = tag.trim();
    return s.matches("[\\p{L}\\p{M}\\p{N} ._+()!#@/·:\\-]{1,32}") ? s : null;
  }

  static double duration(ReplayClock clock, int frames, int events, String[] names)
      throws IOException {
    if (frames < 2
        || clock.startTick < 0
        || clock.endTick < 0
        || !Double.isFinite(clock.endTime)
        || !Double.isFinite(clock.startTime)
        || events == 0
        || Arrays.stream(names).anyMatch(Objects::isNull))
      throw new IOException("Missing complete match clock, events or heroes");

    return clock.endTime - clock.startTime;
  }

  static Map<String, Object> start(
      String id, double duration, ReplayClock clock, int gameMode, int winner) {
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
    return res;
  }

  static void competition(Map<String, Object> res, CDotaGameInfo info, String mapBuild) {
    res.put("teamTags", a(teamTag(info.getRadiantTeamTag()), teamTag(info.getDireTeamTag())));
    res.put("leagueId", info.getLeagueid() > 0 ? info.getLeagueid() : null);
    if (mapBuild != null) res.put("mapBuild", mapBuild);
  }
}
