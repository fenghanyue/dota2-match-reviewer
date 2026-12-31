package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Bounded UTF-8 streaming output with stable map and array order. */
final class ReplayOutput {
  static void json(Object obj, Writer out) throws IOException {
    if (obj == null) {
      out.write("null");
      return;
    }
    if (obj instanceof Number) {
      if (obj instanceof Double && !Double.isFinite((Double) obj)
          || obj instanceof Float && !Float.isFinite((Float) obj)) out.write("null");
      else out.write(obj.toString());
      return;
    }
    if (obj instanceof Boolean) {
      out.write(obj.toString());
      return;
    }
    if (obj instanceof String s) {
      out.write('"');
      for (int i = 0; i < s.length(); i++) {
        char c = s.charAt(i);
        if (c == '"' || c == '\\') out.write('\\');
        if (c < 32) {
          out.write(String.format("\\u%04x", (int) c));
        } else out.write(c);
      }
      out.write('"');
      return;
    }
    if (obj instanceof Object[]) {
      json(Arrays.asList((Object[]) obj), out);
      return;
    }
    if (obj instanceof Collection<?>) {
      out.write('[');
      boolean comma = false;
      for (Object val : (Collection<?>) obj) {
        if (comma) out.write(',');
        comma = true;
        json(val, out);
      }
      out.write(']');
      return;
    }
    if (obj instanceof Map<?, ?>) {
      out.write('{');
      boolean comma = false;
      for (var ent : ((Map<?, ?>) obj).entrySet()) {
        if (comma) out.write(',');
        comma = true;
        json(ent.getKey().toString(), out);
        out.write(':');
        json(ent.getValue(), out);
      }
      out.write('}');
      return;
    }
    throw new IllegalArgumentException(obj.getClass().getName());
  }

  static final class BoundedOutputStream extends FilterOutputStream {
    long left;

    BoundedOutputStream(OutputStream out, long cap) {
      super(out);
      left = cap;
    }

    @Override
    public void write(int v) throws IOException {
      if (left-- <= 0) throw new SizeLimit();
      out.write(v);
    }

    @Override
    public void write(byte[] b, int off, int n) throws IOException {
      if (n > left) throw new SizeLimit();
      left -= n;
      out.write(b, off, n);
    }
  }

  static void write(
      File name,
      File frames,
      long outputLimit,
      Map<String, Object> res,
      List<Object> output,
      Progress progress)
      throws IOException {
    try (OutputStream raw = new FileOutputStream(name);
        OutputStream bounded = new BoundedOutputStream(raw, outputLimit);
        Writer w =
            new BufferedWriter(new OutputStreamWriter(bounded, StandardCharsets.UTF_8), 64 * 1024);
        Reader reader =
            new BufferedReader(
                new InputStreamReader(new FileInputStream(frames), StandardCharsets.UTF_8),
                64 * 1024)) {
      w.write('{');
      boolean comma = false;
      for (var entry : res.entrySet()) {
        if (comma) w.write(',');
        comma = true;
        json(entry.getKey(), w);
        w.write(':');
        json(entry.getValue(), w);
      }
      w.write(",\"frames\":[");
      char[] b = new char[65536];
      long done = 0;
      for (int n; (n = reader.read(b)) != -1; ) {
        w.write(b, 0, n);
        done += n;
        progress.update("write", done, frames.length());
      }
      w.write("],\"events\":[");
      comma = false;
      int eventCount = 0;
      for (Object e : output) {
        if (comma) w.write(',');
        comma = true;
        json(e, w);
        if ((++eventCount & 255) == 0) progress.update("write", done, frames.length());
      }
      w.write("]}");
    }
  }
}
