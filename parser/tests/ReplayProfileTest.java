package io.github.fenghanyue.dotareplay;

import java.util.*;

final class ReplayProfileTest {
  public static void main(String[] args) {
    var off = ReplayProfile.configured(null);
    assert off.enter("ignored", 1) == null;
    assert off.owner("ignored", "tick", 1) == null;
    assert off.snapshot(null).isEmpty();
    long[] now = {0};
    var profiler = new ReplayProfile(() -> now[0] * 1_000_000L);
    try (var root = profiler.enter("decode", 1)) {
      now[0] = 2;
      try (var child = profiler.owner("sniper", "evidence", 3)) {
        now[0] = 3;
        try (var nested = profiler.enter("read", 1)) {
          now[0] = 5;
        }
        now[0] = 6;
      }
      now[0] = 7;
      try (var child = profiler.owner("sniper", "evidence", 1)) {
        now[0] = 8;
        throw new IllegalArgumentException();
      } catch (IllegalArgumentException expected) {
      }
      now[0] = 10;
    }
    var result = profiler.snapshot(Set.of("sniper", "axe"));
    assert result.get("active").equals(Set.of("sniper"));
    assert result.get("inactive").equals(Set.of("axe"));
    assert result.get("elapsedMs").equals(10.0);
    var rows = (List<?>) result.get("modules");
    var parent = (Map<?, ?>) rows.get(0);
    var hero = (Map<?, ?>) rows.get(1);
    assert parent.get("totalMs").equals(10.0) && parent.get("selfMs").equals(5.0);
    assert hero.get("totalMs").equals(5.0) && hero.get("selfMs").equals(3.0);
    assert hero.get("calls").equals(2L) && hero.get("events").equals(4L);
    assert hero.get("share").equals(0.3);
    assert result.get("executed").equals(Set.of("sniper"));
    assert result.get("installed").equals(Set.of());
    var next = new ReplayProfile(() -> now[0] * 1_000_000L);
    next.activate("axe");
    try (var whole = next.owner("sniper", "install", 0)) {
      now[0] = 11;
      try (var cross = next.owner("item_blink", "one", 1)) {
        now[0] = 12;
        try (var reentry = next.owner("sniper", "two", 1)) {
          now[0] = 14;
        }
        now[0] = 15;
      }
      now[0] = 18;
    }
    var nested = next.snapshot(Set.of("sniper", "axe", "item_blink"));
    assert nested.get("observed").equals(Set.of("axe", "item_blink", "sniper"));
    assert nested.get("installed").equals(Set.of("sniper"));
    assert nested.get("executed").equals(Set.of("item_blink", "sniper"));
    assert nested.get("inactive").equals(Set.of("axe"));
    var grouped = (List<?>) nested.get("owners");
    var source = (Map<?, ?>) grouped.get(1);
    assert source.get("name").equals("hero.sniper");
    assert source.get("totalMs").equals(8.0) && source.get("selfMs").equals(6.0);
    assert source.get("calls").equals(2L) && source.get("events").equals(1L);
    assert source.get("share").equals(.75);
    var first = profiler.enter("outer", 0);
    var inner = profiler.enter("inner", 0);
    try {
      first.close();
      throw new AssertionError("Out of order timing scope accepted");
    } catch (IllegalStateException expected) {
    }
    inner.close();
    first.close();
    System.out.println("OK parser profile: disabled, nested, repeated, exception and order checks");
  }
}
