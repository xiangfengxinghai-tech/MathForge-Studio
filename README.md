<div align="center">

<img src="android/app/src/main/assets/www/assets/icon-192.png" alt="MathForge Studio Logo" width="88" height="88" />

# 数绘工坊 · MathForge Studio

**100% 离线优先的跨平台统一科学计算器 · 2D/3D 数学建模 · 全学段知识与刷题工作台**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](LICENSE)
[![Release](https://img.shields.io/badge/Release-v1.0.0-6366f1.svg)](https://github.com/xiangfengxinghai-tech/MathForge-Studio/releases)
[![Platforms](https://img.shields.io/badge/Platform-Android%20%7C%20Windows%20%7C%20Web-10b981.svg)](#快速下载与体验)
[![Offline First](https://img.shields.io/badge/Offline-100%25%20Pure%20Offline-f59e0b.svg)](#核心功能亮点)

</div>

---

## 简介

**数绘工坊（MathForge Studio）** 是一套专为日常计算、初高中数学及大学高等数学/线性代数打造的 **纯离线、零外部运行时依赖** 双端数学工作台，覆盖 **Android 原生 App**、**Windows 单文件绿色版** 与 **单文件离线移动 Web App**。

产品坚持「**工具永不按学段阉割，按用户脑中的自然动作组织界面**」的原则，将全部能力收敛为三大清晰入口 + 顶栏可选 AI 导师：

1. **计算器**：标准科学计算器 + 2D 可视化公式编辑器 + 智能自动路由求解（算术、方程、不等式、函数体检、微积分、矩阵一框通吃）；
2. **图像（2D / 3D）**：无限图层 2D 多曲线交互建模 + 7 模式 3D 立体曲面与 `.OBJ` 模型导出；
3. **知识与刷题**：唯一按 **初中 / 高中 / 高数 / 线代** 四学段独立分区的学习中心（22 大章节公式速查、概念百科、持久化刷题错题本、例题一键带入演算）。

---

## 界面预览

### 移动端（Android 原生 / 单文件离线 Web）
> 竖屏锁定全屏布局、经典 4×5 大键盘、2D 顶置锁屏画布与教材级公式排版；网页/分屏横屏自动切换左右两栏自适应。

<p align="center">
  <img src="docs/screenshots/mobile-showcase.png" alt="MathForge Studio Mobile Showcase" width="100%" />
</p>

### 桌面端 · 智能计算器与分步求解
<p align="center">
  <img src="docs/screenshots/desktop-calculator.png" alt="MathForge Studio Desktop Calculator" width="100%" />
</p>

### 桌面端 · 2D 多曲线交互建模与精确交点
<p align="center">
  <img src="docs/screenshots/desktop-graph-2d.png" alt="MathForge Studio 2D Graph" width="100%" />
</p>

### 桌面端 · 3D 立体曲面建模与切平面
<p align="center">
  <img src="docs/screenshots/desktop-graph-3d.png" alt="MathForge Studio 3D Surface" width="100%" />
</p>

---

## 快速下载与体验

无需配置任何开发环境，直接前往 **[Releases 页面](https://github.com/xiangfengxinghai-tech/MathForge-Studio/releases/latest)** 下载对应平台安装包：

| 发布产物 | 适用平台 | 使用方式 |
| :--- | :--- | :--- |
| **`数绘工坊_MathForge.apk`** | Android 8.0+ | 传到手机直接安装即可离线使用（支持原生触感反馈与竖屏防误触） |
| **`数绘工坊_Windows单文件版.exe`** | Windows 10 / 11 | 双击即开，绿色免安装，完整支持物理键盘输入与 `Ctrl+V` 粘贴 |
| **`数绘工坊_手机单文件版.html`** | 任意手机 / 桌面浏览器 | 单个 HTML 文件内嵌全部引擎，断网直接打开运行（含横屏左右分栏适配） |
| **`数绘工坊_Android原生APK工程包.zip`** | Android Studio 开发者 | 完整 Kotlin + Material 3 源码工程包，解压即编 |

---

## 核心功能亮点

### 1. 统一科学计算器 + 智能自动路由求解
- **日常手感优先**：空白即算、经典 **4×5 竖排运算符大数字键盘**（右侧独立 `÷ × − + =` 纵列），支持 **`2nd`** 反函数原地翻页、科学区一键展开/收起、自动千位逗号格式化、长算式原子数字防折断换行、Web Audio 离线清脆按键音与 Android 原生震动触感独立开关。
- **严谨科学计算内核**：
  - 显式 **`DEG / RAD`** 角度弧度模式、**`实数 / 复数`** 模式、**`S⇔D`** 精确分数/根式与小数双向互转；
  - BigInt 任意精度分数运算、原子 `Ans` 续算（兼容实数/复数/矩阵）、`%` 百分数、`mod` 取余、`lg()`、隐式乘法、链式不等式与分段函数全链路求值/求导/绘图；
  - 物理键盘全功能支持（自动聚焦、方向键/Tab 跳格、粘贴解析、算完紧接按运算符自动 `Ans` 续算、按数字开新式）。
- **智能路由 & 辅助模板抽屉**：
  - 自动识别纯数值、方程/方程组、不等式、一元/多元函数、微积分、矩阵并给出分步推导与上下文一键绘图胶囊；
  - 折叠 **辅助模板** 支持独立维度矩阵 `A/B` 运算、重积分向导（`dydx` / `dxdy` / 极 / 柱 / 球坐标）、泰勒展开、ODE 与三维散度/旋度，**历史纸带** 支持一键复用与单条清理。

### 2. 2D & 3D 交互式数学建模
- **2D 平面图像**：
  - 支持无限图层叠加显函数 $y=f(x)$、隐函数 $F(x,y)=0$、极坐标 $r(\theta)$、参数方程 $(x(t), y(t))$ 与 2D 向量场，分段函数间断点自动断笔；
  - 配备 **精确交点与截距列表**（点击居中、`切点 / 设a / 设b` 一键联动）、**双曲线围成面积**（同时输出有向积分与几何围成面积，支持一键用交点作上下限）、**双曲线同 $x_0$ 切线对比**（实时显示竖直间距 $\Delta y$ 与两切线夹角 $\theta$）、动态参数滑块与高清 PNG 导出。
- **3D 立体建模**：
  - 支持显式曲面（底面等高线投影 + 实时切平面与法向量）、参数曲面、空间曲线 + Frenet 标架、隐式等值面、二重积分曲顶柱体、三重积分区域与 3D 线性变换；
  - 一键导出高清 **PNG** 与标准 **Wavefront `.OBJ`** 三维网格模型。

### 3. 四学段知识库与刷题中心
- 严格区分 **初中 / 高中 / 高数 / 线代** 四大学段，覆盖 **22 大章节** 公式速查、概念百科、章节选择/填空刷题（本地自动保存做题记录、正确率统计、只看错题筛选、填空数学符号快捷条）与经典例题一键代入计算器/图像演示；
- 支持全库跨学段关键词搜索与学段徽章定位。

### 4. 自研纯离线教材级 LaTeX 排版引擎
- 零第三方字体或 KaTeX/MathJax 依赖，内置轻量离线排版器（[core/math-parser.js](core/math-parser.js) + [core/math-typeset.css](core/math-typeset.css)）；
- 基数与上下标原子强绑定（`.mf-atom`）+ 顶层语义子句分组断行（`.mf-clause`），保护括号区间与千位逗号不拆断，手机窄屏下复杂分式、多重根式、积分表与定理链条整齐不截断。

### 5. 可选 AI 导师（默认 100% 离线）
- 不联网即可使用全部计算、绘图、百科与刷题能力；
- 如需进一步追问步骤，可在顶栏「AI 导师」中按需配置自己的 DeepSeek / 通义千问 / Gemini / OpenAI 兼容 API Key（仅保存在本机 `localStorage`，绝不经过第三方中转）。

---

## 目录结构

```text
MathForge-Studio/
├── core/                         # 跨平台共享核心引擎与工作台 UI（唯一真源）
│   ├── math-parser.js            # 统一词法/AST 解析器 + 离线教材级 LaTeX 排版器
│   ├── free-expr-engine.js       # 自由算式智能路由、BigInt 精确分数、复数与方程求根
│   ├── school-math-engine.js     # 初高中函数体检、方程/不等式/因式分解分步求解
│   ├── calculus-engine.js        # 符号求导、数值/定/重积分、极限、泰勒、ODE、向量微积分
│   ├── linalg-engine.js          # 精确分数矩阵运算、RREF、行列式、特征值与施密特正交化
│   ├── plot2d-engine.js          # 2D 多曲线 Canvas 渲染引擎（交点、围成面积、切线对比）
│   ├── plot3d-engine.js          # 3D 软光栅网格与曲面建模引擎（含 .OBJ 导出）
│   ├── wps-equation-editor.js    # 2D 所见即所得公式编辑器与经典 4×5 键盘
│   ├── free-studio.js            # 统一计算器工作台、辅助抽屉与历史纸带
│   ├── graph-workbench.js        # 统一 2D/3D 交互建模工作台
│   ├── study-hub.js              # 四学段 22 章公式库、百科与刷题引擎
│   └── ai-assistant.js           # 离线百科问答 + 可选在线 AI 导师抽屉
├── windows/                      # Windows 桌面端外壳 + C# 单文件打包源
├── android/                      # Android Studio (Kotlin + Material 3 + WebView) 原生工程
├── docs/screenshots/             # README 界面展示截图
├── .github/workflows/build.yml   # GitHub Actions 自动构建 Android APK / Windows EXE / Web HTML
├── build_all_releases.ps1        # 一键同步 core/ 并生成全部发布产物
└── LICENSE                       # MIT 开源协议
```

---

## 从源码本地构建

所有核心引擎均位于 [`core/`](core/) 目录（唯一真源），修改后可一键同步到 Windows 与 Android 工程并打包：

### Windows 一键同步与打包（EXE + 手机单文件 HTML + Android 源码 ZIP）
```powershell
# 仅生成 Windows 单文件 EXE、手机单文件 HTML 与 Android 工程 ZIP（无需 Android SDK）
powershell -ExecutionPolicy Bypass -File .\build_all_releases.ps1 -SkipApk
```
产物将输出至 `dist/` 目录（默认已被 `.gitignore` 忽略，不会污染 Git 仓库）。

### Android APK 编译
- **方式 1（Android Studio）**：使用 Android Studio 打开 [`android/`](android/) 目录，连接手机点击 **Run** 或 **Build → Build APK(s)**。
- **方式 2（命令行 Gradle）**：确保已安装 JDK 17 与 Android SDK（设置 `ANDROID_HOME`）：
  ```bash
  cd android
  gradle assembleDebug --no-daemon
  ```
  生成的 APK 位于 `android/app/build/outputs/apk/debug/app-debug.apk`。

---

## 开源协议

本项目基于 [MIT License](LICENSE) 开源，欢迎 Star、Fork、提 Issue 与 PR！
