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
    private TextView hudLiveBadge;
    private LinearLayout hudSeekRow;
    private SeekBar hudSeek;
    private TextView hudTime;
    private TextView hudDur;
    private TextView btnPlayPause;
    private TextView btnPrev;
    private TextView btnNext;
    private TextView btnBack10;
    private TextView btnFwd10;
    private TextView btnFmt;
    private TextView btnDl;
    private TextView btnAspect;
    private TextView btnFav;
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

    private TextView makePillBtn(String text, int bgColor, View.OnClickListener onClick) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        tv.setTypeface(Typeface.DEFAULT_BOLD);
        tv.setGravity(Gravity.CENTER);
        tv.setPadding(dp(14), dp(8), dp(14), dp(8));
        GradientDrawable gd = new GradientDrawable();
        gd.setColor(bgColor);
        gd.setCornerRadius(dp(20));
        gd.setStroke(dp(1), Color.parseColor("#33FFFFFF"));
        tv.setBackground(gd);
        tv.setClickable(true);
        tv.setFocusable(true);
        tv.setOnFocusChangeListener((v, hasFocus) -> {
            gd.setStroke(dp(hasFocus ? 2 : 1), hasFocus ? Color.WHITE : Color.parseColor("#33FFFFFF"));
            gd.setColor(hasFocus ? Color.parseColor("#FF5A3C") : bgColor);
        });
        tv.setOnClickListener(v -> {
            if (exoHudVisible) resetHudTimer();
            onClick.onClick(v);
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        lp.setMargins(dp(4), 0, dp(4), 0);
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
        FrameLayout.LayoutParams spLp = new FrameLayout.LayoutParams(dp(52), dp(52), Gravity.CENTER);
        exoSpinner.setLayoutParams(spLp);
        exoSpinner.setVisibility(View.GONE);
        exoRoot.addView(exoSpinner);

        // Error box
        exoErrBox = new LinearLayout(this);
        exoErrBox.setOrientation(LinearLayout.VERTICAL);
        exoErrBox.setGravity(Gravity.CENTER_HORIZONTAL);
        exoErrBox.setPadding(dp(22), dp(18), dp(22), dp(18));
        GradientDrawable errBg = new GradientDrawable();
        errBg.setColor(Color.parseColor("#EB0F141E"));
        errBg.setCornerRadius(dp(16));
        errBg.setStroke(dp(1), Color.parseColor("#33FFFFFF"));
        exoErrBox.setBackground(errBg);
        exoErrText = new TextView(this);
        exoErrText.setTextColor(Color.WHITE);
        exoErrText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        exoErrText.setGravity(Gravity.CENTER);
        exoErrText.setPadding(0, 0, 0, dp(12));
        exoErrBox.addView(exoErrText);
        LinearLayout errBtns = new LinearLayout(this);
        errBtns.setOrientation(LinearLayout.HORIZONTAL);
        errBtns.setGravity(Gravity.CENTER);
        errBtns.addView(makePillBtn("Tekrar Dene", Color.parseColor("#F0403F"), v -> {
            exoErrBox.setVisibility(View.GONE);
            exoRetries = 0;
            reconnectLiveStream();
        }));
        errBtns.addView(makePillBtn("TS ⇄ HLS", Color.parseColor("#C92F45"), v -> switchToAltFormat(true)));
        errBtns.addView(makePillBtn("Kapat", Color.parseColor("#33FFFFFF"), v -> {
            setWebViewHidden(false);
            emitExoEvent("close", makePosObj());
        }));
        exoErrBox.addView(errBtns);
        FrameLayout.LayoutParams errLp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER
        );
        exoErrBox.setLayoutParams(errLp);
        exoErrBox.setVisibility(View.GONE);
        exoRoot.addView(exoErrBox);

        // Fullscreen HUD
        exoHud = new FrameLayout(this);
        exoHud.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT
        ));
        exoHud.setVisibility(View.GONE);

        // Top bar
        LinearLayout topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setPadding(dp(20), dp(16), dp(20), dp(16));
        GradientDrawable topGrad = new GradientDrawable(
            GradientDrawable.Orientation.TOP_BOTTOM,
            new int[] { Color.parseColor("#CC000000"), Color.TRANSPARENT }
        );
        topBar.setBackground(topGrad);
        topBar.addView(makePillBtn("← Geri", Color.parseColor("#44000000"), v -> {
            setWebViewHidden(false);
            emitExoEvent("close", makePosObj());
        }));

        LinearLayout titleCol = new LinearLayout(this);
        titleCol.setOrientation(LinearLayout.VERTICAL);
        titleCol.setPadding(dp(12), 0, dp(12), 0);
        LinearLayout.LayoutParams tcLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        titleCol.setLayoutParams(tcLp);
        hudTitle = new TextView(this);
        hudTitle.setTextColor(Color.WHITE);
        hudTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        hudTitle.setTypeface(Typeface.DEFAULT_BOLD);
        hudTitle.setSingleLine(true);
        hudTitle.setEllipsize(TextUtils.TruncateAt.END);
        hudSub = new TextView(this);
        hudSub.setTextColor(Color.parseColor("#CCFFFFFF"));
        hudSub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        hudSub.setSingleLine(true);
        hudSub.setEllipsize(TextUtils.TruncateAt.END);
        titleCol.addView(hudTitle);
        titleCol.addView(hudSub);
        topBar.addView(titleCol);

        hudTechBadge = new TextView(this);
        hudTechBadge.setText("EXO · TS");
        hudTechBadge.setTextColor(Color.parseColor("#93C5FD"));
        hudTechBadge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        hudTechBadge.setTypeface(Typeface.DEFAULT_BOLD);
        hudTechBadge.setPadding(dp(10), dp(6), dp(10), dp(6));
        GradientDrawable techBg = new GradientDrawable();
        techBg.setColor(Color.parseColor("#551E3A8A"));
        techBg.setCornerRadius(dp(14));
        techBg.setStroke(dp(1), Color.parseColor("#6660A5FA"));
        hudTechBadge.setBackground(techBg);
        LinearLayout.LayoutParams tbLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tbLp.setMargins(0, 0, dp(6), 0);
        hudTechBadge.setLayoutParams(tbLp);
        topBar.addView(hudTechBadge);

        btnFmt = makePillBtn("TS ⇄ HLS", Color.parseColor("#44000000"), v -> switchToAltFormat(true));
        topBar.addView(btnFmt);
        btnDl = makePillBtn("⬇ İndir", Color.parseColor("#F0403F"), v -> {
            btnDl.setText("⏳ Sırada");
            emitExoEvent("dlCurrent", new JSObject());
        });
        topBar.addView(btnDl);
        topBar.addView(makePillBtn("Ses / Alt", Color.parseColor("#44000000"), v -> openTracksDialog()));
        btnAspect = makePillBtn("Tam", Color.parseColor("#44000000"), v -> cycleAspect());
        topBar.addView(btnAspect);
        exoHud.addView(topBar, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP
        ));

        // Bottom bar
        LinearLayout botWrap = new LinearLayout(this);
        botWrap.setOrientation(LinearLayout.VERTICAL);
        botWrap.setPadding(dp(20), dp(18), dp(20), dp(16));
        GradientDrawable botGrad = new GradientDrawable(
            GradientDrawable.Orientation.BOTTOM_TOP,
            new int[] { Color.parseColor("#DD000000"), Color.TRANSPARENT }
        );
        botWrap.setBackground(botGrad);

        hudSeekRow = new LinearLayout(this);
        hudSeekRow.setOrientation(LinearLayout.HORIZONTAL);
        hudSeekRow.setGravity(Gravity.CENTER_VERTICAL);
        hudSeekRow.setPadding(0, 0, 0, dp(8));
        hudTime = new TextView(this);
        hudTime.setTextColor(Color.WHITE);
        hudTime.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        hudTime.setText("0:00");
        hudSeek = new SeekBar(this);
        hudSeek.setMax(1000);
        hudSeek.setKeyProgressIncrement(20);
        hudSeek.setProgressTintList(ColorStateList.valueOf(Color.parseColor("#4C8DFF")));
        hudSeek.setThumbTintList(ColorStateList.valueOf(Color.WHITE));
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
        hudDur.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        hudDur.setText("0:00");
        hudSeekRow.addView(hudTime);
        hudSeekRow.addView(hudSeek);
        hudSeekRow.addView(hudDur);
        botWrap.addView(hudSeekRow);

        LinearLayout ctrlRow = new LinearLayout(this);
        ctrlRow.setOrientation(LinearLayout.HORIZONTAL);
        ctrlRow.setGravity(Gravity.CENTER_VERTICAL);

        hudLiveBadge = new TextView(this);
        hudLiveBadge.setText("CANLI");
        hudLiveBadge.setTextColor(Color.WHITE);
        hudLiveBadge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        hudLiveBadge.setTypeface(Typeface.DEFAULT_BOLD);
        hudLiveBadge.setPadding(dp(10), dp(4), dp(10), dp(4));
        GradientDrawable liveBg = new GradientDrawable();
        liveBg.setColor(Color.parseColor("#EF4444"));
        liveBg.setCornerRadius(dp(6));
        hudLiveBadge.setBackground(liveBg);
        LinearLayout.LayoutParams lvLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lvLp.setMargins(0, 0, dp(10), 0);
        hudLiveBadge.setLayoutParams(lvLp);
        ctrlRow.addView(hudLiveBadge);

        btnPrev = makePillBtn("◀ Önceki", Color.parseColor("#33FFFFFF"), v -> {
            JSObject d = new JSObject(); d.put("d", -1); emitExoEvent("step", d);
        });
        btnBack10 = makePillBtn("-10 sn", Color.parseColor("#33FFFFFF"), v -> {
            if (exoPlayer != null) exoPlayer.seekTo(Math.max(0, exoPlayer.getCurrentPosition() - 10000L));
        });
        btnPlayPause = makePillBtn("⏸ Duraklat", Color.parseColor("#F0403F"), v -> togglePlayPause());
        btnFwd10 = makePillBtn("+10 sn", Color.parseColor("#33FFFFFF"), v -> {
            if (exoPlayer != null) exoPlayer.seekTo(exoPlayer.getCurrentPosition() + 10000L);
        });
        btnNext = makePillBtn("Sonraki ▶", Color.parseColor("#33FFFFFF"), v -> {
            JSObject d = new JSObject(); d.put("d", 1); emitExoEvent("step", d);
        });
        ctrlRow.addView(btnPrev);
        ctrlRow.addView(btnBack10);
        ctrlRow.addView(btnPlayPause);
        ctrlRow.addView(btnFwd10);
        ctrlRow.addView(btnNext);

        View spacer = new View(this);
        spacer.setLayoutParams(new LinearLayout.LayoutParams(0, 1, 1f));
        ctrlRow.addView(spacer);
        btnFav = makePillBtn("☆ Favori", Color.parseColor("#33FFFFFF"), v -> {
            exoIsFav = !exoIsFav;
            updateFavLabel();
            emitExoEvent("fav", new JSObject());
        });
        ctrlRow.addView(btnFav);

        botWrap.addView(ctrlRow);
        exoHud.addView(botWrap, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM
        ));
        exoRoot.addView(exoHud);

        // Sleek bottom Zapping Info Banner (auto-hides after 4s, never blocks Up/Down zapping)
        exoZapBar = new LinearLayout(this);
        exoZapBar.setOrientation(LinearLayout.HORIZONTAL);
        exoZapBar.setGravity(Gravity.CENTER_VERTICAL);
        exoZapBar.setPadding(dp(16), dp(12), dp(18), dp(12));
        GradientDrawable zapBg = new GradientDrawable();
        zapBg.setColor(Color.parseColor("#EB0D173B"));
        zapBg.setCornerRadius(dp(18));
        zapBg.setStroke(dp(1), Color.parseColor("#5560A5FA"));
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

        zapBadgeNo = new TextView(this);
        zapBadgeNo.setText("1");
        zapBadgeNo.setTextColor(Color.WHITE);
        zapBadgeNo.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        zapBadgeNo.setTypeface(Typeface.DEFAULT_BOLD);
        zapBadgeNo.setGravity(Gravity.CENTER);
        zapBadgeNo.setMinWidth(dp(34));
        zapBadgeNo.setPadding(dp(8), dp(6), dp(8), dp(6));
        GradientDrawable noBg = new GradientDrawable();
        noBg.setColor(Color.parseColor("#FF5A3C"));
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
        pFill.setColor(Color.parseColor("#60A5FA"));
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
        zapHint.setText("▲▼ Kanal  ·  ◀ Ses / Altyazı  ·  OK Menü  ·  ▶ Görüntü oranı");
        zapHint.setTextColor(Color.parseColor("#93C5FD"));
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
        zapStateRight.setText("BAĞLANIYOR");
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

        FrameLayout.LayoutParams zbLp = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM
        );
        zbLp.setMargins(dp(24), 0, dp(24), dp(20));
        exoRoot.addView(exoZapBar, zbLp);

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
        String txt = "EXO · " + exoFmtLabel
            + (exoResLabel.isEmpty() ? "" : " · " + exoResLabel)
            + (exoDecLabel.isEmpty() ? "" : " · " + exoDecLabel);
        hudTechBadge.setText(txt);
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
            .setDataSourceFactory(dataSourceFactory);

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
                        zapStateRight.setText("BAĞLANIYOR");
                        zapStateRight.setTextColor(Color.parseColor("#FACC15"));
                    }
                } else if (state == Player.STATE_READY) {
                    bufferingSinceMs = 0L;
                    exoRetries = 0;
                    exoStartedThisItem = true;
                    exoSpinner.setVisibility(View.GONE);
                    exoErrBox.setVisibility(View.GONE);
                    if (zapStateRight != null) {
                        zapStateRight.setText("OYNATILIYOR");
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
                    exoErrText.setText("Yayın açılamadı (" + error.getErrorCodeName() + ").\nTekrar deneyin veya üstten TS ⇄ HLS değiştirin.");
                    exoErrBox.setVisibility(View.VISIBLE);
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

        String safeTitle = title != null ? title : "";
        hudTitle.setText(safeTitle);
        hudSub.setText(sub != null ? sub : "");
        if (zapTitle != null) {
            String initials = safeTitle.replaceAll("^(TR|DE|UK|US|FR|NL)\\s*[:|\\-]\\s*", "").trim();
            if (initials.length() > 3) initials = initials.substring(0, 3);
            zapBadgeLogo.setText(initials.isEmpty() ? "TV" : initials.toUpperCase(Locale.ROOT));
            boolean hasNo = chNo != null && !chNo.isEmpty();
            zapBadgeNo.setVisibility(hasNo ? View.VISIBLE : View.GONE);
            zapBadgeNo.setText(hasNo ? chNo : "");
            zapNoRight.setVisibility(hasNo ? View.VISIBLE : View.GONE);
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
            zapStateRight.setText("BAĞLANIYOR");
            zapStateRight.setTextColor(Color.parseColor("#FACC15"));
            zapResRight.setText("");
        }
        hudLiveBadge.setVisibility(isLive ? View.VISIBLE : View.GONE);
        hudSeekRow.setVisibility(isLive ? View.GONE : View.VISIBLE);
        btnBack10.setVisibility(isLive ? View.GONE : View.VISIBLE);
        btnFwd10.setVisibility(isLive ? View.GONE : View.VISIBLE);
        btnPrev.setVisibility(isLive ? View.VISIBLE : View.GONE);
        btnNext.setVisibility(isLive ? View.VISIBLE : View.GONE);
        if (btnFmt != null) btnFmt.setVisibility(isLive && !exoAltUrl.isEmpty() ? View.VISIBLE : View.GONE);
        if (btnDl != null) {
            boolean showDl = !isLive && url != null && !url.startsWith("file://");
            btnDl.setVisibility(showDl ? View.VISIBLE : View.GONE);
            btnDl.setText("⬇ İndir");
        }
        exoErrBox.setVisibility(View.GONE);
        exoSpinner.setVisibility(View.VISIBLE);

        applyExoAspect(aspect != null ? aspect : "fill");
        applyExoLayout(mini, left, top, width, height, vw, vh);
        exoRoot.setVisibility(View.VISIBLE);

        if (!mini) {
            playerFullscreen = true;
            setWebViewHidden(true);
            applyImmersive(this, true);
            if (isLive) {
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
        if (exoActive) emitProgress();
        exoActive = false;
        exoMini = false;
        exoCurrentUrl = "";
        exoAltUrl = "";
        bufferingSinceMs = 0L;
        hideZapBar();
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
            btnAspect.setText("cover".equals(aspect) ? "Doldur" : "contain".equals(aspect) ? "16:9" : "Tam");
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

    private void updatePlayPauseLabel() {
        if (btnPlayPause == null || exoPlayer == null) return;
        btnPlayPause.setText(exoPlayer.isPlaying() ? "⏸ Duraklat" : "▶ Oynat");
    }

    private void updateFavLabel() {
        if (btnFav == null) return;
        btnFav.setText(exoIsFav ? "★ Favoride" : "☆ Favori");
        btnFav.setTextColor(exoIsFav ? Color.parseColor("#FACC15") : Color.WHITE);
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
        if (exoHud == null || exoMini) return;
        hideZapBar();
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

    private void openTracksDialog() {
        if (exoPlayer == null) return;
        Tracks tracks = exoPlayer.getCurrentTracks();
        List<String> labels = new ArrayList<>();
        List<Runnable> actions = new ArrayList<>();

        for (Tracks.Group g : tracks.getGroups()) {
            int type = g.getType();
            if (type != C.TRACK_TYPE_AUDIO && type != C.TRACK_TYPE_TEXT) continue;
            TrackGroup tg = g.getMediaTrackGroup();
            String prefix = type == C.TRACK_TYPE_AUDIO ? "🔊 Ses: " : "💬 Altyazı: ";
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
        labels.add("💬 Altyazıyı Kapat");
        actions.add(() -> exoPlayer.setTrackSelectionParameters(
            exoPlayer.getTrackSelectionParameters().buildUpon()
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true)
                .build()
        ));

        new AlertDialog.Builder(this)
            .setTitle("Ses ve Altyazı")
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

    void startOfflineDownload(String id, String dlUrl, String ext) {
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
        AtomicBoolean cancelFlag = new AtomicBoolean(false);
        DL_CANCELS.put(id, cancelFlag);

        JSObject q = new JSObject();
        q.put("id", id);
        q.put("status", "queued");
        q.put("pct", 0);
        q.put("mb", 0);
        q.put("totalMb", 0);
        mainHandler.post(() -> emitExoEvent("dlProgress", q));

        DL_QUEUE.execute(() -> {
            if (cancelFlag.get()) {
                DL_CANCELS.remove(id);
                JSObject c = new JSObject(); c.put("id", id);
                mainHandler.post(() -> emitExoEvent("dlCanceled", c));
                return;
            }
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream fos = null;
            File partFile = new File(dir, safeId + "." + safeExt + ".part");
            try {
                URL current = new URL(dlUrl);
                int redirects = 0;
                while (true) {
                    if (cancelFlag.get()) throw new IOException("CANCELED");
                    conn = (HttpURLConnection) current.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "IPTVSmartersPlayer");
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
                if (partFile.exists()) partFile.delete();
                in = conn.getInputStream();
                fos = new FileOutputStream(partFile);
                byte[] buf = new byte[65536];
                long done = 0;
                long lastEmit = 0;
                int n;
                while ((n = in.read(buf)) != -1) {
                    if (cancelFlag.get()) throw new IOException("CANCELED");
                    fos.write(buf, 0, n);
                    done += n;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit >= 450) {
                        lastEmit = now;
                        JSObject p = new JSObject();
                        p.put("id", id);
                        p.put("status", "downloading");
                        p.put("pct", total > 0 ? (int) Math.min(99, (done * 100L) / total) : -1);
                        p.put("mb", Math.round(done / 10485.76) / 100.0);
                        p.put("totalMb", total > 0 ? Math.round(total / 10485.76) / 100.0 : 0);
                        mainHandler.post(() -> emitExoEvent("dlProgress", p));
                    }
                }
                fos.flush();
                fos.close();
                fos = null;
                in.close();
                in = null;
                conn.disconnect();
                conn = null;

                if (finalFile.exists()) finalFile.delete();
                if (!partFile.renameTo(finalFile)) {
                    throw new IOException("Dosya kaydedilemedi");
                }
                DL_CANCELS.remove(id);
                JSObject ok = new JSObject();
                ok.put("id", id);
                ok.put("path", "file://" + finalFile.getAbsolutePath());
                ok.put("sizeBytes", finalFile.length());
                mainHandler.post(() -> emitExoEvent("dlDone", ok));
            } catch (Exception e) {
                if (partFile.exists()) partFile.delete();
                DL_CANCELS.remove(id);
                if (cancelFlag.get() || "CANCELED".equals(e.getMessage())) {
                    JSObject c = new JSObject(); c.put("id", id);
                    mainHandler.post(() -> emitExoEvent("dlCanceled", c));
                } else {
                    JSObject err = new JSObject();
                    err.put("id", id);
                    err.put("message", e.getMessage() != null ? e.getMessage() : "İndirme hatası");
                    mainHandler.post(() -> emitExoEvent("dlError", err));
                }
            } finally {
                if (fos != null) { try { fos.close(); } catch (IOException ignored) {} }
                if (in != null) { try { in.close(); } catch (IOException ignored) {} }
                if (conn != null) { try { conn.disconnect(); } catch (Exception ignored) {} }
            }
        });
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
                act.startOfflineDownload(id, url, ext);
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
