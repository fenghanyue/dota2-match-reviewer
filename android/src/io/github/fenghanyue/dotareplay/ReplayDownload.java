package io.github.fenghanyue.dotareplay;

import android.app.AlertDialog;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.ViewGroup;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;

final class ReplayDownload {
    static final int SAVE_REQUEST = 73;
    private static final String METADATA = "https://api.opendota.com/api/matches/";
    private static final int MAX_META = 8*1024*1024;
    private final Activity activity;
    private final ExecutorService executor;
    interface OpenReplay { void open(File file,String expectedId); }
    private final OpenReplay openReplay;
    private Work active;
    private File ready;
    private String readyName, lastInput="", lastExpected;
    private AlertDialog dialog;
    private ProgressBar progress;
    private TextView detail;
    private boolean destroyed, saving, lastSaveOnly;

    private static final class Work {
        final boolean parseOnFinish;
        final String expectedId;
        Work(boolean parseOnFinish,String expectedId) { this.parseOnFinish=parseOnFinish; this.expectedId=expectedId; }
        volatile boolean canceled;
        volatile HttpURLConnection conn;
        void check() throws IOException { if (canceled) throw new IOException("Canceled"); }
        void cancel() {
            canceled=true;
            HttpURLConnection network=conn;
            if (network!=null) new Thread(network::disconnect,"replay-cancel").start();
        }
    }

    ReplayDownload(Activity activity, ExecutorService executor, Bundle state, OpenReplay openReplay) {
        this.activity=activity; this.executor=executor; this.openReplay=openReplay;
        if (state!=null) {
            lastInput=state.getString("downloadInput","");
            lastSaveOnly=state.getBoolean("downloadSaveOnly");
            String name=state.getString("downloadCache","");
            if (name.matches("replay-download-[0-9]+\\.part")) {
                File cached=new File(activity.getCacheDir(),name);
                if (cached.isFile()) {
                    ready=cached; readyName=state.getString("downloadName","replay.dem");
                    saving=state.getBoolean("downloadSaving");
                }
            }
        }
    }

    void saveState(Bundle state) {
        state.putString("downloadInput",lastInput);
        state.putBoolean("downloadSaveOnly",lastSaveOnly);
        if (saving && ready!=null) {
            state.putString("downloadCache",ready.getName()); state.putString("downloadName",readyName);
            state.putBoolean("downloadSaving",true);
        }
    }

