# 数绘工坊 MathForge Studio — Windows 电脑端

本目录为 **完全独立、开箱即用、零外部网络依赖** 的 Windows 电脑端应用程序。

## 快速运行方式

1. **推荐（原生独立桌面窗口）**：直接双击 [`MathForge.exe`](MathForge.exe) 或 [`启动_数绘工坊.bat`](启动_数绘工坊.bat)。
   - `MathForge.exe` 内置轻量零权限回环服务，并以独立桌面窗口模式启动（无浏览器地址栏与标签页），关闭窗口时自动清理退出。
2. **备用（直接打开）**：也可以直接用 Edge / Chrome 浏览器双击打开 `app\index.html`，所有计算、专业排版渲染及 2D/3D 建模均 100% 离线运行。

## 重新编译 EXE

如需修改 `src\MathForgeLauncher.cs` 或更新核心引擎后重新打包，在 PowerShell 中运行：

```powershell
.\build_windows.ps1
```

无需安装 Visual Studio、Node.js 或 Python，直接调用 Windows 系统自带的 `.NET Framework csc.exe` 完成编译。
