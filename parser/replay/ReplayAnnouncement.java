package io.github.fenghanyue.dotareplay;






/** One pending system announcement to timestamp at the next complete packet. */
interface ReplayAnnouncement {

  Object[] event(int tick, double seconds);

  int slot();
}
