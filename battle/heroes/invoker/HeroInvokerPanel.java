package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

final class HeroInvokerPanel implements HeroPanel {

  static final HeroInvokerPanel INSTANCE = new HeroInvokerPanel();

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
    if (!("invoker_invoke".equals(key))) return null;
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

  // Invoker retains his selection when he sells the Scepter. Only an active
  // benefit can light either indicator. In 7.42 each upgrade ID comes from
  // the corresponding ability definitions in heroes/npc_dota_hero_invoker.txt.
  @Override
  public String upgrade(boolean active, Number choice) {
    if (!active) return "none";
    if (choice == null) return "active";
    return switch (choice.intValue()) {
      case 0 -> "none"; // item waiting for the player to select an upgrade
      case 1 -> "quas";
      case 2 -> "wex";
      case 3 -> "exort";
      default -> "active"; // don't guess the element for an unrecognized ID
    };
  }

  @Override
  public boolean selectedUpgrade() {
    return true;
  }

  @Override
  public boolean selectUltimate(String key, int index, boolean occupied) {
    return (!occupied || index == 5)
        && "invoker".equals(BattleCatalog.owner(key))
        && BattleCatalog.ultimate(key);
  }
}
