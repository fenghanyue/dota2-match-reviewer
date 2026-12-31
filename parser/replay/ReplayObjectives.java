package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_ChatEvent;

/** Merge elapsed-time announcements and server-time objectives in their original arrival order. */
final class ReplayObjectives {
  final List<Object[]> objectives = new ArrayList<>();

  private ReplayAnnouncement pending;
  private final Set<Object[]> elapsed = new HashSet<>();

  void announce(CDOTAUserMsg_ChatEvent e, ReplayProfile profile) {
    ReplayAnnouncement next = BattleProviders.announcement(e, profile);
    if (next != null) pending = next;
  }

  int flush(int tick, double seconds) throws IOException {
    if (pending == null) return -1;
    Object[] row = pending.event(tick, seconds);
    objective(row);
    elapsed.add(row);
    int slot = pending.slot();
    pending = null;
    return slot;
  }

  private void objective(Object[] event) throws IOException {
    if (objectives.size() >= 2048) throw new SizeLimit();
    objectives.add(event);
  }

  boolean death(
      int tick, CombatLogEntry e, String type, String attacking, String target, boolean ha)
      throws IOException {
    if (type.equals("death") && target != null) {
      boolean roshan = target.equals("npc_dota_roshan");
      if (roshan || BARRACKS.matcher(target).matches()) {
        int team = e.getAttackerTeam();
        objective(
            a(
                tick,
                e.getTimestamp(),
                roshan ? "roshan" : "barracks",
                ha ? attacking : null,
                roshan ? (team == 2 || team == 3 ? team : 0) : target));
        return true;
      }
    }

    return false;
  }

  void finish(ReplayClock clock, ReplayRoster roster) {
    objectives.removeIf(
        row -> {
          if (elapsed.contains(row)) return false; // already on the elapsed-time clock
          double t = ((Number) row[1]).doubleValue() - clock.startTime;
          if (t < 0 || t > clock.endTime - clock.startTime) return true;
          row[1] = Math.round(t * 1000) / 1000d;
          Integer actor = roster.uniqueSlot(row[3]);
          row[3] = actor == null ? -1 : actor;
          return false;
        });
    objectives.sort(Comparator.comparingDouble(row -> (Double) row[1]));
  }
}
