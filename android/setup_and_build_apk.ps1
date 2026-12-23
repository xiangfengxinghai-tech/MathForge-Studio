$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$androidDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projDir = Split-Path -Parent $androidDir
$workspaceDir = Split-Path -Parent $projDir
$toolRoot = Join-Path $workspaceDir ".android_toolchain"
$dlDir = Join-Path $toolRoot "downloads"
$jdkDir = Join-Path $toolRoot "jdk17"
$gradleDir = Join-Path $toolRoot "gradle"
$sdkDir = Join-Path $toolRoot "sdk"
$gradleHome = Join-Path $toolRoot "gradle_home"

New-Item -ItemType Directory -Force -Path $dlDir, $sdkDir, $gradleHome | Out-Null

function Download-WithFallback($urls, $destPath, $label) {
  if ((Test-Path $destPath) -and ((Get-Item $destPath).Length -gt 1000000)) {
    Write-Host "[SKIP] $label already downloaded." -ForegroundColor DarkGray
    return
  }
  foreach ($u in $urls) {
    try {
      Write-Host "[DOWNLOAD] $label from $u ..." -ForegroundColor Cyan
      & curl.exe -fL --retry 2 --connect-timeout 20 -o $destPath $u
      if ($LASTEXITCODE -eq 0 -and (Test-Path $destPath) -and ((Get-Item $destPath).Length -gt 1000000)) {
        Write-Host "[OK] $label ($((Get-Item $destPath).Length) bytes)" -ForegroundColor Green
        return
      }
    } catch {
      Write-Host "[WARN] Failed $u : $($_.Exception.Message)" -ForegroundColor Yellow
    }
  }
  throw "Failed to download $label from all mirrors."
}

# 1. Portable JDK 17
$javaExe = Get-ChildItem -Path $jdkDir -Filter "java.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $javaExe) {
  $jdkZip = Join-Path $dlDir "jdk17.zip"
  Download-WithFallback @(
    "https://mirrors.tuna.tsinghua.edu.cn/Adoptium/17/jdk/x64/windows/OpenJDK17U-jdk_x64_windows_hotspot_17.0.14_7.zip",
    "https://aka.ms/download-jdk/microsoft-jdk-17-windows-x64.zip",
    "https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse"
  ) $jdkZip "OpenJDK 17"
  Write-Host "[EXTRACT] OpenJDK 17 ..." -ForegroundColor Cyan
  New-Item -ItemType Directory -Force -Path $jdkDir | Out-Null
  Expand-Archive -Path $jdkZip -DestinationPath $jdkDir -Force
  $javaExe = Get-ChildItem -Path $jdkDir -Filter "java.exe" -Recurse | Select-Object -First 1
}
$javaHome = Split-Path -Parent (Split-Path -Parent $javaExe.FullName)
$env:JAVA_HOME = $javaHome
$env:PATH = "$javaHome\bin;$env:PATH"
Write-Host "[READY] JAVA_HOME = $javaHome" -ForegroundColor Green

# 2. Portable Gradle 8.9
$gradleBat = Get-ChildItem -Path $gradleDir -Filter "gradle.bat" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $gradleBat) {
  $gradleZip = Join-Path $dlDir "gradle-8.9-bin.zip"
  Download-WithFallback @(
    "https://mirrors.cloud.tencent.com/gradle/gradle-8.9-bin.zip",
    "https://services.gradle.org/distributions/gradle-8.9-bin.zip"
  ) $gradleZip "Gradle 8.9"
  Write-Host "[EXTRACT] Gradle 8.9 ..." -ForegroundColor Cyan
  New-Item -ItemType Directory -Force -Path $gradleDir | Out-Null
  Expand-Archive -Path $gradleZip -DestinationPath $gradleDir -Force
  $gradleBat = Get-ChildItem -Path $gradleDir -Filter "gradle.bat" -Recurse | Select-Object -First 1
}
Write-Host "[READY] GRADLE = $($gradleBat.FullName)" -ForegroundColor Green

