package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import java.io.IOException;

/** Check the optional map pickup type against the replay dictionary after both arrive. */
final class ReplayMapPickups {
  private int runeName = -1, runeBinding = -1;

  void name(String key, int id) {
    if (key.equals("dota_item_rune")) runeName = id;
  }

  void binding(int name, double value) throws IOException {
    if (value != (int) value
        || value < -1
        || value > 255
        || runeBinding >= 0 && runeBinding != name) throw invalid("regions");
    runeBinding = name;
  }

  void check() throws IOException {
    if (runeBinding >= 0 && runeBinding != runeName) throw invalid("regions rune binding");
  }
}
