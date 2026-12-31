package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.model.Entity;

/** A sparse property source, retaining every read to catch accidental polling changes. */
final class RawEntity extends Entity {
  private final Map<String, Object> properties = new HashMap<>();
  final List<String> requests = new ArrayList<>();

  RawEntity(int index) {
    super(index, 3, index + 3 * 16384, null);
  }

  RawEntity with(String property, Object value) {
    if (value == null) properties.remove(property);
    else properties.put(property, value);
    return this;
  }

  @Override
  public boolean hasProperty(String key) {
    requests.add(key);
    return properties.containsKey(key);
  }

  @Override
  @SuppressWarnings("unchecked")
  public <T> T getProperty(String key) {
    return (T) properties.get(key);
  }
}
