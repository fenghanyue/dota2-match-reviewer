package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayEquipmentTest {
  public static void main(String[] args) {
    var raw = new ReplayEntities(() -> null, () -> null);
    var inventory = new ReplayEquipment(raw, ReplayProfile.OFF);
    var unit = new RawEntity(3);
    assert Arrays.equals(inventory.inventory(unit), new Object[9]);
    assert Arrays.equals(inventory.neutralEquipment(unit), new Object[2]);
    assert inventory.teleport(unit) == null;
    assert inventory.itemCooldowns(unit).isEmpty();
    var expected = new ArrayList<String>();
    for (int index :
        new int[] {0, 1, 2, 3, 4, 5, 6, 7, 8, 16, 17, 15, 0, 1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 17})
      expected.add("m_hItems." + SHORT[index]);
    assert unit.requests.equals(expected) : unit.requests;
    unit.with("m_hItems." + SHORT[15], 16777215);
    assert inventory.teleport(unit).length == 0;
    assert inventory.itemKeys.isEmpty();
    System.out.println(
        "OK complete slot sequence, missing slot, empty handle and neutral inventory");
  }
}
