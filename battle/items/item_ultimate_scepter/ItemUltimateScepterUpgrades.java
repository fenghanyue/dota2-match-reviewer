package io.github.fenghanyue.dotareplay;

import java.util.*;

final class ItemUltimateScepterUpgrades implements UpgradeSource {

  private final Map<Integer, Integer> owners = new HashMap<>();

  @Override
  public Channel channel() {
    return Channel.SCEPTER;
  }

  @Override
  public String owner() {
    return "item_ultimate_scepter";
  }

  @Override
  public void remove(int index) {
    owners.remove(index);
  }

  @Override
  public void observe(int index, int handle) {
    owners.put(index, handle);
  }

  @Override
  public boolean has(int handle) {
    return owners.containsValue(handle);
  }
}
