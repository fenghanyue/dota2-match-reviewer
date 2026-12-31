package io.github.fenghanyue.dotareplay;

import java.util.*;

/**
 * One registry for one decode. Dependency lookup happens at installation. Subscribers retain their
 * specific input/output ports, never the registry or other subscribers.
 */
final class BattleRegistry {
  interface Installer {
    void install(String owner, BattleRegistry registry);
  }

  private final Map<Class<?>, Object> ports = new HashMap<>();
  private final Set<String> started = new HashSet<>();
  private final Installer installer;
  private final ReplayProfile profile;

  BattleRegistry(ReplayProfile profile) {
    this(profile, BattleProviders::install);
  }

  BattleRegistry(ReplayProfile profile, Installer installer) {
    this.profile = profile;
    this.installer = installer;
    offer(profile);
  }

  <T> T offer(T port) {
    if (ports.putIfAbsent(port.getClass(), port) != null)
      throw new IllegalStateException("Already registered " + port.getClass().getSimpleName());
    return port;
  }

  <T> T require(Class<T> type) {
    T port = type.cast(ports.get(type));
    if (port == null) throw new IllegalStateException("Missing port " + type.getSimpleName());
    return port;
  }

  void enable(String owner) {
    if (owner == null || !BattleCatalog.contains(owner) || !started.add(owner)) return;
    profile.activate(owner);
    if (!BattleCatalog.subscribes(owner)) return;
    try (var scope = profile.owner(owner, "install", 0)) {
      installer.install(owner, this);
    }
  }

  String observe(String key) {
    String owner = BattleCatalog.owner(key);
    enable(owner);
    return owner;
  }

  boolean active(String id) {
    return started.contains(id) && BattleCatalog.subscribes(id);
  }
}
