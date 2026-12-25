package io.github.fenghanyue.dotareplay;

import java.nio.charset.StandardCharsets;

public final class ReplaySourceTest {
    private static void eq(Object got,Object expect) {
        if (!expect.equals(got)) throw new AssertionError("expected "+expect+", got "+got);
    }
    private static void badUrl(String url) {
        try { ReplaySource.checked(url); }
        catch(IllegalArgumentException ok) { return; }
        throw new AssertionError("accepted unsafe URL "+url);
    }
    public static void main(String[] args) {
        String path="/570/9165034472_787299860.dem.bz2";
        String valve="http://replay413.valve.net"+path;
        eq(ReplaySource.valve("413","9165034472","787299860").uri.toString(),valve);
        eq(ReplaySource.checked("http://replay413.dota2.com.cn"+path).stem(),"9165034472_787299860.dem");
        eq(ReplaySource.checked("https://replay413.valve.net/570/1_0.dem.zstd").cluster,"413");
        eq(ReplaySource.validId("9165034472"),true);
        for(String id : new String[]{"0","-1","1/2","1e3"," 123","012","1?debug=1","12345678901234567890"}) {
            eq(ReplaySource.validId(id),false);
        }
        for (String url : new String[]{
            "http://localhost"+path, "file:///570/9165034472_787299860.dem.bz2",
            "http://replay413.valve.net.evil.example"+path, "http://replay413.valve.net@evil.example"+path,
            "http://u@replay413.valve.net"+path, "http://replay413.valve.net:80"+path,
            "http://replay413.dota2.com.cn."+path, "http://unrelated.valve.net"+path,
            valve+"?redirect=http://localhost", valve+"#fragment", valve+"/",
            "http://replay413.valve.net/570/../570/9165034472_787299860.dem.bz2",
            "http://replay413.valve.net/570%2f9165034472_787299860.dem.bz2"
        }) badUrl(url);
        eq(ReplaySource.format(new byte[]{0x28,(byte)0xb5,0x2f,(byte)0xfd},4),".zst");
        eq(ReplaySource.format("BZh9".getBytes(StandardCharsets.US_ASCII),4),".bz2");
        eq(ReplaySource.format("PBDEMS2\0".getBytes(StandardCharsets.US_ASCII),8),"");
        for (String value : new String[]{"BZh0","PBDEMS2","<html><b"}) {
            try {
                byte[] bytes=value.getBytes(StandardCharsets.US_ASCII);
                ReplaySource.format(bytes,bytes.length);
                throw new AssertionError("accepted invalid replay header");
            } catch(IllegalArgumentException ok) {}
        }
        System.out.println("Replay URL and magic regression checks passed");
    }
}
