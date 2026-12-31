package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import java.util.*;
import java.util.function.Consumer;
import skadistats.clarity.model.*;

/** Report-only purchases and non-roster damage never renumber the playback event feed. */
final class ReplayReport {

  final List<Object[]> purchases = new ArrayList<>(), extraDamage = new ArrayList<>();
  private final ReplayClock clock;
  private final ReplayRoster roster;
  private Consumer<String> firstSeen;

  ReplayReport(ReplayClock clock, ReplayRoster roster, ReplayProfile profile) {
    this.clock = clock;
    this.roster = roster;
    firstSeen = profile::activate;
  }

  void onPurchase(Consumer<String> observer) {
    firstSeen = Objects.requireNonNull(observer);
  }

  boolean consume(
      int tick,
      CombatLogEntry e,
      String type,
      String attacking,
      String target,
      String effect,
      boolean ha,
      boolean ht,
      Integer category)
      throws IOException {
    // PURCHASE carries the buyer on target_name. Neither hero flag is set.
    // Its value is an item name index, not the amount paid, even for combines.
    if (type.equals("purchase")) {
      String k = e.hasValue() ? safe(e.getValueName()) : null;
      if (target != null && k != null && k.startsWith("item_") && k.length() > 5) {
        if (purchases.size() >= 20000) throw new SizeLimit();
        firstSeen.accept(k);
        purchases.add(a(tick, e.getTimestamp(), target, k.substring(5)));
      }
      return true;
    }
    // Separate report-only hits to keep event IDs, visibility and the playback
    // feed unchanged. The owner may differ from the attacker's actual unit.

    if (type.equals("damage") && ht && !ha) {
      if (e.hasValue() && e.getValue() > 0) {
        if (extraDamage.size() >= 100000) throw new SizeLimit();
        String raw = e.hasDamageSourceName() ? e.getDamageSourceName() : null;
        String owner = raw != null && raw.startsWith("npc_dota_hero_") ? keyCombat(raw) : null;
        extraDamage.add(
            a(
                tick,
                e.getTimestamp(),
                owner,
                target,
                effect,
                e.getValue(),
                attacking,
                e.isAttackerIllusion(),
                category));
      }
      return true;
    }

    return false;
  }

  void beforeHorn(Object[] e) {
    extraDamage.add(a(e[0], e[1], e[3], e[4], e[5], e[6], e[3], false, e[12]));
  }

  private boolean normalizeReportRow(Object[] row) {
    double t = ((Number) row[1]).doubleValue() - clock.startTime;
    row[1] = Math.round(t * 1000) / 1000d;
    row[2] = roster.uniqueSlot(row[2]);
    return t <= clock.endTime - clock.startTime;
  }

  void prepareReport() {
    purchases.removeIf(row -> !normalizeReportRow(row) || row[2] == null);
    extraDamage.removeIf(
        row -> {
          row[3] = roster.uniqueSlot(row[3]);
          return row[3] == null || !normalizeReportRow(row);
        });
    extraDamage.sort(Comparator.comparingInt(row -> (Integer) row[0]));
  }
}
