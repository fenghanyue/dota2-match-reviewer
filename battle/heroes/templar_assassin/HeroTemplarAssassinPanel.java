package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

final class HeroTemplarAssassinPanel implements HeroPanel {

  static final HeroTemplarAssassinPanel INSTANCE = new HeroTemplarAssassinPanel();

  @Override
  public String readiness(
      String key,
      Number level,
      Number cd,
      boolean indefinite,
      Number charges,
      Number restore,
      Number mana,
      Number cost) {
    if (!("templar_assassin_psionic_trap".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    // A charge-based ability can have zero normal cooldown while recharging.
    if (indefinite || (integer(charges, -1) == 0 && real(restore, 0) > 0)) return "cooldown";
    if (cd == null || !Float.isFinite(cd.floatValue())) return null;
    if (cd.floatValue() > 0) return "cooldown";
    if (cost == null || cost.intValue() < 0) return null;
    if (cost.intValue() == 0) return "ready";
    if (mana == null || !Float.isFinite(mana.floatValue())) return null;
    return mana.floatValue() < cost.intValue() ? "mana" : "ready";
  }

  @Override
  public boolean selectUltimate(String key, int index, boolean occupied) {
    return (!occupied || index == 5)
        && "templar_assassin".equals(BattleCatalog.owner(key))
        && BattleCatalog.ultimate(key);
  }

  @Override
  public String upgrade(boolean present, Number choice) {
    return present ? "active" : "none";
  }
}
