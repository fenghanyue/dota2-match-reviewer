package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class HeroWeaverPanel implements HeroPanel {

  static final HeroWeaverPanel INSTANCE = new HeroWeaverPanel();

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
    if (!("weaver_time_lapse_ally".equals(key) || "weaver_time_lapse".equals(key))) return null;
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

  static Number shareWeaverLapseCooldown(Number self, Number ally) {
    if (self == null || !Float.isFinite(self.floatValue())) return ally;
    if (ally == null || !Float.isFinite(ally.floatValue())) return self;
    return self.floatValue() >= ally.floatValue() ? self : ally;
  }

  private static boolean isWeaverLapse(String key) {
    return "weaver_time_lapse".equals(key) || "weaver_time_lapse_ally".equals(key);
  }

  @Override
  public Number reconcile(List<Object> rows, String ultimateKey, Number cooldown) {
    Object[] selfLapse = null, allyLapse = null;
    for (Object raw : rows) {
      Object[] row = (Object[]) raw;
      if (integer(row[1], 0) <= 0) continue;
      if ("weaver_time_lapse".equals(row[0])) selfLapse = row;
      else if ("weaver_time_lapse_ally".equals(row[0])) allyLapse = row;
    }
    // A same-tick ally cast can report 30 s on that button before the self
    // button updates. Use the observed shared cooldown for both views.
    if (selfLapse != null && allyLapse != null) {
      selfLapse[2] =
          allyLapse[2] = shareWeaverLapseCooldown((Number) selfLapse[2], (Number) allyLapse[2]);
      if (isWeaverLapse(ultimateKey)) cooldown = (Number) selfLapse[2];
    }

    return cooldown;
  }

  @Override
  public boolean selectUltimate(String key, int index, boolean occupied) {
    return (!occupied || index == 5)
        && "weaver".equals(BattleCatalog.owner(key))
        && BattleCatalog.ultimate(key);
  }

  @Override
  public String upgrade(boolean present, Number choice) {
    return present ? "active" : "none";
  }
}
