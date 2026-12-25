package io.github.fenghanyue.dotareplay;

import android.app.AlertDialog;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.concurrent.ExecutorService;

/** Runs original replay import away from the UI thread, then atomically publishes validated JSON. */
final class ReplayImport {
    static final int PICK_DEMO = 74;
    private final MainActivity activity;
    private final ExecutorService executor;
    private Work active;
    private boolean destroyed;

    private static final class Work {
        volatile boolean canceled;
        volatile InputStream source;
        String stage = "";
        long lastProgress;
        AlertDialog dialog;
        ProgressBar progress;
        TextView detail;
        void check() throws IOException {
            if (canceled || Thread.currentThread().isInterrupted()) throw new IOException("canceled");
        }
        void cancel() {
            canceled=true;
            InputStream in=source;
            if(in!=null) new Thread(()->{ try { in.close(); } catch(IOException ignored) {} },"replay-import-cancel").start();
        }
    }
    private static final class InputTooBig extends IOException {}

    ReplayImport(MainActivity activity,ExecutorService executor) {
        this.activity=activity; this.executor=executor;
    }

    boolean busy() { return active!=null; }

    void start(Uri source,File downloaded,String expectedId) {
        if(destroyed || busy()) return;
        Work work=new Work(); active=work;
        LinearLayout body=new LinearLayout(activity);
        body.setOrientation(LinearLayout.VERTICAL);
        int p=(int)(20*activity.getResources().getDisplayMetrics().density);
        body.setPadding(p,p/2,p,p);
        work.detail=new TextView(activity);
        work.detail.setText("准备读取原始录像…");
        body.addView(work.detail);
        work.progress=new ProgressBar(activity,null,android.R.attr.progressBarStyleHorizontal);
        work.progress.setMax(100); work.progress.setIndeterminate(true);
        body.addView(work.progress,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.WRAP_CONTENT));
        work.dialog=new AlertDialog.Builder(activity).setTitle("解析原始录像").setView(body)
            .setNegativeButton("取消",(d,w)->work.cancel()).create();
        work.dialog.setOnCancelListener(d->work.cancel());
        work.dialog.show();
        executor.execute(()->run(work,source,downloaded,expectedId));
    }

    private void update(Work work,String stage,long current,long total) throws IOException {
        work.check();
        long now=SystemClock.elapsedRealtime();
        if (stage.equals(work.stage) && now-work.lastProgress<250) return;
        work.stage=stage; work.lastProgress=now;
        final String label;
        switch(stage) {
            case "copy": label="读取原始录像"; break;
            case "decompress": label="解压录像"; break;
            case "parse": label="解析战报和录像时间线"; break;
            case "write": label="整理复盘数据"; break;
            case "validate": label="检查复盘数据"; break;
            default: label="处理录像";
        }
        String status=label+"…";
        int percent=-1;
        if (total>0) {
            percent=(int)Math.max(0,Math.min(100,100.0*current/total));
            status=label+" · "+percent+"%";
        } else if ("copy".equals(stage) || "decompress".equals(stage)) {
            if(current>0) status=label+String.format(Locale.ROOT," · %.1f MB",current/1048576.0);
        }
        final String text=status;
        final int done=percent;
        activity.runOnUiThread(()->{
            if(destroyed || active!=work || work.canceled || !work.dialog.isShowing()) return;
            work.detail.setText(text); work.progress.setIndeterminate(done<0);
            if(done>=0) work.progress.setProgress(done);
        });
    }

    private void copyPickerFile(Work work,Uri uri,File destination) throws IOException {
        ParcelFileDescriptor fd=activity.getContentResolver().openFileDescriptor(uri,"r");
        if(fd==null) throw new IOException("No file descriptor");
        try(InputStream in=new ParcelFileDescriptor.AutoCloseInputStream(fd);
            OutputStream out=new FileOutputStream(destination)) {
            work.source=in;
            long expected=fd.getStatSize(), copied=0;
            if(expected>ReplaySource.MAX_BYTES) throw new InputTooBig();
            byte[] buffer=new byte[128*1024];
            for(int n;(n=in.read(buffer))!=-1;) {
                work.check(); copied+=n;
                if(copied>ReplaySource.MAX_BYTES) throw new InputTooBig();
                out.write(buffer,0,n);
                update(work,"copy",copied,expected);
            }
            if(expected>=0 && copied!=expected) throw new IOException("Document read ended early");
        } finally { work.source=null; }
    }

    private String parserError(ReplayDemImporter.Failure failure) {
        switch(failure.code) {
            case "format": return "这个文件不是可识别的 Dota 2 录像。请选择 .dem、.dem.bz2 或 Zstandard 压缩录像（.zst）。";
            case "corrupt": return "录像文件损坏或不完整。请重新获取完整文件再试。";
            case "unsupported": return "这个录像版本暂不支持。请确认它是 Dota 2 的 Source 2 录像。";
            case "size": return "录像解压或解析后的数据超过手机端限制。可在电脑上解析后再导入 JSON。";
            default: return "录像解析失败。请重新选择文件后再试。";
        }
    }

    private void run(Work work,Uri source,File downloaded,String expectedId) {
        File input=downloaded, output=null;
        String error="无法读取所选文件或写入复盘数据，请检查文件是否可读、手机是否有足够空间。";
        boolean posted=false;
        try {
            work.check();
            if(input==null) {
                update(work,"copy",0,-1);
                input=File.createTempFile("replay-import-",".raw",activity.getCacheDir());
                copyPickerFile(work,source,input);
            }
            work.check();
            if(input.length()>ReplaySource.MAX_BYTES) throw new InputTooBig();
            output=File.createTempFile("replay-import-",".json.new",activity.getFilesDir());
            ReplayDemImporter.export(input,output,(stage,current,total)->update(work,stage,current,total));
            work.check();
            if(output.length()>MainActivity.JSON_LIMIT) {
                error="解析后的复盘超过 " + ReplaySource.MAX_REPLAY_JSON_MIB + " MiB，当前手机端无法打开这份结果。";
                throw new IOException("Parsed JSON limit");
            }
            update(work,"validate",0,-1);
            error="录像已读取，但没有生成可打开的复盘数据。";
            ReplayLibrary.validate(output);
            ReplayLibrary.Entry entry=ReplayLibrary.prepare(output,true);
            if(expectedId!=null&&!expectedId.equals(entry.id)){
                error="这份原始录像属于另一场比赛，原有复盘已保留。";
                throw new IOException("different match");
            }
            ReplayLibrary.sync(output);
            work.check();
            File finished=output;
            activity.runOnUiThread(()->finish(work,finished,entry,expectedId,null));
            posted=true;
        } catch(ReplayDemImporter.Failure e) { error=parserError(e); }
          catch(InputTooBig e) { error="原始录像超过 512 MiB，手机端暂不支持这个文件。"; }
          catch(IOException|RuntimeException e) { /* The phase determines the user-facing error. */ }
          catch(OutOfMemoryError e) { error="这场录像超过手机可用内存。请关闭其他应用后重试，或用电脑解析。"; }
        finally {
            if(input!=null && downloaded==null) input.delete();
            if(!posted) {
                if(output!=null) output.delete();
                final String message=error;
                activity.runOnUiThread(()->finish(work,null,null,null,message));
            }
        }
    }

    private void finish(Work work,File pending,ReplayLibrary.Entry entry,String expectedId,String message) {
        try {
            if(destroyed || active!=work) return;
            active=null; work.dialog.dismiss();
            if(work.canceled) { activity.tell("已取消录像解析"); return; }
            if(pending!=null) {
                try{
                    activity.openImportedReplay(activity.storeReplay(pending,entry,expectedId));
                    return;
                } catch(IOException|RuntimeException e){
                    message="无法保存复盘数据，请检查手机可用空间再重试。";
                }
            }
            new AlertDialog.Builder(activity).setTitle("无法解析录像").setMessage(message)
                .setPositiveButton("关闭",null).show();
        } finally { if(pending!=null) pending.delete(); }
    }

    void destroy() {
        destroyed=true;
        Work work=active;
        if(work!=null) { work.cancel(); work.dialog.dismiss(); }
    }
}
