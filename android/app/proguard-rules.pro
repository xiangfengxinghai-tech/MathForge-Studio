# Keep JavaScript Bridge methods intact when R8 minification runs
-keepclassmembers class com.mathforge.studio.MathNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*
