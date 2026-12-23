# MathForge Studio — Windows 电脑端一键同步与编译脚本
$ErrorActionPreference = "Stop"

$winDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $winDir
$coreDir = Join-Path $rootDir "core"
$engineDst = Join-Path $winDir "app\engine"

Write-Host "[1/2] 同步核心数学与 2D/3D 引擎到 windows\app\engine ..."
New-Item -ItemType Directory -Force -Path $engineDst | Out-Null
Copy-Item -Path (Join-Path $coreDir "*") -Destination $engineDst -Force

Write-Host "[2/2] 使用 Windows 内置 C# 编译器编译原生桌面启动器 MathForge.exe ..."
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
    throw "未找到 .NET Framework csc.exe: $csc"
}

$src = Join-Path $winDir "src\MathForgeLauncher.cs"
$outExe = Join-Path $winDir "MathForge.exe"

& $csc /nologo /target:winexe /optimize+ /out:$outExe /reference:System.Windows.Forms.dll $src
if ($LASTEXITCODE -ne 0) {
    throw "编译失败，退出码: $LASTEXITCODE"
}

Write-Host "编译成功！可直接双击运行: $outExe" -ForegroundColor Green
