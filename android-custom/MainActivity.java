package tr.onur.ogplayer;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.StatFs;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.SeekBar;
import android.widget.TextView;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.TrackGroup;
import androidx.media3.common.TrackSelectionOverride;
import androidx.media3.common.Tracks;
import androidx.media3.common.VideoSize;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.analytics.AnalyticsListener;
import androidx.media3.exoplayer.mediacodec.MediaCodecInfo;
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.exoplayer.upstream.DefaultAllocator;
import androidx.media3.extractor.DefaultExtractorsFactory;
import androidx.media3.extractor.ts.DefaultTsPayloadReaderFactory;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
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
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.GZIPInputStream;

@UnstableApi
public class MainActivity extends BridgeActivity {

    static volatile boolean playerFullscreen = false;
    static volatile MainActivity instance;
    static volatile OGNativePlugin pluginInstance;

    private static ServerSocket proxyServer;
    private static int proxyPort = 0;
    private static final String PROXY_TOKEN = UUID.randomUUID().toString();
    private static final ExecutorService PROXY_POOL = Executors.newCachedThreadPool();
    private static final ExecutorService DL_QUEUE = Executors.newSingleThreadExecutor();
    private static final ConcurrentHashMap<String, AtomicBoolean> DL_CANCELS = new ConcurrentHashMap<>();
    private static final Pattern URI_ATTR = Pattern.compile("URI=\"([^\"]+)\"");

    // Native ExoPlayer (Media3) state
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private FrameLayout exoRoot;
    private PlayerView playerView;
    private ProgressBar exoSpinner;
    private LinearLayout exoErrBox;
    private TextView exoErrText;
    private FrameLayout exoHud;
    private TextView hudTitle;
    private TextView hudSub;
    private TextView hudTechBadge;
    private LinearLayout hudSeekRow;
    private SeekBar hudSeek;
    private TextView hudTime;
    private TextView hudDur;
    private android.widget.ImageView btnPlayPause;
    private android.widget.ImageView btnPrev;
    private android.widget.ImageView btnNext;
    private android.widget.ImageView btnBack10;
    private android.widget.ImageView btnFwd10;
    private android.widget.ImageView btnFav;
    private android.widget.ImageView btnLock;
    private android.widget.ImageView btnUnlock;
    private FrameLayout lockLayer;
    private LinearLayout hudMid;
    private TextView btnList;
    private TextView btnDl;
    private TextView btnRec;
    private TextView btnNextEp;
    private TextView hudLive;
    private android.widget.ImageView hudLogo;
    private android.widget.ImageView zapLogo;
    static volatile String nextLogo = "", nextTitle = "";
    static volatile boolean nextHasNext = false;
    private String logoUrl = "";
    private final java.util.concurrent.ExecutorService logoPool = java.util.concurrent.Executors.newSingleThreadExecutor();
    private TextView btnAspect;
    private View errFirstBtn;
    private TextView errAltBtn;
    private boolean exoLocked = false;
    private int liveFromMin = -1, liveToMin = -1;
    private String hudDlId = "";
    static volatile String nextDlId = "", nextDlState = "";
    private Typeface fontMedium, fontBold;
    private float ks = 0f;
    private LinearLayout exoZapBar;
    private TextView zapBadgeLogo;
    private TextView zapBadgeNo;
    private TextView zapTitle;
    private TextView zapCur;
    private View zapProgFill;
    private LinearLayout zapProgWrap;
    private TextView zapNext;
    private TextView zapNoRight;
    private TextView zapStateRight;
    private TextView zapResRight;
    private TextView zapAspectRight;
    private ExoPlayer exoPlayer;

    private boolean exoActive = false;
    private boolean exoMini = false;
    private boolean exoLive = true;
    private boolean exoIsFav = false;
    private boolean exoHudVisible = false;
    private boolean exoSeeking = false;
    private boolean exoKeySeeking = false;
    private long exoPendingSeekMs = -1L;
    private long exoSeekHoldUntil = 0L;
    private final Runnable commitKeySeekTask = () -> {
        if (exoPlayer != null && exoPendingSeekMs >= 0L) {
            exoSeekHoldUntil = android.os.SystemClock.elapsedRealtime() + 800L;
            exoPlayer.seekTo(exoPendingSeekMs);
        }
        exoKeySeeking = false;
        exoPendingSeekMs = -1L;
    };
    private boolean exoStartedThisItem = false;
    private boolean exoTriedAlt = false;
    private boolean exoAllowSwVideo = false;
    private boolean exoEmitted4kOverload = false;
    private String exoAspect = "fill";
    private String exoBufMode = "high";
    private String exoCurrentUrl = "";
    private String exoAltUrl = "";
    private String exoFmtLabel = "TS";
    private String exoResLabel = "";
    private String exoDimLabel = "";
    private String exoDecLabel = "";
    private int exoRetries = 0;
    private long bufferingSinceMs = 0L;

