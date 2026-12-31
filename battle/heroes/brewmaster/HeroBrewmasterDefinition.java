package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import skadistats.clarity.model.Entity;

final class HeroBrewmasterDefinition implements BattleDefinition {
  static final HeroBrewmasterDefinition INSTANCE = new HeroBrewmasterDefinition();

  @Override
  public String owner() {
    return "brewmaster";
  }

  @Override
  public boolean sameUnit(String entity, String log) {
    return switch (entity) {
      case "npc_dota_brewmaster_earth" ->
          log.startsWith(entity + "_")
              && log.length() == entity.length() + 2
              && log.charAt(log.length() - 1) >= '1'
              && log.charAt(log.length() - 1) <= '4';
      case "npc_dota_brewmaster_fire" ->
          log.startsWith(entity + "_")
              && log.length() == entity.length() + 2
              && log.charAt(log.length() - 1) >= '1'
              && log.charAt(log.length() - 1) <= '4';
      case "npc_dota_brewmaster_storm" ->
          log.startsWith(entity + "_")
              && log.length() == entity.length() + 2
              && log.charAt(log.length() - 1) >= '1'
              && log.charAt(log.length() - 1) <= '4';
      case "npc_dota_brewmaster_void" ->
          log.startsWith(entity + "_")
              && log.length() == entity.length() + 2
              && log.charAt(log.length() - 1) >= '1'
              && log.charAt(log.length() - 1) <= '4';
      default -> false;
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
    return matches(resource, key);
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
    if (!"brewmaster".equals(selected)) return false;
    if (hero == null || hero.getHandle() != caster || button == null || !button.isExistent())
      return false;
    if (!("brewmaster_liquid_courage".equals(key))) return false;
    if (!Boolean.TRUE.equals(p(button, "m_bHidden")) || integer(n(button, "m_iLevel"), 0) <= 0)
      return false;
    if (!modifier.matches("modifier_[a-z0-9_]{1,87}")) return false;
    for (int j = 0; j < 32; j++)
      if (integer(n(hero, "m_vecAbilities." + SHORT[j]), -1) == handle) return true;
    return false;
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
