package org.xerial.snappy;
import java.io.IOException;
/** Raw Snappy block decoding for Clarity, independent of desktop JNI. */
public final class Snappy {
 private static final int MAX_BLOCK = 32*1024*1024;
 public static int uncompressedLength(byte[] src,int from,int len)throws IOException {return header(src,from,len)[0];}
 public static int arrayCopy(Object s,int i,int n,Object d,int j)throws IOException {
  if (!(s instanceof byte[])||!(d instanceof byte[])) throw new IOException("Unsupported array type");
  System.arraycopy(s,i,d,j,n); return n;
 }
 private static int[] header(byte[] src,int from,int len)throws IOException {
   if(from<0||len<0||from>src.length-len)throw invalid();
   int end=from+len; long v=0;
   for(int shift=0;from<end&&shift<=28;shift+=7) {
    int x=src[from++]&255;v|=(long)(x&127)<<shift;
    if(x<128){if(v>MAX_BLOCK)throw invalid();return new int[]{(int)v,from};}
   }
   throw invalid();
 }
 public static byte[] uncompress(byte[] input)throws IOException{
   byte[] output=new byte[uncompressedLength(input,0,input.length)];
   rawUncompress(input,0,input.length,output,0);
   return output;
 }
 public static int rawUncompress(byte[] in,int from,int count,Object dst,int to)throws IOException{
   if(!(dst instanceof byte[]))throw invalid();
   byte[] out=(byte[])dst;
   int[] h=header(in,from,count);
   int p=h[1], end=from+count, q=to;
   if(to<0||to>out.length-h[0])throw invalid();
   int limit=to+h[0];
   while(p<end&&q<limit) {
    int h0=in[p++]&255, kind=h0&3, len=h0>>>2;
    if(kind==0){
      if(len>=60){
       int bytes=len-59;if(p>end-bytes)throw invalid();
       long n=0;
       for(int i=0;i<bytes;i++) n|=(long)(in[p++]&255)<<(i*8);
       if(n>=Integer.MAX_VALUE)throw invalid();
       len=(int)n;
      }
      len++;
      if(p>end-len||q>limit-len)throw invalid();
      System.arraycopy(in,p,out,q,len);p+=len;q+=len;
    }else{
      long back;
      if(kind==1){
       if(p>=end)throw invalid();
       back=((h0&224)<<3)|(in[p++]&255);
       len=4+((h0>>>2)&7);
      }else{
       int bytes=kind==2?2:4;
       if(p>end-bytes)throw invalid();
       back=0;
       for(int i=0;i<bytes;i++)back|=(long)(in[p++]&255)<<(i*8);
       len++;
      }
      if(back<=0||back>q-to||q>limit-len)throw invalid();
      int offset=(int)back;
      if(offset>=len){System.arraycopy(out,q-offset,out,q,len);q+=len;}
      else for(int i=0;i<len;i++){out[q]=out[q-offset];q++;}
    }
   }
   if(p!=end||q!=limit)throw invalid();
   return h[0];
 }
 private static IOException invalid(){return new IOException("Invalid Snappy block");}
}
