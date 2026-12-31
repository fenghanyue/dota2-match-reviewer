package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.Collection;
import java.util.Set;
import skadistats.clarity.model.Entity;

final class HeroWitchDoctorDefinition implements BattleDefinition {
  static final HeroWitchDoctorDefinition INSTANCE = new HeroWitchDoctorDefinition();

  @Override
  public String owner() {
    return "witch_doctor";
  }

  @Override
  public boolean direct(String key) {
    return "witch_doctor_paralyzing_cask".equals(key);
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
    if (!"witch_doctor".equals(selected)) return false;
    if (hero == null || hero.getHandle() != caster || button == null || !button.isExistent())
      return false;
    if (!("witch_doctor_gris_gris".equals(key))) return false;
    if (!Boolean.TRUE.equals(p(button, "m_bHidden")) || integer(n(button, "m_iLevel"), 0) <= 0)
      return false;
    if (!modifier.matches("modifier_[a-z0-9_]{1,87}")) return false;
    for (int j = 0; j < 32; j++)
      if (integer(n(hero, "m_vecAbilities." + SHORT[j]), -1) == handle) return true;
    return false;
  }

  @Override
  public String talentFlight(
      BattleRules rules, String resource, int speed, Collection<Set<String>> talents) {
    String key, required;
    if (resource.equals("witchdoctor_maledict_projectile") && speed == 1200) {
      key = "witch_doctor_maledict";
      required = "special_bonus_unique_witch_doctor_maledict_spread";
    } else return null;
    if (rules.enabled(key))
      for (Set<String> learned : talents) if (learned.contains(required)) return key;
    return null;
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
