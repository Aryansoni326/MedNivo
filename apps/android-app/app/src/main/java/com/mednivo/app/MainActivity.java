package com.mednivo.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.location.LocationManagerCompat;
import androidx.core.os.CancellationSignal;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class MainActivity extends AppCompatActivity {

    private static final String LIVE_APP_URL = "https://aryansoni326.github.io/MedNivo/";
    private static final String LIVE_APP_HOST = "aryansoni326.github.io";
    private static final String APP_ORIGIN = "https://appassets.androidplatform.net";
    private WebView webView;
    private ValueCallback<Uri[]> fileUploadCallback;
    private boolean hasFallenBackToOffline = false;

    private PermissionRequest pendingWebPermissionRequest;
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingSpeechLang;
    private boolean pendingNativeLocationRequest = false;
    private CancellationSignal locationCancelSignal;

    private SpeechRecognizer speechRecognizer;

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (fileUploadCallback == null) return;
                Uri[] results = null;
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    Intent data = result.getData();
                    if (data.getClipData() != null) {
                        int count = data.getClipData().getItemCount();
                        results = new Uri[count];
                        for (int i = 0; i < count; i++) {
                            results[i] = data.getClipData().getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        results = new Uri[]{data.getData()};
                    }
                }
                fileUploadCallback.onReceiveValue(results);
                fileUploadCallback = null;
            });

    private final ActivityResultLauncher<String[]> permissionLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestMultiplePermissions(), (Map<String, Boolean> grants) -> {
                if (pendingWebPermissionRequest != null) {
                    PermissionRequest req = pendingWebPermissionRequest;
                    pendingWebPermissionRequest = null;
                    List<String> grantedResources = new ArrayList<>();
                    for (String res : req.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)
                                && Boolean.TRUE.equals(grants.get(Manifest.permission.CAMERA))) {
                            grantedResources.add(res);
                        } else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)
                                && Boolean.TRUE.equals(grants.get(Manifest.permission.RECORD_AUDIO))) {
                            grantedResources.add(res);
                        }
                    }
                    if (!grantedResources.isEmpty()) {
                        req.grant(grantedResources.toArray(new String[0]));
                    } else {
                        req.deny();
                    }
                }

                boolean locGranted = Boolean.TRUE.equals(grants.get(Manifest.permission.ACCESS_FINE_LOCATION))
                        || Boolean.TRUE.equals(grants.get(Manifest.permission.ACCESS_COARSE_LOCATION));

                if (pendingGeoCallback != null) {
                    pendingGeoCallback.invoke(pendingGeoOrigin, locGranted, false);
                    pendingGeoCallback = null;
                    pendingGeoOrigin = null;
                }

                if (pendingNativeLocationRequest) {
                    pendingNativeLocationRequest = false;
                    if (locGranted) {
                        fetchNativeLocationOnUi();
                    } else {
                        dispatchNativeLocationError("PERMISSION_DENIED");
                    }
                }

                if (pendingSpeechLang != null) {
                    String lang = pendingSpeechLang;
                    pendingSpeechLang = null;
                    if (Boolean.TRUE.equals(grants.get(Manifest.permission.RECORD_AUDIO))) {
                        startNativeSpeechOnUi(lang);
                    } else {
                        dispatchSpeechError();
                    }
                }
            });

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout rootContainer = new FrameLayout(this);
        rootContainer.setBackgroundColor(0xFFFFFFFF);

        webView = new WebView(this);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setBackgroundColor(0xFFFFFFFF);
        rootContainer.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
        setContentView(rootContainer);

        WindowInsetsControllerCompat insetsController =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(true);
            insetsController.setAppearanceLightNavigationBars(true);
        }

        // Prevent WebView content from overlapping Android status bar, camera cutout, or nav bar
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            int bottomPad = Math.max(bars.bottom, ime.bottom);
            v.setPadding(bars.left, bars.top, bars.right, bottomPad);
            return WindowInsetsCompat.CONSUMED;
        });

        WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setGeolocationEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setUserAgentString(settings.getUserAgentString() + " MedNivoApp/1.1");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        }

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new SpeechBridge(), "MedNivoAndroidSpeech");
        webView.addJavascriptInterface(new LocationBridge(), "MedNivoAndroidLocation");

        webView.setWebViewClient(new WebViewClient() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && "appassets.androidplatform.net".equals(uri.getHost())) {
                    return assetLoader.shouldInterceptRequest(uri);
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null) return false;
                String host = uri.getHost();
                if ("appassets.androidplatform.net".equals(host) || LIVE_APP_HOST.equals(host)) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    return true;
                } catch (Exception ignored) {
                    return false;
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request != null && request.isForMainFrame() && !hasFallenBackToOffline) {
                    hasFallenBackToOffline = true;
                    view.loadUrl(APP_ORIGIN + "/index.html");
                }
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
                super.onReceivedHttpError(view, request, errorResponse);
                if (request != null && request.isForMainFrame() && !hasFallenBackToOffline
                        && errorResponse != null && errorResponse.getStatusCode() >= 400) {
                    hasFallenBackToOffline = true;
                    view.loadUrl(APP_ORIGIN + "/index.html");
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                view.evaluateJavascript("window.MedNivoNative = true;", null);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> {
                    List<String> needed = new ArrayList<>();
                    for (String res : request.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)
                                && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                            needed.add(Manifest.permission.CAMERA);
                        } else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)
                                && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            needed.add(Manifest.permission.RECORD_AUDIO);
                        }
                    }
                    if (needed.isEmpty()) {
                        request.grant(request.getResources());
                    } else {
                        pendingWebPermissionRequest = request;
                        permissionLauncher.launch(needed.toArray(new String[0]));
                    }
                });
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                boolean hasFine = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                boolean hasCoarse = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                if (hasFine || hasCoarse) {
                    callback.invoke(origin, true, false);
                } else {
                    pendingGeoOrigin = origin;
                    pendingGeoCallback = callback;
                    permissionLauncher.launch(new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                    });
                }
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (fileUploadCallback != null) {
                    fileUploadCallback.onReceiveValue(null);
                }
                fileUploadCallback = filePathCallback;

                Intent contentIntent = new Intent(Intent.ACTION_GET_CONTENT);
                contentIntent.addCategory(Intent.CATEGORY_OPENABLE);
                contentIntent.setType("*/*");
                String[] mimeTypes = {"application/pdf", "image/*", "application/msword",
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"};
                contentIntent.putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes);

                Intent chooser = Intent.createChooser(contentIntent, "Select Prescription or Medicine Photo");
                try {
                    fileChooserLauncher.launch(chooser);
                    return true;
                } catch (Exception e) {
                    fileUploadCallback = null;
                    return false;
                }
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else if (webView != null) {
                    webView.evaluateJavascript(
                            "(function(){var b=document.querySelector('[aria-label=\"Back\"],[aria-label=\"Go back\"],[aria-label=\"Back to home\"]');if(b){b.click();return true;}return false;})()",
                            res -> {
                                if (!"true".equals(res)) {
                                    finish();
                                }
                            }
                    );
                } else {
                    finish();
                }
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(LIVE_APP_URL);
        }
    }

    public class LocationBridge {
        @JavascriptInterface
        public void requestLocation() {
            runOnUiThread(() -> {
                boolean hasFine = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                boolean hasCoarse = ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
                if (hasFine || hasCoarse) {
                    fetchNativeLocationOnUi();
                } else {
                    pendingNativeLocationRequest = true;
                    permissionLauncher.launch(new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                    });
                }
            });
        }
    }

    @SuppressLint("MissingPermission")
    private void fetchNativeLocationOnUi() {
        LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) {
            dispatchNativeLocationError("LOCATION_MANAGER_UNAVAILABLE");
            return;
        }

        if (locationCancelSignal != null) {
            locationCancelSignal.cancel();
        }
        locationCancelSignal = new CancellationSignal();

        String provider = null;
        if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            provider = LocationManager.GPS_PROVIDER;
        } else if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
            provider = LocationManager.NETWORK_PROVIDER;
        } else if (lm.isProviderEnabled(LocationManager.PASSIVE_PROVIDER)) {
            provider = LocationManager.PASSIVE_PROVIDER;
        }

        // Check fresh lastKnownLocation first (< 2 mins old) for instant fix if GPS is warming up
        Location bestLast = null;
        for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
            try {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (bestLast == null || l.getTime() > bestLast.getTime())) {
                    bestLast = l;
                }
            } catch (Exception ignored) {
            }
        }
        if (bestLast != null && (System.currentTimeMillis() - bestLast.getTime()) < 120_000L) {
            dispatchNativeLocationResult(bestLast.getLatitude(), bestLast.getLongitude(), bestLast.getAccuracy());
            return;
        }

        if (provider == null) {
            if (bestLast != null) {
                dispatchNativeLocationResult(bestLast.getLatitude(), bestLast.getLongitude(), bestLast.getAccuracy());
            } else {
                dispatchNativeLocationError("NO_LOCATION_PROVIDER_ENABLED");
            }
            return;
        }

        final Location fallbackLast = bestLast;
        LocationManagerCompat.getCurrentLocation(
                lm,
                provider,
                locationCancelSignal,
                ContextCompat.getMainExecutor(this),
                location -> {
                    if (location != null) {
                        dispatchNativeLocationResult(location.getLatitude(), location.getLongitude(), location.getAccuracy());
                    } else if (fallbackLast != null) {
                        dispatchNativeLocationResult(fallbackLast.getLatitude(), fallbackLast.getLongitude(), fallbackLast.getAccuracy());
                    } else {
                        dispatchNativeLocationError("LOCATION_NULL");
                    }
                }
        );
    }

    private void dispatchNativeLocationResult(double lat, double lng, float acc) {
        if (webView == null) return;
        String js = "if(window.__mednivoNativeLocationResolve){window.__mednivoNativeLocationResolve(" + lat + "," + lng + "," + acc + ");}";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void dispatchNativeLocationError(String reason) {
        if (webView == null) return;
        String quoted = JSONObject.quote(reason);
        String js = "if(window.__mednivoNativeLocationReject){window.__mednivoNativeLocationReject(" + quoted + ");}";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    public class SpeechBridge {
        @JavascriptInterface
        public void startListening(String bcp47Lang) {
            runOnUiThread(() -> {
                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    pendingSpeechLang = bcp47Lang;
                    permissionLauncher.launch(new String[]{Manifest.permission.RECORD_AUDIO});
                } else {
                    startNativeSpeechOnUi(bcp47Lang);
                }
            });
        }

        @JavascriptInterface
        public void stopListening() {
            runOnUiThread(MainActivity.this::stopNativeSpeechOnUi);
        }
    }

    private void startNativeSpeechOnUi(@NonNull String bcp47Lang) {
        stopNativeSpeechOnUi();
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            dispatchSpeechError();
            return;
        }
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        speechRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override public void onReadyForSpeech(Bundle params) {}
            @Override public void onBeginningOfSpeech() {}
            @Override public void onRmsChanged(float rmsdB) {}
            @Override public void onBufferReceived(byte[] buffer) {}
            @Override public void onEndOfSpeech() {}
            @Override public void onEvent(int eventType, Bundle params) {}

            @Override
            public void onError(int error) {
                dispatchSpeechError();
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty()) {
                    dispatchSpeechResult(matches.get(0), false);
                }
            }

            @Override
            public void onResults(Bundle results) {
                ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty()) {
                    dispatchSpeechResult(matches.get(0), true);
                } else {
                    dispatchSpeechError();
                }
            }
        });

        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, bcp47Lang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, bcp47Lang);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        speechRecognizer.startListening(intent);
    }

    private void stopNativeSpeechOnUi() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
                speechRecognizer.destroy();
            } catch (Exception ignored) {
            }
            speechRecognizer = null;
        }
    }

    private void dispatchSpeechResult(String text, boolean isFinal) {
        if (webView == null) return;
        String quoted = JSONObject.quote(text);
        String js = "if(window.__mednivoOnSpeechResult){window.__mednivoOnSpeechResult(" + quoted + "," + isFinal + ");}";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void dispatchSpeechError() {
        if (webView == null) return;
        String js = "if(window.__mednivoOnSpeechError){window.__mednivoOnSpeechError();}";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (locationCancelSignal != null) {
            locationCancelSignal.cancel();
        }
        stopNativeSpeechOnUi();
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
