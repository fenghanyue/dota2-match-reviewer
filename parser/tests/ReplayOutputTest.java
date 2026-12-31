package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.util.*;

final class ReplayOutputTest {
  public static void main(String[] args) throws Exception {
    var out = new StringWriter();
    var row = new LinkedHashMap<String, Object>();
    row.put("name", "皮卡\n\t");
    row.put("v", new Object[] {true, 2, 0.5, Double.NaN, Float.POSITIVE_INFINITY});
    ReplayOutput.json(row, out);
    assert out.toString().equals("{\"name\":\"皮卡\\u000a\\u0009\",\"v\":[true,2,0.5,null,null]}")
        : out;
    var buf = new ByteArrayOutputStream();
    try (var stream = new ReplayOutput.BoundedOutputStream(buf, 4)) {
      stream.write(1);
      stream.write(new byte[] {2, 3, 4});
      try {
        stream.write(1);
        throw new AssertionError("Size cap");
      } catch (ReplayExport.SizeLimit expected) {
      }
    }
    assert buf.size() == 4;
    assert ReplayInput.mapBuildFromDirectory("C:\\game\\dota_v7057\\dota").equals("dota_v7057");
    for (int v = 7049; v < 7062; v++)
      assert ReplayInput.hasSupportedMap("dota_v" + v) == (v >= 7053 && v <= 7057);
    assert ReplayInput.mapBuildFromDirectory("dota_v7055/dota/extra") == null;
    System.out.println(
        "OK bounded serialization, stable keys, finite numbers and exact build range");
  }
}
