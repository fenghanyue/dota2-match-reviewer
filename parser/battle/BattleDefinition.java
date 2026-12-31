package io.github.fenghanyue.dotareplay;

import java.util.Collection;
import java.util.Set;
import skadistats.clarity.model.Entity;

/**
 * Stateless decisions on a single owner's evidence. A default method denotes an absent capability.
 * Stateful observations belong to one match instance.
 */
interface BattleDefinition {
  String owner();

  int areaBonus(BattleAttributes traits, int source);

  default boolean linkedRank(String key, Set<String> learned) {
    return false;
  }

  boolean matches(String resource, String key);

  boolean particle(BattleRules rules, String resource, String key);

  boolean sameCast(String skill, String modifier);

  boolean mapObject(String ability, String unit, String modifier);

  float candidate(BattleRules rules, String key, String particle, float x, float y, float z);

  int size(BattleRules rules, String key, String particle, int expected, float x, float y, float z);

  default float measurement(String resource, float x, float y, float z) {
    return Float.NaN;
  }

  default boolean innate(
      String selected,
      Entity hero,
      Entity button,
      String key,
      int caster,
      int handle,
      String modifier) {
    return false;
  }

  default boolean connectionFilter(String key, String modifier) {
    return false;
  }

  default boolean pull(String key, String modifier) {
    return false;
  }

  default boolean auxiliary(String key, String modifier) {
    return false;
  }

  default boolean selfBuff(String key, String modifier) {
    return false;
  }

  default boolean sameUnit(String entity, String log) {
    return false;
  }

  default boolean placedWard(String item, String unit) {
    return false;
  }

  default boolean blink(String key) {
    return false;
  }

  default boolean push(String key) {
    return false;
  }

  default boolean statusChannel(String key) {
    return false;
  }

  default boolean impact(String key) {
    return false;
  }

  default boolean direct(String key) {
    return false;
  }

  default boolean samePacket(String key) {
    return false;
  }

  default boolean initialGroup(String key) {
    return false;
  }

  default int bonus(String name) {
    return 0;
  }

  default int delay(String key) {
    return 0;
  }

  default int shape(String key) {
    return 0;
  }

  default int radiusBonus(String key, Set<String> learned) {
    return 0;
  }

  default String channelModifier(String key) {
    return null;
  }

  default BattleRules.Width width(String key, float distance) {
    return null;
  }

  default String talentFlight(
      BattleRules rules, String resource, int speed, Collection<Set<String>> talents) {
    return null;
  }

  default boolean axis(BattleRules rules, String resource, double length) {
    return false;
  }

  default boolean binding(BattleRules rules, String resource, int owner, int bound) {
    return false;
  }

  default boolean attack(BattleRules rules, String key, String resource, int speed) {
    return false;
  }

  default float channelSize(float measured, int duration, int bonus) {
    return 0;
  }

  default int stacks(int stacks, Set<String> talents) {
    return 0;
  }
}
