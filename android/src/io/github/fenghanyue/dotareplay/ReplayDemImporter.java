package io.github.fenghanyue.dotareplay;

import com.github.luben.zstd.ZstdInputStreamNoFinalizer;
import org.apache.commons.compress.compressors.bzip2.BZip2CompressorInputStream;
import skadistats.clarity.Clarity;
import skadistats.clarity.ClarityException;
import skadistats.clarity.source.Source;

import java.io.*;
import java.nio.charset.StandardCharsets;

/** Offline, bounded Clarity adapter. The caller owns the input and final destination. */
public final class ReplayDemImporter {
    private static final long SOURCE_LIMIT=512L*1024*1024;
    private static final long PROGRESS_CHUNK=256L*1024;
    private static final String MAGIC="PBDEMS2\0";

    public interface Progress { void update(String stage,long completed,long total) throws IOException; }

    public static final class Failure extends IOException {
        public final String code;
        Failure(String code,String message){super(message);this.code=code;}
        Failure(String code,String message,Throwable cause){super(message,cause);this.code=code;}
    }

    private static final class Stopped extends IOException {
        Stopped(IOException cause){super(cause);}
    }

    private ReplayDemImporter(){}

    public static void export(File input,File output,Progress progress)throws IOException {
        if(input.getCanonicalFile().equals(output.getCanonicalFile()))throw new IllegalArgumentException("Replay input equals output");
        if(input.length()>SOURCE_LIMIT)throw new Failure("size","Replay file exceeds 512 MiB");
        File uncompressed=null;
        boolean complete=false;
        try{
            File raw=input;
            int mode=kind(input);
            if(mode==0)throw new Failure("format","Expected a Source 2 DEM, Zstandard or BZip2 stream");
            if(mode!=1){
                uncompressed=File.createTempFile("dota-dem-", ".tmp",output.getAbsoluteFile().getParentFile());
                unpack(input,uncompressed,mode,progress);
                if(kind(uncompressed)!=1)throw new Failure("format","Decompressed file does not contain a Source 2 DEM");
                raw=uncompressed;
            }
            final File demo=raw;
            try(ReadSource source=new ReadSource(demo,null)){
                String game=Clarity.headerForSource(source).getGameDirectory();
                if(!game.matches("(?:.*/)?dota_v705[34]/dota/?"))throw new Failure("unsupported","Replay is outside the tested map builds");
            }catch(Failure e){throw e;}
             catch(IOException|ClarityException e){throw new Failure("corrupt","Invalid or incomplete replay header",e);}
            call(progress,"parse",0,demo.length());
            try{
                long[] last={0};
                Progress track=(stage,done,total)->{
                    if(stage.equals("parse"))last[0]=Math.max(last[0],done);
                    call(progress,stage,done,total);
                };
                ReplayExport.export(()->new ReadSource(demo,track),output,ReplaySource.MAX_REPLAY_JSON_BYTES,(stage,done,total)->{
                    if(stage.equals("write"))call(progress,stage,done,total);
                    else call(progress,"parse",last[0],demo.length());
                });
            }catch(ReplayExport.SizeLimit e){throw new Failure("size","Normalized match exceeds "+ReplaySource.MAX_REPLAY_JSON_MIB+" MiB",e);}
             catch(Stopped e){throw (IOException)e.getCause();}
             catch(IOException|RuntimeException e){
                for(Throwable cause=e;cause!=null&&cause.getCause()!=cause;cause=cause.getCause()){
                    if(cause instanceof Stopped)throw (IOException)cause.getCause();
                    if(cause instanceof ReplayExport.SizeLimit)throw new Failure("size","Normalized match exceeds "+ReplaySource.MAX_REPLAY_JSON_MIB+" MiB",cause);
                }
                if(e instanceof FileNotFoundException)throw (FileNotFoundException)e;
                throw new Failure("corrupt","Replay cannot be read through its final match state",e);
            }
            complete=true;
        }catch(Stopped e){throw (IOException)e.getCause();}
        finally{
            if(uncompressed!=null)uncompressed.delete();
            if(!complete)output.delete();
        }
    }

