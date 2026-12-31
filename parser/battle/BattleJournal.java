package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;

/**
 * Shared wire dictionaries, output buffers and safety limits. Recording never implies an effect.
 */
final class BattleJournal {
  private final BattleInput input;

  BattleJournal(BattleInput input) {
    this.input = input;
  }

  void point() throws SizeLimit {
    if (++points > 1900000) throw new SizeLimit();
  }

  final Map<String, Integer> names = new LinkedHashMap<>();
  final Map<String, Integer> diagnostics = new TreeMap<>();
  final List<Object[]> casts = new ArrayList<>(),
      regions = new ArrayList<>(),
      flights = new ArrayList<>(),
      moves = new ArrayList<>(),
      channels = new ArrayList<>(),
      links = new ArrayList<>(),
      hits = new ArrayList<>(),
      globals = new ArrayList<>();
  final List<Object[]> shields = new ArrayList<>(), actions = new ArrayList<>();
  private int points, facts;

  int key(String value) {
    if (value == null || value.length() > 96 || safe(value) == null) return -1;
    Integer id = names.get(value);
    if (id != null) return id;
    if (names.size() >= 16384) return -1;
    names.put(value, names.size());
    return names.size() - 1;
  }

  void note(String code) {
    diagnostics.merge(code, 1, Integer::sum);
  }

  // Keep a bounded inventory of unassigned messages. A missing association
  // needs a resource and a time to investigate, never a fabricated cast.
  final Map<String, Object[]> unknown = new TreeMap<>();

  static String token(String value) {
    return value != null && value.length() <= 96 && safe(value) != null ? value : "";
  }

  void unknown(String code, String name, String source) {
    note(code);
    String label = token(name), actor = token(source);
    String id = code + "/" + label + "/" + actor;
    Object[] row = unknown.get(id);
    if (row != null) row[4] = (int) row[4] + 1;
    else if (unknown.size() < 2048) unknown.put(id, a(code, label, actor, input.now, 1));
    else note("unknownOverflow");
  }

  void add(List<Object[]> dest, Object... row) throws IOException {
    if (++facts > 350000) throw new SizeLimit();
    dest.add(row);
  }
}
