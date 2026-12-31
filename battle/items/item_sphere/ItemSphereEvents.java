package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for item_sphere. */
final class ItemSphereEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;

  static void install(BattleRegistry registry) {
    new ItemSphereEvents(registry);
  }

  private ItemSphereEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    registry.require(BattleEntityEvents.class).created.on("item_sphere", this::created);
    registry.require(BattleEntityEvents.class).deleted.on("item_sphere", this::deleted);
    registry.require(BattleEntityEvents.class).updated.on("item_sphere", this::sphereChanged);
    registry.require(BattleEntityEvents.class).resource.on("item_sphere", this::resource);
    registry.require(BattleCycle.class).reset.on("item_sphere", 0, this::reset);
    registry.require(BattleCycle.class).beforeActions.on("item_sphere", 0, this::blocks);
  }

  // Roshan shares Linken's particle. Require a ready item entering
  // cooldown, equipped by the protected hero, in the very same packet.
  private static final String SPHERE_CLASS = "CDOTA_Item_Sphere";
  private final Set<Integer> readySpheres = new HashSet<>(), spentSpheres = new HashSet<>();
  private final Set<Integer> sphereEffects = new LinkedHashSet<>();

  private void sphereChanged(Entity e, FieldPath[] paths, int count) {
    int id = e.getHandle();
    float cd = real(n(e, "m_fCooldown"), -1);
    if (cd == 0) readySpheres.add(id);
    else if (readySpheres.remove(id) && cd > 0 && game.active()) spentSpheres.add(id);
  }

  private boolean sphereOnHero(int owner, int item) {
    for (Modifier m : tablesIn.modifiers.values())
      if (m.parent() == owner
          && m.caster() == owner
          && m.ability() == item
          && "modifier_item_sphere".equals(m.name())) return true;
    return false;
  }

  private void blocks(int tick) throws IOException {
    for (int owner : sphereEffects) {
      int j = input.slot(owner), chosen = 0;
      if (j < 0 || spentSpheres.isEmpty()) continue;
      for (int i = 0; i < 6; i++) {
        Entity item = game.reference(game.hero(j), "m_hItems." + SHORT[i]);
        int id = handle(item);
        if (!spentSpheres.contains(id)
            || !(real(n(item, "m_fCooldown"), -1) > 0)
            || !"item_sphere".equals(input.spell(item))
            || !sphereOnHero(owner, id)) continue;
        Cast cast = castIndex.byAbility.get(id);
        if (cast != null && cast.tick() == tick) continue;
        if (chosen != 0) {
          chosen = 0;
          break;
        }
        chosen = id;
      }
      if (chosen != 0)
        journal.add(
            journal.actions,
            input.now,
            journal.key("item_sphere"),
            j,
            owner,
            chosen,
            2,
            -1,
            tick,
            0);
    }
    sphereEffects.clear();
    spentSpheres.clear();
  }

  private void created(String type, Entity e) {
    if (type.equals(SPHERE_CLASS) && real(n(e, "m_fCooldown"), -1) == 0)
      readySpheres.add(e.getHandle());
  }

  private void deleted(Entity e) {
    if (SPHERE_CLASS.equals(name(e))) readySpheres.remove(e.getHandle());
  }

  private void resource(String res, int owner) {
    if (res.equals("immunity_sphere") && good(owner) && rules.enabled("item_sphere"))
      sphereEffects.add(owner);
  }

  private void reset() {
    readySpheres.clear();
    spentSpheres.clear();
    sphereEffects.clear();
  }
}
