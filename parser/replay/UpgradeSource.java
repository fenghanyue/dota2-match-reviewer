package io.github.fenghanyue.dotareplay;






/** Raw upgrade availability, indexed by reusable ActiveModifiers entry and full entity handle. */
interface UpgradeSource {

  enum Channel {
    SCEPTER,
    SHARD
  }

  Channel channel();

  String owner();

  void remove(int index);

  void observe(int index, int handle);

  boolean has(int handle);
}
