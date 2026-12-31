package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import java.util.*;
import skadistats.clarity.model.*;

/** Forward the raw log before applying playback visibility and report eligibility filters. */
final class ReplayCombat {

  final List<Object> events = new ArrayList<>();
  private final ReplayEntities raw;
  private final ReplayClock clock;
  private final ReplayProfile profile;

  ReplayCombat(ReplayEntities raw, ReplayClock clock, ReplayProfile profile) {
    this.raw = raw;
    this.clock = clock;
    this.profile = profile;
  }

  // In Source 2 this field is an index into CombatLogNames, not a numeric
  // catalog ability ID. It identifies the ability on this exact application.
  private String modifierAbility(CombatLogEntry entry) {
    if (!entry.hasModifierAbility()) return null;
    return combatAbility(entry.getModifierAbility());
  }

  private String combatAbility(int id) {
    var names = raw.table("CombatLogNames");
    if (names == null || id < 0 || !names.hasIndex(id)) return null;
    String value = safe(names.getNameByIndex(id));
    if (value == null
        || !value.contains("_")
        || value.startsWith("modifier_")
        || value.startsWith("npc_")) return null;
    return value;
  }

  void combat(
      int tick,
      CombatLogEntry e,
      BattleExport battle,
      ReplayObjectives objectives,
      ReplayReport report)
      throws IOException {
    if (!e.hasTimestamp() || !Float.isFinite(e.getTimestamp()) || !e.hasType()) return;
    String type = e.getType().name().replace("DOTA_COMBATLOG_", "").toLowerCase(Locale.ROOT);
    String attacking = keyCombat(e.hasAttackerName() ? e.getAttackerName() : null),
        target = keyCombat(e.hasTargetName() ? e.getTargetName() : null),
        effect = safe(e.hasInflictorName() ? e.getInflictorName() : null);
    boolean ht = e.isTargetHero() && !e.isTargetIllusion(),
        ha = e.isAttackerHero() && !e.isAttackerIllusion();
    if (battle != null) battle.combat(tick, e, type, attacking, target, effect, ha, ht);

    if (profile.enabled()) profile.activate(BattleCatalog.owner(effect));
    if (objectives.death(tick, e, type, attacking, target, ha)) return;
    Integer category = e.hasDamageCategory() ? e.getDamageCategory() : null;
    if (report.consume(tick, e, type, attacking, target, effect, ha, ht, category)) return;
    boolean mod = type.startsWith("modifier_");
    if (type.equals("death")
        && (e.isTargetBuilding() || target != null && target.contains("_tower"))) type = "tower";
    if (!(type.equals("death") && ht
        || type.equals("tower") && target != null && target.contains("_tower")
        || type.equals("damage") && (ha && ht)
        || (type.equals("ability") || type.equals("item")) && ha
        || mod && ht)) return;
    if (mod
        && (e.hasHiddenModifier() && e.getHiddenModifier()
            || e.hasModifierHidden() && e.isModifierHidden())) return;
    Object val =
        type.equals("modifier_stack_event") && e.hasStackCount()
            ? Integer.valueOf(e.getStackCount())
            : e.hasValue() ? Integer.valueOf(e.getValue()) : null;
    Object dur = e.hasModifierDuration() && mod ? e.getModifierDuration() : null;
    ReplayStatus.Annotation annotation = ReplayStatus.find(effect);
    if (annotation != null) profile.activate(annotation.id());
    Boolean buff = annotation == null ? null : annotation.positive();
    String knownSkill = mod ? modifierAbility(e) : null;
    if (knownSkill == null && mod && annotation != null) knownSkill = annotation.icon();
    int vis =
        (e.hasVisibleRadiant() ? 4 + (e.isVisibleRadiant() ? 1 : 0) : 0)
            + (e.hasVisibleDire() ? 8 + (e.isVisibleDire() ? 2 : 0) : 0);
    if (events.size() >= 250000) throw new SizeLimit();
    Object[] row =
        a(
            tick,
            e.getTimestamp(),
            type,
            attacking,
            target,
            effect,
            val,
            dur,
            buff,
            knownSkill,
            vis,
            e.hasInflictorIsStolenAbility() ? e.isInflictorIsStolenAbility() : null);
    if (type.equals("damage")) {
      row = Arrays.copyOf(row, 13);
      row[12] = category;
    } else if (mod && battle != null) {
      int flags =
          (e.isModifierPurged() ? 1 : 0)
              | (e.isRootModifier() ? 2 : 0)
              | (e.isSilenceModifier() ? 4 : 0)
              | (e.isAuraModifier() ? 8 : 0)
              | (e.isMotionControllerModifier() ? 16 : 0);
      if (flags != 0) {
        row = Arrays.copyOf(row, flags % 2 == 0 ? 13 : 14);
        row[12] = flags;
        if ((flags & 1) != 0 && e.hasModifierPurgeAbility())
          row[13] = combatAbility(e.getModifierPurgeAbility());
      }
    }
    events.add(row);
  }

  List<Object> finish(ReplayReport report) {
    List<Object> output = new ArrayList<>();
    double duration = clock.endTime - clock.startTime;
    for (Object event : events) {
      Object[] e = (Object[]) event;
      double gameTime = ((Number) e[1]).doubleValue() - clock.startTime;
      // A hit at the horn can precede the first tick callback. Classify by
      // the final clock to keep exactly-zero hits in the existing event stream.
      if (gameTime < 0 && "damage".equals(e[2]) && integer(e[6], 0) > 0) {
        report.beforeHorn(e);
      }
      if (gameTime < 0 && !((String) e[2]).startsWith("modifier_")
          || gameTime < -90
          || gameTime > duration + .1) continue;
      e[1] = Math.round(gameTime * 1000) / 1000d;
      output.add(e);
    }

    return output;
  }
}
