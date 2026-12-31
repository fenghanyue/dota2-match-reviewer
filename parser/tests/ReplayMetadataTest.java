package io.github.fenghanyue.dotareplay;

import java.io.IOException;
import java.util.List;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

final class ReplayMetadataTest {
  public static void main(String[] args) throws IOException {
    var clock = new ReplayClock();
    var names = new String[] {"a", "b"};
    invalid(clock, 2, 2, names);
    clock.startTime = 20;
    clock.startTick = 600;
    clock.endTick = 1000;
    clock.endTime = 33.33331;
    invalid(clock, 1, 1, names);
    invalid(clock, 2, 0, names);
    invalid(clock, 2, 1, new String[] {"a", null});
    double end = ReplayMetadata.duration(clock, 2, 1, names);
    var meta = ReplayMetadata.start("123", end, clock, 22, 3);
    assert meta.get("duration").equals(13.333);
    assert List.copyOf(meta.keySet())
        .equals(
            List.of(
                "schema",
                "id",
                "duration",
                "startTick",
                "endTick",
                "frameStep",
                "tickMs",
                "gameMode",
                "winner"));
    var info =
        CDotaGameInfo.newBuilder()
            .setRadiantTeamTag("  星之队+ ")
            .setDireTeamTag("bad\nname")
            .setLeagueid(27)
            .build();
    ReplayMetadata.competition(meta, info, "dota_v7057");
    var tags = (Object[]) meta.get("teamTags");
    assert tags[0].equals("星之队+") && tags[1] == null;
    assert meta.get("leagueId").equals(27);
    assert meta.get("mapBuild").equals("dota_v7057");
    assert ReplayMetadata.teamTag("a".repeat(32)) != null;
    assert ReplayMetadata.teamTag("a".repeat(33)) == null;
    System.out.println("OK required fields, stable order, duration rounding and competition tags");
  }

  private static void invalid(ReplayClock clock, int frames, int events, String[] names) {
    try {
      ReplayMetadata.duration(clock, frames, events, names);
      throw new AssertionError("Missing fields");
    } catch (IOException expected) {
    }
  }
}
