package com.mathforge.studio

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Environment
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.MediaStore
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream

/**
 * 原生 Android 能力桥接类，暴露给移动端数学键盘与 2D/3D 建模器调用。
 */
class MathNativeBridge(
    private val context: Context,
    private val webView: WebView
) {
    private var currentToast: Toast? = null

    @Suppress("DEPRECATION")
    private fun fallbackVibrate(durationMs: Long) {
        try {
            val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                vm?.defaultVibrator
            } else {
                context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
            if (vibrator == null || !vibrator.hasVibrator()) return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                vibrator.vibrate(durationMs)
            }
        } catch (_: Throwable) {
            // Ignore when device has no vibrator or permission denied
        }
    }

    /** 轻触按键触感震动（仅在前端开启按键震动开关后调用） */
    @JavascriptInterface
    fun vibrateKey() {
        webView.post {
            try {
                val ok = webView.performHapticFeedback(
                    HapticFeedbackConstants.KEYBOARD_TAP,
                    HapticFeedbackConstants.FLAG_IGNORE_VIEW_SETTING
                )
                if (!ok) fallbackVibrate(12L)
            } catch (_: Throwable) {
                fallbackVibrate(12L)
            }
        }
    }

    /** 显示原生 Toast 提示（自动取消上一条，杜绝排队延迟） */
    @JavascriptInterface
    fun showToast(message: String) {
        webView.post {
            currentToast?.cancel()
            val toast = Toast.makeText(context, message, Toast.LENGTH_SHORT)
            currentToast = toast
            toast.show()
        }
    }

    /** 将 2D/3D 模型高清 PNG 截图保存到系统相册 Pictures/MathForge */
    @JavascriptInterface
    fun saveImageToGallery(base64DataUrl: String, fileName: String) {
        try {
            val pureBase64 = base64DataUrl.substringAfter("base64,", base64DataUrl)
            val bytes = Base64.decode(pureBase64, Base64.DEFAULT)
            val safeName = if (fileName.endsWith(".png")) fileName else "$fileName.png"

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, safeName)
                    put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                    put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/MathForge")
                }
                val uri = context.contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                if (uri != null) {
                    context.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    showToast("已保存高清图像到相册 Pictures/MathForge")
                    return
                }
            }
            val dir = context.getExternalFilesDir(Environment.DIRECTORY_PICTURES) ?: context.cacheDir
            val outFile = File(dir, safeName)
            FileOutputStream(outFile).use { it.write(bytes) }
            showToast("图像已保存: ${outFile.name}")
        } catch (e: Exception) {
            showToast("保存失败: ${e.localizedMessage}")
        }
    }

    /** 导出并调用系统分享 Wavefront .OBJ 三维模型文件 */
    @JavascriptInterface
    fun shareObjModel(objContent: String, fileName: String) {
        try {
            val exportDir = File(context.cacheDir, "exports").apply { mkdirs() }
            val safeName = if (fileName.endsWith(".obj")) fileName else "$fileName.obj"
            val outFile = File(exportDir, safeName)
            outFile.writeText(objContent, Charsets.UTF_8)

            val uri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                outFile
            )
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, "数绘工坊 3D 数学模型 ($safeName)")
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            webView.post {
                context.startActivity(Intent.createChooser(shareIntent, "导出/分享 3D 模型 (.OBJ)"))
            }
        } catch (e: Exception) {
            showToast("导出 OBJ 失败: ${e.localizedMessage}")
        }
    }

    /** 分享 LaTeX 公式或分步解析文本 */
    @JavascriptInterface
    fun shareText(title: String, text: String) {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, title)
            putExtra(Intent.EXTRA_TEXT, text)
        }
        webView.post {
            context.startActivity(Intent.createChooser(intent, title))
        }
    }

    @JavascriptInterface
    fun getDeviceInfo(): String = "Android ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})"
}