    private static void call(Progress progress,String stage,long done,long total)throws Stopped{
        try{
            if(Thread.currentThread().isInterrupted())throw new InterruptedIOException("Replay parsing cancelled");
            progress.update(stage,done,total);
        }catch(IOException e){throw new Stopped(e);}
    }

    private static int kind(File file)throws IOException {
        try(InputStream in=new FileInputStream(file)){
            byte[] b=new byte[8];int n=0;
            while(n<b.length){int c=in.read(b,n,b.length-n);if(c==-1)break;n+=c;}
            if(n==8&&MAGIC.equals(new String(b,StandardCharsets.US_ASCII)))return 1;
            if(n>=4&&(b[0]&255)==0x28&&(b[1]&255)==0xb5&&(b[2]&255)==0x2f&&(b[3]&255)==0xfd)return 2;
            if(n>=3&&b[0]=='B'&&b[1]=='Z'&&b[2]=='h')return 3;
            return 0;
        }
    }

    private static void unpack(File in,File out,int mode,Progress progress)throws IOException{
        long total=in.length(),written=0;
        call(progress,"decompress",0,total);
        try(CountedInput source=new CountedInput(new BufferedInputStream(new FileInputStream(in),65536));
            InputStream decoder=mode==2?new ZstdInputStreamNoFinalizer(source).setLongMax(27):new BZip2CompressorInputStream(source,true);
            OutputStream target=new BufferedOutputStream(new FileOutputStream(out),65536)){
            byte[] buf=new byte[128*1024];
            for(int n;(n=decoder.read(buf))!=-1;){
                written+=n;if(written>SOURCE_LIMIT)throw new Failure("size","Expanded replay exceeds 512 MiB");
                target.write(buf,0,n);
                call(progress,"decompress",source.done,total);
            }
        }catch(Failure|Stopped e){throw e;}
         catch(IOException e){throw new Failure("corrupt","Replay compression stream is incomplete or invalid",e);}
        call(progress,"decompress",total,total);
    }

    private static final class CountedInput extends FilterInputStream {
        long done;
        CountedInput(InputStream source){super(source);}
        @Override public int read()throws IOException{int v=super.read();if(v>=0)done++;return v;}
        @Override public int read(byte[] b,int off,int len)throws IOException{int n=in.read(b,off,len);if(n>0)done+=n;return n;}
    }

    private static final class ReadSource extends Source {
        private final RandomAccessFile file;
        private final byte[] window=new byte[128*1024];
        private final int length;
        private final Progress progress;
        private int position,start=-1,end=-1,highWater,lastReported;
        ReadSource(File path,Progress progress)throws IOException{
            this.file=new RandomAccessFile(path,"r");
            this.length=(int)path.length();
            this.progress=progress;
        }
        @Override public int getPosition(){return position;}
        @Override public void setPosition(int p)throws IOException{
            if(p<0||p>length)throw new EOFException("Invalid replay offset");
            position=p;
        }
        private void ensure()throws IOException{
            if(position>=length)throw new EOFException("End of replay stream");
            if(position<start||position>=end){
                file.seek(position);
                start=position;
                end=position+file.read(window);
                if(end<=start)throw new EOFException("Replay changed while reading");
            }
            if(progress!=null){
                // File-info probes briefly seek to the footer before sequential parsing.
                if(position>highWater&&position-highWater<2L*1024*1024)highWater=position;
                if(highWater-lastReported>=PROGRESS_CHUNK){
                    call(progress,"parse",highWater,length);lastReported=highWater;
                }
            }
        }
        @Override public byte readByte()throws IOException{ensure();return window[position++-start];}
        @Override public byte[] readBytes(int n)throws IOException{
            if(n<0||n>32*1024*1024||n>length-position)throw new EOFException("Invalid replay field length");
            byte[] buffer=new byte[n];
            readBytes(buffer,0,n);
            return buffer;
        }
        @Override public void readBytes(byte[] b,int off,int n)throws IOException{
            if(n<0||n>length-position)throw new EOFException("Replay packet exceeds source");
            while(n>0){ensure();int part=Math.min(n,end-position);System.arraycopy(window,position-start,b,off,part);position+=part;off+=part;n-=part;}
        }
        @Override public void close()throws IOException{file.close();}
    }
}
