@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "MathForge.exe" (
    start "" "MathForge.exe"
) else (
    start "" "app\index.html"
)
