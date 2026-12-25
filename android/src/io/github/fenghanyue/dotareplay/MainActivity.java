package io.github.fenghanyue.dotareplay;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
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
    private ReplayLibrary library;
    private String expectedLocal;
    private boolean chooserOpen;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        final int bg = Color.rgb(14,19,27);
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
        library=ReplayLibrary.get(getFilesDir(),getSharedPreferences("replay-library",MODE_PRIVATE));
        io.execute(library::warm);
        if(state!=null){chooserOpen=state.getBoolean("libraryChooserOpen");expectedLocal=state.getString("libraryExpectedLocal");}
        importer = new ReplayImport(this,io);
        downloads = new ReplayDownload(this,io,state,
            supportsRawImport() ? (raw,id) -> importer.start(null,raw,id) : null);
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(ORIGIN + "/library.html");
    }

    private static boolean owns(Uri uri) {
        return uri != null && "https".equals(uri.getScheme())
            && "dota-replay.local".equals(uri.getHost())
            && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private static boolean page(Uri uri) {
        if (!owns(uri)) return false;
        String p = uri.getPath();
        return "/".equals(p) || "/index.html".equals(p) || "/replay.html".equals(p) || "/library.html".equals(p);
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
            if ("/".equals(p)) p = "/library.html";
            if (!p.matches("/[a-zA-Z0-9_./-]+") || p.contains("..") || p.contains("//")) return missing();
            try {
                if ("/import/replay.json".equals(p)) {
                    return success(p,library.read(null));
                }
                if(p.matches("/import/[1-9][0-9]{0,18}/replay[.]json")){
                    return success(p,library.read(p.split("/")[2]));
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
            return library.latest()!=null;
        }
        @JavascriptInterface public String replayLibrary() { return library.describe(); }
        @JavascriptInterface public boolean deleteLibraryReplay(String id) { return library.delete(id); }
        @JavascriptInterface public void saveReplayPosition(String id,double seconds) { library.savePosition(id,seconds); }
        @JavascriptInterface public boolean startLibraryReparse(String id,String mode) {
            if(!supportsRawImport()||(!"local".equals(mode)&&!"download".equals(mode))||!library.contains(id))return false;
            runOnUiThread(() -> {
                if(chooserOpen||importer.busy()||isFinishing()||isDestroyed()){
                    tell("请先完成当前录像操作");return;
                }
                if("local".equals(mode))pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"),ReplayImport.PICK_DEMO,id);
                else downloads.open(id);
            });
            return true;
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

    private void pick(Intent intent,int request){pick(intent,request,null);}
    private void pick(Intent intent, int request,String expectedId) {
        if (chooserOpen || importer.busy() || isFinishing() || isDestroyed()) return;
        chooserOpen = true;
        expectedLocal=expectedId;
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(intent, request); }
        catch (RuntimeException failure) {
            chooserOpen = false;
            expectedLocal=null;
            tell("系统文件选择器不可用");
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == ReplayDownload.SAVE_REQUEST) { downloads.result(result,data); return; }
        chooserOpen = false;
        final String requested=expectedLocal;expectedLocal=null;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        if (request == IMPORT_REPLAY) {
            tell("正在检查离线复盘 JSON…");
            io.execute(() -> importJson(uri));
        } else if (request == EXPORT_ORIGINAL) io.execute(() -> exportRaw(uri));
        else if (request == ReplayImport.PICK_DEMO) importer.start(uri,null,requested);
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
        File pending=null;
        try {
            pending=File.createTempFile("replay-library-",".new",getFilesDir());
            try (InputStream in = getContentResolver().openInputStream(input); FileOutputStream out = new FileOutputStream(pending)) {
                copy(in,out,JSON_LIMIT);
            }
            ReplayLibrary.validate(pending);
            ReplayLibrary.Entry entry=ReplayLibrary.prepare(pending,false);
            ReplayLibrary.sync(pending);
            final String id=storeReplay(pending,entry,null);
            runOnUiThread(()->openImportedReplay(id));
        } catch (IOException | RuntimeException e) {
            tell("无法导入：请检查复盘 JSON 格式、文件大小和手机剩余空间");
        } finally { if(pending!=null)pending.delete(); }
    }

    String storeReplay(File pending,ReplayLibrary.Entry entry,String expectedId)throws IOException{
        String id=library.publish(pending,entry,expectedId);
        if(pending.exists())tell("已打开库内版本，原有复盘数据保留");
        return id;
    }

    void openImportedReplay(String id) {
        if (!isDestroyed() && web != null && ReplayLibrary.validId(id))
            web.loadUrl(ORIGIN + "/index.html?source=import&matchId="+id);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        downloads.saveState(out);
        out.putBoolean("libraryChooserOpen",chooserOpen);
        out.putString("libraryExpectedLocal",expectedLocal);
        if (web != null) web.saveState(out);
    }
    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        final String current = web.getUrl();
        web.evaluateJavascript("typeof window.reviewBack === 'function' && window.reviewBack()", handled -> {
            if ("true".equals(handled) || web == null || isFinishing() || isDestroyed()) return;
            if (current == null || !current.equals(web.getUrl())) return;
            String path = Uri.parse(current).getPath();
            if ("/library.html".equals(path) || "/".equals(path)) finish();
            else web.loadUrl(ORIGIN + "/library.html");
        });
    }
    @Override protected void onDestroy() {
        if (downloads != null) downloads.destroy();
        if (importer != null) importer.destroy();
        io.shutdown();
        if (web != null) { web.removeJavascriptInterface("DotaAndroid"); web.destroy(); web=null; }
        super.onDestroy();
    }
}
