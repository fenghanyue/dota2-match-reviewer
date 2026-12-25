package skadistats.clarity.platform.buffer;
public class VarHandleBuffer implements Buffer {
 private final byte[] data;
 public VarHandleBuffer(byte[] bytes) {
   data=new byte[((bytes.length+7)/8+1)*8];
   System.arraycopy(bytes,0,data,0,bytes.length);
 }
 public long get(int n) {
   int i=n*8;
   return (data[i]&255L)|((data[i+1]&255L)<<8)|((data[i+2]&255L)<<16)|((data[i+3]&255L)<<24)|((data[i+4]&255L)<<32)|((data[i+5]&255L)<<40)|((data[i+6]&255L)<<48)|((data[i+7]&255L)<<56);
 }
 public void copyBytesInto(int src,byte[] dst,int dest,int len) {System.arraycopy(data,src,dst,dest,len);}
 public void put(byte[] dst,int off,long v) {for(int i=0;i<8;i++) dst[off+i]=(byte)(v >>> (i*8));}
}
