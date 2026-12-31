package io.github.fenghanyue.dotareplay;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.UiAutomation;
import android.content.Intent;
import android.os.Bundle;
import android.os.Debug;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.util.Log;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Three camera scales on the installed player. Only packaged in the emulator test APK. */
public final class CameraDevice extends Instrumentation {
  private Bundle options;
  private WebView web;
  private int renderer;
  private UiAutomation diagnostics;

  @Override
  public void onCreate(Bundle args) {
    options = args;
    start();
  }

  private String js(String code) throws Exception {
    var response = new ArrayBlockingQueue<String>(1);
    runOnMainSync(
        () -> web.evaluateJavascript(code, value -> response.add(value == null ? "null" : value)));
    String value = response.poll(180, TimeUnit.SECONDS);
    if (value == null) throw new IOException("WebView timeout");
    return value;
  }

  private String untilReady(String code) throws Exception {
    long deadline = SystemClock.elapsedRealtime() + 240000;
    while (SystemClock.elapsedRealtime() < deadline) {
      String value = js(code);
      if (!value.equals("null") && !value.equals("false")) return value;
      SystemClock.sleep(75);
    }
    throw new IOException("WebView did not complete " + code);
  }

  private String shell(String command) throws IOException {
    try (var file =
        new ParcelFileDescriptor.AutoCloseInputStream(
            diagnostics.executeShellCommand(command))) {
      return new String(file.readAllBytes(), StandardCharsets.UTF_8);
    }
  }

  private int rendererPid() throws IOException {
    // The disposable AVD runs one test WebView. Never add another process
    // to this value or substitute Java heap usage for a process measurement.
    String pkg = WebView.getCurrentWebViewPackage().packageName;
    int pid = 0;
    for (String entry : shell("ps -A -o PID,ARGS").split("\n")) {
      String[] pair = entry.trim().split("\\s+", 2);
      if (pair.length != 2 || !pair[1].startsWith(pkg + ":sandboxed_process")) continue;
      if (pid != 0) throw new IOException("Ambiguous WebView renderer");
      pid = Integer.parseInt(pair[0]);
    }
    if (pid <= 0) throw new IOException("No sandboxed renderer for " + pkg);
    return pid;
  }

  private JSONObject memory() throws Exception {
    if (renderer != rendererPid()) throw new IOException("WebView process changed");
    // Ask system_server for the same process PSS. The default dump calls
    // back into the sandboxed WebView through Binder for heap details and
    // crashes its renderer on the API 34 test image (WebView 113).
    String report = shell("dumpsys meminfo --local " + renderer);
    if (renderer != rendererPid()) throw new IOException("Renderer changed during PSS sample");
    Matcher total = Pattern.compile("TOTAL PSS:\\s*([0-9,]+)").matcher(report);
    if (!total.find()) throw new IOException("No renderer PSS");
    long rendererKiB = Long.parseLong(total.group(1).replace(",", ""));
    return new JSONObject().put("appKiB", Debug.getPss()).put("rendererKiB", rendererKiB);
  }

  private String probe(JSONObject config) throws Exception {
    if (!js("cameraProbe.start(" + config + ")").equals("true"))
      throw new IOException("Probe busy");
    String response = untilReady("cameraProbe.read()");
    if (response.startsWith("{") && new JSONObject(response).has("error"))
      throw new IOException(response);
    return response;
  }

  private void sweep(Activity activity) throws Exception {
    runOnMainSync(
        () ->
            web =
                (WebView) ((ViewGroup) activity.findViewById(android.R.id.content)).getChildAt(0));
    untilReady("location.pathname==='/library.html'&&document.readyState==='complete'");
    String id = options.getString("stored");
    if (id == null || !id.matches("[1-9][0-9]{9}"))
      throw new IOException("Expected stored fixture");
    double at = Double.parseDouble(options.getString("seconds"));
    String url = "https://dota-replay.local/replay.html?source=import&matchId=" + id + "&t=" + at;
    runOnMainSync(() -> web.loadUrl(url));
    untilReady("!!document.querySelector('#roster button')");
    try (var file = getContext().getAssets().open("sweep.js")) {
      if (!"true".equals(js(new String(file.readAllBytes(), StandardCharsets.UTF_8))))
        throw new IOException("Camera script unavailable");
    }
    // Only shell access is needed for process accounting. Enabling an
    // accessibility service changes WebView rendering during the benchmark.
    Log.i("ReplayTest", "camera ready " + id);
    diagnostics = getUiAutomation(UiAutomation.FLAG_DONT_USE_ACCESSIBILITY);
    renderer = rendererPid();
    Log.i("ReplayTest", "camera renderer " + renderer);
    String[] camera = options.getString("camera").split(",");
    int round = Integer.parseInt(camera[0]);
    for (boolean all : new boolean[] {false, true}) {
      for (int i = 0; i < 3; i++) {
        int scale = 2 << ((round - 1 + i) % 3);
        var config =
            new JSONObject()
                .put("id", id)
                .put("at", at)
                .put("scale", scale)
                .put("all", all)
                .put("x", Integer.parseInt(camera[1]))
                .put("y", Integer.parseInt(camera[2]));
        Log.i("ReplayTest", "camera start " + config);
        var row = new JSONObject(probe(config));
        row.put("round", round).put("config", new JSONObject(config.toString()));
        row.put("webview", WebView.getCurrentWebViewPackage().versionName);
        row.put("renderer", renderer);
        var snapshots = new JSONArray().put(memory());
        if (all) {
          for (int pass : new int[] {1, 2}) {
            row.put(pass == 1 ? "drag" : "jumps", new JSONArray(probe(config.put("pass", pass))));
            snapshots.put(memory());
          }
        }
        row.put("pss", snapshots);
        Bundle sample = new Bundle();
        sample.putString("camera", row.toString());
        sendStatus(2, sample);
      }
    }
  }

  @Override
  public void onStart() {
    Bundle result = new Bundle();
    try {
      String pkg = getTargetContext().getPackageName();
      Activity activity =
          startActivitySync(
              new Intent()
                  .setClassName(pkg, pkg + ".MainActivity")
                  .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
      try {
        sweep(activity);
      } finally {
        runOnMainSync(activity::finish);
      }
      result.putString("result", "PASS camera");
      finish(Activity.RESULT_OK, result);
    } catch (Throwable t) {
      Log.e("ReplayTest", "camera failure", t);
      result.putString("result", Log.getStackTraceString(t));
      finish(Activity.RESULT_CANCELED, result);
    }
  }
}
