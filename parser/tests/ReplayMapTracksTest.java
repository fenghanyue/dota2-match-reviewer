package io.github.fenghanyue.dotareplay;

import java.util.*;

final class ReplayMapTracksTest {
  public static void main(String[] args) throws Exception {
    var units = new ReplayMapTracks();
    var wave = units.new Track(10, 0, 0, 2);
    for (int i = 0; i <= 50; i++) wave.sample(i * 33 - 33, i * 33, 500 + i * 10, 300, 100);
    wave.sample(2970, 3000, 1100, 300, 75);
    wave.sample(3000, 3033, 6000, 500, 50);
    wave.close(3040);
    assert wave.row.equals(
        Arrays.asList(
            10, 0, 0, 2, 3040, 0, 500, 300, 100, 1650, 500, 0, 100, 1320, 0, 0, 100, 30, 100, 0, 75,
            -33, 4900, 200, 50));
    var clipped = units.new Track(12, 0, 4, 4);
    for (int i = 0; i <= 5; i++) clipped.sample(i * 33 - 33, i * 33, 500, 300, 100 - i);
    clipped.close(99);
    assert clipped.row.equals(
        Arrays.asList(12, 0, 4, 4, 99, 0, 500, 300, 100, 33, 0, 0, 99, 33, 0, 0, 98));
    var rest = units.new Track(13, 0, 1, 2);
    rest.sample(0, 0, 500, 300, 100);
    rest.sample(933, 967, 500, 300, 4);
    rest.sample(1033, 1066, 519, 318, 4);
    rest.close(1067);
    assert rest.row.equals(
        Arrays.asList(
            13, 0, 1, 2, 1067, 0, 500, 300, 100, 967, 0, 0, 4, 66, 0, 0, 4, 33, 19, 18, 4));
    // A synthetic tick and the first packet after a pause may share a
    // clock. Preserve the stationary interval and the subsequent turn.
    var resumed = units.new Track(14, 0, 0, 3);
    resumed.sample(0, 0, 500, 300, 100);
    resumed.sample(166, 166, 504, 289, 100);
    resumed.sample(200, 233, 508, 274, 100);
    resumed.sample(267, 300, 513, 253, 100);
    resumed.sample(333, 366, 497, 247, 100);
    resumed.close(400);
    assert resumed.row.equals(
            Arrays.asList(
                14, 0, 0, 3, 400, 0, 500, 300, 100, -166, 4, -11, 100, 134, 9, -36, 100, 66, -16,
                -6, 100))
        : resumed.row;
    var frozen = units.new Track(15, 0, 4, 4);
    frozen.sample(0, 0, 800, 500, 100);
    frozen.sample(500, 500, 785, 495, 90);
    frozen.sample(500, 533, 781, 493, 90);
    frozen.close(534);
    assert frozen.row.equals(
            Arrays.asList(15, 0, 4, 4, 534, 0, 800, 500, 100, -500, -15, -5, 90, 33, -4, -2, 90))
        : frozen.row;

    var state = new ReplayMapTracks();
    var dead = state.start(311, "same_unit", 1, 2);
    dead.sample(0, 1, 2, 3, 15);
    dead.close(1);
    var respawned = state.start(321, "same_unit", 1, 2);
    respawned.sample(1, 2, 50, 100, 100);
    respawned.close(10);
    var records = state.finish();
    assert records.get("names").equals(Set.of("same_unit"));
    assert records.get("tracks").equals(List.of(List.of(321, 0, 1, 2, 10, 2, 50, 100, 100)));
    System.out.println("OK motion compression, idle, teleport, truncation and respawn");
  }
}
