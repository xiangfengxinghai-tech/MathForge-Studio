# MathForge Studio — Android 手机端资源同步与 APK 编译脚本
param([switch]$SyncOnly)
$ErrorActionPreference = "Stop"

$androidDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $androidDir
$coreDir = Join-Path $rootDir "core"
$engineDst = Join-Path $androidDir "app\src\main\assets\www\engine"

Write-Host "[1/2] 同步核心数学与 2D/3D 引擎到 android\app\src\main\assets\www\engine ..."
New-Item -ItemType Directory -Force -Path $engineDst | Out-Null
Copy-Item -Path (Join-Path $coreDir "*") -Destination $engineDst -Force
Write-Host "核心引擎同步完成！" -ForegroundColor Green

if ($SyncOnly) {
    exit 0
}

Write-Host "[2/2] 检查本机 JDK 17 与 Android SDK 环境 ..."
$javaCmd = Get-Command java -ErrorAction SilentlyContinue
$gradleCmd = Get-Command gradle -ErrorAction SilentlyContinue
$sdkPath = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { Join-Path $env:LOCALAPPDATA "Android\Sdk" }

if (-not $javaCmd -or -not (Test-Path $sdkPath)) {
    Write-Host ""
    Write-Host "提示：当前电脑尚未安装 JDK 17 或 Android SDK，无法在命令行直接打出 APK。" -ForegroundColor Yellow
    Write-Host "推荐使用以下任一方式编译安装到安卓手机："
    Write-Host "  方式 1（最简单）：安装 Android Studio，点击 File -> Open 选择本 android 文件夹，连上手机点击 Run (绿色三角) 或 Build -> Build APK(s)。"
    Write-Host "  方式 2（命令行一键安装）："
    Write-Host "    winget install Google.AndroidStudio"
    Write-Host "    winget install EclipseAdoptium.Temurin.17.JDK"
    exit 0
}

if (-not (Test-Path (Join-Path $androidDir "local.properties"))) {
    $escapedSdk = $sdkPath.Replace("\", "\\")
    Set-Content -Path (Join-Path $androidDir "local.properties") -Value "sdk.dir=$escapedSdk" -Encoding ASCII
}

if ($gradleCmd) {
    Push-Location $androidDir
    try {
        & gradle assembleDebug
        Write-Host "APK 构建完成：app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor Green
    } finally {
        Pop-Location
    }
} else {
    Write-Host "已检测到 JDK 与 Android SDK，请在 Android Studio 中打开本目录点击 Build -> Build APK(s) 生成安装包。" -ForegroundColor Cyan
}
