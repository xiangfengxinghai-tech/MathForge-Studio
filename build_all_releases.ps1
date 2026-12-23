param([switch]$SkipApk)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem

$proj = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $proj "dist"
New-Item -ItemType Directory -Force -Path $dist | Out-Null

Write-Host "[1/5] 同步核心引擎到 Windows & Android 工程 ..." -ForegroundColor Cyan
powershell -ExecutionPolicy Bypass -File (Join-Path $proj "windows\build_windows.ps1") | Out-Null
if ($SkipApk) {
  powershell -ExecutionPolicy Bypass -File (Join-Path $proj "android\build_apk.ps1") -SyncOnly | Out-Null
} else {
  powershell -ExecutionPolicy Bypass -File (Join-Path $proj "android\build_apk.ps1") | Out-Null
}

Write-Host "[2/5] 打包 Windows 单文件绿色版 EXE ..." -ForegroundColor Cyan
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$icoPath = Join-Path $proj "windows\src\mathforge.ico"
$winAppDir = Join-Path $proj "windows\app"
$singleExe = Join-Path $dist "数绘工坊_Windows单文件版.exe"
$cscArgs = @("/nologo", "/optimize+", "/target:winexe", "/utf8output", "/win32icon:$icoPath", "/out:$singleExe")
Get-ChildItem -Recurse -File $winAppDir | ForEach-Object {
  $rel = $_.FullName.Substring($winAppDir.Length + 1).Replace('\', '/')
  $cscArgs += "/resource:$($_.FullName),$rel"
}
$cscArgs += (Join-Path $proj "windows\src\MathForgeSingleFile.cs")
& $csc @cscArgs
if ($LASTEXITCODE -ne 0) { throw "Windows Single EXE build failed" }

Write-Host "[3/5] 打包手机单文件离线版 HTML ..." -ForegroundColor Cyan
$mobWww = Join-Path $proj "android\app\src\main\assets\www"
$html = Get-Content -Raw -Encoding UTF8 (Join-Path $mobWww "index.html")

$coverImg = [System.Drawing.Image]::FromFile((Join-Path $proj "android\design\app_cover_1080x1920.png"))
$bmpCov = New-Object System.Drawing.Bitmap(600, 1066)
$gc = [System.Drawing.Graphics]::FromImage($bmpCov)
$gc.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gc.DrawImage($coverImg, 0, 0, 600, 1066)
$gc.Dispose(); $coverImg.Dispose()
$jpgCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 86L)
$msCov = New-Object System.IO.MemoryStream
$bmpCov.Save($msCov, $jpgCodec, $ep)
$bmpCov.Dispose()
$coverDataUri = "data:image/jpeg;base64," + [Convert]::ToBase64String($msCov.ToArray())
$msCov.Dispose()