    private final Runnable hideHudTask = this::hideExoHud;
    private final Runnable hideZapTask = this::hideZapBar;
    private final Runnable stallWatchdogTask = new Runnable() {
        @Override
        public void run() {
            if (!exoActive || exoPlayer == null || !exoLive) return;
            if (exoPlayer.getPlaybackState() == Player.STATE_BUFFERING && bufferingSinceMs > 0L) {
                long waited = System.currentTimeMillis() - bufferingSinceMs;
                if (waited >= 15000L) {
                    bufferingSinceMs = System.currentTimeMillis();
                    if (!exoStartedThisItem && !exoTriedAlt && !exoAltUrl.isEmpty()) {
                        switchToAltFormat(false);
                    } else {
                        reconnectLiveStream();
                    }
                    return;
                }
            }
            mainHandler.postDelayed(this, 2500L);
        }
    };
    private final Runnable retryTask = () -> {
        if (exoPlayer != null && exoActive && !exoCurrentUrl.isEmpty()) {
            reconnectLiveStream();
        }
    };
    private final Runnable tickTask = new Runnable() {
        @Override
        public void run() {
            if (!exoActive || exoPlayer == null) return;
            updateProgressUi();
            mainHandler.postDelayed(this, 1000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        instance = this;
        ensureStreamProxy();
        registerPlugin(OGNativePlugin.class);
        super.onCreate(savedInstanceState);
        applyImmersive(this, false);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersive(this, playerFullscreen);
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        if (playerFullscreen) {
            applyImmersive(this, true);
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        if (exoPlayer != null && exoActive) {
            emitProgress();
            exoPlayer.pause();
        }
    }

    @Override
    public void onDestroy() {
        releaseExo();
        super.onDestroy();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (exoActive && !exoMini && event.getAction() == KeyEvent.ACTION_DOWN) {
            int code = event.getKeyCode();
            if (exoLocked) {
                if (code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN || code == KeyEvent.KEYCODE_VOLUME_MUTE) return super.dispatchKeyEvent(event);
                if (code == KeyEvent.KEYCODE_BACK) { setLocked(false); showExoHud(); } else showUnlock();
                return true;
            }
            if (exoErrBox != null && exoErrBox.getVisibility() == View.VISIBLE
                && (code == KeyEvent.KEYCODE_DPAD_LEFT || code == KeyEvent.KEYCODE_DPAD_RIGHT || code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER)) {
                View ef = getCurrentFocus();
                if (ef == null || ef.getParent() != errFirstBtn.getParent()) { errFirstBtn.requestFocus(); return true; }
                return super.dispatchKeyEvent(event);
            }
            if (code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_ESCAPE) {
                if (exoHudVisible) {
                    hideExoHud();
                    return true;
                }
                setWebViewHidden(false);
                emitExoEvent("close", makePosObj());
                return true;
            }
            if (code == KeyEvent.KEYCODE_CHANNEL_UP || code == KeyEvent.KEYCODE_PAGE_UP) {
                if (exoLive) {
                    JSObject d = new JSObject(); d.put("d", -1);
                    emitExoEvent("step", d);
                    return true;
                }
            }
            if (code == KeyEvent.KEYCODE_CHANNEL_DOWN || code == KeyEvent.KEYCODE_PAGE_DOWN) {
                if (exoLive) {
                    JSObject d = new JSObject(); d.put("d", 1);
                    emitExoEvent("step", d);
                    return true;
                }
            }
            if (code == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || code == KeyEvent.KEYCODE_SPACE) {
                togglePlayPause();
                showExoHud();
                return true;
            }
            if (code == KeyEvent.KEYCODE_MENU || code == KeyEvent.KEYCODE_PROG_GREEN) {
                openTracksDialog();
                return true;
            }
            if (code == KeyEvent.KEYCODE_PROG_RED) {
                exoIsFav = !exoIsFav;
                updateFavLabel();
                emitExoEvent("fav", new JSObject());
                return true;
            }
            if (exoHudVisible) {
                resetHudTimer();
                if (code == KeyEvent.KEYCODE_DPAD_UP || code == KeyEvent.KEYCODE_DPAD_DOWN
                    || code == KeyEvent.KEYCODE_DPAD_LEFT || code == KeyEvent.KEYCODE_DPAD_RIGHT
                    || code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER) {
                    View f = getCurrentFocus();
                    if (f == null || f == exoRoot || f == playerView) {
                        if (btnPlayPause != null) btnPlayPause.requestFocus();
                        if (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER) return true;
                    }
                    if (f == hudSeek && (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER)) {
                        if (exoKeySeeking && exoPendingSeekMs >= 0L) {
                            mainHandler.removeCallbacks(commitKeySeekTask);
                            commitKeySeekTask.run();
                        } else {
                            togglePlayPause();
                        }
                        return true;
                    }
                    return super.dispatchKeyEvent(event);
                }
            } else {
                if (code == KeyEvent.KEYCODE_DPAD_UP && exoLive) {
                    JSObject d = new JSObject(); d.put("d", -1);
                    emitExoEvent("step", d);
                    return true;
                }
                if (code == KeyEvent.KEYCODE_DPAD_DOWN && exoLive) {
                    JSObject d = new JSObject(); d.put("d", 1);
                    emitExoEvent("step", d);
                    return true;
                }
                if (code == KeyEvent.KEYCODE_DPAD_LEFT || code == KeyEvent.KEYCODE_MEDIA_REWIND) {
                    if (!exoLive && exoPlayer != null) {
                        long delta = code == KeyEvent.KEYCODE_MEDIA_REWIND ? -30000L : -10000L;
                        exoPlayer.seekTo(Math.max(0, exoPlayer.getCurrentPosition() + delta));
                        showExoHud();
                    } else if (exoLive) {
                        openTracksDialog();
                    }
                    return true;
                }
                if (code == KeyEvent.KEYCODE_DPAD_RIGHT || code == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD) {
                    if (!exoLive && exoPlayer != null) {
                        long delta = code == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD ? 30000L : 10000L;
                        long dur = exoPlayer.getDuration();
                        long next = exoPlayer.getCurrentPosition() + delta;
                        exoPlayer.seekTo(dur > 0 ? Math.min(dur, next) : next);
                        showExoHud();
                    } else if (exoLive) {
                        cycleAspect();
                        showZapBar();
                    }
                    return true;
                }
                if (code == KeyEvent.KEYCODE_DPAD_CENTER || code == KeyEvent.KEYCODE_ENTER) {
                    showExoHud();
                    return true;
                }
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    /* oynatıcı ölçüsü: telefonda 1, TV ekranında biraz daha büyük */
    private int u(float v) {
        if (ks == 0f) {
            android.util.DisplayMetrics m = getResources().getDisplayMetrics();
            float w = Math.max(m.widthPixels, m.heightPixels) / m.density, h = Math.min(m.widthPixels, m.heightPixels) / m.density;
            ks = Math.max(0.9f, Math.min(1.5f, Math.min(w / 800f, h / 360f)));
        }
        return Math.round(v * ks * getResources().getDisplayMetrics().density);
    }

    private Typeface font(boolean bold) {
        if (fontMedium == null) {
            try {
                fontMedium = Typeface.createFromAsset(getAssets(), "fonts/Outfit-Medium.ttf");
                fontBold = Typeface.createFromAsset(getAssets(), "fonts/Outfit-Bold.ttf");
            } catch (Exception e) { fontMedium = Typeface.DEFAULT; fontBold = Typeface.DEFAULT_BOLD; }
        }
        return bold ? fontBold : fontMedium;
    }

    private void txt(TextView tv, float size, boolean bold) {
        tv.setTypeface(font(bold));
        tv.setTextSize(TypedValue.COMPLEX_UNIT_PX, u(size));
        tv.setIncludeFontPadding(false);
    }

    /* ince çizgili simge: 24 birimlik alanda çizgi ve dolgu yolları */
    private class Ic extends android.graphics.drawable.Drawable {
        private final android.graphics.Path line, fill;
        private final String label;
        private final int size;
        private final int color;
        private android.graphics.Path dot;
        private float stroke = 1.6f;
        private boolean halo = false;
        private final android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        Ic(String line, String fill, String label, int size, int color) {
            this.line = path(line); this.fill = path(fill); this.label = label; this.size = size; this.color = color;
            p.setColor(color);
            p.setStrokeCap(android.graphics.Paint.Cap.ROUND); p.setStrokeJoin(android.graphics.Paint.Join.ROUND);
        }
        Ic halo(float w) { halo = true; stroke = w; return this; }
        Ic dot(String d) { dot = path(d); return this; }
        private android.graphics.Path path(String d) {
            if (d == null) return null;
            try { return androidx.core.graphics.PathParser.createPathFromPathData(d); } catch (Exception e) { return null; }
        }
        @Override public void draw(android.graphics.Canvas c) {
            c.save();
            c.translate(getBounds().left, getBounds().top);
            c.scale(getBounds().width() / 24f, getBounds().height() / 24f);
            /* parlak görüntüde de okunsun diye altta ince koyu kenar */
            if (halo) {
                p.setColor(0x55000000);
                p.setStyle(android.graphics.Paint.Style.STROKE);
                p.setStrokeWidth(stroke + 1.1f);
                if (line != null) c.drawPath(line, p);
                if (fill != null) c.drawPath(fill, p);
            }
            p.setColor(color);
            p.setStrokeWidth(stroke);
            if (line != null) { p.setStyle(android.graphics.Paint.Style.STROKE); c.drawPath(line, p); }
            p.setStyle(halo ? android.graphics.Paint.Style.FILL_AND_STROKE : android.graphics.Paint.Style.FILL);
            if (fill != null) c.drawPath(fill, p);
            p.setStyle(android.graphics.Paint.Style.FILL);
            if (dot != null) { p.setColor(0xFFFF3B4E); c.drawPath(dot, p); p.setColor(color); }
            if (label != null) { p.setTypeface(font(true)); p.setTextSize(6.8f); p.setTextAlign(android.graphics.Paint.Align.CENTER); c.drawText(label, 12f, 15.1f, p); }
            c.restore();
        }
        @Override public int getIntrinsicWidth() { return size; }
        @Override public int getIntrinsicHeight() { return size; }
        @Override public void setAlpha(int a) { p.setAlpha(a); }
        @Override public void setColorFilter(android.graphics.ColorFilter f) { p.setColorFilter(f); }
        @Override public int getOpacity() { return android.graphics.PixelFormat.TRANSLUCENT; }
    }

    private static final String P_STAR = "M12,3.5l2.6,5.4 5.9,0.8 -4.3,4.1 1,5.9L12,16.9l-5.2,2.8 1,-5.9L3.5,9.7l5.9,-0.8z";
    private static final String P_BACK = "M15,5l-7,7 7,7";
    private static final String P_LOCK = "M7,11H17A2,2 0 0 1 19,13V18.5A2,2 0 0 1 17,20.5H7A2,2 0 0 1 5,18.5V13A2,2 0 0 1 7,11zM8,11V7.5a4,4 0 0 1 8,0V11";
    private static final String P_UNLOCK = "M7,11H17A2,2 0 0 1 19,13V18.5A2,2 0 0 1 17,20.5H7A2,2 0 0 1 5,18.5V13A2,2 0 0 1 7,11zM8,11V7.5a4,4 0 0 1 7.8,-1.2";
    private static final String P_RATIO = "M4,9V6.5A1.5,1.5 0 0 1 5.5,5H9M15,5h3.5A1.5,1.5 0 0 1 20,6.5V9M20,15v2.5a1.5,1.5 0 0 1 -1.5,1.5H15M9,19H5.5A1.5,1.5 0 0 1 4,17.5V15";
    private static final String P_TRACK = "M6,5H18A3,3 0 0 1 21,8V16A3,3 0 0 1 18,19H6A3,3 0 0 1 3,16V8A3,3 0 0 1 6,5zM7,11h4M14,11h3M7,15h7M17,15h0.01";
    private static final String P_LIST = "M9,6h11M9,12h11M9,18h11M4.5,6h0.01M4.5,12h0.01M4.5,18h0.01";
    private static final String P_DL = "M12,4v11M7.5,11L12,15.5 16.5,11M5,20h14";
    private static final String P_PLAY = "M8.5,6.2v11.6L17.6,12z";
    private static final String P_PAUSE = "M8.5,6v12M15.5,6v12";
    private static final String P_REC = "M3.5,12a8.5,8.5 0 1 0 17,0a8.5,8.5 0 1 0 -17,0z", P_RECDOT = "M7.7,12a4.3,4.3 0 1 0 8.6,0a4.3,4.3 0 1 0 -8.6,0z", P_STOPDOT = "M8.5,8.5h7v7h-7z";
    private static final String P_NEXTEP = "M4,6h11M4,11h11M4,16h6";

    private android.widget.ImageView roundBtn(Ic icon, int size, int bg, String desc, View.OnClickListener onClick) {
        android.widget.ImageView b = new android.widget.ImageView(this);
        b.setImageDrawable(icon);
        b.setScaleType(android.widget.ImageView.ScaleType.CENTER);
        b.setContentDescription(desc);
        GradientDrawable gd = new GradientDrawable();
        gd.setShape(GradientDrawable.OVAL);
        gd.setColor(bg);
        b.setBackground(gd);
        b.setClickable(true);
        b.setFocusable(true);
        if (Build.VERSION.SDK_INT >= 26) b.setDefaultFocusHighlightEnabled(false);
        final boolean white = bg == Color.WHITE;
        b.setOnFocusChangeListener((v, f) -> {
            gd.setStroke(f ? u(white ? 4 : 2.5f) : 0, white ? Color.parseColor("#2F7BFF") : Color.WHITE);
            if (!white) gd.setColor(f ? Color.parseColor("#2F7BFF") : bg);
        });
        b.setOnClickListener(v -> { if (exoHudVisible) resetHudTimer(); onClick.onClick(v); });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(size, size);
        b.setLayoutParams(lp);
        return b;
    }

    /* görüntünün üstünde duran kutusuz tuş; kumandayla gelince arkası aydınlanır */
    private android.widget.ImageView bareBtn(Ic icon, int size, String desc, View.OnClickListener onClick) {
        android.widget.ImageView b = roundBtn(icon, size, Color.TRANSPARENT, desc, onClick);
        final GradientDrawable gd = (GradientDrawable) b.getBackground();
        b.setOnFocusChangeListener((v, f) -> {
            boolean on = f && !v.isInTouchMode();
            gd.setColor(on ? 0x59FFFFFF : Color.TRANSPARENT);
            gd.setStroke(on ? u(2) : 0, Color.WHITE);
        });
        return b;
    }

    private TextView bareOpt(String text, Ic icon, View.OnClickListener onClick) {
        TextView tv = makePillBtn(text, null, Color.TRANSPARENT, onClick);
        tv.setCompoundDrawablesWithIntrinsicBounds(icon, null, null, null);
        tv.setCompoundDrawablePadding(u(8));
        tv.setPadding(u(12), 0, u(14), 0);
        tv.setShadowLayer(u(3), 0, 0, 0xAA000000);
        final GradientDrawable gd = (GradientDrawable) tv.getBackground();
        tv.setOnFocusChangeListener((v, f) -> {
            boolean on = f && !v.isInTouchMode();
            gd.setColor(on ? 0x59FFFFFF : Color.TRANSPARENT);
            gd.setStroke(on ? u(2) : 0, Color.WHITE);
        });
        LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) tv.getLayoutParams();
        lp.setMargins(0, 0, u(6), 0);
        return tv;
    }

    private TextView makePillBtn(String text, String icon, int bgColor, View.OnClickListener onClick) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.WHITE);
        txt(tv, 13, false);
        tv.setMaxLines(1);
        tv.setGravity(Gravity.CENTER);
        tv.setPadding(u(16), 0, u(16), 0);
        if (icon != null) {
            tv.setCompoundDrawablesWithIntrinsicBounds(new Ic(icon, null, null, u(18), Color.WHITE), null, null, null);
            tv.setCompoundDrawablePadding(u(8));
        }
        GradientDrawable gd = new GradientDrawable();
        gd.setColor(bgColor);
        gd.setCornerRadius(u(18));
        tv.setBackground(gd);
        tv.setClickable(true);
        tv.setFocusable(true);
        if (Build.VERSION.SDK_INT >= 26) tv.setDefaultFocusHighlightEnabled(false);
        tv.setOnFocusChangeListener((v, f) -> {
            gd.setStroke(f ? u(2.5f) : 0, Color.WHITE);
            gd.setColor(f && bgColor != Color.parseColor("#E5213F") ? Color.parseColor("#2F7BFF") : bgColor);
        });
        tv.setOnClickListener(v -> {
            if (exoHudVisible) resetHudTimer();
            onClick.onClick(v);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, u(36));
        lp.setMargins(u(5), 0, u(5), 0);
        tv.setLayoutParams(lp);
        return tv;
    }

    private void ensureExoUi() {
        if (exoRoot != null) return;
        FrameLayout content = findViewById(android.R.id.content);
        if (content == null) return;

        exoRoot = new FrameLayout(this);
        exoRoot.setBackgroundColor(Color.BLACK);
        exoRoot.setVisibility(View.GONE);

        playerView = new PlayerView(this);
        playerView.setUseController(false);
        playerView.setKeepScreenOn(true);
        playerView.setShutterBackgroundColor(Color.BLACK);
        playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FILL);
        playerView.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT
        ));
        exoRoot.addView(playerView);

        // Buffering spinner
        exoSpinner = new ProgressBar(this);
        exoSpinner.setIndeterminate(true);
        exoSpinner.setIndeterminateTintList(ColorStateList.valueOf(Color.WHITE));
        FrameLayout.LayoutParams spLp = new FrameLayout.LayoutParams(u(108), u(108), Gravity.CENTER);
        exoSpinner.setLayoutParams(spLp);
        exoSpinner.setVisibility(View.GONE);
        exoRoot.addView(exoSpinner);

        // Error box
        exoErrBox = new LinearLayout(this);
        exoErrBox.setOrientation(LinearLayout.VERTICAL);
        exoErrBox.setGravity(Gravity.CENTER_HORIZONTAL);
        exoErrBox.setPadding(dp(22), dp(18), dp(22), dp(18));
        GradientDrawable errBg = new GradientDrawable();
        errBg.setColor(Color.parseColor("#F20B2A66"));
        errBg.setCornerRadius(dp(16));
        errBg.setStroke(dp(1), Color.parseColor("#33FFFFFF"));
        exoErrBox.setBackground(errBg);
        exoErrText = new TextView(this);
        exoErrText.setTextColor(Color.WHITE);
        txt(exoErrText, 15, false);
        exoErrText.setGravity(Gravity.CENTER);
        exoErrText.setPadding(0, 0, 0, dp(12));
        exoErrBox.addView(exoErrText);
        LinearLayout errBtns = new LinearLayout(this);
        errBtns.setOrientation(LinearLayout.HORIZONTAL);
        errBtns.setGravity(Gravity.CENTER);
        TextView retry = makePillBtn("Tekrar dene", null, Color.parseColor("#E5213F"), v -> {
            exoErrBox.setVisibility(View.GONE);
            exoRetries = 0;
            reconnectLiveStream();
        });
        errFirstBtn = retry;
        errBtns.addView(retry);
        errAltBtn = makePillBtn("Diğer biçimi dene", null, Color.parseColor("#33FFFFFF"), v -> switchToAltFormat(true));
        errBtns.addView(errAltBtn);
        errBtns.addView(makePillBtn("Kapat", null, Color.parseColor("#33FFFFFF"), v -> {
            setWebViewHidden(false);
            emitExoEvent("close", makePosObj());
        }));
        exoErrBox.addView(errBtns);
        FrameLayout.LayoutParams errLp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER
        );
        exoErrBox.setLayoutParams(errLp);
        exoErrBox.setVisibility(View.GONE);

        // Fullscreen HUD
        exoHud = new FrameLayout(this);
        exoHud.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT
        ));
        exoHud.setVisibility(View.GONE);

        final int dark = Color.parseColor("#CC1F3358");
        // Üst: geri, ad, favori, ekran kilidi
        LinearLayout topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setPadding(u(20), u(10), u(20), u(34));
        topBar.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { Color.parseColor("#B8000000"), Color.TRANSPARENT }));
        topBar.addView(bareBtn(new Ic(P_BACK, null, null, u(22), Color.WHITE).halo(1.7f), u(44), "Geri", v -> {
            setWebViewHidden(false);
            emitExoEvent("close", makePosObj());
        }));
        hudLogo = new android.widget.ImageView(this);
        hudLogo.setAdjustViewBounds(true);
        hudLogo.setMaxWidth(u(70));
        hudLogo.setMaxHeight(u(30));
        hudLogo.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);
        LinearLayout.LayoutParams hlLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, u(30));
        hlLp.leftMargin = u(6);
        hudLogo.setVisibility(View.GONE);
        topBar.addView(hudLogo, hlLp);
        LinearLayout titleCol = new LinearLayout(this);
        titleCol.setOrientation(LinearLayout.VERTICAL);
        titleCol.setPadding(u(12), 0, u(12), 0);
        titleCol.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        hudTitle = new TextView(this);
        hudTitle.setTextColor(Color.WHITE);
        txt(hudTitle, 18, true);
        hudTitle.setSingleLine(true);
        hudTitle.setEllipsize(TextUtils.TruncateAt.END);
        hudSub = new TextView(this);
        hudSub.setTextColor(Color.parseColor("#E6FFFFFF"));
        txt(hudSub, 13, false);
        hudSub.setPadding(0, u(3), 0, 0);
        hudSub.setSingleLine(true);
        hudSub.setEllipsize(TextUtils.TruncateAt.END);
        LinearLayout titleRow = new LinearLayout(this);
        titleRow.setOrientation(LinearLayout.HORIZONTAL);
        titleRow.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams htLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        titleRow.addView(hudTitle, htLp);
        hudLive = new TextView(this);
        hudLive.setText("CANLI");
        hudLive.setTextColor(Color.WHITE);
        txt(hudLive, 9.5f, true);
        hudLive.setPadding(u(6), u(3), u(6), u(3));
        GradientDrawable liveBg = new GradientDrawable();
        liveBg.setColor(Color.parseColor("#E5213F"));
        liveBg.setCornerRadius(u(5));
        hudLive.setBackground(liveBg);
        LinearLayout.LayoutParams hvLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hvLp.leftMargin = u(9);
        titleRow.addView(hudLive, hvLp);
        hudTitle.setMaxWidth(u(430));
        hudTitle.setShadowLayer(u(3), 0, 0, 0xAA000000);
        hudSub.setShadowLayer(u(3), 0, 0, 0xAA000000);
        titleCol.addView(titleRow);
        titleCol.addView(hudSub);
        topBar.addView(titleCol);
        hudTechBadge = new TextView(this);
        hudTechBadge.setTextColor(Color.parseColor("#CCFFFFFF"));
        txt(hudTechBadge, 12, false);
        hudTechBadge.setPadding(0, 0, u(14), 0);
        topBar.addView(hudTechBadge);
        btnFav = bareBtn(new Ic(P_STAR, null, null, u(22), Color.WHITE).halo(1.7f), u(44), "Favori", v -> {
            exoIsFav = !exoIsFav;
            updateFavLabel();
            emitExoEvent("fav", new JSObject());
        });
        topBar.addView(btnFav);
        btnLock = bareBtn(new Ic(P_UNLOCK, null, null, u(22), Color.WHITE).halo(1.7f), u(44), "Ekranı kilitle", v -> setLocked(true));
        ((LinearLayout.LayoutParams) btnLock.getLayoutParams()).leftMargin = u(4);
        btnLock.setVisibility(isTouchPhone() ? View.VISIBLE : View.GONE);
        topBar.addView(btnLock);
        exoHud.addView(topBar, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP));

        // Orta: canlıda önceki ve sonraki kanal, filmde 10 saniye geri ve ileri
        hudMid = new LinearLayout(this);
        hudMid.setOrientation(LinearLayout.HORIZONTAL);
        hudMid.setGravity(Gravity.CENTER);
        btnPrev = bareBtn(new Ic("M6,6.5v11", "M17.5,6.5v11L9,12z", null, u(42), Color.WHITE).halo(1.4f), u(66), "Önceki kanal", v -> {
            JSObject d = new JSObject(); d.put("d", -1); emitExoEvent("step", d);
        });
        btnBack10 = bareBtn(new Ic("M4.5,12.5a7.5,7.5 0 1 0 2.8,-5.8M7.8,3.2L7,7l3.9,0.6", null, "10", u(42), Color.WHITE).halo(1.4f), u(66), "10 saniye geri", v -> {
            if (exoPlayer != null) exoPlayer.seekTo(Math.max(0, exoPlayer.getCurrentPosition() - 10000L));
        });
        btnPlayPause = bareBtn(playIcon(true), u(100), "Duraklat", v -> togglePlayPause());
        btnFwd10 = bareBtn(new Ic("M19.5,12.5a7.5,7.5 0 1 1 -2.8,-5.8M16.2,3.2L17,7l-3.9,0.6", null, "10", u(42), Color.WHITE).halo(1.4f), u(66), "10 saniye ileri", v -> {
            if (exoPlayer != null) exoPlayer.seekTo(exoPlayer.getCurrentPosition() + 10000L);
        });
        btnNext = bareBtn(new Ic("M18,6.5v11", "M6.5,6.5v11L15,12z", null, u(42), Color.WHITE).halo(1.4f), u(66), "Sonraki kanal", v -> {
            JSObject d = new JSObject(); d.put("d", 1); emitExoEvent("step", d);
        });
        LinearLayout.LayoutParams ppLp = (LinearLayout.LayoutParams) btnPlayPause.getLayoutParams();
        ppLp.leftMargin = u(56);
        ppLp.rightMargin = u(56);
        hudMid.addView(btnPrev);
        hudMid.addView(btnBack10);
        hudMid.addView(btnPlayPause);
        hudMid.addView(btnFwd10);
        hudMid.addView(btnNext);
        exoHud.addView(hudMid, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));

        // Alt: süre çubuğu ve seçenekler
        LinearLayout botWrap = new LinearLayout(this);
        botWrap.setOrientation(LinearLayout.VERTICAL);
        botWrap.setPadding(u(20), u(30), u(20), u(9));
        botWrap.setBackground(new GradientDrawable(GradientDrawable.Orientation.BOTTOM_TOP, new int[] { Color.parseColor("#D0000000"), Color.TRANSPARENT }));
        hudSeekRow = new LinearLayout(this);
        hudSeekRow.setOrientation(LinearLayout.HORIZONTAL);
        hudSeekRow.setGravity(Gravity.CENTER_VERTICAL);
        hudSeekRow.setPadding(u(12), 0, u(12), u(4));
        hudTime = new TextView(this);
        hudTime.setTextColor(Color.WHITE);
        txt(hudTime, 13, false);
        hudTime.setText("0:00");
        hudSeek = new SeekBar(this);
        hudSeek.setMax(1000);
        hudSeek.setKeyProgressIncrement(20);
        hudSeek.setProgressTintList(ColorStateList.valueOf(Color.parseColor("#FF3B4E")));
        hudSeek.setProgressBackgroundTintList(ColorStateList.valueOf(Color.parseColor("#99FFFFFF")));
        hudSeek.setThumbTintList(ColorStateList.valueOf(Color.WHITE));
        hudSeek.setSplitTrack(false);
        if (Build.VERSION.SDK_INT >= 23) {
            GradientDrawable trk = new GradientDrawable(), fil = new GradientDrawable();
            trk.setColor(Color.parseColor("#59FFFFFF")); trk.setCornerRadius(u(3));
            fil.setColor(Color.parseColor("#FF3B4E")); fil.setCornerRadius(u(3));
            android.graphics.drawable.LayerDrawable ld = new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[] {
                trk, new android.graphics.drawable.ClipDrawable(fil, Gravity.START, android.graphics.drawable.ClipDrawable.HORIZONTAL) });
            ld.setId(0, android.R.id.background);
            ld.setId(1, android.R.id.progress);
            for (int i = 0; i < 2; i++) { ld.setLayerHeight(i, u(4)); ld.setLayerGravity(i, Gravity.CENTER_VERTICAL | Gravity.FILL_HORIZONTAL); }
            hudSeek.setProgressTintList(null);
            hudSeek.setProgressBackgroundTintList(null);
            hudSeek.setProgressDrawable(ld);
        }
        hudSeek.setOnTouchListener((v, e) -> exoLive);
        LinearLayout.LayoutParams skLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        skLp.setMargins(dp(10), 0, dp(10), 0);
        hudSeek.setLayoutParams(skLp);
        hudSeek.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) {
                if (fromUser && exoPlayer != null && exoPlayer.getDuration() > 0) {
                    long targetMs = exoPlayer.getDuration() * progress / 1000L;
                    hudTime.setText(fmtMs(targetMs));
                    resetHudTimer();
                    if (!exoSeeking) {
                        exoKeySeeking = true;
                        exoPendingSeekMs = targetMs;
                        mainHandler.removeCallbacks(commitKeySeekTask);
                        mainHandler.postDelayed(commitKeySeekTask, 320L);
                    }
                }
            }
            @Override public void onStartTrackingTouch(SeekBar seekBar) {
                exoSeeking = true;
                exoKeySeeking = false;
                mainHandler.removeCallbacks(commitKeySeekTask);
                resetHudTimer();
            }
            @Override public void onStopTrackingTouch(SeekBar seekBar) {
                if (exoPlayer != null && exoPlayer.getDuration() > 0) {
                    exoSeekHoldUntil = android.os.SystemClock.elapsedRealtime() + 800L;
                    exoPlayer.seekTo(exoPlayer.getDuration() * seekBar.getProgress() / 1000L);
                }
                exoSeeking = false;
                resetHudTimer();
            }
        });
        hudDur = new TextView(this);
        hudDur.setTextColor(Color.WHITE);
        txt(hudDur, 13, false);
        hudDur.setText("0:00");
        hudSeekRow.addView(hudTime);
        hudSeekRow.addView(hudSeek);
        hudSeekRow.addView(hudDur);
        botWrap.addView(hudSeekRow);

        LinearLayout optRow = new LinearLayout(this);
        optRow.setOrientation(LinearLayout.HORIZONTAL);
        optRow.setGravity(Gravity.CENTER_VERTICAL);
        btnRec = bareOpt("Kaydet", recIcon(false), v -> { if (rec == null) startRec(); else stopRec("user"); });
        optRow.addView(btnRec);
        btnList = bareOpt("Kanal listesi", new Ic(P_LIST, null, null, u(20), Color.WHITE).halo(1.7f), v -> {
            setWebViewHidden(false);
            emitExoEvent("list", makePosObj());
        });
        optRow.addView(btnList);
        btnDl = bareOpt("İndir", new Ic(P_DL, null, null, u(20), Color.WHITE).halo(1.7f), v -> {
            if (!"İndir".contentEquals(btnDl.getText())) return;
            btnDl.setText("Sırada");
            emitExoEvent("dlCurrent", new JSObject());
        });
        optRow.addView(btnDl);
        optRow.addView(bareOpt("Ses ve altyazı", new Ic(P_TRACK, null, null, u(20), Color.WHITE).halo(1.7f), v -> openTracksDialog()));
        btnAspect = bareOpt("Tam ekran", new Ic(P_RATIO, null, null, u(20), Color.WHITE).halo(1.7f), v -> cycleAspect());
        optRow.addView(btnAspect);
        View optGap = new View(this);
        optRow.addView(optGap, new LinearLayout.LayoutParams(0, 1, 1f));
        btnNextEp = bareOpt("Sonraki bölüm", new Ic(P_NEXTEP, "M14.5,14v6l5,-3z", null, u(20), Color.WHITE).halo(1.7f), v -> {
            JSObject d = new JSObject(); d.put("d", 1); emitExoEvent("step", d);
        });
        ((LinearLayout.LayoutParams) btnNextEp.getLayoutParams()).rightMargin = 0;
        optRow.addView(btnNextEp);
        botWrap.addView(optRow);
        exoHud.addView(botWrap, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));
        exoRoot.addView(exoHud);
        exoRoot.addView(exoErrBox);

        // Ekran kilidi: dokunuşlar boşa gider, yalnızca kilit açma tuşu görünür
        lockLayer = new FrameLayout(this);
        lockLayer.setClickable(true);
        lockLayer.setVisibility(View.GONE);
        btnUnlock = roundBtn(new Ic(P_LOCK, null, null, u(24), Color.WHITE), u(58), dark, "Kilidi aç", v -> setLocked(false));
        FrameLayout.LayoutParams ulLp = new FrameLayout.LayoutParams(u(58), u(58), Gravity.END | Gravity.CENTER_VERTICAL);
        ulLp.rightMargin = u(34);
        lockLayer.addView(btnUnlock, ulLp);
        lockLayer.setOnClickListener(v -> showUnlock());

        // Sleek bottom Zapping Info Banner (auto-hides after 4s, never blocks Up/Down zapping)
        exoZapBar = new LinearLayout(this);
        exoZapBar.setOrientation(LinearLayout.HORIZONTAL);
        exoZapBar.setGravity(Gravity.CENTER_VERTICAL);
        exoZapBar.setPadding(dp(16), dp(12), dp(18), dp(12));
        GradientDrawable zapBg = new GradientDrawable();
        zapBg.setColor(Color.parseColor("#F00A1F4A"));
        zapBg.setCornerRadius(dp(18));
        zapBg.setStroke(dp(1), Color.parseColor("#33FFFFFF"));
        exoZapBar.setBackground(zapBg);
        exoZapBar.setVisibility(View.GONE);

        zapBadgeLogo = new TextView(this);
        zapBadgeLogo.setText("TV");
        zapBadgeLogo.setTextColor(Color.parseColor("#0F172A"));
        zapBadgeLogo.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        zapBadgeLogo.setTypeface(Typeface.DEFAULT_BOLD);
        zapBadgeLogo.setGravity(Gravity.CENTER);
        GradientDrawable logoBg = new GradientDrawable();
        logoBg.setColor(Color.WHITE);
        logoBg.setCornerRadius(dp(10));
        zapBadgeLogo.setBackground(logoBg);
        LinearLayout.LayoutParams zlLp = new LinearLayout.LayoutParams(dp(50), dp(44));
        zlLp.setMargins(0, 0, dp(10), 0);
        zapBadgeLogo.setLayoutParams(zlLp);
        exoZapBar.addView(zapBadgeLogo);

        zapLogo = new android.widget.ImageView(this);
        zapLogo.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);
        zapLogo.setVisibility(View.GONE);
        LinearLayout.LayoutParams ziLp = new LinearLayout.LayoutParams(u(64), u(46));
        ziLp.setMargins(0, 0, u(12), 0);
        exoZapBar.addView(zapLogo, ziLp);

        zapBadgeNo = new TextView(this);
        zapBadgeNo.setText("1");
        zapBadgeNo.setTextColor(Color.WHITE);
        zapBadgeNo.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        zapBadgeNo.setTypeface(Typeface.DEFAULT_BOLD);
        zapBadgeNo.setGravity(Gravity.CENTER);
        zapBadgeNo.setMinWidth(dp(34));
        zapBadgeNo.setPadding(dp(8), dp(6), dp(8), dp(6));
        GradientDrawable noBg = new GradientDrawable();
        noBg.setColor(Color.parseColor("#1D5BE0"));
        noBg.setCornerRadius(dp(8));
        zapBadgeNo.setBackground(noBg);
        LinearLayout.LayoutParams znLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        znLp.setMargins(0, 0, dp(14), 0);
        zapBadgeNo.setLayoutParams(znLp);
        exoZapBar.addView(zapBadgeNo);

        LinearLayout zapMid = new LinearLayout(this);
        zapMid.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams zmLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        zmLp.setMargins(0, 0, dp(14), 0);
        zapMid.setLayoutParams(zmLp);

        zapTitle = new TextView(this);
        zapTitle.setTextColor(Color.WHITE);
        zapTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        zapTitle.setTypeface(Typeface.DEFAULT_BOLD);
        zapTitle.setSingleLine(true);
        zapTitle.setEllipsize(TextUtils.TruncateAt.END);
        zapMid.addView(zapTitle);

        zapCur = new TextView(this);
        zapCur.setTextColor(Color.parseColor("#E2E8F0"));
        zapCur.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        zapCur.setSingleLine(true);
        zapCur.setEllipsize(TextUtils.TruncateAt.END);
        zapCur.setPadding(0, dp(2), 0, dp(4));
        zapMid.addView(zapCur);

        zapProgWrap = new LinearLayout(this);
        zapProgWrap.setOrientation(LinearLayout.HORIZONTAL);
        GradientDrawable pTrack = new GradientDrawable();
        pTrack.setColor(Color.parseColor("#33FFFFFF"));
        pTrack.setCornerRadius(dp(3));
        zapProgWrap.setBackground(pTrack);
        LinearLayout.LayoutParams pwLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3));
        pwLp.setMargins(0, 0, 0, dp(4));
        zapProgWrap.setLayoutParams(pwLp);
        zapProgFill = new View(this);
        GradientDrawable pFill = new GradientDrawable();
        pFill.setColor(Color.parseColor("#FF3B4E"));
        pFill.setCornerRadius(dp(3));
        zapProgFill.setBackground(pFill);
        zapProgFill.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 0f));
        zapProgWrap.addView(zapProgFill);
        View pRest = new View(this);
        pRest.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f));
        zapProgWrap.addView(pRest);
        zapMid.addView(zapProgWrap);

        zapNext = new TextView(this);
        zapNext.setTextColor(Color.parseColor("#94A3B8"));
        zapNext.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        zapNext.setSingleLine(true);
        zapNext.setEllipsize(TextUtils.TruncateAt.END);
        zapMid.addView(zapNext);

        TextView zapHint = new TextView(this);
        zapHint.setText("▲▼ Kanal     ◀ Ses ve altyazı     OK Menü     ▶ Ekran oranı");
        zapHint.setTextColor(Color.parseColor("#D6E6FF"));
        zapHint.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        zapHint.setSingleLine(true);
        zapHint.setPadding(0, dp(4), 0, 0);
        zapMid.addView(zapHint);
        exoZapBar.addView(zapMid);

        LinearLayout zapRight = new LinearLayout(this);
        zapRight.setOrientation(LinearLayout.VERTICAL);
        zapRight.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        zapNoRight = new TextView(this);
        zapNoRight.setTextColor(Color.WHITE);
        zapNoRight.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        zapNoRight.setTypeface(Typeface.DEFAULT_BOLD);
        zapNoRight.setGravity(Gravity.END);
        zapRight.addView(zapNoRight);

        zapStateRight = new TextView(this);
        zapStateRight.setText("Bağlanıyor");
        zapStateRight.setTextColor(Color.parseColor("#FACC15"));
        zapStateRight.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
        zapStateRight.setTypeface(Typeface.DEFAULT_BOLD);
        zapStateRight.setGravity(Gravity.END);
        zapRight.addView(zapStateRight);

        zapResRight = new TextView(this);
        zapResRight.setTextColor(Color.WHITE);
        zapResRight.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        zapResRight.setTypeface(Typeface.DEFAULT_BOLD);
        zapResRight.setGravity(Gravity.END);
        zapRight.addView(zapResRight);

        zapAspectRight = new TextView(this);
        zapAspectRight.setTextColor(Color.parseColor("#94A3B8"));
        zapAspectRight.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        zapAspectRight.setGravity(Gravity.END);
        zapRight.addView(zapAspectRight);
        exoZapBar.addView(zapRight);

        txt(zapBadgeLogo, 15, true); txt(zapBadgeNo, 14, true); txt(zapTitle, 18, true); txt(zapCur, 13, false);
        txt(zapNext, 12, false); txt(zapHint, 11, false); txt(zapStateRight, 12, false); txt(zapResRight, 13, false); txt(zapAspectRight, 12, false);
        zapNext.setTextColor(Color.parseColor("#D6E6FF")); zapAspectRight.setTextColor(Color.parseColor("#D6E6FF"));
        FrameLayout.LayoutParams zbLp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM
        );
        zbLp.setMargins(dp(24), 0, dp(24), dp(20));
        exoRoot.addView(exoZapBar, zbLp);
        exoRoot.addView(lockLayer, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // Tap video: mini -> expand to fullscreen; fullscreen -> toggle HUD on/off cleanly
        playerView.setOnClickListener(v -> {
            if (exoMini) {
                emitExoEvent("goFull", new JSObject());
            } else {
                if (exoHudVisible) hideExoHud();
                else showExoHud();
            }
        });

        content.addView(exoRoot, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT
        ));
    }

    private void setWebViewHidden(boolean hidden) {
        WebView wv = getBridge() != null ? getBridge().getWebView() : null;
        if (wv == null) return;
        int target = hidden ? View.INVISIBLE : View.VISIBLE;
        if (wv.getVisibility() != target) {
            wv.setVisibility(target);
        }
    }

    private static String detectFmtLabel(String url) {
        if (url == null) return "AKIS";
        if (url.startsWith("file://")) return "ÇEVRİMDIŞI";
        String low = url.split("\\?")[0].toLowerCase(Locale.ROOT);
        if (low.endsWith(".m3u8")) return "HLS";
        if (low.endsWith(".ts")) return "TS";
        if (low.endsWith(".mkv")) return "MKV";
        if (low.endsWith(".mp4")) return "MP4";
        return "TS";
    }

    private void updateTechBadge() {
        if (hudTechBadge == null) return;
        hudTechBadge.setText(exoResLabel);
    }

    private MediaItem buildMediaItem(String url, boolean isLive) {
        MediaItem.Builder b = new MediaItem.Builder().setUri(Uri.parse(url));
        String low = url.split("\\?")[0].toLowerCase(Locale.ROOT);
        if (isLive && low.endsWith(".m3u8")) {
            b.setLiveConfiguration(
                new MediaItem.LiveConfiguration.Builder()
                    .setTargetOffsetMs(15000L)
                    .setMinPlaybackSpeed(1.0f)
                    .setMaxPlaybackSpeed(1.0f)
                    .build()
            );
        }
        return b.build();
    }

    private void reconnectLiveStream() {
        if (exoPlayer == null || !exoActive || exoCurrentUrl.isEmpty()) return;
        exoSpinner.setVisibility(View.VISIBLE);
        bufferingSinceMs = System.currentTimeMillis();
        exoPlayer.stop();
        exoPlayer.setMediaItem(buildMediaItem(exoCurrentUrl, exoLive));
        exoPlayer.prepare();
        exoPlayer.setPlayWhenReady(true);
    }

    private void switchToAltFormat(boolean fromUser) {
        if (exoAltUrl == null || exoAltUrl.isEmpty() || exoPlayer == null || !exoActive) return;
        String prev = exoCurrentUrl;
        exoCurrentUrl = exoAltUrl;
        exoAltUrl = prev;
        exoTriedAlt = true;
        exoRetries = 0;
        exoResLabel = "";
        exoFmtLabel = detectFmtLabel(exoCurrentUrl);
        updateTechBadge();
        exoErrBox.setVisibility(View.GONE);
        reconnectLiveStream();
        if (fromUser) {
            showExoHud();
            JSObject d = new JSObject();
            d.put("xfmt", "HLS".equals(exoFmtLabel) ? "m3u8" : "ts");
            emitExoEvent("xfmt", d);
        }
    }

    private void buildExoPlayerIfNeeded(String bufMode) {
        if (exoPlayer != null && bufMode.equals(exoBufMode)) return;
        if (exoPlayer != null) {
            try { exoPlayer.release(); } catch (Exception ignored) {}
            exoPlayer = null;
        }
        exoBufMode = bufMode;

        int minBuf = "low".equals(bufMode) ? 3000 : "norm".equals(bufMode) ? 8000 : 12000;
        int maxBuf = "low".equals(bufMode) ? 10000 : "norm".equals(bufMode) ? 22000 : 32000;
        int playBuf = "low".equals(bufMode) ? 600 : "norm".equals(bufMode) ? 900 : 1200;
        int rebuf = "low".equals(bufMode) ? 1200 : "norm".equals(bufMode) ? 1600 : 2000;
        int maxBytes = "low".equals(bufMode) ? 12 * 1024 * 1024 : "norm".equals(bufMode) ? 24 * 1024 * 1024 : 36 * 1024 * 1024;

        DefaultHttpDataSource.Factory httpFactory = new DefaultHttpDataSource.Factory()
            .setAllowCrossProtocolRedirects(true)
            .setKeepPostFor302Redirects(true)
            .setUserAgent("IPTVSmartersPlayer")
            .setConnectTimeoutMs(10000)
            .setReadTimeoutMs(12000);

        DefaultExtractorsFactory extractors = new DefaultExtractorsFactory()
            .setConstantBitrateSeekingEnabled(true)
            .setTsExtractorFlags(
                DefaultTsPayloadReaderFactory.FLAG_ALLOW_NON_IDR_KEYFRAMES
                    | DefaultTsPayloadReaderFactory.FLAG_ENABLE_HDMV_DTS_AUDIO_STREAMS
                    | DefaultTsPayloadReaderFactory.FLAG_IGNORE_SPLICE_INFO_STREAM
            )
            .setTsExtractorTimestampSearchBytes(1500 * 188);

        DefaultDataSource.Factory dataSourceFactory = new DefaultDataSource.Factory(this, httpFactory);
        DefaultMediaSourceFactory mediaSourceFactory = new DefaultMediaSourceFactory(this, extractors)
            .setDataSourceFactory(() -> new TeeSource(dataSourceFactory.createDataSource()));

        MediaCodecSelector hwFirstSelector = (mimeType, requiresSecureDecoder, requiresTunnelingDecoder) -> {
            List<MediaCodecInfo> all = MediaCodecSelector.DEFAULT.getDecoderInfos(mimeType, requiresSecureDecoder, requiresTunnelingDecoder);
            if (mimeType == null || !mimeType.startsWith("video/") || exoAllowSwVideo || all.isEmpty()) {
                return all;
            }
            List<MediaCodecInfo> hw = new ArrayList<>();
            for (MediaCodecInfo info : all) {
                String n = info.name != null ? info.name.toLowerCase(Locale.ROOT) : "";
                boolean isSw = info.softwareOnly || n.startsWith("c2.android.") || n.startsWith("omx.google.");
                if (info.hardwareAccelerated || !isSw) {
                    hw.add(info);
                }
            }
            return hw.isEmpty() ? all : hw;
        };

        DefaultRenderersFactory renderersFactory = new DefaultRenderersFactory(this)
            .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER)
            .setMediaCodecSelector(hwFirstSelector)
            .setEnableDecoderFallback(true)
            .setAllowedVideoJoiningTimeMs(5000L);

        DefaultLoadControl loadControl = new DefaultLoadControl.Builder()
            .setAllocator(new DefaultAllocator(true, C.DEFAULT_BUFFER_SEGMENT_SIZE))
            .setBufferDurationsMs(minBuf, maxBuf, playBuf, rebuf)
            .setTargetBufferBytes(maxBytes)
            .setPrioritizeTimeOverSizeThresholds(false)
            .setBackBuffer(0, false)
            .build();

        exoPlayer = new ExoPlayer.Builder(this, renderersFactory)
            .setMediaSourceFactory(mediaSourceFactory)
            .setLoadControl(loadControl)
            .build();

        exoPlayer.addAnalyticsListener(new AnalyticsListener() {
            @Override
            public void onVideoDecoderInitialized(EventTime eventTime, String decoderName, long initializedTimestampMs, long initializationDurationMs) {
                String n = decoderName != null ? decoderName.toLowerCase(Locale.ROOT) : "";
                boolean sw = n.startsWith("c2.android.") || n.startsWith("omx.google.") || n.contains("ffmpeg") || n.contains("sw");
                exoDecLabel = sw ? "SW" : "HW";
                updateTechBadge();
            }

            @Override
            public void onDroppedVideoFrames(EventTime eventTime, int droppedFrames, long elapsedMs) {
                if ("4K".equals(exoResLabel) && !exoEmitted4kOverload && droppedFrames >= 45) {
                    exoEmitted4kOverload = true;
                    emitExoEvent("hw4kUnsupported", new JSObject());
                }
            }
        });

        exoPlayer.addListener(new Player.Listener() {
            @Override
            public void onPlaybackStateChanged(int state) {
                if (exoSpinner == null) return;
                if (state == Player.STATE_BUFFERING) {
                    bufferingSinceMs = System.currentTimeMillis();
                    exoSpinner.setVisibility(View.VISIBLE);
                    if (zapStateRight != null) {
                        zapStateRight.setText("Bağlanıyor");
                        zapStateRight.setTextColor(Color.parseColor("#FACC15"));
                    }
                } else if (state == Player.STATE_READY) {
                    bufferingSinceMs = 0L;
                    exoRetries = 0;
                    exoStartedThisItem = true;
                    exoSpinner.setVisibility(View.GONE);
                    exoErrBox.setVisibility(View.GONE);
                    if (zapStateRight != null) {
                        zapStateRight.setText("Oynatılıyor");
                        zapStateRight.setTextColor(Color.parseColor("#4ADE80"));
                    }
                    updatePlayPauseLabel();
                    emitExoEvent("ready", new JSObject());
                } else if (state == Player.STATE_ENDED) {
                    bufferingSinceMs = 0L;
                    exoSpinner.setVisibility(View.GONE);
                    if (exoLive) {
                        reconnectLiveStream();
                    } else {
                        emitExoEvent("ended", makePosObj());
                    }
                }
            }

            @Override
            public void onVideoSizeChanged(VideoSize videoSize) {
                if (videoSize.height >= 2000 || videoSize.width >= 3600) exoResLabel = "4K";
                else if (videoSize.height >= 1000) exoResLabel = "1080p";
                else if (videoSize.height >= 700) exoResLabel = "720p";
                else if (videoSize.height > 0) exoResLabel = videoSize.height + "p";
                if (videoSize.width > 0 && videoSize.height > 0) {
                    exoDimLabel = videoSize.width + " × " + videoSize.height;
                    if (zapResRight != null) zapResRight.setText(exoDimLabel);
                }
                updateTechBadge();
            }

            @Override
            public void onIsPlayingChanged(boolean isPlaying) {
                updatePlayPauseLabel();
            }

            @Override
            public void onPlayerError(PlaybackException error) {
                if (error.errorCode == PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW && exoPlayer != null) {
                    exoSpinner.setVisibility(View.VISIBLE);
                    exoPlayer.seekToDefaultPosition();
                    exoPlayer.prepare();
                    exoPlayer.setPlayWhenReady(true);
                    return;
                }
                if ((error.errorCode == PlaybackException.ERROR_CODE_DECODER_INIT_FAILED
                    || error.errorCode == PlaybackException.ERROR_CODE_DECODING_FAILED
                    || error.errorCode == PlaybackException.ERROR_CODE_DECODING_FORMAT_EXCEEDS_CAPABILITIES)
                    && !exoAllowSwVideo) {
                    final String failedUrl = exoCurrentUrl;
                    emitExoEvent("hw4kUnsupported", new JSObject());
                    mainHandler.postDelayed(() -> {
                        if (exoActive && failedUrl.equals(exoCurrentUrl) && !exoAllowSwVideo) {
                            exoAllowSwVideo = true;
                            reconnectLiveStream();
                        }
                    }, 500L);
                    return;
                }
                if (exoLive && !exoStartedThisItem && !exoTriedAlt && !exoAltUrl.isEmpty()) {
                    switchToAltFormat(false);
                    return;
                }
                if (exoLive && exoRetries < 6) {
                    exoRetries++;
                    exoSpinner.setVisibility(View.VISIBLE);
                    mainHandler.removeCallbacks(retryTask);
                    mainHandler.postDelayed(retryTask, 900L * exoRetries);
                    return;
                }
                exoSpinner.setVisibility(View.GONE);
                if (!exoMini) {
                    exoErrText.setText("Yayın açılamadı (" + error.getErrorCodeName() + ").\nTekrar dene ya da başka bir kanal seç.");
                    hideExoHud();
                    hideZapBar();
                    errAltBtn.setVisibility(exoLive && !exoAltUrl.isEmpty() ? View.VISIBLE : View.GONE);
                    exoErrBox.setVisibility(View.VISIBLE);
                    errFirstBtn.requestFocus();
                }
                JSObject err = new JSObject();
                err.put("code", error.getErrorCodeName());
                err.put("message", error.getErrorCodeName());
                emitExoEvent("error", err);
            }
        });

        playerView.setPlayer(exoPlayer);
    }

    void startExoPlay(String url, String altUrl, String title, String sub, String chNo, String epgCur, String epgNext, double epgPct,
                      boolean isLive, boolean isFav, String aspect, String bufMode,
                      boolean mini, double left, double top, double width, double height, double vw, double vh, long resumeMs) {
        ensureExoUi();
        buildExoPlayerIfNeeded(bufMode != null && !bufMode.isEmpty() ? bufMode : "high");
        mainHandler.removeCallbacks(retryTask);
        mainHandler.removeCallbacks(stallWatchdogTask);

        exoActive = true;
        exoMini = mini;
        exoLive = isLive;
        exoIsFav = isFav;
        exoCurrentUrl = url;
        exoAltUrl = altUrl != null ? altUrl : "";
        exoRetries = 0;
        exoStartedThisItem = false;
        exoTriedAlt = false;
        exoAllowSwVideo = false;
        exoEmitted4kOverload = false;
        exoResLabel = "";
        exoDimLabel = "";
        exoDecLabel = "";
        exoFmtLabel = detectFmtLabel(url);
        bufferingSinceMs = System.currentTimeMillis();
        updateTechBadge();
        updateFavLabel();

        if (rec != null && !url.equals(recUrl)) stopRec("zap");
        synchronized (ringLock) { ringPos = 0; ringLen = 0; }
        String safeTitle = nextTitle != null && !nextTitle.isEmpty() ? nextTitle : title != null ? title : "";
        hudLive.setVisibility(isLive ? View.VISIBLE : View.GONE);
        btnNextEp.setVisibility(!isLive && nextHasNext ? View.VISIBLE : View.GONE);
        btnRec.setVisibility(isLive ? View.VISIBLE : View.GONE);
        updateRecUi();
        loadLogo(isLive ? nextLogo : "");
        hudTitle.setText(safeTitle);
        hudSub.setText(sub != null ? sub : "");
        if (zapTitle != null) {
            String initials = safeTitle.replaceAll("^(TR|DE|UK|US|FR|NL)\\s*[:|\\-]\\s*", "").trim();
            if (initials.length() > 3) initials = initials.substring(0, 3);
            zapBadgeLogo.setText(initials.isEmpty() ? "TV" : initials.toUpperCase(Locale.ROOT));
            boolean hasNo = chNo != null && !chNo.isEmpty();
            zapBadgeNo.setVisibility(hasNo ? View.VISIBLE : View.GONE);
            zapBadgeNo.setText(hasNo ? chNo : "");
            zapNoRight.setVisibility(View.GONE);
            zapNoRight.setText(hasNo ? "N° " + chNo : "");
            zapTitle.setText(safeTitle);
            String curTxt = epgCur != null && !epgCur.isEmpty() ? epgCur : (sub != null ? sub : "");
            zapCur.setText(curTxt);
            zapCur.setVisibility(curTxt.isEmpty() ? View.GONE : View.VISIBLE);
            boolean hasNext = epgNext != null && !epgNext.isEmpty();
            zapNext.setText(hasNext ? "Sonraki: " + epgNext : "");
            zapNext.setVisibility(hasNext ? View.VISIBLE : View.GONE);
            if (epgPct > 0 && epgPct <= 100) {
                zapProgWrap.setVisibility(View.VISIBLE);
                float w = (float) (epgPct / 100.0);
                zapProgFill.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, w));
                View rest = zapProgWrap.getChildAt(1);
                if (rest != null) rest.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, Math.max(0.001f, 1f - w)));
            } else {
                zapProgWrap.setVisibility(View.GONE);
            }
            zapStateRight.setText("Bağlanıyor");
            zapStateRight.setTextColor(Color.parseColor("#FACC15"));
            zapResRight.setText("");
        }
        setLocked(false);
        liveFromMin = liveToMin = -1;
        if (isLive && epgCur != null) {
            Matcher em = Pattern.compile("^(\\d{1,2}):(\\d{2})\\s*[–-]\\s*(\\d{1,2}):(\\d{2})\\s*(.*)$").matcher(epgCur);
            if (em.find()) {
                liveFromMin = Integer.parseInt(em.group(1)) * 60 + Integer.parseInt(em.group(2));
                liveToMin = Integer.parseInt(em.group(3)) * 60 + Integer.parseInt(em.group(4));
                hudTime.setText(em.group(1) + ":" + em.group(2));
                hudDur.setText(em.group(3) + ":" + em.group(4));
                hudSub.setText(em.group(5));
            }
        } else if (!isLive) { hudTime.setText("0:00"); hudDur.setText("0:00"); hudSeek.setProgress(0); }
        hudSub.setVisibility(hudSub.getText().length() > 0 ? View.VISIBLE : View.GONE);
        hudSeekRow.setVisibility(isLive && liveFromMin < 0 ? View.GONE : View.VISIBLE);
        hudSeek.setFocusable(!isLive);
        if (hudSeek.getThumb() != null) hudSeek.getThumb().mutate().setAlpha(isLive ? 0 : 255);
        updateLiveBar();
        btnBack10.setVisibility(isLive ? View.GONE : View.VISIBLE);
        btnFwd10.setVisibility(isLive ? View.GONE : View.VISIBLE);
        btnPrev.setVisibility(isLive ? View.VISIBLE : View.GONE);
        btnNext.setVisibility(isLive ? View.VISIBLE : View.GONE);
        btnList.setVisibility(isLive ? View.VISIBLE : View.GONE);
        boolean showDl = !isLive && url != null && !url.startsWith("file://") && !url.contains(".m3u8");
        btnDl.setVisibility(showDl ? View.VISIBLE : View.GONE);
        hudDlId = nextDlId;
        btnDl.setText("done".equals(nextDlState) ? "İndirildi" : "act".equals(nextDlState) ? "İndiriliyor" : "İndir");
        exoErrBox.setVisibility(View.GONE);
        exoSpinner.setVisibility(View.VISIBLE);

        applyExoAspect(aspect != null ? aspect : "fill");
        applyExoLayout(mini, left, top, width, height, vw, vh);
        exoRoot.setVisibility(View.VISIBLE);

        if (!mini) {
            playerFullscreen = true;
            setWebViewHidden(true);
            applyImmersive(this, true);
            if (isLive && exoHudVisible) {
                showExoHud();
            } else if (isLive) {
                hideExoHud();
                showZapBar();
            } else {
                hideZapBar();
                showExoHud();
            }
        } else {
            setWebViewHidden(false);
            hideExoHud();
            hideZapBar();
        }

        exoPlayer.stop();
        mainHandler.postDelayed(() -> { synchronized (ringLock) { if (rec == null) { ringPos = 0; ringLen = 0; } } }, 250L); /* önceki kanalın son baytları karışmasın */
        exoPlayer.setMediaItem(buildMediaItem(url, isLive));
        exoPlayer.prepare();
        if (!isLive && resumeMs > 5000L) {
            exoPlayer.seekTo(resumeMs);
        }
        exoPlayer.setPlayWhenReady(true);

        mainHandler.removeCallbacks(tickTask);
        mainHandler.postDelayed(tickTask, 1000);
        if (isLive) {
            mainHandler.postDelayed(stallWatchdogTask, 2500L);
        }
    }

    void applyExoLayout(boolean mini, double left, double top, double width, double height, double vw, double vh) {
        if (exoRoot == null) return;
        exoMini = mini;
        FrameLayout.LayoutParams lp;
        if (mini && width > 10 && height > 10 && vw > 0 && vh > 0) {
            setWebViewHidden(false);
            WebView wv = getBridge() != null ? getBridge().getWebView() : null;
            int wvW = wv != null && wv.getWidth() > 0 ? wv.getWidth() : getResources().getDisplayMetrics().widthPixels;
            int wvH = wv != null && wv.getHeight() > 0 ? wv.getHeight() : getResources().getDisplayMetrics().heightPixels;
            int[] loc = new int[2];
            if (wv != null) wv.getLocationInWindow(loc);
            float sx = (float) (wvW / vw);
            float sy = (float) (wvH / vh);
            lp = new FrameLayout.LayoutParams(Math.max(1, Math.round((float) width * sx)), Math.max(1, Math.round((float) height * sy)));
            lp.leftMargin = loc[0] + Math.round((float) left * sx);
            lp.topMargin = loc[1] + Math.round((float) top * sy);
            exoRoot.setFocusable(false);
            playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
            hideExoHud();
        } else {
            lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
            exoRoot.setFocusable(true);
            applyExoAspect(exoAspect);
        }
        exoRoot.setLayoutParams(lp);
    }

    void setExoFullscreenMode(boolean full, double left, double top, double width, double height, double vw, double vh) {
        if (!exoActive || exoRoot == null) return;
        if (full) {
            exoMini = false;
            playerFullscreen = true;
            setWebViewHidden(true);
            applyImmersive(this, true);
            applyExoLayout(false, 0, 0, 0, 0, 0, 0);
            if (exoLive) { hideExoHud(); showZapBar(); }
            else { hideZapBar(); showExoHud(); }
        } else {
            playerFullscreen = false;
            setWebViewHidden(false);
            hideZapBar();
            applyImmersive(this, false);
            applyExoLayout(true, left, top, width, height, vw, vh);
        }
    }

    void stopExo() {
        mainHandler.removeCallbacks(hideHudTask);
        mainHandler.removeCallbacks(hideZapTask);
        mainHandler.removeCallbacks(retryTask);
        mainHandler.removeCallbacks(tickTask);
        mainHandler.removeCallbacks(stallWatchdogTask);
        if (rec != null) stopRec("close");
        if (exoActive) emitProgress();
        exoActive = false;
        exoMini = false;
        exoCurrentUrl = "";
        exoAltUrl = "";
        bufferingSinceMs = 0L;
        hideZapBar();
        setLocked(false);
        hideExoHud();
        setWebViewHidden(false);
        if (exoPlayer != null) {
            try { exoPlayer.stop(); exoPlayer.clearMediaItems(); } catch (Exception ignored) {}
        }
        if (exoRoot != null) {
            exoRoot.setVisibility(View.GONE);
        }
        if (playerFullscreen) {
            playerFullscreen = false;
            applyImmersive(this, false);
        }
    }

    private void releaseExo() {
        stopExo();
        if (exoPlayer != null) {
            try { exoPlayer.release(); } catch (Exception ignored) {}
            exoPlayer = null;
        }
    }

    private void applyExoAspect(String aspect) {
        exoAspect = aspect;
        if (playerView != null && !exoMini) {
            if ("cover".equals(aspect)) playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_ZOOM);
            else if ("contain".equals(aspect)) playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
            else playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FILL);
        }
        if (btnAspect != null) {
            btnAspect.setText("cover".equals(aspect) ? "Doldur" : "contain".equals(aspect) ? "Orijinal oran" : "Tam ekran");
        }
        if (zapAspectRight != null) {
            zapAspectRight.setText("cover".equals(aspect) ? "Doldur (Yakın)" : "contain".equals(aspect) ? "Sığdır (Orijinal)" : "Tam Ekran");
        }
    }

    private void cycleAspect() {
        String next = "fill".equals(exoAspect) ? "cover" : "cover".equals(exoAspect) ? "contain" : "fill";
        applyExoAspect(next);
        JSObject d = new JSObject();
        d.put("aspect", next);
        emitExoEvent("aspect", d);
    }

    private void togglePlayPause() {
        if (exoPlayer == null) return;
        if (exoPlayer.isPlaying()) exoPlayer.pause();
        else exoPlayer.play();
        updatePlayPauseLabel();
    }

    private Ic playIcon(boolean pause) {
        return pause ? new Ic(P_PAUSE, null, null, u(82), Color.WHITE).halo(2.7f) : new Ic(null, P_PLAY, null, u(82), Color.WHITE).halo(1.4f);
    }

    private void updatePlayPauseLabel() {
        if (btnPlayPause == null || exoPlayer == null) return;
        boolean on = exoPlayer.getPlayWhenReady() && exoPlayer.getPlaybackState() != Player.STATE_ENDED;
        btnPlayPause.setImageDrawable(playIcon(on));
        btnPlayPause.setContentDescription(on ? "Duraklat" : "Oynat");
    }

    private void updateFavLabel() {
        if (btnFav == null) return;
        int col = Color.parseColor("#FFC400");
        btnFav.setImageDrawable(exoIsFav ? new Ic(P_STAR, P_STAR, null, u(22), col).halo(1.7f) : new Ic(P_STAR, null, null, u(22), Color.WHITE).halo(1.7f));
    }

    /* canlı yayında şu anki programın ne kadarının geçtiği */
    private void updateLiveBar() {
        if (!exoLive || liveFromMin < 0 || hudSeek == null) return;
        java.util.Calendar c = java.util.Calendar.getInstance();
        int now = c.get(java.util.Calendar.HOUR_OF_DAY) * 60 + c.get(java.util.Calendar.MINUTE);
        int len = (liveToMin - liveFromMin + 1440) % 1440, gone = (now - liveFromMin + 1440) % 1440;
        hudSeek.setProgress(len <= 0 ? 0 : Math.min(1000, gone * 1000 / len));
    }

    private boolean isTouchPhone() {
        android.content.pm.PackageManager pm = getPackageManager();
        return pm.hasSystemFeature("android.hardware.touchscreen") && !pm.hasSystemFeature("android.software.leanback");
    }

    private final Runnable hideUnlockTask = () -> { if (btnUnlock != null) btnUnlock.setVisibility(View.INVISIBLE); };

    private void showUnlock() {
        btnUnlock.setVisibility(View.VISIBLE);
        mainHandler.removeCallbacks(hideUnlockTask);
        mainHandler.postDelayed(hideUnlockTask, 3000);
    }

    private void setLocked(boolean on) {
        if (lockLayer == null) return;
        exoLocked = on;
        lockLayer.setVisibility(on ? View.VISIBLE : View.GONE);
        if (on) { hideExoHud(); hideZapBar(); showUnlock(); }
        else mainHandler.removeCallbacks(hideUnlockTask);
    }

    /* indirme düğmesindeki yazı: yalnızca ekrandaki içerik için */
    private void hudDl(JSObject ev, String type) {
        if (btnDl == null || !exoActive || hudDlId.isEmpty() || !hudDlId.equals(ev.optString("id"))) return;
        if ("dlDone".equals(type)) btnDl.setText("İndirildi");
        else if ("dlCanceled".equals(type) || "dlError".equals(type)) btnDl.setText("İndir");
        else if ("dlProgress".equals(type)) { int p = ev.optInt("pct", -1); btnDl.setText("queued".equals(ev.optString("status")) ? "Sırada" : "waiting".equals(ev.optString("status")) ? "Yeniden bağlanıyor" : p >= 0 ? "İndiriliyor %" + p : "İndiriliyor"); }
    }

    private void showZapBar() {
        if (exoZapBar == null || exoMini) return;
        exoZapBar.setVisibility(View.VISIBLE);
        mainHandler.removeCallbacks(hideZapTask);
        mainHandler.postDelayed(hideZapTask, 4000);
    }

    private void hideZapBar() {
        if (exoZapBar == null) return;
        exoZapBar.setVisibility(View.GONE);
        mainHandler.removeCallbacks(hideZapTask);
    }

    private void showExoHud() {
        if (exoHud == null || exoMini || exoLocked || exoErrBox.getVisibility() == View.VISIBLE) return;
        hideZapBar();
        updateLiveBar();
        exoHudVisible = true;
        exoHud.setVisibility(View.VISIBLE);
        if (btnPlayPause != null) {
            btnPlayPause.post(() -> {
                if (exoHudVisible && btnPlayPause != null) btnPlayPause.requestFocus();
            });
        }
        resetHudTimer();
    }

    private void hideExoHud() {
        if (exoHud == null) return;
        exoHudVisible = false;
        exoHud.setVisibility(View.GONE);
        mainHandler.removeCallbacks(hideHudTask);
        if (playerFullscreen) applyImmersive(this, true);
    }

    private void resetHudTimer() {
        mainHandler.removeCallbacks(hideHudTask);
        mainHandler.postDelayed(hideHudTask, 6000);
    }

    private void updateProgressUi() {
        if (exoPlayer == null || exoLive || exoSeeking || exoKeySeeking || android.os.SystemClock.elapsedRealtime() < exoSeekHoldUntil) return;
        long pos = Math.max(0, exoPlayer.getCurrentPosition());
        long dur = exoPlayer.getDuration();
        if (dur > 0) {
            hudTime.setText(fmtMs(pos));
            hudDur.setText(fmtMs(dur));
            hudSeek.setProgress((int) (pos * 1000L / dur));
        }
        if (pos % 5000L < 1100L) emitProgress();
    }

    private JSObject makePosObj() {
        JSObject o = new JSObject();
        if (exoPlayer != null && !exoLive) {
            long dur = exoPlayer.getDuration();
            if (dur > 0) {
                o.put("pos", exoPlayer.getCurrentPosition() / 1000.0);
                o.put("dur", dur / 1000.0);
            }
        }
        return o;
    }

    private void emitProgress() {
        if (!exoLive && exoPlayer != null && exoPlayer.getDuration() > 30000L) {
            emitExoEvent("progress", makePosObj());
        }
    }

    private void loadLogo(String url) {
        logoUrl = url == null ? "" : url;
        hudLogo.setVisibility(View.GONE);
        zapLogo.setVisibility(View.GONE);
        zapBadgeLogo.setVisibility(View.VISIBLE);
        if (!logoUrl.startsWith("http")) return;
        final String want = logoUrl;
        logoPool.execute(() -> {
            if (!want.equals(logoUrl)) return;
            android.graphics.Bitmap bmp = null;
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(want).openConnection();
                c.setConnectTimeout(6000);
                c.setReadTimeout(6000);
                c.setRequestProperty("User-Agent", "IPTVSmartersPlayer");
                try (InputStream in = c.getInputStream()) {
                    java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
                    byte[] b = new byte[16384];
                    int n;
                    while ((n = in.read(b)) != -1 && o.size() < 3000000) o.write(b, 0, n);
                    byte[] d = o.toByteArray();
                    android.graphics.BitmapFactory.Options op = new android.graphics.BitmapFactory.Options();
                    op.inJustDecodeBounds = true;
                    android.graphics.BitmapFactory.decodeByteArray(d, 0, d.length, op);
                    op.inSampleSize = 1;
                    while (op.outWidth / op.inSampleSize > 900) op.inSampleSize *= 2;
                    op.inJustDecodeBounds = false;
                    bmp = android.graphics.BitmapFactory.decodeByteArray(d, 0, d.length, op);
                }
            } catch (Exception ignored) {
            } finally { if (c != null) c.disconnect(); }
            final android.graphics.Bitmap got = bmp;
            if (got != null) mainHandler.post(() -> {
                if (!want.equals(logoUrl) || hudLogo == null) return;
                hudLogo.setImageBitmap(got);
                hudLogo.setVisibility(View.VISIBLE);
                zapLogo.setImageBitmap(got);
                zapLogo.setVisibility(View.VISIBLE);
                zapBadgeLogo.setVisibility(View.GONE);
            });
        });
    }

    /* ---------- canlı yayın kaydı: ikinci bağlantı açmaz, oynatıcıya gelen veriyi dosyaya da yazar ---------- */
    private static class Rec {
        File part, file;
        FileOutputStream out;
        String id, title, logo;
        long bytes = 0, start = System.currentTimeMillis();
        boolean synced = false, failed = false;
    }
    private static final int RING = 6 * 1024 * 1024;
    private static final long REC_MAX_MS = 4 * 3600000L, REC_MIN_FREE = 400L * 1024 * 1024;
    private final Object ringLock = new Object();
    private byte[] ring;
    private int ringPos = 0, ringLen = 0;
    private volatile Rec rec;
    private String recUrl = "";

    /* kayıt, paketin başladığı yerden başlasın (TS paketi 188 bayt, 0x47 ile başlar) */
    private static int tsStart(byte[] b, int off, int len) {
        for (int i = off; i + 376 < off + len && i < off + 2000; i++) if (b[i] == 0x47 && b[i + 188] == 0x47 && b[i + 376] == 0x47) return i;
        return -1;
    }

    private void recWrite(Rec r, byte[] b, int off, int len) {
        try {
            if (!r.synced) {
                int s = tsStart(b, off, len);
                if (s < 0) return;
                len -= s - off; off = s; r.synced = true;
            }
            r.out.write(b, off, len);
            r.bytes += len;
        } catch (IOException e) { r.failed = true; }
    }

    private void onStreamBytes(byte[] b, int off, int len) {
        synchronized (ringLock) {
            Rec r = rec;
            if (r != null) { if (!r.failed) recWrite(r, b, off, len); return; }
            if (ring == null) { try { ring = new byte[RING]; } catch (OutOfMemoryError e) { return; } }
            int left = len, o = off;
            while (left > 0) {
                int n = Math.min(left, RING - ringPos);
                System.arraycopy(b, o, ring, ringPos, n);
                ringPos = (ringPos + n) % RING; o += n; left -= n;
            }
            ringLen = Math.min(RING, ringLen + len);
        }
    }

    private class TeeSource implements androidx.media3.datasource.DataSource {
        private final androidx.media3.datasource.DataSource in;
        private boolean tee = false;
        TeeSource(androidx.media3.datasource.DataSource in) { this.in = in; }
        @Override public void addTransferListener(androidx.media3.datasource.TransferListener l) { in.addTransferListener(l); }
        @Override public long open(androidx.media3.datasource.DataSpec spec) throws IOException {
            long n = in.open(spec);
            tee = false;
            if (exoLive && spec.uri != null && String.valueOf(spec.uri.getScheme()).startsWith("http")) {
                String p = String.valueOf(in.getUri() != null ? in.getUri().getPath() : spec.uri.getPath()).toLowerCase(Locale.ROOT);
                String ct = "";
                for (java.util.Map.Entry<String, List<String>> e : in.getResponseHeaders().entrySet())
                    if ("content-type".equalsIgnoreCase(e.getKey()) && !e.getValue().isEmpty()) ct = String.valueOf(e.getValue().get(0)).toLowerCase(Locale.ROOT);
                tee = !p.endsWith(".m3u8") && !p.endsWith(".key") && !ct.contains("mpegurl");
            }
            return n;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            int n = in.read(b, off, len);
            if (tee && n > 0) onStreamBytes(b, off, n);
            return n;
        }
        @Override public Uri getUri() { return in.getUri(); }
        @Override public java.util.Map<String, List<String>> getResponseHeaders() { return in.getResponseHeaders(); }
        @Override public void close() throws IOException { in.close(); }
    }

    private Ic recIcon(boolean on) {
        return new Ic(P_REC, null, null, u(20), Color.WHITE).halo(1.7f).dot(on ? P_STOPDOT : P_RECDOT);
    }

    private final Runnable recTick = new Runnable() {
        @Override public void run() {
            Rec r = rec;
            if (r == null) return;
            updateRecUi();
            if (r.failed || r.part.getParentFile().getUsableSpace() < REC_MIN_FREE) stopRec("full");
            else if (System.currentTimeMillis() - r.start > REC_MAX_MS) stopRec("time");
            else mainHandler.postDelayed(this, 1000);
        }
    };

    private void updateRecUi() {
        if (btnRec == null) return;
        Rec r = rec;
        btnRec.setText(r == null ? "Kaydet" : "Durdur  " + fmtMs(System.currentTimeMillis() - r.start));
        if ((r != null) != Boolean.TRUE.equals(btnRec.getTag())) {
            btnRec.setTag(r != null);
            btnRec.setCompoundDrawablesWithIntrinsicBounds(recIcon(r != null), null, null, null);
        }
    }

    void startRec() {
        if (rec != null || !exoLive) return;
        File dir = getOfflineDir();
        if (dir.getUsableSpace() < REC_MIN_FREE) { say("Kayıt için yer yok. İndirilenlerden bir şeyler sil."); return; }
        try {
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) if (f.getName().startsWith("rec_") && f.getName().endsWith(".part")) f.delete();
            Rec r = new Rec();
            r.id = "rec_" + r.start;
            r.part = new File(dir, r.id + ".ts.part");
            r.file = new File(dir, r.id + ".ts");
            r.out = new FileOutputStream(r.part);
            r.title = String.valueOf(hudTitle.getText());
            r.logo = logoUrl;
            recUrl = exoCurrentUrl;
            new Thread(() -> {
                synchronized (ringLock) {
                    if (ring != null && ringLen > 0) {
                        byte[] a = new byte[0];
                        int s = (ringPos - ringLen + RING) % RING;
                        if (ringLen > 400) {
                            /* halkanın başı bölünmüş olabilir: eşitlemeyi kısa bir kopyada yap */
                            int k = Math.min(ringLen, 4096);
                            a = new byte[k];
                            for (int i = 0; i < k; i++) a[i] = ring[(s + i) % RING];
                            recWrite(r, a, 0, k);
                            if (r.synced) {
                                int p = (s + k) % RING, left = ringLen - k;
                                while (left > 0) { int n = Math.min(left, RING - p); recWrite(r, ring, p, n); p = (p + n) % RING; left -= n; }
                            }
                        }
                    }
                    ringPos = 0; ringLen = 0;
                    rec = r;
                }
                mainHandler.post(() -> { updateRecUi(); mainHandler.removeCallbacks(recTick); mainHandler.postDelayed(recTick, 1000); });
            }).start();
            say("Kayıt başladı");
        } catch (Exception e) { say("Kayıt başlatılamadı"); }
    }

    void stopRec(String why) {
        Rec r;
        synchronized (ringLock) { r = rec; rec = null; }
        if (r == null) return;
        mainHandler.removeCallbacks(recTick);
        updateRecUi();
        try { r.out.close(); } catch (Exception ignored) {}
        if (r.bytes < 300000L || !r.part.renameTo(r.file)) { r.part.delete(); say("Kayıt alınamadı"); return; }
        say("full".equals(why) ? "Yer bitti, kayıt durdu. İndirilenlerde." : "Kayıt İndirilenlere eklendi");
        JSObject ev = new JSObject();
        ev.put("id", r.id);
        ev.put("path", "file://" + r.file.getAbsolutePath());
        ev.put("sizeBytes", r.file.length());
        ev.put("title", r.title);
        ev.put("logo", r.logo);
        ev.put("start", r.start);
        emitExoEvent("recDone", ev);
    }

    private void say(String s) { android.widget.Toast.makeText(this, s, android.widget.Toast.LENGTH_SHORT).show(); }

    private void openTracksDialog() {
        if (exoPlayer == null) return;
        Tracks tracks = exoPlayer.getCurrentTracks();
        List<String> labels = new ArrayList<>();
        List<Runnable> actions = new ArrayList<>();

        for (Tracks.Group g : tracks.getGroups()) {
            int type = g.getType();
            if (type != C.TRACK_TYPE_AUDIO && type != C.TRACK_TYPE_TEXT) continue;
            TrackGroup tg = g.getMediaTrackGroup();
            String prefix = type == C.TRACK_TYPE_AUDIO ? "Ses: " : "Altyazı: ";
            for (int i = 0; i < g.length; i++) {
                if (!g.isTrackSupported(i)) continue;
                androidx.media3.common.Format f = tg.getFormat(i);
                String lang = f.label != null ? f.label : (f.language != null ? f.language.toUpperCase(Locale.ROOT) : "Kanal " + (i + 1));
                boolean sel = g.isTrackSelected(i);
                labels.add((sel ? "✓ " : "   ") + prefix + lang);
                final int idx = i;
                actions.add(() -> {
                    exoPlayer.setTrackSelectionParameters(
                        exoPlayer.getTrackSelectionParameters().buildUpon()
                            .setTrackTypeDisabled(type, false)
                            .setOverrideForType(new TrackSelectionOverride(tg, idx))
                            .build()
                    );
                });
            }
        }
        labels.add("   Altyazıyı kapat");
        actions.add(() -> exoPlayer.setTrackSelectionParameters(
            exoPlayer.getTrackSelectionParameters().buildUpon()
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
                .build()
        ));

        if (exoLive && !exoAltUrl.isEmpty()) {
            labels.add("   Yayın biçimini değiştir (" + ("HLS".equals(exoFmtLabel) ? "TS" : "HLS") + ")");
            actions.add(() -> switchToAltFormat(true));
        }

        new AlertDialog.Builder(this)
            .setTitle("Ses ve altyazı")
            .setItems(labels.toArray(new String[0]), (d, which) -> {
                actions.get(which).run();
                if (playerFullscreen) applyImmersive(this, true);
            })
            .setOnDismissListener(d -> {
                if (playerFullscreen) applyImmersive(this, true);
            })
            .show();
    }

    private static String fmtMs(long ms) {
        long s = Math.max(0, ms / 1000L);
        long h = s / 3600L, m = (s % 3600L) / 60L, sec = s % 60L;
        return h > 0 ? String.format(Locale.US, "%d:%02d:%02d", h, m, sec) : String.format(Locale.US, "%d:%02d", m, sec);
    }

    private void emitExoEvent(String type, JSObject payload) {
        if (type.startsWith("dl")) hudDl(payload, type);
        if (pluginInstance != null) {
            payload.put("type", type);
            pluginInstance.emitEvent(payload);
        }
    }

    /* uygulama ekranları: durum ve gezinme çubukları gizli; çentik ve klavye payı siyah boşlukla bırakılır */
    static void applyAppScreen(Activity activity, Window window, View decor) {
        window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.parseColor("#030409")));
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }
        WindowCompat.setDecorFitsSystemWindows(window, false);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
        if (controller != null) {
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
        MainActivity a = instance;
        WebView wv = a != null && a.getBridge() != null ? a.getBridge().getWebView() : null;
        if (wv == null || !(wv.getParent() instanceof View)) return;
        View box = (View) wv.getParent();
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(box, (v, in) -> {
            androidx.core.graphics.Insets cut = in.getInsets(WindowInsetsCompat.Type.displayCutout());
            androidx.core.graphics.Insets ime = in.getInsets(WindowInsetsCompat.Type.ime());
            boolean full = a.playerFullscreen;
            v.setPadding(full ? 0 : cut.left, full ? 0 : cut.top, full ? 0 : cut.right, full ? 0 : ime.bottom);
            return in;
        });
        androidx.core.view.ViewCompat.requestApplyInsets(box);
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
            applyAppScreen(activity, window, decor);
            activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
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

    void downloadAndInstallApk(String apkUrl) {
        PROXY_POOL.execute(() -> {
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream fos = null;
            try {
                URL current = new URL(apkUrl);
                int redirects = 0;
                while (true) {
                    conn = (HttpURLConnection) current.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "OG-Player-Updater");
                    int code = conn.getResponseCode();
                    if ((code == 301 || code == 302 || code == 303 || code == 307 || code == 308) && redirects < 8) {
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
                if (status < 200 || status >= 300) {
                    throw new IOException("HTTP " + status);
                }
                long total = conn.getContentLengthLong();
                File outFile = new File(getCacheDir(), "OG-Player-update.apk");
                if (outFile.exists()) outFile.delete();
                in = conn.getInputStream();
                fos = new FileOutputStream(outFile);
                byte[] buf = new byte[32768];
                long done = 0;
                long lastEmit = 0;
                int n;
                while ((n = in.read(buf)) != -1) {
                    fos.write(buf, 0, n);
                    done += n;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit >= 250) {
                        lastEmit = now;
                        JSObject p = new JSObject();
                        p.put("pct", total > 0 ? (int) Math.min(99, (done * 100L) / total) : -1);
                        p.put("mb", Math.round(done / 10485.76) / 100.0);
                        p.put("totalMb", total > 0 ? Math.round(total / 10485.76) / 100.0 : 0);
                        mainHandler.post(() -> emitExoEvent("apkProgress", p));
                    }
                }
                fos.flush();
                fos.close();
                fos = null;
                in.close();
                in = null;
                conn.disconnect();
                conn = null;

                mainHandler.post(() -> {
                    JSObject ok = new JSObject();
                    ok.put("pct", 100);
                    emitExoEvent("apkDone", ok);
                    try {
                        Uri apkUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", outFile);
                        Intent intent = new Intent(Intent.ACTION_VIEW);
                        intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                    } catch (Exception ex) {
                        JSObject err = new JSObject();
                        err.put("message", ex.getMessage() != null ? ex.getMessage() : "Kurulum başlatılamadı");
                        emitExoEvent("apkError", err);
                    }
                });
            } catch (Exception e) {
                mainHandler.post(() -> {
                    JSObject err = new JSObject();
                    err.put("message", e.getMessage() != null ? e.getMessage() : "İndirme hatası");
                    emitExoEvent("apkError", err);
                });
            } finally {
                if (fos != null) { try { fos.close(); } catch (IOException ignored) {} }
                if (in != null) { try { in.close(); } catch (IOException ignored) {} }
                if (conn != null) { try { conn.disconnect(); } catch (Exception ignored) {} }
            }
        });
    }

    private File getOfflineDir() {
        File base = getExternalFilesDir(Environment.DIRECTORY_MOVIES);
        if (base == null) base = getFilesDir();
        File dir = new File(base, "OGOffline");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private static String safeDlId(String id) {
        if (id == null) return "vid";
        return id.replaceAll("[^a-zA-Z0-9_-]", "_");
    }

    private static String safeDlExt(String ext) {
        if (ext == null) return "mp4";
        String e = ext.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        if (e.equals("mkv") || e.equals("mp4") || e.equals("avi") || e.equals("mov") || e.equals("webm") || e.equals("m4v") || e.equals("ts")) {
            return e;
        }
        return "mp4";
    }

    void startOfflineDownload(String id, String dlUrl, String ext, String name) {
        String safeId = safeDlId(id);
        String safeExt = safeDlExt(ext);
        File dir = getOfflineDir();
        File finalFile = new File(dir, safeId + "." + safeExt);
        if (finalFile.exists() && finalFile.length() > 100000L) {
            JSObject ok = new JSObject();
            ok.put("id", id);
            ok.put("path", "file://" + finalFile.getAbsolutePath());
            ok.put("sizeBytes", finalFile.length());
            mainHandler.post(() -> emitExoEvent("dlDone", ok));
            return;
        }
        if (DL_CANCELS.containsKey(id)) return;
        AtomicBoolean cancelFlag = new AtomicBoolean(false);
        DL_CANCELS.put(id, cancelFlag);
        mainHandler.post(() -> emitDl(id, "queued", 0, 0, 0));
        DlService.update(this, name, -1);
        DL_QUEUE.execute(() -> {
            File partFile = new File(dir, safeId + "." + safeExt + ".part");
            try {
                fetchWithResume(id, dlUrl, name, partFile, cancelFlag);
                if (finalFile.exists()) finalFile.delete();
                if (!partFile.renameTo(finalFile)) throw new DlStop("Dosya kaydedilemedi");
                DL_CANCELS.remove(id);
                JSObject ok = new JSObject();
                ok.put("id", id);
                ok.put("path", "file://" + finalFile.getAbsolutePath());
                ok.put("sizeBytes", finalFile.length());
                mainHandler.post(() -> emitExoEvent("dlDone", ok));
            } catch (Exception e) {
                DL_CANCELS.remove(id);
                if (cancelFlag.get()) {
                    if (partFile.exists()) partFile.delete();
                    JSObject c = new JSObject(); c.put("id", id);
                    mainHandler.post(() -> emitExoEvent("dlCanceled", c));
                } else {
                    /* inen kısım durur, sonra kaldığı yerden sürdürülür */
                    JSObject err = new JSObject();
                    err.put("id", id);
                    err.put("mb", partFile.exists() ? mb(partFile.length()) : 0);
                    err.put("message", e instanceof DlStop ? e.getMessage() : "İnternet bağlantısı kurulamadı");
                    mainHandler.post(() -> emitExoEvent("dlError", err));
                }
            } finally {
                if (DL_CANCELS.isEmpty()) DlService.stop(this);
            }
        });
    }

    /* kullanıcıya olduğu gibi gösterilecek, yeniden denemenin işe yaramadığı durumlar */
    private static class DlStop extends IOException { DlStop(String m) { super(m); } }

    private static double mb(long b) { return Math.round(b / 10485.76) / 100.0; }

    private void emitDl(String id, String status, int pct, long done, long total) {
        JSObject p = new JSObject();
        p.put("id", id);
        p.put("status", status);
        p.put("pct", pct);
        p.put("mb", mb(done));
        p.put("totalMb", total > 0 ? mb(total) : 0);
        emitExoEvent("dlProgress", p);
    }

    static long[] DL_WAIT = { 2000L, 4000L, 8000L, 15000L, 30000L, 30000L, 60000L, 60000L, 60000L, 60000L };

    /* bağlantı koparsa bekler ve dosyanın kalan kısmını ister; inen kısım silinmez */
    void fetchWithResume(String id, String dlUrl, String name, File part, AtomicBoolean cancel) throws IOException {
        int fails = 0, restarts = 0;
        long total = -1, lastEmit = 0;
        while (true) {
            if (cancel.get()) throw new IOException("CANCELED");
            long done = part.exists() ? part.length() : 0, from = done;
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream fos = null;
            try {
                URL current = new URL(dlUrl);
                int code;
                for (int hop = 0; ; hop++) {
                    conn = (HttpURLConnection) current.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "IPTVSmartersPlayer");
                    conn.setRequestProperty("Accept-Encoding", "identity");
                    if (done > 0) conn.setRequestProperty("Range", "bytes=" + done + "-");
                    code = conn.getResponseCode();
                    String loc = conn.getHeaderField("Location");
                    if (code < 300 || code > 308 || code == 304 || loc == null || loc.isEmpty() || hop >= 8) break;
                    conn.disconnect();
                    current = new URL(current, loc);
                }
                if (code == 416) {
                    /* dosya zaten bütünse sunucu "aralık yok" der */
                    String cr = conn.getHeaderField("Content-Range");
                    long all = cr != null && cr.contains("/") ? num(cr.substring(cr.lastIndexOf('/') + 1)) : -1;
                    if (all > 0 && all == done) return;
                    part.delete();
                    if (++restarts > 2) throw new DlStop("Sunucu dosyayı vermedi");
                    continue;
                }
                if (code == 404 || code == 410) throw new DlStop("Dosya sunucuda bulunamadı");
                if (code < 200 || code >= 300) throw new IOException("HTTP " + code);
                boolean append = code == 206 && done > 0;
                if (!append && done > 0) {
                    /* sunucu kaldığı yerden vermiyor: baştan başlamak gerekiyor */
                    if (++restarts > 2) throw new DlStop("Sunucu indirmeyi yarıda kesiyor ve kaldığı yerden sürdürmeye izin vermiyor");
                    done = from = 0;
                }
                long len = conn.getContentLengthLong();
                total = len > 0 ? done + len : -1;
                if (len > 0 && part.getParentFile().getUsableSpace() < len + 50L * 1024 * 1024)
                    throw new DlStop("Yer yetmiyor. " + (len / 1048576L) + " MB daha gerekiyor");
                in = conn.getInputStream();
                fos = new FileOutputStream(part, append);
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) != -1) {
                    if (cancel.get()) throw new IOException("CANCELED");
                    try { fos.write(buf, 0, n); }
                    catch (IOException w) { throw new DlStop("Dosya yazılamadı, yer dolmuş olabilir"); }
                    done += n;
                    if (fails > 0 && done - from > 1048576L) fails = 0;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit >= 450) {
                        lastEmit = now;
                        final int pct = total > 0 ? (int) Math.min(99, done * 100L / total) : -1;
                        final long d = done, tt = total;
                        mainHandler.post(() -> emitDl(id, "downloading", pct, d, tt));
                        DlService.update(this, name, pct);
                    }
                }
                fos.flush();
                if (total > 0 && done < total) throw new IOException("Bağlantı erken kapandı");
                if (done < 100000L) throw new DlStop("Sunucu dosya yerine boş yanıt verdi");
                return;
            } catch (DlStop e) {
                throw e;
            } catch (IOException e) {
                if (cancel.get()) throw e;
                if (fails >= DL_WAIT.length) {
                    String m = String.valueOf(e.getMessage());
                    throw m.startsWith("HTTP ") ? new DlStop("Sunucu izin vermedi (" + m + "). Aynı anda başka bir yayın açık olabilir") : e;
                }
                long until = System.currentTimeMillis() + DL_WAIT[fails++];
                final long d = part.exists() ? part.length() : 0, tt = total;
                mainHandler.post(() -> emitDl(id, "waiting", tt > 0 ? (int) Math.min(99, d * 100L / tt) : -1, d, tt));
                while (System.currentTimeMillis() < until && !cancel.get()) {
                    try { Thread.sleep(200); } catch (InterruptedException ignored) {}
                }
            } finally {
                if (fos != null) { try { fos.close(); } catch (IOException ignored) {} }
                if (in != null) { try { in.close(); } catch (IOException ignored) {} }
                if (conn != null) { try { conn.disconnect(); } catch (Exception ignored) {} }
            }
        }
    }

    private static long num(String s) { try { return Long.parseLong(s.trim()); } catch (Exception e) { return -1; } }

    /* uygulama arkadayken ve ekran kapalıyken de indirme sürsün */
    public static class DlService extends android.app.Service {
        private static volatile boolean on = false;
        private static volatile String title = "";
        private static volatile int pct = -1, shown = -2;
        private static final String CH = "indirme";
        private android.os.PowerManager.WakeLock cpu;
        private android.net.wifi.WifiManager.WifiLock wifi;

        static void update(android.content.Context c, String name, int p) {
            title = name == null || name.isEmpty() ? "Video" : name;
            pct = p;
            android.content.Context app = c.getApplicationContext();
            try {
                if (!on) {
                    on = true; shown = p;
                    Intent i = new Intent(app, DlService.class);
                    if (Build.VERSION.SDK_INT >= 26) app.startForegroundService(i); else app.startService(i);
                } else if (shown != p) {
                    shown = p;
                    ((android.app.NotificationManager) app.getSystemService(NOTIFICATION_SERVICE)).notify(7, note(app));
                }
            } catch (Exception e) { on = false; }
        }

        static void stop(android.content.Context c) {
            on = false;
            try { c.getApplicationContext().stopService(new Intent(c.getApplicationContext(), DlService.class)); } catch (Exception ignored) {}
        }

        private static android.app.Notification note(android.content.Context c) {
            android.app.Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new android.app.Notification.Builder(c, CH) : new android.app.Notification.Builder(c);
            Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
            return b.setSmallIcon(android.R.drawable.stat_sys_download)
                .setContentTitle(title)
                .setContentText(pct >= 0 ? "İndiriliyor, %" + pct : "İndiriliyor")
                .setProgress(100, Math.max(0, pct), pct < 0)
                .setOngoing(true).setOnlyAlertOnce(true)
                .setContentIntent(android.app.PendingIntent.getActivity(c, 0, open, Build.VERSION.SDK_INT >= 23 ? android.app.PendingIntent.FLAG_IMMUTABLE : 0))
                .build();
        }

        @Override public void onCreate() {
            super.onCreate();
            if (Build.VERSION.SDK_INT >= 26)
                ((android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(
                    new android.app.NotificationChannel(CH, "İndirmeler", android.app.NotificationManager.IMPORTANCE_LOW));
            try {
                if (Build.VERSION.SDK_INT >= 29) startForeground(7, note(this), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
                else startForeground(7, note(this));
            } catch (Exception e) { stopSelf(); return; }
            try {
                cpu = ((android.os.PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "ogplayer:indirme");
                cpu.acquire(6 * 3600000L);
                wifi = ((android.net.wifi.WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE)).createWifiLock(android.net.wifi.WifiManager.WIFI_MODE_FULL_HIGH_PERF, "ogplayer:indirme");
                wifi.acquire();
            } catch (Exception ignored) {}
        }

        @Override public int onStartCommand(Intent i, int flags, int id) { return START_NOT_STICKY; }
        @Override public android.os.IBinder onBind(Intent i) { return null; }
        @Override public void onDestroy() {
            on = false;
            try { if (cpu != null && cpu.isHeld()) cpu.release(); } catch (Exception ignored) {}
            try { if (wifi != null && wifi.isHeld()) wifi.release(); } catch (Exception ignored) {}
            super.onDestroy();
        }
    }

    void cancelOfflineDownload(String id) {
        AtomicBoolean flag = DL_CANCELS.get(id);
        if (flag != null) flag.set(true);
    }

    void deleteOfflineDownload(String id) {
        cancelOfflineDownload(id);
        String prefix = safeDlId(id) + ".";
        File dir = getOfflineDir();
        File[] list = dir.listFiles();
        if (list != null) {
            for (File f : list) {
                if (f.getName().startsWith(prefix)) f.delete();
            }
        }
    }

    JSObject listOfflineDownloads() {
        JSObject ret = new JSObject();
        File dir = getOfflineDir();
        long freeMb = 0;
        try {
            StatFs sf = new StatFs(dir.getAbsolutePath());
            freeMb = (sf.getAvailableBlocksLong() * sf.getBlockSizeLong()) / (1024L * 1024L);
        } catch (Exception ignored) {}
        ret.put("freeMb", freeMb);
        JSObject run = new JSObject();
        for (String k : DL_CANCELS.keySet()) run.put(k, 1);
        ret.put("running", run);
        JSObject files = new JSObject();
        File[] list = dir.listFiles();
        if (list != null) {
            for (File f : list) {
                String name = f.getName();
                if (!f.isFile() || name.endsWith(".part")) continue;
                int dot = name.lastIndexOf('.');
                String key = dot > 0 ? name.substring(0, dot) : name;
                JSObject info = new JSObject();
                info.put("path", "file://" + f.getAbsolutePath());
                info.put("sizeBytes", f.length());
                files.put(key, info);
            }
        }
        ret.put("files", files);
        return ret;
    }

    @CapacitorPlugin(name = "OGNative")
    public static class OGNativePlugin extends Plugin {

        @Override
        public void load() {
            pluginInstance = this;
            super.load();
        }

        void emitEvent(JSObject data) {
            notifyListeners("exoEvent", data);
        }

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
            ret.put("exo", true);
            ret.put("apkInstaller", true);
            ret.put("offline", true);
            call.resolve(ret);
        }

        @PluginMethod
        public void dlStart(PluginCall call) {
            String id = call.getString("id", "");
            String url = call.getString("url", "");
            String ext = call.getString("ext", "mp4");
            MainActivity act = instance;
            if (act != null && !id.isEmpty() && !url.isEmpty()) {
                act.startOfflineDownload(id, url, ext, call.getString("name", ""));
            }
            call.resolve();
        }

        @PluginMethod
        public void dlCancel(PluginCall call) {
            String id = call.getString("id", "");
            MainActivity act = instance;
            if (act != null && !id.isEmpty()) act.cancelOfflineDownload(id);
            call.resolve();
        }

        @PluginMethod
        public void dlDelete(PluginCall call) {
            String id = call.getString("id", "");
            MainActivity act = instance;
            if (act != null && !id.isEmpty()) act.deleteOfflineDownload(id);
            call.resolve();
        }

        @PluginMethod
        public void dlList(PluginCall call) {
            MainActivity act = instance;
            if (act != null) call.resolve(act.listOfflineDownloads());
            else call.resolve(new JSObject());
        }

        @PluginMethod
        public void installApk(PluginCall call) {
            String url = call.getString("url", "");
            MainActivity act = instance;
            if (act != null && !url.isEmpty()) {
                act.downloadAndInstallApk(url);
            }
            call.resolve();
        }

        @PluginMethod
        public void exoPlay(PluginCall call) {
            String url = call.getString("url", "");
            String altUrl = call.getString("altUrl", "");
            String title = call.getString("title", "");
            String sub = call.getString("sub");
            if (sub == null) sub = call.getString("subtitle", "");
            String chNo = call.getString("chNo", "");
            String epgCur = call.getString("epgCur", "");
            String epgNext = call.getString("epgNext", "");
            double epgPct = call.getDouble("epgPct", 0.0);
            Boolean liveOpt = call.getBoolean("isLive");
            if (liveOpt == null) liveOpt = call.getBoolean("live", true);
            boolean isLive = Boolean.TRUE.equals(liveOpt);
            boolean isFav = Boolean.TRUE.equals(call.getBoolean("isFav", false));
            String aspect = call.getString("aspect", "fill");
            String buf = call.getString("buf", "high");
            Boolean miniOpt = call.getBoolean("mini");
            boolean mini = miniOpt != null ? Boolean.TRUE.equals(miniOpt) : !Boolean.TRUE.equals(call.getBoolean("full", true));
            double left = call.getDouble("left", 0.0);
            double top = call.getDouble("top", 0.0);
            double width = call.getDouble("width", 0.0);
            double height = call.getDouble("height", 0.0);
            double vw = call.getDouble("vw", 0.0);
            double vh = call.getDouble("vh", 0.0);
            long resumeMs = Math.round(call.getDouble("resumeSec", 0.0) * 1000.0);

            MainActivity act = instance;
            if (act != null && !url.isEmpty()) {
                final String finalSub = sub;
                nextDlId = call.getString("dlId", "");
                nextLogo = call.getString("logo", "");
                nextTitle = call.getString("shown", "");
                nextHasNext = Boolean.TRUE.equals(call.getBoolean("hasNext", false));
                nextDlState = call.getString("dlState", "");
                act.runOnUiThread(() -> act.startExoPlay(url, altUrl, title, finalSub, chNo, epgCur, epgNext, epgPct, isLive, isFav, aspect, buf, mini, left, top, width, height, vw, vh, resumeMs));
            }
            call.resolve();
        }

        @PluginMethod
        public void exoUpdateBounds(PluginCall call) {
            boolean mini = Boolean.TRUE.equals(call.getBoolean("mini", true));
            double left = call.getDouble("left", 0.0);
            double top = call.getDouble("top", 0.0);
            double width = call.getDouble("width", 0.0);
            double height = call.getDouble("height", 0.0);
            double vw = call.getDouble("vw", 0.0);
            double vh = call.getDouble("vh", 0.0);
            MainActivity act = instance;
            if (act != null) {
                act.runOnUiThread(() -> act.applyExoLayout(mini, left, top, width, height, vw, vh));
            }
            call.resolve();
        }

        @PluginMethod
        public void exoSetFullscreen(PluginCall call) {
            boolean full = Boolean.TRUE.equals(call.getBoolean("full", true));
            double left = call.getDouble("left", 0.0);
            double top = call.getDouble("top", 0.0);
            double width = call.getDouble("width", 0.0);
            double height = call.getDouble("height", 0.0);
            double vw = call.getDouble("vw", 0.0);
            double vh = call.getDouble("vh", 0.0);
            MainActivity act = instance;
            if (act != null) {
                act.runOnUiThread(() -> act.setExoFullscreenMode(full, left, top, width, height, vw, vh));
            }
            call.resolve();
        }

        @PluginMethod
        public void exoStop(PluginCall call) {
            MainActivity act = instance;
            if (act != null) {
                act.runOnUiThread(act::stopExo);
            }
            call.resolve();
        }
    }
}