    void open(){open(null);}
    void open(String expectedId) {
        if (destroyed || saving || (dialog!=null && dialog.isShowing())) return;
        EditText input=new EditText(activity);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_URI);
        input.setHint("比赛 ID 或官方录像直链");
        input.setText(expectedId==null?lastInput:expectedId);
        if(expectedId!=null)input.setEnabled(false);
        LinearLayout body=body(); body.addView(input);
        CheckBox saveOnly=new CheckBox(activity);
        saveOnly.setText("只下载并保存原始文件");
        saveOnly.setChecked(expectedId==null&&lastSaveOnly);
        if(openReplay!=null&&expectedId==null) body.addView(saveOnly);
        String hint=expectedId==null ? "在 Dota 2 个人资料的近期战绩中打开比赛详情，查看比赛 ID。\n\n" : "";
        AlertDialog.Builder menu=new AlertDialog.Builder(activity).setTitle("下载比赛录像")
            .setMessage(hint+(openReplay==null ? "当前系统仅支持下载并保存原始录像。复盘请导入已解析的 JSON 文件。"
                : "默认在下载完成后自动解析并打开录像。"))
            .setView(body).setNegativeButton("取消",null).setPositiveButton("开始下载",null);
        if(ready!=null&&expectedId==null) menu.setNeutralButton("保存上次录像",(d,n)->chooseSave());
        dialog=menu.create();
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String value=input.getText().toString().trim();
            if (!ReplaySource.validId(value)) {
                try { ReplaySource.checked(value); }
                catch (IllegalArgumentException e) { input.setError("请输入比赛 ID 或官方录像直链"); return; }
            }
            dialog.dismiss(); start(value,openReplay==null || saveOnly.isChecked(),expectedId);
        });
    }

    private LinearLayout body() {
        LinearLayout layout=new LinearLayout(activity);
        layout.setOrientation(LinearLayout.VERTICAL);
        int p=(int)(20*activity.getResources().getDisplayMetrics().density);
        layout.setPadding(p,p/2,p,p);
        return layout;
    }

    private void start(String input,boolean saveOnly,String expectedId) {
        if (destroyed || active!=null) return;
        lastInput=input; lastSaveOnly=saveOnly; lastExpected=expectedId;
        Work work=new Work(!saveOnly && openReplay!=null,expectedId); active=work;
        LinearLayout box=body();
        detail=new TextView(activity);
        detail.setText(ReplaySource.validId(input)?"正在向 OpenDota 查询录像地址…":"准备连接录像服务器…");
        box.addView(detail);
        progress=new ProgressBar(activity,null,android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setIndeterminate(true);
        box.addView(progress,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        dialog=new AlertDialog.Builder(activity).setTitle("下载比赛录像").setView(box)
            .setNegativeButton("取消",(d,w)->cancel(work)).create();
        dialog.setOnCancelListener(d->cancel(work));
        dialog.show();
        executor.execute(()->run(work,input));
    }
    private void cancel(Work work) { if (active==work) { active=null; work.cancel(); } }
    private void update(Work work,String text,int percent) {
        activity.runOnUiThread(() -> {
            if (destroyed || active!=work || dialog==null || !dialog.isShowing()) return;
            detail.setText(text);
            progress.setIndeterminate(percent<0);
            if(percent>=0) progress.setProgress(percent);
        });
    }

    private static HttpURLConnection connection(Work w, URI uri, int timeout) throws IOException {
        w.check();
        HttpURLConnection c=(HttpURLConnection)uri.toURL().openConnection();
        c.setInstanceFollowRedirects(false); // Never let an approved path send us to another host.
        c.setConnectTimeout(timeout); c.setReadTimeout(timeout);
        c.setUseCaches(false); c.setRequestProperty("Accept-Encoding","identity");
        w.conn=c;
        return c;
    }

    private static final class Candidates {
        ReplaySource valve, cn;
    }
    private static Candidates lookup(Work w,String id) throws Exception {
        HttpURLConnection c=connection(w,URI.create(METADATA+id),12000);
        try {
            int status=c.getResponseCode();
            if (status==404) return new Candidates();
            if (status!=200) throw new IOException("metadata HTTP "+status);
            try (InputStream in=c.getInputStream(); ByteArrayOutputStream out=new ByteArrayOutputStream()) {
                byte[] buffer=new byte[16*1024];
                for(int n;(n=in.read(buffer))!=-1;) {
                    w.check();
                    if(out.size()+n>MAX_META) throw new IOException("metadata too large");
                    out.write(buffer,0,n);
                }
                JSONObject j=new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
                Candidates result=new Candidates();
                if (!id.equals(j.optString("match_id"))) return result;
                String cluster=j.optString("cluster"), salt=j.optString("replay_salt");
                ReplaySource exact=null;
                try { exact=ReplaySource.checked(j.optString("replay_url")); } catch (IllegalArgumentException ignored) {}
                if (exact!=null && !id.equals(exact.id)) exact=null;
                try { result.valve=ReplaySource.valve(cluster,id,salt); } catch (IllegalArgumentException ignored) {}
                if (exact!=null) {
                    if (result.valve==null) result.valve=ReplaySource.valve(exact.cluster,exact.id,exact.salt);
                    if (exact.cluster.equals(result.valve.cluster) && exact.salt.equals(result.valve.salt)) {
                        if (exact.uri.getHost().endsWith(".dota2.com.cn")) result.cn=exact;
                        else result.valve=exact;
                    }
                }
                return result;
            }
        } finally { c.disconnect(); }
    }

    private void run(Work work,String input) {
        File temp=null;
        boolean posted=false;
        try {
            Candidates candidates=new Candidates();
            if (ReplaySource.validId(input)) {
                try { candidates=lookup(work,input); }
                catch (Exception e) { failed(work,"查询录像地址失败","OpenDota 暂时无法访问，请重试或输入官方录像直链。"); return; }
                if (candidates.valve==null) {
                    failed(work,"没有找到录像地址","OpenDota 没有返回可用录像地址。刚打完的比赛可稍后重试，也可粘贴官方录像直链。"); return;
                }
            } else {
                candidates.valve=ReplaySource.checked(input);
            }
            work.check();
            temp=File.createTempFile("replay-download-",".part",activity.getCacheDir());
            ReplaySource winner=candidates.valve;
            String format;
            try { format=download(work,winner,temp); }
            catch (IOException | IllegalArgumentException e) {
                work.check();
                if(candidates.cn==null) throw e;
                winner=candidates.cn;
                update(work,"Valve 线路未完成，改走国服线路…",-1);
                format=download(work,winner,temp);
            }
            work.check();
            File complete=temp;
            String name=winner.stem()+format;
            activity.runOnUiThread(()->{
                if (destroyed || active!=work) { complete.delete(); return; }
                active=null; dialog.dismiss();
                discard(); ready=complete; readyName=name;
                if(work.parseOnFinish) openReplay.open(ready,work.expectedId); else chooseSave();
            });
            posted=true;
        } catch (Exception e) {
            failed(work,"录像下载失败","录像服务器未返回完整可识别的文件。可能已过期、网络不通或文件超过 512 MB。");
        } finally { if (!posted && temp!=null) temp.delete(); }
    }

    private String download(Work work,ReplaySource source,File temp) throws IOException {
        String route=source.uri.getHost().endsWith(".dota2.com.cn")?"国服":"Valve";
        update(work,"正在连接 "+route+" 录像服务器…",-1);
        HttpURLConnection c=connection(work,source.uri,6500);
        try {
            if (c.getResponseCode()!=200) throw new IOException("replay HTTP "+c.getResponseCode());
            long expected=c.getContentLengthLong();
            if (expected>ReplaySource.MAX_BYTES || (expected>=0 && expected<8)) throw new IOException("invalid content length");
            try(InputStream in=c.getInputStream(); OutputStream out=new FileOutputStream(temp)) {
                byte[] stamp=new byte[8]; int has=0;
                while(has<stamp.length) {
                    work.check(); int n=in.read(stamp,has,stamp.length-has);
                    if(n<0) throw new IOException("short header");
                    has+=n;
                }
                String format=ReplaySource.format(stamp,has);
                out.write(stamp);
                long total=has, last=0, start=android.os.SystemClock.elapsedRealtime();
                byte[] buffer=new byte[64*1024];
                for(int n;(n=in.read(buffer))!=-1;) {
                    work.check(); total+=n;
                    if(total>ReplaySource.MAX_BYTES) throw new IOException("size limit");
                    out.write(buffer,0,n);
                    long now=android.os.SystemClock.elapsedRealtime();
                    if (now-start>15*60*1000L || ("Valve".equals(route) && now-start>20000 && total/(now-start)<20)) {
                        throw new IOException("transfer too slow");
                    }
                    if(now-last>250) {
                        last=now;
                        String text=route+" · 已下载 "+size(total);
                        if(expected>0) text+=" / "+size(expected);
                        update(work,text,expected>0?(int)Math.min(99,total*100/expected):-1);
                    }
                }
                if (expected>=0 && total!=expected) throw new IOException("incomplete replay body");
                return format;
            }
        } finally { c.disconnect(); }
    }
    private static String size(long bytes) { return String.format(Locale.ROOT,"%.1f MB",bytes/1048576.0); }

    private void failed(Work work,String title,String message) {
        activity.runOnUiThread(()->{
            if (destroyed || active!=work) return;
            active=null; dialog.dismiss();
            dialog=new AlertDialog.Builder(activity).setTitle(title).setMessage(message)
                .setNegativeButton("关闭",null).setNeutralButton("修改输入",(d,n)->{ dialog=null; open(lastExpected); })
                .setPositiveButton("重试",(d,p)->start(lastInput,lastSaveOnly,lastExpected)).show();
        });
    }
    private void downloaded() {
        if (destroyed || ready==null) return;
        AlertDialog.Builder builder=new AlertDialog.Builder(activity).setTitle("录像下载完成")
            .setMessage(readyName+" · "+size(ready.length())+(openReplay==null ? "\n可保存原始录像，之后用电脑解析。" : "\n可直接离线解析，也可保存原始录像。"))
            .setNegativeButton("丢弃",(d,n)->discard());
        if(openReplay==null) builder.setPositiveButton("保存原文件",(d,n)->chooseSave());
        else builder.setNeutralButton("保存原文件",(d,n)->chooseSave())
            .setPositiveButton("解析录像",(d,p)->{
                if(ready!=null) openReplay.open(ready,null);
            });
        dialog=builder.show();
    }
    private void chooseSave() {
        if (ready==null || saving || destroyed) return;
        saving=true;
        try {
            activity.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream")
                .putExtra(Intent.EXTRA_TITLE,readyName),SAVE_REQUEST);
        } catch(RuntimeException e) { saving=false; saveFailure(); }
    }
    void result(int result,Intent data) {
        if (ready==null) { saving=false; return; }
        if (result!=Activity.RESULT_OK || data==null || data.getData()==null) { saving=false; downloaded(); return; }
        Uri dest=data.getData(); File file=ready;
        executor.execute(()->{
            try(InputStream in=new FileInputStream(file); OutputStream out=activity.getContentResolver().openOutputStream(dest,"w")) {
                if (out==null) throw new IOException("destination unavailable");
                byte[] buffer=new byte[128*1024];
                for(int n;(n=in.read(buffer))!=-1;) out.write(buffer,0,n);
            } catch(IOException|RuntimeException e) {
                activity.runOnUiThread(()->{ saving=false; if(!destroyed) saveFailure(); });
                return;
            }
            activity.runOnUiThread(()->{
                saving=false; discard();
                if(!destroyed) android.widget.Toast.makeText(activity,"已保存原始录像",android.widget.Toast.LENGTH_LONG).show();
            });
        });
    }
    private void saveFailure() {
        dialog=new AlertDialog.Builder(activity).setTitle("录像保存失败").setMessage("本次下载仍在，可以重新保存。若目标位置出现了文件，那份文件可能不完整。")
            .setNegativeButton("关闭",null).setPositiveButton("重新保存",(d,p)->chooseSave()).show();
    }
    private void discard() { if (ready!=null) ready.delete(); ready=null; readyName=null; }
    void destroy() {
        destroyed=true;
        if(active!=null) cancel(active);
        if(dialog!=null) dialog.dismiss();
        if(!saving) discard();
    }
}
