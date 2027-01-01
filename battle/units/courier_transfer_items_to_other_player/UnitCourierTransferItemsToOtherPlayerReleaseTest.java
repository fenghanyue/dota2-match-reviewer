package io.github.fenghanyue.dotareplay;

final class UnitCourierTransferItemsToOtherPlayerReleaseTest {
  public static void main(String[] args) {
    // Match 9168562300, command 89616 followed by the courier log at 89618.
    String key = "courier_transfer_items_to_other_player";
    assert key.equals(BattleCatalog.owner(key)) && BattleCatalog.subscribes(key);
    var order = new BattleEvidence.Order(89616, 12158368, 10028457, key, 6, 14632298, null, 1);
    assert UnitCourierTransferItemsToOtherPlayerRelease.matchesOrder(order, 89618);
    assert UnitCourierTransferItemsToOtherPlayerRelease.matchesOrder(order, 89706);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.matchesOrder(order, 89615);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.matchesOrder(order, 89707);
    var other =
        new BattleEvidence.Order(89616, 12158368, 10028457, key + "_other", 6, 14632298, null, 1);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.matchesOrder(other, 89618);
    var cancel = new BattleEvidence.Order(89616, 12158368, 10028457, key, 30, 14632298, null, 1);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.matchesOrder(cancel, 89618);
    assert UnitCourierTransferItemsToOtherPlayerRelease.pending(order, 1, false);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.pending(order, 2, false);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.pending(order, 1, true);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(2, 6, false, 14632298, 14632298);
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert UnitCourierTransferItemsToOtherPlayerRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert UnitCourierTransferItemsToOtherPlayerRelease.lateAim(102, 5, true, 0, 0);
    assert UnitCourierTransferItemsToOtherPlayerRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert UnitCourierTransferItemsToOtherPlayerRelease.lateAim(120, 5, true, 0, 0);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(90, 5, true, 0, 0);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(121, 5, true, 0, 0);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(108, 6, false, 4802009, 0);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(
        108, 6, false, 4802009, 4802009 + 16384);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(108, 5, true, 0, 4802009);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(108, 5, false, 0, 0);
    assert !UnitCourierTransferItemsToOtherPlayerRelease.lateAim(108, 7, true, 0, 0);
  }
}
