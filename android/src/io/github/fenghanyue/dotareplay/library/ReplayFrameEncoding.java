package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.util.Arrays;

/** Track row shapes for full and delta encoded frames in one replay. */
final class ReplayFrameEncoding {
  private int heroCount = -1, cells;
  private boolean hasDeltas, fullShape = true;

  private void frameRows(JsonReader j, int[] previous, boolean heroes) throws IOException {
    j.beginArray();
    int i = 0;
    while (j.hasNext()) {
      if (i >= previous.length) throw invalid("frame rows");
      int old = previous[i];
      if (j.peek() == JsonToken.NUMBER) {
        if (number(j, "frame repeat") != 0 || old <= 0) throw invalid("frame repeat");
        hasDeltas = true;
      } else if (j.peek() == JsonToken.NULL) {
        j.nextNull();
        previous[i] = 0;
      } else {
        j.beginArray();
        int n = 0, mask = 0;
        while (j.hasNext()) {
          if (++n > 30) throw invalid("frame width");
          if (n == 1 && j.peek() == JsonToken.NUMBER) {
            double value = decimal(j, "frame start");
            if (value < 0) {
              if (old <= 0 || value != (int) value || -value >= (1 << old))
                throw invalid("frame mask");
              mask = -(int) value;
            }
          } else inspectValue(j, 4);
        }
        j.endArray();
        if (mask > 0) {
          if (n != Integer.bitCount(mask) + 1) throw invalid("frame changes");
          hasDeltas = true;
        } else previous[i] = n;
        if ((cells += previous[i]) > 18000000) throw invalid("frame size");
      }
      i++;
    }
    j.endArray();
    Arrays.fill(previous, i, previous.length, 0);
    if (heroes) {
      if (heroCount < 0) heroCount = i;
      if (heroCount != i) fullShape = false;
    }
  }

  void frames(JsonReader j) throws IOException {
    int[] heroes = new int[32], towers = new int[128];
    int count = 0;
    j.beginArray();
    while (j.hasNext()) {
      if (++count > 100000 || j.peek() != JsonToken.BEGIN_ARRAY) throw invalid("frames");
      j.beginArray();
      int column = 0;
      while (j.hasNext()) {
        if (column == 2 || column == 3) {
          if (j.peek() == JsonToken.BEGIN_ARRAY)
            frameRows(j, column == 2 ? heroes : towers, column == 2);
          else {
            fullShape = false;
            inspectValue(j, 2);
          }
        } else inspectValue(j, 2);
        column++;
      }
      if (column != 4) fullShape = false;
      j.endArray();
    }
    j.endArray();
    if (count == 0) throw invalid("empty frames");
  }

  void check(boolean encoded, int players) throws IOException {
    if (hasDeltas && !encoded || encoded && (!fullShape || heroCount != players))
      throw invalid("frameDeltas");
  }
}
