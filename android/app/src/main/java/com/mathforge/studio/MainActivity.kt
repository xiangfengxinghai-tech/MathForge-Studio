package com.mathforge.studio

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import com.mathforge.studio.databinding.ActivityMainBinding

/**
 * 数绘工坊 MathForge Studio — Android 主界面 Activity
 * 1. 严格适配状态栏 / 挖孔刘海 / 导航栏 / 软键盘 (IME) 安全区，绝不与系统状态栏或输入法重叠
 * 2. 启动时全屏展示定制品牌封面（@drawable/app_cover），引擎就绪后平滑淡出（轻触可跳过）
 * 3. 使用 Jetpack WebViewAssetLoader 100% 离线托管本地核心数学/2D/3D/知识库/AI 引擎
 */
class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private lateinit var nativeBridge: MathNativeBridge
    private var splashDismissed = false
    private var lastBackExitTs = 0L

    private fun dismissSplashCover() {
        if (splashDismissed) return
        splashDismissed = true
        binding.splashCover.animate()
            .alpha(0f)
            .setDuration(360L)
            .withEndAction { binding.splashCover.visibility = View.GONE }
            .start()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.parseColor("#0B101B")),
            navigationBarStyle = SystemBarStyle.dark(Color.parseColor("#0B101B"))
        )
        super.onCreate(savedInstanceState)

        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        // 保持 WebView 触感反馈通道可用，由前端顶部「按键震动」开关统一按需控制
        binding.webView.isHapticFeedbackEnabled = true

        // Ensure bright white status bar icons on our dark obsidian top bar
        val insetsCtrl = WindowCompat.getInsetsController(window, window.decorView)
        insetsCtrl.isAppearanceLightStatusBars = false
        insetsCtrl.isAppearanceLightNavigationBars = false

        // Allow tapping splash cover to enter immediately
        binding.splashCover.setOnClickListener { dismissSplashCover() }

        // Apply systemBars + displayCutout + IME (soft keyboard) insets onto the WRAPPER FrameLayout
        // so WebView renders cleanly below the status bar AND shrinks above the keyboard when typing!
        ViewCompat.setOnApplyWindowInsetsListener(binding.webContainer) { v, insets ->
            val safeBars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            val bottomPad = maxOf(safeBars.bottom, ime.bottom)
            v.setPadding(safeBars.left, safeBars.top, safeBars.right, bottomPad)
            WindowInsetsCompat.CONSUMED
        }
        ViewCompat.requestApplyInsets(binding.webContainer)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        nativeBridge = MathNativeBridge(this, binding.webView)

        binding.webView.apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.builtInZoomControls = false
            settings.displayZoomControls = false
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            setBackgroundColor(0xFF0B101B.toInt())

            addJavascriptInterface(nativeBridge, "AndroidBridge")

            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClientCompat() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun onPageFinished(view: WebView, url: String?) {
                    super.onPageFinished(view, url)
                    binding.splashCover.postDelayed({ dismissSplashCover() }, 950L)
                }
            }

            // Pass native=1 so web splash defers cleanly to the native full-bleed cover
            loadUrl("https://appassets.androidplatform.net/assets/www/index.html?native=1")
        }

        // Let mobile overlays / formula drawers / page history handle Back press reliably on Android 13-15
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                binding.webView.evaluateJavascript(
                    "(function(){try{return (window.MathForgeMobile && window.MathForgeMobile.handleBack()) ? 'handled' : 'exit';}catch(e){return 'exit';}})()"
                ) { result ->
                    if (result != "\"handled\"") {
                        val now = System.currentTimeMillis()
                        if (now - lastBackExitTs < 2000L) {
                            finish()
                        } else {
                            lastBackExitTs = now
                            nativeBridge.showToast("再按一次返回退出数绘工坊")
                        }
                    }
                }
            }
        })
    }

    override fun onDestroy() {
        binding.webView.removeJavascriptInterface("AndroidBridge")
        binding.webView.destroy()
        super.onDestroy()
    }
}
