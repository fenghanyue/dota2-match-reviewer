package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

/** Android streaming import checks for invoker. */
final class HeroInvokerEncoding {

  static boolean choice(String hero) {
    return "invoker".equals(hero) || "npc_dota_hero_invoker".equals(hero);
  }

  static boolean upgradeState(String state) {
    return "quas".equals(state) || "wex".equals(state) || "exort".equals(state);
  }
}
