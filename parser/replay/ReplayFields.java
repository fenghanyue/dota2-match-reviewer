package io.github.fenghanyue.dotareplay;

import java.util.*;
import java.util.regex.Pattern;
import skadistats.clarity.io.Util;
import skadistats.clarity.model.*;

/** Raw Source 2 property and name operations. No match state. */
final class ReplayFields {
  static final Pattern SAFE_NAME = Pattern.compile("[a-zA-Z0-9_]+");
  static final Pattern BARRACKS =
      Pattern.compile("npc_dota_(goodguys|badguys)_(melee|range)_rax_(top|mid|bot)");
  static final String[] SHORT = new String[256];

  static {
    for (int i = 0; i < SHORT.length; i++) SHORT[i] = Util.arrayIdxToString(i);
  }

  static String name(Entity e) {
    return e.getDtClass().getDtName();
  }

  static Object p(Entity e, String key) {
    return e != null && e.hasProperty(key) ? e.getProperty(key) : null;
  }

  static Number n(Entity e, String key) {
    Object x = p(e, key);
    return x instanceof Number ? (Number) x : null;
  }

  static int integer(Object o, int missing) {
    return o instanceof Number ? ((Number) o).intValue() : missing;
  }

  static float real(Object o, float missing) {
    return o instanceof Number ? ((Number) o).floatValue() : missing;
  }

  static Object[] a(Object... o) {
    return o;
  }

  static Float coord(Entity e, String axis) {
    var cell = n(e, "CBodyComponent.m_cell" + axis);
    var v = n(e, "CBodyComponent.m_vec" + axis);
    return cell == null || v == null ? null : 128f * cell.intValue() + v.floatValue();
  }

  static String safe(String raw) {
    return raw != null && SAFE_NAME.matcher(raw).matches() ? raw : null;
  }

  static String keyCombat(String n) {
    n = safe(n);
    return n != null && n.startsWith("npc_dota_hero_") ? n.substring(14) : n;
  }

  static List<List<Object[]>> changeLog() {
    List<List<Object[]>> result = new ArrayList<>();
    for (int i = 0; i < 10; i++) result.add(new ArrayList<>());
    return result;
  }
}