$icon192B64 = "data:image/png;base64," + [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $mobWww "assets\icon-192.png")))
$html = $html -replace '<link rel="manifest" href="manifest\.webmanifest" />\r?\n?', ''
$html = $html.Replace('href="assets/icon-192.png"', "href=`"$icon192B64`"")
$html = $html.Replace('src="assets/app_cover.png"', "src=`"$coverDataUri`"")

foreach ($cssRel in @("engine/math-typeset.css", "engine/wps-equation-editor.css", "engine/free-studio.css", "engine/graph-workbench.css", "engine/study-hub.css", "engine/ai-assistant.css", "mobile.css")) {
  $cssText = Get-Content -Raw -Encoding UTF8 (Join-Path $mobWww ($cssRel.Replace('/', '\')))
  $html = $html.Replace("<link rel=`"stylesheet`" href=`"$cssRel`" />", "<style>`n$cssText`n</style>")
}
foreach ($jsRel in @(
  "engine/math-parser.js", "engine/school-math-engine.js", "engine/calculus-engine.js",
  "engine/linalg-engine.js", "engine/plot2d-engine.js", "engine/plot3d-engine.js",
  "engine/presets-and-symbols.js", "engine/free-expr-engine.js", "engine/wps-equation-editor.js",
  "engine/free-studio.js", "engine/graph-workbench.js", "engine/study-hub.js", "engine/ai-assistant.js", "mobile.js"
)) {
  $jsText = (Get-Content -Raw -Encoding UTF8 (Join-Path $mobWww ($jsRel.Replace('/', '\')))).Replace('</script>', '<\/script>')
  $html = $html.Replace("<script src=`"$jsRel`"></script>", "<script>`n$jsText`n</script>")
}
$singleMobile = Join-Path $dist "数绘工坊_手机单文件版.html"
[IO.File]::WriteAllText($singleMobile, $html, (New-Object System.Text.UTF8Encoding($false)))

Write-Host "[4/5] 打包最新 Android 原生工程 ZIP ..." -ForegroundColor Cyan
$androidZip = Join-Path $dist "数绘工坊_Android原生APK工程包.zip"
$zipStageParent = Join-Path $env:TEMP ("mf_zip_stage_" + [Guid]::NewGuid().ToString("N"))
$zipStageAndroid = Join-Path $zipStageParent "android"
New-Item -ItemType Directory -Force -Path $zipStageAndroid | Out-Null
try {
  & robocopy (Join-Path $proj "android") $zipStageAndroid /E /XD ".gradle" "build" "app\build" /XF "local.properties" /NFL /NDL /NJH /NJS /NC /NS | Out-Null
  if (Test-Path $androidZip) { Remove-Item -Force $androidZip }
  [IO.Compression.ZipFile]::CreateFromDirectory($zipStageParent, $androidZip, [IO.Compression.CompressionLevel]::Optimal, $false)
} finally {
  if (Test-Path $zipStageParent) { Remove-Item -Recurse -Force $zipStageParent -ErrorAction SilentlyContinue }
}
Write-Output ("ZIP: " + (Get-Item $androidZip).Length + " bytes")

if (-not $SkipApk) {
Write-Host "[5/5] 编译真机可安装 Android APK (离线极速构建) ..." -ForegroundColor Cyan
$workspaceDir = Split-Path -Parent $proj
$toolRoot = Join-Path $workspaceDir ".android_toolchain"
$javaExe = Get-ChildItem -Path (Join-Path $toolRoot "jdk17") -Filter "java.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
$gradleBat = Get-ChildItem -Path (Join-Path $toolRoot "gradle") -Filter "gradle.bat" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
$sdkDir = Join-Path $toolRoot "sdk"
$finalApk = Join-Path $dist "数绘工坊_MathForge.apk"
if ($javaExe -and $gradleBat -and (Test-Path (Join-Path $sdkDir "platforms\android-35\android.jar"))) {
  $env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $javaExe.FullName)
  $env:ANDROID_HOME = $sdkDir
  $env:ANDROID_SDK_ROOT = $sdkDir
  $env:GRADLE_USER_HOME = Join-Path $toolRoot "gradle_home"
  $stageDir = Join-Path $toolRoot "build_stage"
  New-Item -ItemType Directory -Force -Path $stageDir | Out-Null
  & robocopy (Join-Path $proj "android") $stageDir /MIR /XD ".gradle" "build" "app\build" "design" "tools" ".github" /XF "*.exe" "手机端效果预览.html" /NFL /NDL /NJH /NJS /NC /NS | Out-Null
  [IO.File]::WriteAllText((Join-Path $stageDir "local.properties"), "sdk.dir=$($sdkDir.Replace('\','\\'))`r`n", (New-Object System.Text.UTF8Encoding($false)))
  Push-Location $stageDir
  try {
    & $gradleBat.FullName assembleDebug --offline --no-daemon
    if ($LASTEXITCODE -ne 0) { throw "Offline Gradle APK build failed ($LASTEXITCODE)" }
  } finally { Pop-Location }
  Copy-Item -Force (Join-Path $stageDir "app\build\outputs\apk\debug\app-debug.apk") $finalApk
  Write-Output ("APK: " + (Get-Item $finalApk).Length + " bytes")
}
}

Write-Host "ALL DONE!" -ForegroundColor Green
Write-Output ("EXE: " + (Get-Item $singleExe).Length + " bytes")
Write-Output ("MOB: " + (Get-Item $singleMobile).Length + " bytes")
