# 数绘工坊 MathForge Studio — Android 手机端工程与封面资产

本目录包含 **Android 手机端完整原生工程（Kotlin + Material 3 + Jetpack WebViewAssetLoader）**、**定制 App 启动封面与全套图标**，以及 **电脑预览器 & 手机免编译无线安装助手**。

## 1. 定制品牌封面与图标资产 (`design/` & `res/`)

- **高清 App 启动封面 (9:16)**：`design/app_cover_1080x1920.png`（已同步嵌入 `app/src/main/res/drawable-nodpi/app_cover.png` 与移动端 `assets/app_cover.png`）
- **高清 App 桌面图标 (1:1)**：`design/app_icon_1024x1024.png`
- **Android 全分辨率图标**：已自动裁切生成 `mipmap-mdpi` (48px)、`mipmap-hdpi` (72px)、`mipmap-xhdpi` (96px)、`mipmap-xxhdpi` (144px)、`mipmap-xxxhdpi` (192px) 的方形/圆形双版图标，以及 Android 8–15 自适应图标 `mipmap-anydpi-v26/ic_launcher.xml`。
- **原生启动封面页**：`MainActivity.kt` 与 `activity_main.xml` 启动时全屏展示 `@drawable/app_cover`，引擎加载完毕后平滑淡出（轻触可立即进入）。

## 2. 如何立即体验并安装到安卓手机（三种方式）

### 方式一：30 秒免编译直接安装到手机桌面（最快捷）
1. 确保安卓手机和电脑连接在同一 Wi-Fi 下。
2. 双击运行本目录下的 **`手机无线安装助手.exe`**（首次如弹出 Windows 防火墙提示，点击「允许访问」）。
3. 用安卓手机浏览器（Chrome / Edge / 系统浏览器）打开显示的局域网网址 `http://192.168.x.x:8765/`。
4. 点击浏览器菜单 **「添加到主屏幕 / 安装应用」**，即可把带专属图标与启动封面的全屏离线 App 装到手机桌面（内置 Service Worker，装完后断网也能离线用）。

### 方式二：电脑直接预览手机端界面与启动封面
- 直接双击打开本目录下的 **`手机端效果预览.html`**，即可在电脑浏览器中以仿真手机边框实时体验启动封面动画、初高中/大学模式、2D 自动交点、3D 曲面与 68 词条 AI 导师。

### 方式三：编译原生 `.apk` 安装包
- **本地 Android Studio 编译**：安装 [Android Studio](https://developer.android.com/studio) 后，点击 **File → Open** 选择本 `android` 文件夹，等待 Gradle 同步完成，点击 **Run ▶**（USB 连接手机直装）或 **Build → Build Bundle(s) / APK(s) → Build APK(s)** 生成 `app/build/outputs/apk/debug/app-debug.apk`。
- **GitHub Actions 云端零环境编译**：本目录已附带 `.github/workflows/build-android-apk.yml`，将 `android` 文件夹推送到 GitHub 仓库后，可在 Actions 页面直接下载自动编好的 `MathForge-Studio-Android-APK`！
