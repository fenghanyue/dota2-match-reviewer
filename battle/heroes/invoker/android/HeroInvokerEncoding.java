package io.github.fenghanyue.dotareplay;

import java.io.IOException;

/** Only Invoker can expose a precise orb choice in the final or sparse upgrade fields. */
final class HeroInvokerEncoding implements ReplayUpgradeDetail {
  static final HeroInvokerEncoding INSTANCE = new HeroInvokerEncoding();

  @Override
  public String capability(String hero, boolean track) throws IOException {
    if (!"invoker".equals(hero) && !"npc_dota_hero_invoker".equals(hero))
      throw new IOException(track ? "orb track on another hero" : "orb upgrade on another hero");
    return "orb";
  }
}
