package io.github.fenghanyue.dotareplay;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;

/** Primitive reads, safe tokens, depth and coordinate bounds for imported files. */
final class ReplayJson {
  static IOException invalid(String field) {
    return new IOException("Invalid replay data in " + field);
  }

  static int number(JsonReader j, String field) throws IOException {
    if (j.peek() != JsonToken.NUMBER) throw invalid(field);
    return j.nextInt();
  }

  static double decimal(JsonReader j, String field) throws IOException {
    if (j.peek() != JsonToken.NUMBER) throw invalid(field);
    double value = j.nextDouble();
    if (!Double.isFinite(value)) throw invalid(field);
    return value;
  }

  static boolean insideMap(int x, int y) {
    return x > 0 && x < 32768 && y > 0 && y < 32768;
  }

  static boolean safeToken(String value) {
    if (value.length() > 96) return false;
    for (int i = 0; i < value.length(); i++) {
      char c = value.charAt(i);
      if (!(c >= 'a' && c <= 'z'
          || c >= 'A' && c <= 'Z'
          || c >= '0' && c <= '9'
          || c == '_'
          || c == '-')) return false;
    }
    return true;
  }

  // Disk imports are data, not arbitrary WebView content. The exported format
  // uses numeric fields and short machine identifiers, except separately checked team tags and
  // player names.
  static void inspectValue(JsonReader j, int depth) throws IOException {
    if (depth > 16) throw new IOException("unexpected nesting");
    switch (j.peek()) {
      case BEGIN_ARRAY:
        j.beginArray();
        while (j.hasNext()) inspectValue(j, depth + 1);
        j.endArray();
        break;
      case BEGIN_OBJECT:
        j.beginObject();
        while (j.hasNext()) {
          if (!safeToken(j.nextName())) throw new IOException("invalid key");
          inspectValue(j, depth + 1);
        }
        j.endObject();
        break;
      case STRING:
        if (!safeToken(j.nextString())) throw new IOException("invalid data string");
        break;
      case NUMBER:
        if (!Double.isFinite(j.nextDouble())) throw new IOException("invalid number");
        break;
      case NULL:
        j.nextNull();
        break;
      case BOOLEAN:
        j.nextBoolean();
        break;
      default:
        throw new IOException("invalid value");
    }
  }
}
