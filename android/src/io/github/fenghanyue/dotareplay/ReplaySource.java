package io.github.fenghanyue.dotareplay;

import java.net.URI;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class ReplaySource {
    static final int MAX_REPLAY_JSON_MIB = 64;
    static final long MAX_REPLAY_JSON_BYTES = MAX_REPLAY_JSON_MIB * 1024L * 1024L;
    static final long MAX_BYTES = 512L * 1024 * 1024;
    private static final Pattern HOST = Pattern.compile("replay([1-9][0-9]{0,4})\\.(valve\\.net|dota2\\.com\\.cn)");
    private static final Pattern PATH = Pattern.compile("/570/([1-9][0-9]{0,18})_([0-9]{1,10})\\.dem(?:\\.(?:bz2|zst|zstd))?");
    static boolean validId(String id) {
        return id != null && id.matches("[1-9][0-9]{0,18}");
    }
    final URI uri;
    final String id;
    final String salt;
    final String cluster;
    private ReplaySource(URI uri, String id, String salt, String cluster) {
        this.uri=uri; this.id=id; this.salt=salt; this.cluster=cluster;
    }
    static ReplaySource checked(String value) {
        if (value == null || value.length() > 512) throw new IllegalArgumentException("invalid replay URL");
        URI uri = URI.create(value);
        String scheme = uri.getScheme();
        String host = uri.getHost();
        Matcher h = HOST.matcher(host == null ? "" : host);
        Matcher p = PATH.matcher(uri.getRawPath() == null ? "" : uri.getRawPath());
        if (!("http".equals(scheme) || "https".equals(scheme)) || !h.matches() || !p.matches()
            || !host.equals(uri.getRawAuthority()) || uri.getRawQuery() != null || uri.getRawFragment() != null) {
            throw new IllegalArgumentException("not an official replay URL");
        }
        return new ReplaySource(uri,p.group(1),p.group(2),h.group(1));
    }
    static ReplaySource valve(String cluster, String id, String salt) {
        return checked("http://replay"+cluster+".valve.net/570/"+id+"_"+salt+".dem.bz2");
    }
    String stem() { return id+"_"+salt+".dem"; }
    static String format(byte[] bytes, int n) {
        if (n < 4) throw new IllegalArgumentException("incomplete replay header");
        if (bytes[0]=='B' && bytes[1]=='Z' && bytes[2]=='h' && bytes[3]>='1' && bytes[3]<='9') return ".bz2";
        if ((bytes[0]&255)==0x28 && (bytes[1]&255)==0xb5 && (bytes[2]&255)==0x2f && (bytes[3]&255)==0xfd) return ".zst";
        if (n>=8 && ("PBDEMS2\0".equals(new String(bytes,0,8,java.nio.charset.StandardCharsets.US_ASCII))
                    || "HL2DEMO\0".equals(new String(bytes,0,8,java.nio.charset.StandardCharsets.US_ASCII)))) return "";
        throw new IllegalArgumentException("unrecognized replay header");
    }
}
