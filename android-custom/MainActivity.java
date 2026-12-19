package tr.onur.ogplayer;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.PushbackInputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.GZIPInputStream;

public class MainActivity extends BridgeActivity {

    static volatile boolean playerFullscreen = false;
    private static ServerSocket proxyServer;
    private static int proxyPort = 0;
    private static final String PROXY_TOKEN = UUID.randomUUID().toString();
    private static final ExecutorService PROXY_POOL = Executors.newCachedThreadPool();
    private static final Pattern URI_ATTR = Pattern.compile("URI=\"([^\"]+)\"");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        ensureStreamProxy();
        registerPlugin(OGNativePlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && playerFullscreen) {
            applyImmersive(this, true);
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        if (playerFullscreen) {
            applyImmersive(this, true);
        }
    }

    static void applyImmersive(Activity activity, boolean full) {
        if (activity == null) return;
        Window window = activity.getWindow();
        if (window == null) return;
        View decor = window.getDecorView();

        if (full) {
            WindowCompat.setDecorFitsSystemWindows(window, false);
            window.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                WindowManager.LayoutParams lp = window.getAttributes();
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                window.setAttributes(lp);
            }
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsetsCompat.Type.systemBars());
            }
            decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            );
            activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                WindowManager.LayoutParams lp = window.getAttributes();
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
                window.setAttributes(lp);
            }
            WindowCompat.setDecorFitsSystemWindows(window, true);
            decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
            if (controller != null) {
                controller.show(WindowInsetsCompat.Type.systemBars());
            }
            activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        }
    }

    static synchronized void ensureStreamProxy() {
        if (proxyServer != null && !proxyServer.isClosed()) return;
        try {
            proxyServer = new ServerSocket(0, 64, InetAddress.getByName("127.0.0.1"));
            proxyPort = proxyServer.getLocalPort();
            Thread acceptThread = new Thread(() -> {
                while (proxyServer != null && !proxyServer.isClosed()) {
                    try {
                        Socket client = proxyServer.accept();
                        client.setTcpNoDelay(true);
                        PROXY_POOL.execute(() -> handleProxyClient(client));
                    } catch (IOException ignored) {
                        break;
                    }
                }
            }, "OGStreamProxy");
            acceptThread.setDaemon(true);
            acceptThread.start();
        } catch (IOException ignored) {}
    }

    static String getProxyBase() {
        ensureStreamProxy();
        return proxyPort > 0 ? ("http://127.0.0.1:" + proxyPort + "/s/" + PROXY_TOKEN + "?u=") : "";
    }

    private static void handleProxyClient(Socket client) {
        HttpURLConnection conn = null;
        InputStream upstream = null;
        try (Socket s = client;
             InputStream clientIn = s.getInputStream();
             OutputStream out = s.getOutputStream()) {
            BufferedReader reader = new BufferedReader(new InputStreamReader(clientIn, StandardCharsets.ISO_8859_1));
            String reqLine = reader.readLine();
            if (reqLine == null || reqLine.isEmpty()) return;
            String[] parts = reqLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0].toUpperCase();
            String pathAndQuery = parts[1];

            String rangeHeader = null;
            String hLine;
            while ((hLine = reader.readLine()) != null && !hLine.isEmpty()) {
                if (hLine.regionMatches(true, 0, "Range:", 0, 6)) {
                    rangeHeader = hLine.substring(6).trim();
                }
            }

            if ("OPTIONS".equals(method)) {
                writeHeaders(out, "HTTP/1.1 204 No Content", "text/plain", 0, null);
                return;
            }

            String prefix = "/s/" + PROXY_TOKEN + "?u=";
            if (!pathAndQuery.startsWith(prefix)) {
                writeHeaders(out, "HTTP/1.1 403 Forbidden", "text/plain", 0, null);
                return;
            }
            String rawTarget = pathAndQuery.substring(prefix.length());
            int amp = rawTarget.indexOf('&');
            if (amp >= 0) rawTarget = rawTarget.substring(0, amp);
            String targetUrlStr = URLDecoder.decode(rawTarget, "UTF-8");
            if (!targetUrlStr.startsWith("http://") && !targetUrlStr.startsWith("https://")) {
                writeHeaders(out, "HTTP/1.1 400 Bad Request", "text/plain", 0, null);
                return;
            }

            URL current = new URL(targetUrlStr);
            int redirects = 0;
            while (true) {
                conn = (HttpURLConnection) current.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(20000);
                conn.setRequestMethod("HEAD".equals(method) ? "HEAD" : "GET");
                conn.setRequestProperty("User-Agent", "VLC/3.0.20 LibVLC/3.0.20");
                conn.setRequestProperty("Accept", "*/*");
                conn.setRequestProperty("Accept-Encoding", "identity");
                if (rangeHeader != null) {
                    conn.setRequestProperty("Range", rangeHeader);
                }
                int code = conn.getResponseCode();
                if ((code == 301 || code == 302 || code == 303 || code == 307 || code == 308) && redirects < 6) {
                    String loc = conn.getHeaderField("Location");
                    conn.disconnect();
                    if (loc == null || loc.isEmpty()) break;
                    current = new URL(current, loc);
                    redirects++;
                    continue;
                }
                break;
            }

            int status = conn.getResponseCode();
            if (status >= 400) {
                writeHeaders(out, "HTTP/1.1 " + status + " Error", "text/plain", 0, null);
                return;
            }

            InputStream raw = conn.getInputStream();
            if ("gzip".equalsIgnoreCase(conn.getContentEncoding())) {
                raw = new GZIPInputStream(raw);
            }
            PushbackInputStream pb = new PushbackInputStream(raw, 16);
            upstream = pb;

            byte[] peek = new byte[10];
            int peekLen = 0;
            while (peekLen < peek.length) {
                int r = pb.read(peek, peekLen, peek.length - peekLen);
                if (r <= 0) break;
                peekLen += r;
            }
            if (peekLen > 0) {
                pb.unread(peek, 0, peekLen);
            }

            int off = 0;
            if (peekLen >= 3 && (peek[0] & 0xFF) == 0xEF && (peek[1] & 0xFF) == 0xBB && (peek[2] & 0xFF) == 0xBF) {
                off = 3;
            }
            boolean isM3u8 = (peekLen - off >= 7)
                && peek[off] == '#'
                && peek[off + 1] == 'E'
                && peek[off + 2] == 'X'
                && peek[off + 3] == 'T'
                && peek[off + 4] == 'M'
                && peek[off + 5] == '3'
                && peek[off + 6] == 'U';

            if (isM3u8) {
                String text = readUtf8(pb);
                String rewritten = rewriteM3u8(text, current, getProxyBase());
                byte[] body = rewritten.getBytes(StandardCharsets.UTF_8);
                writeHeaders(out, "HTTP/1.1 200 OK", "application/vnd.apple.mpegurl; charset=utf-8", body.length, null);
                out.write(body);
                out.flush();
            } else {
                String ct = conn.getContentType();
                if (ct == null || ct.isEmpty()) ct = "application/octet-stream";
                long cl = "gzip".equalsIgnoreCase(conn.getContentEncoding()) ? -1L : conn.getContentLengthLong();
                String contentRange = conn.getHeaderField("Content-Range");
                String statusLine = status == 206 ? "HTTP/1.1 206 Partial Content" : "HTTP/1.1 200 OK";
                writeHeaders(out, statusLine, ct, cl, contentRange);
                byte[] buf = new byte[32768];
                int n;
                while ((n = pb.read(buf)) != -1) {
                    out.write(buf, 0, n);
                }
                out.flush();
            }
        } catch (IOException ignored) {
        } finally {
            if (upstream != null) {
                try { upstream.close(); } catch (IOException ignored) {}
            }
            if (conn != null) {
                try { conn.disconnect(); } catch (Exception ignored) {}
            }
        }
    }

    private static void writeHeaders(OutputStream out, String statusLine, String contentType, long contentLength, String contentRange) throws IOException {
        StringBuilder sb = new StringBuilder(256);
        sb.append(statusLine).append("\r\n");
        sb.append("Content-Type: ").append(contentType).append("\r\n");
        if (contentLength >= 0) {
            sb.append("Content-Length: ").append(contentLength).append("\r\n");
        }
        if (contentRange != null && !contentRange.isEmpty()) {
            sb.append("Content-Range: ").append(contentRange).append("\r\n");
        }
        sb.append("Accept-Ranges: bytes\r\n");
        sb.append("Access-Control-Allow-Origin: *\r\n");
        sb.append("Access-Control-Allow-Methods: GET, HEAD, OPTIONS\r\n");
        sb.append("Access-Control-Allow-Headers: *\r\n");
        sb.append("Cache-Control: no-store\r\n");
        sb.append("Connection: close\r\n\r\n");
        out.write(sb.toString().getBytes(StandardCharsets.ISO_8859_1));
        out.flush();
    }

    private static String readUtf8(InputStream in) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream(4096);
        byte[] buf = new byte[4096];
        int n;
        while ((n = in.read(buf)) != -1) {
            bos.write(buf, 0, n);
            if (bos.size() > 8 * 1024 * 1024) break;
        }
        return new String(bos.toByteArray(), StandardCharsets.UTF_8);
    }

    private static String wrapProxy(URL base, String ref, String proxyBase) {
        try {
            String abs = new URL(base, ref.trim()).toString();
            return proxyBase + URLEncoder.encode(abs, "UTF-8");
        } catch (Exception e) {
            return ref;
        }
    }

    private static String rewriteM3u8(String m3u8, URL baseUrl, String proxyBase) {
        String[] lines = m3u8.split("\r?\n");
        StringBuilder out = new StringBuilder(m3u8.length() + 1024);
        for (String raw : lines) {
            String t = raw.trim();
            if (t.isEmpty()) continue;
            if (t.startsWith("#")) {
                if (t.contains("URI=\"")) {
                    Matcher m = URI_ATTR.matcher(t);
                    StringBuffer sb = new StringBuffer();
                    while (m.find()) {
                        String rep = "URI=\"" + wrapProxy(baseUrl, m.group(1), proxyBase) + "\"";
                        m.appendReplacement(sb, Matcher.quoteReplacement(rep));
                    }
                    m.appendTail(sb);
                    out.append(sb);
                } else {
                    out.append(t);
                }
            } else {
                out.append(wrapProxy(baseUrl, t, proxyBase));
            }
            out.append('\n');
        }
        return out.toString();
    }

    @CapacitorPlugin(name = "OGNative")
    public static class OGNativePlugin extends Plugin {

        @PluginMethod
        public void setFullscreen(PluginCall call) {
            boolean full = Boolean.TRUE.equals(call.getBoolean("full", false));
            playerFullscreen = full;
            Activity act = getActivity();
            if (act != null) {
                act.runOnUiThread(() -> applyImmersive(act, full));
            }
            call.resolve();
        }

        @PluginMethod
        public void getProxy(PluginCall call) {
            JSObject ret = new JSObject();
            ret.put("base", getProxyBase());
            call.resolve(ret);
        }
    }
}
