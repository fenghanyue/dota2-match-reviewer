package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.model.Entity;
import skadistats.clarity.model.FieldPath;
import skadistats.clarity.model.s2.*;
import skadistats.clarity.model.s2.field.SerializerField;

/** A sparse property source, retaining every read to catch accidental polling changes. */
final class RawEntity extends Entity {
  private final Map<String, FieldPath> fields = new HashMap<>();

  void field(String name, FieldPath path) {
    fields.put(name, path);
  }

  @Override
  public FieldPath getFieldPathForName(String name) {
    return fields.get(name);
  }

  private final Map<String, Object> properties = new HashMap<>();
  final List<String> requests = new ArrayList<>();

  RawEntity(int index) {
    this(index, "FixtureEntity");
  }

  RawEntity(int index, String name) {
    super(
        index,
        3,
        index + 3 * 16384,
        new S2DTClass(
            new SerializerField(
                new FieldType(name),
                new Serializer(new SerializerId(name, 0), new Field[0], new String[0]))));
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
