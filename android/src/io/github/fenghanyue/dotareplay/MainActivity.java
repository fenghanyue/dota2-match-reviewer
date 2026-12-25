package io.github.fenghanyue.dotareplay;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.JsonReader;
import android.util.JsonToken;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    static final String ORIGIN = "https://dota-replay.local";
    static final String RAW_NAME = "9165034472_787299860.dem.bz2";
    static final long JSON_LIMIT = ReplaySource.MAX_REPLAY_JSON_BYTES;
    private static final int IMPORT_REPLAY = 71, EXPORT_ORIGINAL = 72;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private WebView web;
    private ReplayDownload downloads;
    private ReplayImport importer;
    private boolean chooserOpen;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        final int bg = Color.rgb(16,22,27);
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        web = new WebView(this);
        web.setBackgroundColor(bg);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new OfflineClient());
        web.addJavascriptInterface(new AppBridge(), "DotaAndroid");
        importer = new ReplayImport(this,io);
        downloads = new ReplayDownload(this,io,state,
            supportsRawImport() ? raw -> importer.start(null,raw) : null);
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(ORIGIN + "/index.html");
    }

    private static boolean owns(Uri uri) {
        return uri != null && "https".equals(uri.getScheme())
            && "dota-replay.local".equals(uri.getHost())
            && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private static boolean page(Uri uri) {
        if (!owns(uri)) return false;
        String p = uri.getPath();
        return "/".equals(p) || "/index.html".equals(p) || "/replay.html".equals(p);
    }

    private final class OfflineClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !page(r.getUrl());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri uri = r.getUrl();
            if (!owns(uri) || !"GET".equals(r.getMethod())) return missing();
            String p = uri.getPath();
            if (p == null) return missing();
            if ("/".equals(p)) p = "/index.html";
            if (!p.matches("/[a-zA-Z0-9_./-]+") || p.contains("..") || p.contains("//")) return missing();
            try {
                if ("/import/replay.json".equals(p)) {
                    return success(p, new FileInputStream(new File(getFilesDir(), "imported-replay.json")));
                }
                if (p.startsWith("/raw/") || p.startsWith("/import/")) return missing();
                return success(p, getAssets().open(p.substring(1)));
            } catch (IOException ignored) { return missing(); }
        }
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    private static WebResourceResponse success(String path, InputStream in) {
        String mime = "application/octet-stream";
        if (path.endsWith(".html")) mime = "text/html";
        else if (path.endsWith(".css")) mime = "text/css";
        else if (path.endsWith(".js")) mime = "application/javascript";
        else if (path.endsWith(".json")) mime = "application/json";
        else if (path.endsWith(".png")) mime = "image/png";
        else if (path.endsWith(".jpg") || path.endsWith(".jpeg")) mime = "image/jpeg";
        else if (path.endsWith(".webp")) mime = "image/webp";
        else if (path.endsWith(".svg")) mime = "image/svg+xml";
        else if (path.endsWith(".woff2")) mime = "font/woff2";
        Map<String,String> headers = new HashMap<>();
        headers.put("X-Content-Type-Options", "nosniff");
        headers.put("Cache-Control", path.startsWith("/import/") ? "no-store" : "no-cache");
        if (path.endsWith(".html")) headers.put("Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
            + "img-src 'self' data:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
        String encoding = mime.startsWith("text/") || "application/json".equals(mime)
            || "application/javascript".equals(mime) ? "UTF-8" : null;
        return new WebResourceResponse(mime,encoding,200,"OK",headers,in);
    }

    private static boolean supportsRawImport() { return android.os.Build.VERSION.SDK_INT >= 34; }

    public final class AppBridge {
        @JavascriptInterface public boolean canImportOriginalReplay() { return supportsRawImport(); }
        @JavascriptInterface public void downloadReplay() {
            runOnUiThread(() -> { if (!chooserOpen && !importer.busy() && !isFinishing() && !isDestroyed()) downloads.open(); });
        }
        @JavascriptInterface public boolean canImportReplay() { return true; } // Parsed JSON; not raw DEM.
        @JavascriptInterface public boolean hasImportedReplay() {
            return new File(getFilesDir(), "imported-replay.json").isFile();
        }
        @JavascriptInterface public void importOriginalReplay() {
            runOnUiThread(() -> {
                if (supportsRawImport()) pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), ReplayImport.PICK_DEMO);
            });
        }
        @JavascriptInterface public void importReplay() {
            runOnUiThread(() -> pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("application/json"), IMPORT_REPLAY));
        }
        @JavascriptInterface public void exportOriginalReplay() {
            runOnUiThread(() -> pick(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, RAW_NAME), EXPORT_ORIGINAL));
        }
    }

    private void pick(Intent intent, int request) {
        if (chooserOpen || importer.busy() || isFinishing() || isDestroyed()) return;
        chooserOpen = true;
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(intent, request); }
        catch (RuntimeException failure) {
            chooserOpen = false;
            tell("系统文件选择器不可用");
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == ReplayDownload.SAVE_REQUEST) { downloads.result(result,data); return; }
        chooserOpen = false;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        if (request == IMPORT_REPLAY) {
            tell("正在检查离线复盘 JSON…");
            io.execute(() -> importJson(uri));
        } else if (request == EXPORT_ORIGINAL) io.execute(() -> exportRaw(uri));
        else if (request == ReplayImport.PICK_DEMO) importer.start(uri,null);
    }

    void tell(String text) {
        runOnUiThread(() -> {
            if (!isDestroyed()) Toast.makeText(this, text, Toast.LENGTH_LONG).show();
        });
    }

    private static void copy(InputStream in, OutputStream out, long max) throws IOException {
        if (in == null || out == null) throw new IOException("file inaccessible");
        byte[] buffer = new byte[64 * 1024];
        long total = 0;
        for (int n; (n=in.read(buffer)) != -1;) {
            if (n <= 0) continue;
            total += n;
            if (total > max) throw new IOException("file too large");
            out.write(buffer,0,n);
        }
    }

    private void exportRaw(Uri dest) {
        try (InputStream in = getAssets().open("raw/" + RAW_NAME);
             OutputStream out = getContentResolver().openOutputStream(dest, "w")) {
            copy(in,out,128L * 1024 * 1024);
        } catch (IOException | RuntimeException e) { tell("原始录像导出失败"); return; }
        tell("已导出原始录像");
    }

    private void importJson(Uri input) {
        File pending = new File(getFilesDir(), "imported-replay.json.new");
        File target = new File(getFilesDir(), "imported-replay.json");
        try {
            try (InputStream in = getContentResolver().openInputStream(input); FileOutputStream out = new FileOutputStream(pending)) {
                copy(in,out,JSON_LIMIT);
            }
            validate(pending);
            // An atomic replacement means a failed new import never ruins the currently loaded match.
            if (!pending.renameTo(target)) throw new IOException("rename failed");
            runOnUiThread(this::openImportedReplay);
        } catch (IOException | RuntimeException e) {
            tell("无法导入：请使用本项目导出的复盘 JSON（不超过 " + ReplaySource.MAX_REPLAY_JSON_MIB + " MiB）");
        } finally { pending.delete(); }
    }

    void openImportedReplay() {
        if (!isDestroyed() && web != null) web.loadUrl(ORIGIN + "/index.html?source=import");
    }

    private static boolean safeToken(String value) {
        if (value.length() > 96) return false;
        for (int i=0; i<value.length(); i++) {
            char c=value.charAt(i);
            if (!(c>='a' && c<='z' || c>='A' && c<='Z' || c>='0' && c<='9' || c=='_' || c=='-'))
                return false;
        }
        return true;
    }

    // Disk imports are data, not arbitrary WebView content. The exported format
    // uses only numeric fields and short machine identifiers (no user strings).
    private static void inspectValue(JsonReader j, int depth) throws IOException {
        if (depth > 16) throw new IOException("unexpected nesting");
        switch (j.peek()) {
            case BEGIN_ARRAY:
                j.beginArray();
                while (j.hasNext()) inspectValue(j,depth+1);
                j.endArray();
                break;
            case BEGIN_OBJECT:
                j.beginObject();
                while (j.hasNext()) {
                    if (!safeToken(j.nextName())) throw new IOException("invalid key");
                    inspectValue(j,depth+1);
                }
                j.endObject();
                break;
            case STRING:
                if (!safeToken(j.nextString())) throw new IOException("invalid data string");
                break;
            case NUMBER:
                if (!Double.isFinite(j.nextDouble())) throw new IOException("invalid number");
                break;
            case NULL: j.nextNull(); break;
            case BOOLEAN: j.nextBoolean(); break;
            default: throw new IOException("invalid value");
        }
    }

    static void validate(File file) throws IOException {
        Set<String> required = new HashSet<>();
        try (JsonReader j = new JsonReader(new BufferedReader(new InputStreamReader(new FileInputStream(file),StandardCharsets.UTF_8)))) {
            j.setLenient(false);
            j.beginObject();
            while (j.hasNext()) {
                String key = j.nextName();
                if (!safeToken(key) || !required.add(key)) throw new IOException("invalid or duplicate field");
                switch (key) {
                    case "schema":
                        if (j.peek() != JsonToken.NUMBER || j.nextInt() != 1) throw new IOException("schema mismatch");
                        break;
                    case "id":
                        if (j.peek() != JsonToken.STRING || !j.nextString().matches("[0-9]{1,22}")) throw new IOException("invalid id");
                        break;
                    case "duration":
                        if (j.peek() != JsonToken.NUMBER) throw new IOException("invalid duration");
                        double duration = j.nextDouble();
                        if (!(duration > 0 && duration <= 24 * 60 * 60)) throw new IOException("invalid duration");
                        break;
                    case "heroNames":
                        j.beginArray();
                        int n = 0;
                        while (j.hasNext()) {
                            if (++n > 32 || j.peek() != JsonToken.STRING || !j.nextString().matches("[a-zA-Z_0-9-]{1,96}"))
                                throw new IOException("invalid hero");
                        }
                        j.endArray();
                        if (n < 1) throw new IOException("missing hero");
                        break;
                    case "frames":
                        j.beginArray();
                        if (!j.hasNext()) throw new IOException("no replay frames");
                        while (j.hasNext()) {
                            if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("invalid frame");
                            inspectValue(j,1);
                        }
                        j.endArray();
                        break;
                    case "summary":
                    case "events":
                    case "scores":
                    case "teams":
                        if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("invalid array");
                        inspectValue(j,1);
                        break;
                    default:
                        inspectValue(j,1);
                }
            }
            j.endObject();
            if (j.peek() != JsonToken.END_DOCUMENT || !required.contains("id")
                || !required.contains("schema") || !required.contains("duration") || !required.contains("heroNames")
                || !required.contains("teams") || !required.contains("frames")
                || !required.contains("events") || !required.contains("scores") || !required.contains("summary")) throw new IOException("invalid replay schema");
        }
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        downloads.saveState(out);
        if (web != null) web.saveState(out);
    }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (downloads != null) downloads.destroy();
        if (importer != null) importer.destroy();
        io.shutdown();
        if (web != null) { web.removeJavascriptInterface("DotaAndroid"); web.destroy(); web=null; }
        super.onDestroy();
    }
}
