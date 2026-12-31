package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleRules.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import skadistats.clarity.model.Entity;

final class HeroMonkeyKingDefinition implements BattleDefinition {
  static final HeroMonkeyKingDefinition INSTANCE = new HeroMonkeyKingDefinition();

  @Override
  public String owner() {
    return "monkey_king";
  }

  @Override
  public int shape(String key) {
    return switch (key) {
      case "monkey_king_wukongs_command" -> RING;
      default -> 0;
    };
  }

  private static String normal(String key) {
    return key.replace("item_", "").replace("_", "");
  }

  @Override
  public boolean matches(String resource, String key) {
    if (resource.isEmpty() || key == null) return false;
    String a = normal(resource), b = normal(key);
    return b.length() >= 5 && (a.startsWith(b) || a.endsWith(b));
  }

  @Override
  public boolean particle(BattleRules rules, String resource, String key) {
    if (matches(resource, key)) return true;
    if (!rules.enabled(key)) return false;
    return switch (key) {
      case "monkey_king_wukongs_command" -> resource.equals("monkey_king_furarmy_ring");
      default -> false;
    };
  }

  @Override
  public boolean sameCast(String skill, String modifier) {
    return modifier != null
        && (modifier.equals("modifier_" + skill) || modifier.startsWith("modifier_" + skill + "_"));
  }

  @Override
  public boolean mapObject(String ability, String unit, String modifier) {
    if (unit == null || ability == null || unit.startsWith("npc_dota_hero_")) return false;
    if ("npc_dota_thinker".equals(unit)) return true;
    return (sameCast(ability, modifier) || "modifier_kill".equals(modifier))
        && !unit.startsWith("npc_dota_creep_")
        && !unit.startsWith("npc_dota_neutral_")
        && !unit.equals("npc_dota_roshan")
        && !unit.equals("npc_dota_base_additive");
  }

  @Override
  public float candidate(
      BattleRules rules, String key, String particle, float x, float y, float z) {
    if (!(x >= 12 && x <= 4000)) return 0;
    if (x == y && y == z || y == z && (y == 0 || y == 1)) return x;
    return 0;
  }

  @Override
  public int size(
      BattleRules rules, String key, String particle, int expected, float x, float y, float z) {
    float value = rules.candidate(key, particle, x, y, z);
    if (value == 0 || !rules.known()) return 0;
    return Math.abs(value - expected) < .05f ? expected : 0;
  }

  @Override
  public boolean innate(
      String selected,
      Entity hero,
      Entity button,
      String key,
      int caster,
      int handle,
      String modifier) {
    if (!"monkey_king".equals(selected)) return false;
    if (hero == null || hero.getHandle() != caster || button == null || !button.isExistent())
      return false;
    if (!("monkey_king_mischief".equals(key))) return false;
    if (!Boolean.TRUE.equals(p(button, "m_bHidden")) || integer(n(button, "m_iLevel"), 0) <= 0)
      return false;
    if (!modifier.matches("modifier_[a-z0-9_]{1,87}")) return false;
    for (int j = 0; j < 32; j++)
      if (integer(n(hero, "m_vecAbilities." + SHORT[j]), -1) == handle) return true;
    return false;
  }

  // 7.42 strike_cast_range. The click, wind-up and individual hit
  // particles cannot supply the endpoints of the completed strike.
  @Override
  public boolean axis(BattleRules rules, String name, double length) {
    return "monkey_king_strike".equals(name)
        && rules.enabled("monkey_king_boundless_strike")
        && Math.abs(length - 1100) < 1;
  }

  @Override
  public int areaBonus(BattleAttributes traits, int source) {
    Entity unit = traits.input.entity(source);
    if (unit == null) return 0;
    int bonus = 0;
    for (int slot = 0; slot < 6; slot++) bonus += traits.slotContribution(unit, slot);
    return bonus + traits.casterBonus(traits.game.unitName(unit), unit, source);
  }
}
