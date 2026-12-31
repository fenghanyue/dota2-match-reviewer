package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;

import java.io.*;
import java.util.regex.Pattern;
import skadistats.clarity.Clarity;
import skadistats.clarity.source.Source;

/** Header and trailer reads do not iterate the event stream. The runner decodes it once. */
final class ReplayInput {
  static final Pattern MAP_BUILD = Pattern.compile("(?:.*/)?(dota_v[0-9]{1,8})/dota/?");

  static String readMapBuild(Source source) throws IOException {
    return mapBuildFromDirectory(Clarity.headerForSource(source).getGameDirectory());
  }

  static String mapBuildFromDirectory(String directory) {
    if (directory == null) return null;
    var match = MAP_BUILD.matcher(directory.replace((char) 92, '/'));
    return match.matches() ? match.group(1) : null;
  }

  static boolean hasSupportedMap(String build) {
    return build != null && build.matches("dota_v705[3-7]");
  }

  static skadistats.clarity.wire.shared.demo.proto.Demo.CDemoFileInfo readInfo(SourceFactory source)
      throws IOException {
    try (Source s = source.open()) {
      return Clarity.infoForSource(s);
    }
  }
}
