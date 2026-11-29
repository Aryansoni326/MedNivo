# Keep MedNivo JS interfaces
-keepattributes *Annotation*
-keepclassmembers class com.mednivo.app.MainActivity$SpeechBridge {
    @android.webkit.JavascriptInterface <methods>;
}