# 3. Android Command-Line Tools
$sdkMgr = Join-Path $sdkDir "cmdline-tools\latest\bin\sdkmanager.bat"
if (-not (Test-Path $sdkMgr)) {
  $cmdZip = Join-Path $dlDir "cmdline-tools.zip"
  Download-WithFallback @(
    "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip"
  ) $cmdZip "Android Command-Line Tools"
  Write-Host "[EXTRACT] Android Command-Line Tools ..." -ForegroundColor Cyan
  $tmpExtract = Join-Path $toolRoot "tmp_cmd"
  if (Test-Path $tmpExtract) { Remove-Item -Recurse -Force $tmpExtract }
  Expand-Archive -Path $cmdZip -DestinationPath $tmpExtract -Force
  $latestTarget = Join-Path $sdkDir "cmdline-tools\latest"
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $latestTarget) | Out-Null
  if (Test-Path $latestTarget) { Remove-Item -Recurse -Force $latestTarget }
  Move-Item -Path (Join-Path $tmpExtract "cmdline-tools") -Destination $latestTarget
  Remove-Item -Recurse -Force $tmpExtract
}

$env:ANDROID_HOME = $sdkDir
$env:ANDROID_SDK_ROOT = $sdkDir
$env:GRADLE_USER_HOME = $gradleHome

# 4. Install Android Platform 35 & Build-Tools 35.0.0
$platformJar = Join-Path $sdkDir "platforms\android-35\android.jar"
$buildToolsDir = Join-Path $sdkDir "build-tools\35.0.0"
if ((-not (Test-Path $platformJar)) -or (-not (Test-Path $buildToolsDir))) {
  Write-Host "[SDK] Accepting licenses & installing android-35 + build-tools;35.0.0 ..." -ForegroundColor Cyan
  $yesText = ("y`r`n" * 40)
  $yesText | & $sdkMgr "--sdk_root=$sdkDir" "--licenses" | Out-Null
  $yesText | & $sdkMgr "--sdk_root=$sdkDir" "platforms;android-35" "build-tools;35.0.0"
  if ($LASTEXITCODE -ne 0) { throw "sdkmanager failed ($LASTEXITCODE)" }
}

# 5. Stage into pure-ASCII path to avoid Windows AAPT2/AGP non-ASCII path issues, then build APK!
$stageDir = Join-Path $toolRoot "build_stage"
New-Item -ItemType Directory -Force -Path $stageDir | Out-Null
Write-Host "[STAGE] Mirroring android/ to ASCII build path $stageDir ..." -ForegroundColor Cyan
& robocopy $androidDir $stageDir /MIR /XD ".gradle" "build" "app\build" "design" "tools" ".github" /XF "*.exe" "手机端效果预览.html" /NFL /NDL /NJH /NJS /NC /NS | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy staging failed ($LASTEXITCODE)" }

$sdkEscaped = $sdkDir.Replace('\', '\\')
[IO.File]::WriteAllText((Join-Path $stageDir "local.properties"), "sdk.dir=$sdkEscaped`r`n", (New-Object System.Text.UTF8Encoding($false)))

Write-Host "[BUILD] Running Gradle assembleDebug ..." -ForegroundColor Cyan
Push-Location $stageDir
try {
  $offlineFlag = if (Test-Path (Join-Path $gradleHome "caches\modules-2")) { "--offline" } else { $null }
  if ($offlineFlag) {
    & $gradleBat.FullName assembleDebug --offline --no-daemon --stacktrace
  } else {
    & $gradleBat.FullName assembleDebug --no-daemon --stacktrace
  }
  if ($LASTEXITCODE -ne 0) { throw "Gradle assembleDebug failed ($LASTEXITCODE)" }
} finally {
  Pop-Location
}

$rawApk = Join-Path $stageDir "app\build\outputs\apk\debug\app-debug.apk"
if (-not (Test-Path $rawApk)) { throw "APK output not found at $rawApk" }

$distDir = Join-Path $projDir "dist"
New-Item -ItemType Directory -Force -Path $distDir | Out-Null
$finalApk = Join-Path $distDir "数绘工坊_MathForge.apk"
Copy-Item -Force $rawApk $finalApk
Write-Host "[SUCCESS] Built real Android APK: $finalApk ($((Get-Item $finalApk).Length) bytes)" -ForegroundColor Green

# 6. Strict verification with apksigner + aapt2 on ASCII path (identical copy of finalApk)!
$apksigner = Join-Path $buildToolsDir "apksigner.bat"
$aapt2 = Join-Path $buildToolsDir "aapt2.exe"
if (Test-Path $apksigner) {
  Write-Host "[VERIFY] apksigner verify ..." -ForegroundColor Cyan
  & $apksigner verify --print-certs $rawApk
  if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed ($LASTEXITCODE)" }
}
if (Test-Path $aapt2) {
  Write-Host "[VERIFY] aapt2 dump badging ..." -ForegroundColor Cyan
  & $aapt2 dump badging $rawApk | Select-String -Pattern "^(package:|sdkVersion:|targetSdkVersion:|application-label:|application-icon-)"
}
