package io.github.fenghanyue.dotareplay;

import android.util.JsonReader;
import java.io.IOException;

/** One validation session per file, independent of the DEM decoder and the WebView. */
final class ReplayEncoding {

  private final ReplayChecks limits = new ReplayChecks();
  private final ReplayFrameEncoding frames = new ReplayFrameEncoding();
  private final ReplayBattleEncoding battle = new ReplayBattleEncoding(limits);

  void frames(JsonReader j) throws IOException {
    frames.frames(j);
  }

  void battle(JsonReader j) throws IOException {
    battle.battle(j);
  }

  void creeps(JsonReader j) throws IOException {
    ReplayCreepEncoding.read(j, limits);
  }

  void check(boolean encoded, int players, double duration) throws IOException {
    limits.checkDuration(duration);
    frames.check(encoded, players);
    battle.check(players);
  }
}
