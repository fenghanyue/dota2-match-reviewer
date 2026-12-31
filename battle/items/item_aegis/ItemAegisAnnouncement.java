package io.github.fenghanyue.dotareplay;




import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_ChatEvent;

final class ItemAegisAnnouncement implements ReplayAnnouncement {
  // The system pickup announcement uses the global player slot (0..9).
  // Its tick is on the replay clock, not the timestamp of Roshan's death.

  static ReplayAnnouncement read(CDOTAUserMsg_ChatEvent e, ReplayProfile profile) {
    if (!e.hasPlayerid1() || e.getPlayerid1() < 0 || e.getPlayerid1() >= 10) return null;
    profile.activate("item_aegis");
    return new ItemAegisAnnouncement(e.getPlayerid1());
  }

  private final int slot;

  private ItemAegisAnnouncement(int slot) {
    this.slot = slot;
  }

  @Override
  public int slot() {
    return slot;
  }

  @Override
  public Object[] event(int tick, double seconds) {
    return a(tick, seconds, "aegis", slot, "pickup");
  }
}
