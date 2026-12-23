/**
 * MathForge Studio — Unified Shared 2D/3D Graph Workbench (Desktop & Mobile 100% Parity)
 * Features:
 * - Inner sub-switcher: 📈 2D 平面图像 | 🧊 3D 立体建模 (truly lazy-initialized per sub-tab!)
 * - Unlimited 2D dynamic layers (explicit, implicit, polar, parametric, 2D vector field)
 * - Full overlays unlocked for all users: intersections, tangent/normal, definite integral + Riemann,
 *   dynamic parameter sliders (a, b), 2D/3D linear transformation animation
 * - Inline pure-insertion math symbol bar (NEVER jumps pages!)
 * - All HTML attributes safely escaped; supports AndroidBridge native PNG/OBJ save + Desktop download
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});

  const LAYER_COLORS = ['#38bdf8', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#22d3ee'];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function insertAtCaret(inp, text) {
    if (!inp) return;
    const start = inp.selectionStart ?? inp.value.length;
    const end = inp.selectionEnd ?? inp.value.length;
    const before = inp.value.slice(0, start);
    const after = inp.value.slice(end);
    inp.value = before + text + after;
    const parenIdx = text.indexOf('()');
    const pos = parenIdx >= 0 ? start + parenIdx + 1 : start + text.length;
    inp.focus();
    try { inp.setSelectionRange(pos, pos); } catch (_) {}
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function savePng(dataUrl, filename, onToast) {
    if (window.AndroidBridge && typeof window.AndroidBridge.saveImageToGallery === 'function') {
      try {
        window.AndroidBridge.saveImageToGallery(dataUrl, filename);
        onToast('已保存高清 PNG 到系统相册');
        return;
      } catch (_) {}
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onToast('已导出 PNG 图像：' + filename);
  }

  function saveObj(objText, filename, onToast) {
    if (window.AndroidBridge && typeof window.AndroidBridge.shareObjModel === 'function') {
      try {
        window.AndroidBridge.shareObjModel(objText, filename);
        onToast('已生成 3D .OBJ 模型文件');
        return;
      } catch (_) {}
    }
    const blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    onToast('已导出 3D 模型：' + filename);
  }

  function fmtCoord(v) {
    if (!Number.isFinite(v)) return 'NaN';
    if (Math.abs(v) < 1e-9) return '0';
    return Number(v.toPrecision(6)).toString();
  }

  function formatBoundText(v) {
    if (typeof v === 'string') return v.trim();
    if (!Number.isFinite(v)) return '0';
    if (Math.abs(v) < 1e-9) return '0';
    const ratioPi = v / Math.PI;
    const piMap = [
      [1, 'π'], [-1, '-π'], [2, '2π'], [-2, '-2π'],
      [0.5, 'π/2'], [-0.5, '-π/2'], [1 / 3, 'π/3'], [-1 / 3, '-π/3'],
      [0.25, 'π/4'], [-0.25, '-π/4'], [1.5, '3π/2'], [-1.5, '-3π/2']
    ];
    for (const [k, lbl] of piMap) {
      if (Math.abs(ratioPi - k) < 1e-6) return lbl;
    }
    if (Math.abs(v - Math.E) < 1e-6) return 'e';
    if (Math.abs(v + Math.E) < 1e-6) return '-e';
    return Number(v.toPrecision(6)).toString();
  }

  function evalBoundExpr(str, params, fallback) {
    const raw = String(str == null ? '' : str).trim();
    if (!raw) return fallback;
    const direct = Number(raw);
    if (Number.isFinite(direct)) return direct;
    try {
      if (MF.Parser) {
        const ast = MF.Parser.parseExpr(raw);
        const val = MF.Parser.evalAST(ast, params || {}, { angleMode: 'RAD' });
        if (Number.isFinite(val)) return val;
      }
    } catch (_) {}
    return fallback;
  }

  function mount(container, opts) {
    if (!container) return null;
    opts = opts || {};
    const isMobile = !!opts.mobile;
    const getTheme = opts.getTheme || (() => (document.body.classList.contains('theme-light') ? 'light' : 'dark'));
    const onToast = opts.onToast || function () {};
    const onImportFromCalc = opts.onImportFromCalc || null;

    let activeSub = '2d'; // '2d' | '3d'
    let mob2dTab = 'layers'; // 'layers' | 'explore' | 'presets'
    let mob3dTab = 'form';   // 'form' | 'style' | 'presets'
    let engine2d = null;
    let engine3d = null;
    let lastFocusedInput = null;
    let anim2dTimer = null;
    let anim3dTimer = null;

    // 2D State (unlimited dynamic layers on BOTH Desktop & Mobile!)
    let layers2d = [
      { id: 'L1', type: 'explicit', expr: 'x² - 2x - 3', expr2: '', tMin: -6.28, tMax: 6.28, color: LAYER_COLORS[0], visible: true },
      { id: 'L2', type: 'explicit', expr: 'x - 1', expr2: '', tMin: -6.28, tMax: 6.28, color: LAYER_COLORS[1], visible: true }
    ];
    let layerSeq = 3;
    const ov2d = {
      intersections: false,
      tangent: false, tanMode: 'single', tanIdx1: 0, tanIdx2: 1, tx0: 1.0, showNormal: true,
      integral: false, intMode: 'single', intIdx1: 0, intIdx2: 1, ia: -1, ib: 3, iaStr: '-1', ibStr: '3', showRiemann: false, nRects: 14, intPairCursor: 0,
      pa: 1, pb: 1,
      transform: null // { matrix, eigenVecs, t }
    };
    let lastPtsSig = '';
    let lastCompiled2d = [];

    // 3D State
    let cfg3d = {
      mode: 'surface',
      expr: '2.5×sin(√(x²+y²))/(√(x²+y²)+0.001)',
      xMin: -8, xMax: 8, yMin: -8, yMax: 8,
      exprX: '(2 + 0.75cos(v))cos(u)', exprY: '(2 + 0.75cos(v))sin(u)', exprZ: '0.75sin(v)',
      uMin: '0', uMax: '2π', vMin: '0', vMax: '2π',
      tMin: '0', tMax: '6π',
      range: 2.6,
      coord: 'spherical',
      uLow: '0', uHigh: '2π', vLow: '0', vHigh: '1.8',
      bounds: { l1: '0', h1: '2π', l2: '0', h2: 'π', l3: '0', h3: '2' },
      showTangent: false, tx: 1, ty: 0.8,
      matrix: [[1.4, 0.4, 0], [0, 1.2, 0.25], [0, 0, 1.1]], t: 1
    };

    const symList = MF.GRAPH_SYMBOLS || [];
    const camSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';

    container.innerHTML = `
      <div class="mfg-shell ${isMobile ? 'mfg-mobile' : ''}">
        <div class="mfg-subbar">
          <div class="mfg-subseg">
            <button type="button" class="mfg-subbtn active" data-gsub="2d">${isMobile ? '2D 图像' : '2D 平面图像'}</button>
            <button type="button" class="mfg-subbtn" data-gsub="3d">${isMobile ? '3D 模型' : '3D 立体建模'}</button>
          </div>
          <div class="mfg-subtools" data-gsub-tools>
            ${onImportFromCalc ? `<button type="button" class="mfg-btn" data-graph-import title="用计算器当前公式覆盖绘制">${isMobile ? '导入算式' : '导入算式'}</button><button type="button" class="mfg-btn" data-graph-append title="保留现有图层，把计算器公式叠加为新曲线">${isMobile ? '+叠加' : '＋ 叠加图层'}</button>` : ''}
          </div>
        </div>

        <!-- 2D PANE -->
        <div class="mfg-pane active" data-gpane="2d">
          <div class="mfg-stage">
            <canvas class="mfg-canvas" data-canvas-2d></canvas>
            <div class="mfg-hud-tr">
              <button type="button" class="mfg-hbtn" data-2d-inttoggle>✕ 交点: 关</button>
              <button type="button" class="mfg-hbtn" data-2d-findint title="全局搜索交点并居中框选">找交点</button>
              <button type="button" class="mfg-hbtn" data-2d-fit title="自适应视野">适配</button>
              <button type="button" class="mfg-hbtn" data-2d-reset title="重置坐标系">↺</button>
              <button type="button" class="mfg-hbtn" data-2d-zi>+</button>
              <button type="button" class="mfg-hbtn" data-2d-zo>−</button>
              ${isMobile ? '<button type="button" class="mfg-hbtn" data-2d-expand title="放大/还原画布高度">⤢</button>' : ''}
              <button type="button" class="mfg-hbtn" data-2d-png title="导出高清 PNG">${camSvg}</button>
            </div>
            <div class="mfg-hud-bl" data-2d-coords>拖动平移 · 滚轮/双指缩放</div>
          </div>

          <aside class="mfg-side" data-side-2d>
            <div class="mfg-m-tabs" data-m2tabs>
              <button type="button" class="mfg-mtab-btn active" data-m2t="layers">函数列表</button>
              <button type="button" class="mfg-mtab-btn" data-m2t="explore">交互探索</button>
              <button type="button" class="mfg-mtab-btn" data-m2t="presets">2D 图库</button>
            </div>
            <div class="mfg-side-scroll" data-side-scroll-2d>
            <div class="mfg-card" data-m2sec="layers">
              <div class="mfg-head">
                <span class="mfg-title">📈 函数图层（支持无限叠加）</span>
                <button type="button" class="mfg-btn primary" data-2d-add>＋ 添加曲线</button>
              </div>
              <div class="mfg-symbar" data-symbar-2d>
                ${symList.map(k => `<button type="button" class="mfg-sym" data-ins="${escHtml(k.insert)}" title="${escHtml(k.title || k.label)}">${escHtml(k.label)}</button>`).join('')}
              </div>
              <div class="mfg-layers" data-2d-layers></div>
            </div>

            <div class="mfg-card" data-2d-ptscard data-m2sec="layers explore" style="display:none;">
              <div class="mfg-head">
                <span class="mfg-title" data-2d-ptstitle>✕ 交点与截距精确坐标</span>
              </div>
              <div class="mfg-pts-list" data-2d-pts></div>
            </div>

            <div class="mfg-card" data-m2sec="explore">
              <div class="mfg-head">
                <span class="mfg-title">🎛 交互探索（多曲线切线 · 围成面积 · 参数）</span>
              </div>
              <div class="mfg-ov-block">
                <div class="mfg-ov-headrow">
                  <label class="mfg-chk"><input type="checkbox" data-2d-tan /> 切线与法线探索</label>
                  <div class="mfg-seg-mini" data-2d-tanmode-wrap>
                    <button type="button" class="mfg-segm-btn active" data-tan-mode="single">单曲线</button>
                    <button type="button" class="mfg-segm-btn" data-tan-mode="compare">双曲线对比</button>
                  </div>
                </div>
                <div class="mfg-curve-pickers" data-2d-tan-pickers>
                  <label class="mfg-cpick"><span class="mfg-dot" data-tan-dot1></span><select class="mfg-sel" data-2d-tan-l1></select></label>
                  <label class="mfg-cpick" data-tan-l2-wrap style="display:none;"><span class="mfg-dot" data-tan-dot2></span><select class="mfg-sel" data-2d-tan-l2></select></label>
                </div>
                <div class="mfg-x0-row">
                  <span class="mfg-x0-lbl">切点 x₀</span>
                  <input type="number" step="0.1" value="1" class="mfg-x0-num" data-2d-tx0num />
                  <span class="mfg-val mfg-x0-span" data-2d-tx0span>[-6, 6]</span>
                </div>
                <input type="range" min="-6" max="6" step="0.05" value="1" data-2d-tx0 />
                <div class="mfg-int-readout" data-2d-tanval style="display:none;"></div>
              </div>
              <div class="mfg-ov-block">
                <div class="mfg-ov-headrow">
                  <label class="mfg-chk"><input type="checkbox" data-2d-int /> 定积分与围成面积</label>
                  <div class="mfg-seg-mini" data-2d-intmode-wrap>
                    <button type="button" class="mfg-segm-btn active" data-int-mode="single">单曲线</button>
                    <button type="button" class="mfg-segm-btn" data-int-mode="between">两曲线围成</button>
                  </div>
                </div>
                <div class="mfg-curve-pickers" data-2d-int-pickers>
                  <label class="mfg-cpick"><span class="mfg-dot" data-int-dot1></span><select class="mfg-sel" data-2d-int-l1></select></label>
                  <label class="mfg-cpick" data-int-l2-wrap style="display:none;"><span class="mfg-dot" data-int-dot2></span><select class="mfg-sel" data-2d-int-l2></select></label>
                </div>
                <div class="mfg-grid2">
                  <label>下限 a <input type="text" value="-1" placeholder="如 0 或 -π" data-2d-ia /></label>
                  <label>上限 b <input type="text" value="3" placeholder="如 π 或 2" data-2d-ib /></label>
                </div>
                <div class="mfg-int-tools" data-int-between-tools style="display:none;">
                  <button type="button" class="mfg-btn primary" data-2d-use-intbounds style="width:100%;">🎯 用交点作上下限 (a, b)</button>
                </div>
                <div class="mfg-int-readout" data-2d-intval style="display:none;"></div>
                <label class="mfg-chk" style="margin-top:4px;"><input type="checkbox" data-2d-riem /> 显示黎曼矩形逼近</label>
              </div>
              <div class="mfg-ov-block">
                <div class="mfg-param-row">
                  <span>参数 a = <strong data-2d-palbl>1.0</strong></span>
                  <input type="range" min="-5" max="5" step="0.1" value="1" data-2d-pa />
                </div>
                <div class="mfg-param-row">
                  <span>参数 b = <strong data-2d-pblbl>1.0</strong></span>
                  <input type="range" min="-5" max="5" step="0.1" value="1" data-2d-pb />
                </div>
              </div>
              <div class="mfg-ov-block" data-2d-transbox style="display:none;">
                <div class="mfg-head" style="margin-bottom:4px;">
                  <span class="mfg-title">🎬 2D 线性变换动画</span>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="mfg-btn primary" data-2d-tplay>▶ 播放</button>
                    <button type="button" class="mfg-btn" data-2d-tclr>关闭</button>
                  </div>
                </div>
                <input type="range" min="0" max="1" step="0.02" value="1" data-2d-tt />
              </div>
            </div>

            <div class="mfg-card" data-m2sec="presets">
              <div class="mfg-head"><span class="mfg-title">✨ 2D 经典图库</span></div>
              <div class="mfg-chips" data-2d-presets>
                ${((MF.PRESETS && MF.PRESETS.plot2d) || []).map((p, i) => `<button type="button" class="mfg-chip" data-p2d="${i}">${escHtml(p.name)}</button>`).join('')}
              </div>
            </div>
            </div>
          </aside>
        </div>

        <!-- 3D PANE -->
        <div class="mfg-pane" data-gpane="3d">
          <div class="mfg-stage">
            <canvas class="mfg-canvas" data-canvas-3d></canvas>
            <div class="mfg-hud-tr">
              <button type="button" class="mfg-hbtn" data-3d-proj>透视/正交</button>
              <button type="button" class="mfg-hbtn" data-3d-rot>↻ 旋转</button>
              <button type="button" class="mfg-hbtn" data-3d-exp2 title="扩大显示范围×2">范围×2</button>
              ${isMobile ? '<button type="button" class="mfg-hbtn" data-3d-expand title="放大/还原画布高度">⤢</button>' : ''}
              <button type="button" class="mfg-hbtn" data-3d-png title="导出高清 PNG">${camSvg}</button>
              <button type="button" class="mfg-hbtn" data-3d-obj title="导出 3D .OBJ 模型">OBJ</button>
            </div>
            <div class="mfg-hud-bl mfg-views">
              <button type="button" class="mfg-vbtn" data-v3="iso">等轴</button>
              <button type="button" class="mfg-vbtn" data-v3="top">俯视</button>
              <button type="button" class="mfg-vbtn" data-v3="front">正视</button>
              <button type="button" class="mfg-vbtn" data-v3="right">右视</button>
              <button type="button" class="mfg-vbtn" data-v3="left">左视</button>
              <button type="button" class="mfg-vbtn" data-v3="back">后视</button>
              <button type="button" class="mfg-vbtn" data-v3="bottom">仰视</button>
            </div>
          </div>

          <aside class="mfg-side" data-side-3d>
            <div class="mfg-m-tabs" data-m3tabs>
              <button type="button" class="mfg-mtab-btn active" data-m3t="form">曲面方程</button>
              <button type="button" class="mfg-mtab-btn" data-m3t="style">材质网格</button>
              <button type="button" class="mfg-mtab-btn" data-m3t="presets">3D 图库</button>
            </div>
            <div class="mfg-side-scroll" data-side-scroll-3d>
            <div class="mfg-card" data-m3sec="form">
              <div class="mfg-head">
                <span class="mfg-title">🧊 3D 建模模式</span>
                <select class="mfg-sel" data-3d-mode>
                  <option value="surface">显式曲面 z = f(x, y)</option>
                  <option value="parametric">参数曲面 r(u, v)</option>
                  <option value="curve">空间曲线 r(t) + Frenet</option>
                  <option value="implicit">隐式等值面 F(x,y,z)=0</option>
                  <option value="double-integral">二重积分曲顶柱体</option>
                  <option value="triple-integral">三重积分体区域 Ω</option>
                  <option value="transform3d">3D 线性变换立方体</option>
                </select>
              </div>
              <div class="mfg-symbar" data-symbar-3d>
                ${symList.slice(0, 14).map(k => `<button type="button" class="mfg-sym" data-ins="${escHtml(k.insert)}" title="${escHtml(k.title || k.label)}">${escHtml(k.label)}</button>`).join('')}
              </div>
              <div class="mfg-3d-form" data-3d-form></div>
              <button type="button" class="mfg-btn primary" data-3d-render style="width:100%;margin-top:8px;padding:8px;">🧊 立即生成 / 更新 3D 模型</button>
            </div>

            <div class="mfg-card" data-m3sec="style">
              <div class="mfg-head"><span class="mfg-title">🎨 材质与网格选项</span></div>
              <div class="mfg-grid2">
                <label>配色方案
                  <select class="mfg-sel" data-3d-cmap>
                    <option value="aurora">极光蓝青</option>
                    <option value="thermal">热力熔岩</option>
                    <option value="topo">地形等高</option>
                    <option value="academic">学术明亮</option>
                  </select>
                </label>
                <label>透明度 <input type="range" min="0.25" max="1" step="0.05" value="0.9" data-3d-op /></label>
              </div>
              <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:6px;">
                <label class="mfg-chk"><input type="checkbox" checked data-3d-wire /> 显示网格线</label>
                <label class="mfg-chk"><input type="checkbox" checked data-3d-cont /> 显示等高线</label>
              </div>
            </div>

            <div class="mfg-card" data-m3sec="presets">
              <div class="mfg-head"><span class="mfg-title">✨ 3D 经典立体库</span></div>
              <div class="mfg-chips" data-3d-presets>
                ${((MF.PRESETS && MF.PRESETS.plot3d) || []).map((p, i) => `<button type="button" class="mfg-chip" data-p3d="${i}">${escHtml(p.name)}</button>`).join('')}
              </div>
            </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    const canvas2d = container.querySelector('[data-canvas-2d]');
    const canvas3d = container.querySelector('[data-canvas-3d]');
    const layersEl = container.querySelector('[data-2d-layers]');
    const ptsCardEl = container.querySelector('[data-2d-ptscard]');
    const ptsTitleEl = container.querySelector('[data-2d-ptstitle]');
    const ptsListEl = container.querySelector('[data-2d-pts]');
    const intValEl = container.querySelector('[data-2d-intval]');
    const tanValEl = container.querySelector('[data-2d-tanval]');
    const coordsEl = container.querySelector('[data-2d-coords]');
    const form3dEl = container.querySelector('[data-3d-form]');
    const mode3dSel = container.querySelector('[data-3d-mode]');

    // Track focused expression input for inline pure-symbol insertion
    container.addEventListener('focusin', e => {
      if (e.target && e.target.matches('input[type="text"], input:not([type])')) {
        lastFocusedInput = e.target;
      }
    });
    const impBtn = container.querySelector('[data-graph-import]');
    const appBtn = container.querySelector('[data-graph-append]');
    if (impBtn && onImportFromCalc) {
      impBtn.addEventListener('click', () => onImportFromCalc('replace'));
    }
    if (appBtn && onImportFromCalc) {
      appBtn.addEventListener('click', () => onImportFromCalc('append'));
    }

    // Mobile lower-panel tab switcher & canvas expand toggle
    function syncMobileSideTabs() {
      if (!isMobile) return;
      container.querySelectorAll('[data-m2t]').forEach(b => b.classList.toggle('active', b.dataset.m2t === mob2dTab));
      container.querySelectorAll('[data-m2sec]').forEach(sec => {
        const allowed = (sec.dataset.m2sec || '').split(/\s+/);
        sec.classList.toggle('mfg-mtab-hidden', !allowed.includes(mob2dTab));
      });
      container.querySelectorAll('[data-m3t]').forEach(b => b.classList.toggle('active', b.dataset.m3t === mob3dTab));
      container.querySelectorAll('[data-m3sec]').forEach(sec => {
        const allowed = (sec.dataset.m3sec || '').split(/\s+/);
        sec.classList.toggle('mfg-mtab-hidden', !allowed.includes(mob3dTab));
      });
    }
    if (isMobile) {
      container.querySelectorAll('[data-m2t]').forEach(b => {
        b.addEventListener('click', () => {
          mob2dTab = b.dataset.m2t;
          syncMobileSideTabs();
          const s = container.querySelector('[data-side-scroll-2d]');
          if (s) s.scrollTop = 0;
        });
      });
      container.querySelectorAll('[data-m3t]').forEach(b => {
        b.addEventListener('click', () => {
          mob3dTab = b.dataset.m3t;
          syncMobileSideTabs();
          const s = container.querySelector('[data-side-scroll-3d]');
          if (s) s.scrollTop = 0;
        });
      });
      const exp2Btn = container.querySelector('[data-2d-expand]');
      if (exp2Btn) {
        exp2Btn.addEventListener('click', () => {
          const st = container.querySelector('[data-gpane="2d"] .mfg-stage');
          if (!st) return;
          const expanded = st.classList.toggle('is-expanded');
          exp2Btn.textContent = expanded ? '⤡' : '⤢';
          exp2Btn.classList.toggle('active', expanded);
          setTimeout(() => { if (engine2d) engine2d.resize(); }, 200);
        });
      }
      const exp3Btn = container.querySelector('[data-3d-expand]');
      if (exp3Btn) {
        exp3Btn.addEventListener('click', () => {
          const st = container.querySelector('[data-gpane="3d"] .mfg-stage');
          if (!st) return;
          const expanded = st.classList.toggle('is-expanded');
          exp3Btn.textContent = expanded ? '⤡' : '⤢';
          exp3Btn.classList.toggle('active', expanded);
          setTimeout(() => { if (engine3d) engine3d.resize(); }, 200);
        });
      }
      syncMobileSideTabs();
    }

    container.querySelectorAll('[data-ins]').forEach(btn => {
      btn.addEventListener('click', () => {
        const insText = btn.dataset.ins;
        const scopePane = btn.closest('[data-gpane]');
        const target = (lastFocusedInput && scopePane && scopePane.contains(lastFocusedInput))
          ? lastFocusedInput
          : (scopePane && scopePane.querySelector('input[type="text"], input:not([type])'));
        // Piecewise quick button in 2D: do NOT corrupt an existing non-empty formula!
        if (insText.includes('?') && scopePane && scopePane.dataset.gpane === '2d') {
          if (target && target.dataset.lexpr !== undefined && target.value.trim()) {
            layers2d.push({
              id: 'L' + (layerSeq++),
              type: 'explicit',
              expr: insText,
              expr2: '',
              tMin: -6.28, tMax: 6.28,
              color: LAYER_COLORS[layers2d.length % LAYER_COLORS.length],
              visible: true
            });
            render2DLayersUI();
            sync2DToEngine();
            const newInp = layersEl.querySelector(`[data-lexpr="${layers2d.length - 1}"]`);
            if (newInp) newInp.focus();
            onToast('已新开图层插入分段函数模板，避免破坏原有公式');
            return;
          }
        }
        insertAtCaret(target, insText);
      });
    });

    // Press Enter inside any 3D form input to immediately update 3D model!
    form3dEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        read3DForm();
        ensure3D();
        rebuild3D();
      }
    });

    // -----------------------------------------------------------------------
    // 2D Engine Lazy Boot & Rendering
    // -----------------------------------------------------------------------
    function render2DStatsList(stats) {
      if (!ptsCardEl || !ptsListEl) return;
      const allPts = Array.isArray(stats) ? stats : [];
      const keyPts = allPts.filter(p => p && (p.kind === '交点' || p.kind === 'x轴交点' || p.kind === 'y轴交点'));
      const showPts = ov2d.intersections ? keyPts : [];
      const sig = ov2d.intersections + '|' + showPts.map(p => `${p.kind}:${fmtCoord(p.x)},${fmtCoord(p.y)}`).join(';');
      if (sig === lastPtsSig) return;
      lastPtsSig = sig;
      if (!ov2d.intersections) {
        ptsCardEl.style.display = 'none';
        return;
      }
      ptsCardEl.style.display = 'flex';
      if (ptsTitleEl) ptsTitleEl.textContent = `✕ 交点与截距精确坐标（${showPts.length} 个 · 点击居中）`;
      if (!showPts.length) {
        ptsListEl.innerHTML = `<div class="mfg-pts-empty">当前可视范围内暂未检测到交点或坐标轴截距，可点画布右上角「🔍 找交点」自动搜索。</div>`;
        return;
      }
      ptsListEl.innerHTML = showPts.slice(0, 20).map((p, idx) => {
        const cx = fmtCoord(p.x), cy = fmtCoord(p.y);
        const tag = p.kind === '交点' ? '交点' : p.kind.replace('交点', '');
        return `
          <div class="mfg-pt-row" data-pt-idx="${idx}" title="点击将视窗居中定位到此点">
            <div class="mfg-pt-main">
              <span class="mfg-dot" style="background:${escHtml(p.color || '#f43f5e')};"></span>
              <span class="mfg-pt-kind">${escHtml(tag)}</span>
              <span class="mfg-pt-coord">(${cx}, ${cy})</span>
            </div>
            <div class="mfg-pt-acts">
              <button type="button" class="mfg-pt-btn" data-pt-tan="${idx}" title="设此点横坐标为切点 x₀">切点</button>
              <button type="button" class="mfg-pt-btn" data-pt-a="${idx}" title="设此点横坐标为积分下限 a">设a</button>
              <button type="button" class="mfg-pt-btn" data-pt-b="${idx}" title="设此点横坐标为积分上限 b">设b</button>
              <button type="button" class="mfg-pt-copy" data-pt-copy="(${cx}, ${cy})" title="复制坐标">📋</button>
            </div>
          </div>
        `;
      }).join('');
      ptsListEl.querySelectorAll('[data-pt-idx]').forEach(row => {
        row.addEventListener('click', e => {
          if (e.target && e.target.closest('button')) return;
          const pt = showPts[Number(row.dataset.ptIdx)];
          if (pt && engine2d) {
            engine2d.centerOn(pt.x, pt.y, true);
            onToast(`已居中定位：(${fmtCoord(pt.x)}, ${fmtCoord(pt.y)})`);
          }
        });
      });
      ptsListEl.querySelectorAll('[data-pt-tan]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const pt = showPts[Number(btn.dataset.ptTan)];
          if (!pt) return;
          setTx0Value(pt.x, true);
          onToast(`已将切点设为 x₀ = ${fmtCoord(pt.x)}`);
        });
      });
      ptsListEl.querySelectorAll('[data-pt-a]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const pt = showPts[Number(btn.dataset.ptA)];
          if (!pt) return;
          ov2d.iaStr = fmtCoord(pt.x);
          ov2d.ia = pt.x;
          ov2d.integral = true;
          intChk.checked = true;
          iaInp.value = ov2d.iaStr;
          sync2DToEngine();
          onToast(`已将积分下限设为 a = ${ov2d.iaStr}`);
        });
      });
      ptsListEl.querySelectorAll('[data-pt-b]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const pt = showPts[Number(btn.dataset.ptB)];
          if (!pt) return;
          ov2d.ibStr = fmtCoord(pt.x);
          ov2d.ib = pt.x;
          ov2d.integral = true;
          intChk.checked = true;
          ibInp.value = ov2d.ibStr;
          sync2DToEngine();
          onToast(`已将积分上限设为 b = ${ov2d.ibStr}`);
        });
      });
      ptsListEl.querySelectorAll('[data-pt-copy]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const txt = btn.dataset.ptCopy;
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
          onToast(`已复制坐标 ${txt}`);
        });
      });
    }

    function getExplicitCandidates(compiled) {
      const list = compiled && compiled.length ? compiled : layers2d;
      const out = [];
      list.forEach((l, idx) => {
        if (!l || !l.visible || l.type !== 'explicit' || l.error) return;
        if (compiled && compiled.length && !l.fn) return;
        const shortExpr = String(l.expr || '').trim();
        if (!shortExpr) return;
        out.push({ idx, layer: l, label: `f${idx + 1}(x) = ${shortExpr.length > 22 ? shortExpr.slice(0, 22) + '…' : shortExpr}` });
      });
      return out;
    }

    function reconcileAndRenderExplorePickers(compiled) {
      const cands = getExplicitCandidates(compiled);
      const hasMulti = cands.length >= 2;
      const validIds = cands.map(c => c.idx);

      if (cands.length >= 1) {
        if (!validIds.includes(ov2d.tanIdx1)) ov2d.tanIdx1 = validIds[0];
        if (!validIds.includes(ov2d.intIdx1)) ov2d.intIdx1 = validIds[0];
      }
      if (hasMulti) {
        if (!validIds.includes(ov2d.tanIdx2) || ov2d.tanIdx2 === ov2d.tanIdx1) {
          ov2d.tanIdx2 = validIds.find(i => i !== ov2d.tanIdx1) ?? validIds[0];
        }
        if (!validIds.includes(ov2d.intIdx2) || ov2d.intIdx2 === ov2d.intIdx1) {
          ov2d.intIdx2 = validIds.find(i => i !== ov2d.intIdx1) ?? validIds[0];
        }
      } else {
        ov2d.tanMode = 'single';
        ov2d.intMode = 'single';
      }

      const populateSelect = (selEl, dotEl, curIdx) => {
        if (!selEl) return;
        if (!cands.length) {
          selEl.innerHTML = `<option value="-1">暂无可见显函数 y = f(x)</option>`;
          selEl.disabled = true;
          if (dotEl) dotEl.style.background = '#64748b';
          return;
        }
        selEl.disabled = false;
        selEl.innerHTML = cands.map(c => `<option value="${c.idx}" ${c.idx === curIdx ? 'selected' : ''}>${escHtml(c.label)}</option>`).join('');
        selEl.value = String(curIdx);
        const active = cands.find(c => c.idx === curIdx) || cands[0];
        if (dotEl && active) dotEl.style.background = active.layer.color || LAYER_COLORS[0];
      };

      populateSelect(container.querySelector('[data-2d-tan-l1]'), container.querySelector('[data-tan-dot1]'), ov2d.tanIdx1);
      populateSelect(container.querySelector('[data-2d-tan-l2]'), container.querySelector('[data-tan-dot2]'), ov2d.tanIdx2);
      populateSelect(container.querySelector('[data-2d-int-l1]'), container.querySelector('[data-int-dot1]'), ov2d.intIdx1);
      populateSelect(container.querySelector('[data-2d-int-l2]'), container.querySelector('[data-int-dot2]'), ov2d.intIdx2);

      container.querySelectorAll('[data-tan-mode]').forEach(b => {
        b.classList.toggle('active', b.dataset.tanMode === ov2d.tanMode);
        if (b.dataset.tanMode === 'compare') b.disabled = !hasMulti;
      });
      container.querySelectorAll('[data-int-mode]').forEach(b => {
        b.classList.toggle('active', b.dataset.intMode === ov2d.intMode);
        if (b.dataset.intMode === 'between') b.disabled = !hasMulti;
      });
      const tanL2Wrap = container.querySelector('[data-tan-l2-wrap]');
      if (tanL2Wrap) tanL2Wrap.style.display = (hasMulti && ov2d.tanMode === 'compare') ? 'flex' : 'none';
      const intL2Wrap = container.querySelector('[data-int-l2-wrap]');
      if (intL2Wrap) intL2Wrap.style.display = (hasMulti && ov2d.intMode === 'between') ? 'flex' : 'none';
      const betweenTools = container.querySelector('[data-int-between-tools]');
      if (betweenTools) betweenTools.style.display = (hasMulti && ov2d.intMode === 'between') ? 'flex' : 'none';
      return cands;
    }

    function numericIntegrateAbsDiff(f1, f2, a, b) {
      if (a === b) return 0;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      // Composite Simpson over 400 even subintervals for crisp accuracy even across sign changes!
      const N = 400;
      const h = (hi - lo) / N;
      const g = x => {
        const v1 = f1(x), v2 = f2(x);
        return (Number.isFinite(v1) && Number.isFinite(v2)) ? Math.abs(v1 - v2) : NaN;
      };
      let sum = g(lo) + g(hi);
      if (!Number.isFinite(sum)) return NaN;
      for (let i = 1; i < N; i++) {
        const val = g(lo + i * h);
        if (!Number.isFinite(val)) return NaN;
        sum += (i % 2 === 0 ? 2 : 4) * val;
      }
      return (sum * h) / 3;
    }

    function update2DTangentReadout(compiled) {
      if (!tanValEl) return;
      if (!ov2d.tangent) {
        tanValEl.style.display = 'none';
        return;
      }
      const l1 = (compiled || [])[ov2d.tanIdx1];
      if (!l1 || !l1.visible || l1.type !== 'explicit' || !l1.fn || l1.error) {
        tanValEl.style.display = 'block';
        tanValEl.textContent = '切线探索：请确保所选目标曲线为可见的显函数 y = f(x)';
        return;
      }
      const x0 = ov2d.tx0;
      const sc = { a: ov2d.pa, b: ov2d.pb, k: 1 };
      const h = 1e-5;
      const evalTan = ly => {
        const y = ly.fn(Object.assign({}, sc, { x: x0 }));
        const k = (ly.fn(Object.assign({}, sc, { x: x0 + h })) - ly.fn(Object.assign({}, sc, { x: x0 - h }))) / (2 * h);
        return { y, k };
      };
      const t1 = evalTan(l1);
      if (!Number.isFinite(t1.y) || !Number.isFinite(t1.k)) {
        tanValEl.style.display = 'block';
        tanValEl.textContent = `在 x₀ = ${fmtCoord(x0)} 处曲线无定义或不可导`;
        return;
      }
      tanValEl.style.display = 'block';
      const c1 = `<span class="mfg-dot" style="background:${escHtml(l1.color)};display:inline-block;vertical-align:middle;margin-right:4px;"></span>`;
      if (ov2d.tanMode === 'compare') {
        const l2 = (compiled || [])[ov2d.tanIdx2];
        if (l2 && l2 !== l1 && l2.visible && l2.type === 'explicit' && l2.fn && !l2.error) {
          const t2 = evalTan(l2);
          if (Number.isFinite(t2.y) && Number.isFinite(t2.k)) {
            const c2 = `<span class="mfg-dot" style="background:${escHtml(l2.color)};display:inline-block;vertical-align:middle;margin-right:4px;"></span>`;
            const dy = Math.abs(t1.y - t2.y);
            const denom = 1 + t1.k * t2.k;
            const angDeg = Math.abs(denom) < 1e-9 ? 90 : (Math.atan(Math.abs((t1.k - t2.k) / denom)) * 180 / Math.PI);
            tanValEl.innerHTML = `
              <div>${c1}f${ov2d.tanIdx1 + 1}(${fmtCoord(x0)}) = <strong>${fmtCoord(t1.y)}</strong>，斜率 <strong>${fmtCoord(t1.k)}</strong></div>
              <div>${c2}f${ov2d.tanIdx2 + 1}(${fmtCoord(x0)}) = <strong>${fmtCoord(t2.y)}</strong>，斜率 <strong>${fmtCoord(t2.k)}</strong></div>
              <div style="margin-top:3px;color:#34d399;">竖直距离 <strong>Δy = ${fmtCoord(dy)}</strong> · 两切线夹角 <strong>θ = ${angDeg.toFixed(2)}°</strong></div>
            `;
            return;
          }
        }
      }
      tanValEl.innerHTML = `${c1}f${ov2d.tanIdx1 + 1}(${fmtCoord(x0)}) = <strong>${fmtCoord(t1.y)}</strong> · 切线斜率 <strong>f' = ${fmtCoord(t1.k)}</strong>`;
    }

    function update2DIntegralReadout(compiled) {
      if (!intValEl) return;
      if (!ov2d.integral) {
        intValEl.style.display = 'none';
        return;
      }
      intValEl.style.display = 'block';
      const l1 = (compiled || [])[ov2d.intIdx1];
      if (!l1 || !l1.visible || l1.type !== 'explicit' || !l1.fn || l1.error || !Number.isFinite(ov2d.ia) || !Number.isFinite(ov2d.ib)) {
        intValEl.textContent = '定积分面积：请输入有效的显函数与上下限（如 0、π、e）';
        return;
      }
      try {
        const sc = { a: ov2d.pa, b: ov2d.pb, k: 1 };
        const f1 = x => l1.fn(Object.assign({}, sc, { x }));
        const numInt = MF.Calculus && typeof MF.Calculus.numericIntegrate1D === 'function'
          ? MF.Calculus.numericIntegrate1D
          : null;
        if (ov2d.intMode === 'between') {
          const l2 = (compiled || [])[ov2d.intIdx2];
          if (l2 && l2 !== l1 && l2.visible && l2.type === 'explicit' && l2.fn && !l2.error) {
            const f2 = x => l2.fn(Object.assign({}, sc, { x }));
            const signed = numInt ? numInt(x => f1(x) - f2(x), ov2d.ia, ov2d.ib, 28) : NaN;
            const geomArea = numericIntegrateAbsDiff(f1, f2, ov2d.ia, ov2d.ib);
            if (Number.isFinite(signed) && Number.isFinite(geomArea)) {
              const cleanSigned = Math.abs(signed) < 1e-10 ? 0 : signed;
              const cleanGeom = Math.abs(geomArea) < 1e-10 ? 0 : geomArea;
              intValEl.innerHTML = `
                <div>有向积分 ∫[${escHtml(ov2d.iaStr)}, ${escHtml(ov2d.ibStr)}] (f${ov2d.intIdx1 + 1}−f${ov2d.intIdx2 + 1})dx ≈ <strong>${fmtCoord(cleanSigned)}</strong></div>
                <div style="margin-top:2px;">几何围成面积 ∫|f${ov2d.intIdx1 + 1}−f${ov2d.intIdx2 + 1}|dx ≈ <strong style="color:#34d399;">${fmtCoord(cleanGeom)}</strong></div>
              `;
            } else {
              intValEl.textContent = '双曲线围成面积：区间内存在奇点或无定义点';
            }
            return;
          }
        }
        const area = numInt ? numInt(f1, ov2d.ia, ov2d.ib, 24) : NaN;
        if (Number.isFinite(area)) {
          const clean = Math.abs(area) < 1e-10 ? 0 : area;
          intValEl.innerHTML = `f${ov2d.intIdx1 + 1} 定积分面积：<strong>∫[${escHtml(ov2d.iaStr)}, ${escHtml(ov2d.ibStr)}] f${ov2d.intIdx1 + 1}(x)dx ≈ ${fmtCoord(clean)}</strong>`;
        } else {
          intValEl.textContent = '定积分数值面积：区间内存在奇点或无定义点';
        }
      } catch (_) {
        intValEl.textContent = '定积分数值面积：暂无法数值积分';
      }
    }

    function niceSliderStep(span) {
      const raw = Math.max(1e-6, span) / 120;
      const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
      const norm = raw / pow10;
      if (norm <= 1.5) return pow10;
      if (norm <= 3.5) return 2 * pow10;
      if (norm <= 7.5) return 5 * pow10;
      return 10 * pow10;
    }

    function fmtRangeBound(v) {
      if (!Number.isFinite(v)) return '0';
      if (Math.abs(v) < 1e-9) return '0';
      const av = Math.abs(v);
      if (av >= 100) return String(Math.round(v));
      if (av >= 1) return String(Number(v.toFixed(1)));
      if (av >= 0.05) return String(Number(v.toFixed(2)));
      return String(Number(v.toPrecision(2)));
    }

    function syncTx0SliderBounds(vb, snapIfInactive) {
      if (!vb || !Number.isFinite(vb.minX) || !Number.isFinite(vb.maxX) || vb.maxX <= vb.minX) return;
      const step = niceSliderStep(vb.maxX - vb.minX);
      let lo = Math.floor(vb.minX / step) * step;
      let hi = Math.ceil(vb.maxX / step) * step;
      if (!ov2d.tangent || snapIfInactive) {
        if (ov2d.tx0 < lo || ov2d.tx0 > hi) {
          ov2d.tx0 = Math.max(lo, Math.min(hi, ov2d.tx0));
          if (tx0NumInp) tx0NumInp.value = fmtCoord(ov2d.tx0);
        }
      } else {
        lo = Math.floor(Math.min(vb.minX, ov2d.tx0) / step) * step;
        hi = Math.ceil(Math.max(vb.maxX, ov2d.tx0) / step) * step;
      }
      tx0Inp.min = String(Number(lo.toPrecision(7)));
      tx0Inp.max = String(Number(hi.toPrecision(7)));
      tx0Inp.step = String(Number(step.toPrecision(4)));
      tx0Inp.value = String(ov2d.tx0);
      const spanEl = container.querySelector('[data-2d-tx0span]');
      if (spanEl) spanEl.textContent = `[${fmtRangeBound(vb.minX)}, ${fmtRangeBound(vb.maxX)}]`;
    }

    function setTx0Value(val, activateTan) {
      if (!Number.isFinite(val)) return;
      ov2d.tx0 = val;
      if (activateTan && !ov2d.tangent) {
        ov2d.tangent = true;
        tanChk.checked = true;
      }
      if (Number(tx0Inp.min) > val) tx0Inp.min = String(val - 2);
      if (Number(tx0Inp.max) < val) tx0Inp.max = String(val + 2);
      tx0Inp.value = String(val);
      if (tx0NumInp) tx0NumInp.value = fmtCoord(val);
      sync2DToEngine();
    }

    function ensure2D() {
      if (!engine2d && MF.Plot2D) {
        engine2d = new MF.Plot2D(canvas2d, {
          theme: getTheme(),
          onHover(m) {
            if (coordsEl && m) coordsEl.textContent = `x = ${m.x.toFixed(3)},  y = ${m.y.toFixed(3)}`;
          },
          onStats(stats) {
            render2DStatsList(stats);
          },
          onViewChange(vb) {
            syncTx0SliderBounds(vb);
          }
        });
        render2DLayersUI();
        sync2DToEngine();
      }
      if (engine2d) {
        engine2d.setTheme(getTheme());
        setTimeout(() => engine2d && engine2d.resize(), 30);
      }
    }

    function sync2DToEngine() {
      if (!engine2d) return;
      const pScope = { a: ov2d.pa, b: ov2d.pb, k: 1 };
      ov2d.ia = evalBoundExpr(ov2d.iaStr, pScope, ov2d.ia);
      ov2d.ib = evalBoundExpr(ov2d.ibStr, pScope, ov2d.ib);
      engine2d.setShowIntersections(ov2d.intersections);
      engine2d.setParams(pScope);
      const compiled = engine2d.setLayers(layers2d);
      lastCompiled2d = compiled;
      // Reconcile target curve indices BEFORE applying tangent & integral overlays so canvas === readout 100%!
      const cands = reconcileAndRenderExplorePickers(compiled);
      const hasValidTan = cands.some(c => c.idx === ov2d.tanIdx1);
      const hasValidInt = cands.some(c => c.idx === ov2d.intIdx1);
      engine2d.setTangentOverlay(ov2d.tangent && hasValidTan ? {
        mode: ov2d.tanMode,
        layerIdx: ov2d.tanIdx1,
        layerIdx2: ov2d.tanIdx2,
        x0: ov2d.tx0,
        showNormal: ov2d.showNormal
      } : null);
      engine2d.setIntegralOverlay(ov2d.integral && hasValidInt ? {
        mode: ov2d.intMode,
        layerIdx: ov2d.intIdx1,
        layerIdx2: ov2d.intIdx2,
        a: ov2d.ia,
        b: ov2d.ib,
        showRiemann: ov2d.showRiemann,
        nRects: ov2d.nRects
      } : null);
      engine2d.setTransformOverlay(ov2d.transform);
      // Reflect any syntax errors inline on layer cards
      compiled.forEach((c, idx) => {
        const errEl = layersEl.querySelector(`[data-lerr="${idx}"]`);
        if (errEl) errEl.textContent = c.error ? ('⚠ ' + c.error) : '';
      });
      update2DTangentReadout(compiled);
      update2DIntegralReadout(compiled);
      syncTx0SliderBounds(engine2d.getVisibleBounds());
      const intBtn = container.querySelector('[data-2d-inttoggle]');
      if (intBtn) {
        intBtn.textContent = ov2d.intersections ? '✕ 交点: 开' : '✕ 交点: 关';
        intBtn.classList.toggle('active', ov2d.intersections);
      }
      if (!ov2d.intersections) render2DStatsList([]);
    }

    function render2DLayersUI() {
      layersEl.innerHTML = layers2d.map((l, idx) => `
        <div class="mfg-layer-item" data-lidx="${idx}">
          <div class="mfg-layer-top">
            <span class="mfg-dot" style="background:${escHtml(l.color)};"></span>
            <select class="mfg-lsel" data-ltype="${idx}">
              <option value="explicit" ${l.type === 'explicit' ? 'selected' : ''}>y = f(x)</option>
              <option value="implicit" ${l.type === 'implicit' ? 'selected' : ''}>隐函数 F(x,y)=0</option>
              <option value="polar" ${l.type === 'polar' ? 'selected' : ''}>极坐标 r(θ)</option>
              <option value="parametric" ${l.type === 'parametric' ? 'selected' : ''}>参数 (x(t),y(t))</option>
              <option value="vectorfield" ${l.type === 'vectorfield' ? 'selected' : ''}>2D 向量场</option>
            </select>
            <button type="button" class="mfg-ibtn ${l.visible ? '' : 'muted'}" data-lvis="${idx}" title="显示/隐藏">${l.visible ? '👁' : '🚫'}</button>
            ${layers2d.length > 1 ? `<button type="button" class="mfg-ibtn del" data-ldel="${idx}" title="删除此图层">✕</button>` : ''}
          </div>
          <div class="mfg-layer-inps">
            <input type="text" class="mfg-linp" data-lexpr="${idx}" value="${escHtml(l.expr)}" placeholder="${l.type === 'implicit' ? '如 x²/9 + y²/4 = 1' : l.type === 'polar' ? '如 2(1 - sin(θ))' : l.type === 'parametric' ? 'x(t) 如 2cos(t)' : l.type === 'vectorfield' ? 'P(x,y) 如 -y' : '如 x² - 2x - 3'}" />
            ${(l.type === 'parametric' || l.type === 'vectorfield') ? `<input type="text" class="mfg-linp" data-lexpr2="${idx}" value="${escHtml(l.expr2 || '')}" placeholder="${l.type === 'parametric' ? 'y(t) 如 2sin(t)' : 'Q(x,y) 如 x'}" />` : ''}
          </div>
          <div class="mfg-lerr" data-lerr="${idx}"></div>
        </div>
      `).join('');

      layersEl.querySelectorAll('[data-ltype]').forEach(sel => {
        sel.addEventListener('change', () => {
          const i = Number(sel.dataset.ltype);
          layers2d[i].type = sel.value;
          if (sel.value === 'polar') { layers2d[i].tMin = 0; layers2d[i].tMax = 6.2832; if (!layers2d[i].expr) layers2d[i].expr = '2(1 - sin(θ))'; }
          if (sel.value === 'parametric' && !layers2d[i].expr2) { layers2d[i].expr = '2cos(t)'; layers2d[i].expr2 = '2sin(t)'; }
          if (sel.value === 'vectorfield' && !layers2d[i].expr2) { layers2d[i].expr = '-y'; layers2d[i].expr2 = 'x'; }
          render2DLayersUI();
          sync2DToEngine();
        });
      });
      layersEl.querySelectorAll('[data-lvis]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.lvis);
          layers2d[i].visible = !layers2d[i].visible;
          render2DLayersUI();
          sync2DToEngine();
        });
      });
      layersEl.querySelectorAll('[data-ldel]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.ldel);
          if (layers2d.length <= 1) return;
          layers2d.splice(i, 1);
          render2DLayersUI();
          sync2DToEngine();
        });
      });
      let deb2d = null;
      layersEl.querySelectorAll('[data-lexpr]').forEach(inp => {
        inp.addEventListener('input', () => {
          layers2d[Number(inp.dataset.lexpr)].expr = inp.value;
          clearTimeout(deb2d);
          deb2d = setTimeout(sync2DToEngine, 120);
        });
      });
      layersEl.querySelectorAll('[data-lexpr2]').forEach(inp => {
        inp.addEventListener('input', () => {
          layers2d[Number(inp.dataset.lexpr2)].expr2 = inp.value;
          clearTimeout(deb2d);
          deb2d = setTimeout(sync2DToEngine, 120);
        });
      });
    }

    // -----------------------------------------------------------------------
    // 3D Engine Lazy Boot & Rendering
    // -----------------------------------------------------------------------
    function ensure3D() {
      if (!engine3d && MF.Plot3D) {
        engine3d = new MF.Plot3D(canvas3d, { theme: getTheme() });
        render3DFormUI();
        rebuild3D();
      }
      if (engine3d) {
        engine3d.setTheme(getTheme());
        setTimeout(() => engine3d && engine3d.resize(), 30);
      }
    }

    function render3DFormUI() {
      mode3dSel.value = cfg3d.mode;
      const m = cfg3d.mode;
      if (m === 'surface') {
        form3dEl.innerHTML = `
          <label>曲面方程 z = f(x, y) <input type="text" data-3f="expr" value="${escHtml(cfg3d.expr)}" /></label>
          <div class="mfg-grid2">
            <label>x 范围 <div class="mfg-pair"><input type="number" step="1" data-3f="xMin" value="${escHtml(cfg3d.xMin)}" /><input type="number" step="1" data-3f="xMax" value="${escHtml(cfg3d.xMax)}" /></div></label>
            <label>y 范围 <div class="mfg-pair"><input type="number" step="1" data-3f="yMin" value="${escHtml(cfg3d.yMin)}" /><input type="number" step="1" data-3f="yMax" value="${escHtml(cfg3d.yMax)}" /></div></label>
          </div>
          <label class="mfg-chk" style="margin-top:4px;"><input type="checkbox" data-3f-chk="showTangent" ${cfg3d.showTangent ? 'checked' : ''} /> 显示切平面与法向量（勾选立即更新）</label>
          <div class="mfg-grid2 mfg-tan-pt" data-3d-tanpts style="display:${cfg3d.showTangent ? 'grid' : 'none'};">
            <label>切点 x₀ <input type="number" step="0.2" data-3f="tx" value="${escHtml(cfg3d.tx ?? 1)}" /></label>
            <label>切点 y₀ <input type="number" step="0.2" data-3f="ty" value="${escHtml(cfg3d.ty ?? 0.8)}" /></label>
          </div>
        `;
        const tanChk3d = form3dEl.querySelector('[data-3f-chk="showTangent"]');
        const tanPtsEl = form3dEl.querySelector('[data-3d-tanpts]');
        if (tanChk3d) {
          tanChk3d.addEventListener('change', () => {
            cfg3d.showTangent = tanChk3d.checked;
            if (tanPtsEl) tanPtsEl.style.display = cfg3d.showTangent ? 'grid' : 'none';
            read3DForm();
            ensure3D();
            rebuild3D();
          });
        }
        let debTan = null;
        form3dEl.querySelectorAll('[data-3f="tx"], [data-3f="ty"]').forEach(inp => {
          inp.addEventListener('input', () => {
            clearTimeout(debTan);
            debTan = setTimeout(() => {
              read3DForm();
              ensure3D();
              rebuild3D();
            }, 80);
          });
        });
      } else if (m === 'parametric') {
        form3dEl.innerHTML = `
          <label>x(u, v) <input type="text" data-3f="exprX" value="${escHtml(cfg3d.exprX)}" /></label>
          <label>y(u, v) <input type="text" data-3f="exprY" value="${escHtml(cfg3d.exprY)}" /></label>
          <label>z(u, v) <input type="text" data-3f="exprZ" value="${escHtml(cfg3d.exprZ)}" /></label>
          <div class="mfg-grid2">
            <label>u 范围 <div class="mfg-pair"><input type="text" data-3f="uMin" value="${escHtml(cfg3d.uMin)}" /><input type="text" data-3f="uMax" value="${escHtml(cfg3d.uMax)}" /></div></label>
            <label>v 范围 <div class="mfg-pair"><input type="text" data-3f="vMin" value="${escHtml(cfg3d.vMin)}" /><input type="text" data-3f="vMax" value="${escHtml(cfg3d.vMax)}" /></div></label>
          </div>
        `;
      } else if (m === 'curve') {
        form3dEl.innerHTML = `
          <label>x(t) <input type="text" data-3f="exprX" value="${escHtml(cfg3d.exprX)}" /></label>
          <label>y(t) <input type="text" data-3f="exprY" value="${escHtml(cfg3d.exprY)}" /></label>
          <label>z(t) <input type="text" data-3f="exprZ" value="${escHtml(cfg3d.exprZ)}" /></label>
          <div class="mfg-grid2">
            <label>t 下限 <input type="text" data-3f="tMin" value="${escHtml(cfg3d.tMin)}" /></label>
            <label>t 上限 <input type="text" data-3f="tMax" value="${escHtml(cfg3d.tMax)}" /></label>
          </div>
        `;
      } else if (m === 'implicit') {
        form3dEl.innerHTML = `
          <label>隐式方程 F(x, y, z) = 0 <input type="text" data-3f="expr" value="${escHtml(cfg3d.expr)}" /></label>
          <label>渲染半宽 range <input type="number" step="0.5" data-3f="range" value="${escHtml(cfg3d.range)}" /></label>
        `;
      } else if (m === 'double-integral') {
        form3dEl.innerHTML = `
          <label>坐标系 <select class="mfg-sel" data-3f="coord">
            <option value="polar" ${cfg3d.coord === 'polar' ? 'selected' : ''}>极坐标 (θ, r)</option>
            <option value="cartesian" ${cfg3d.coord === 'cartesian' ? 'selected' : ''}>直角坐标 (x, y)</option>
          </select></label>
          <label>曲顶 z = f(x, y) <input type="text" data-3f="expr" value="${escHtml(cfg3d.expr)}" /></label>
          <div class="mfg-grid2">
            <label>外层范围 <div class="mfg-pair"><input type="text" data-3f="uLow" value="${escHtml(cfg3d.uLow)}" /><input type="text" data-3f="uHigh" value="${escHtml(cfg3d.uHigh)}" /></div></label>
            <label>内层范围 <div class="mfg-pair"><input type="text" data-3f="vLow" value="${escHtml(cfg3d.vLow)}" /><input type="text" data-3f="vHigh" value="${escHtml(cfg3d.vHigh)}" /></div></label>
          </div>
        `;
      } else if (m === 'triple-integral') {
        const b = cfg3d.bounds || { l1: '0', h1: '2π', l2: '0', h2: 'π', l3: '0', h3: '2' };
        form3dEl.innerHTML = `
          <label>坐标系 <select class="mfg-sel" data-3f="coord">
            <option value="spherical" ${cfg3d.coord === 'spherical' ? 'selected' : ''}>球坐标 (θ, φ, ρ)</option>
            <option value="cylindrical" ${cfg3d.coord === 'cylindrical' ? 'selected' : ''}>柱坐标 (θ, r, z)</option>
            <option value="cartesian" ${cfg3d.coord === 'cartesian' ? 'selected' : ''}>直角坐标 (x, y, z)</option>
          </select></label>
          <label>密度场 f(x, y, z) <input type="text" data-3f="expr" value="${escHtml(cfg3d.expr)}" /></label>
          <div class="mfg-grid3">
            <label>外层 <div class="mfg-pair"><input type="text" data-3b="l1" value="${escHtml(b.l1)}" /><input type="text" data-3b="h1" value="${escHtml(b.h1)}" /></div></label>
            <label>中层 <div class="mfg-pair"><input type="text" data-3b="l2" value="${escHtml(b.l2)}" /><input type="text" data-3b="h2" value="${escHtml(b.h2)}" /></div></label>
            <label>内层 <div class="mfg-pair"><input type="text" data-3b="l3" value="${escHtml(b.l3)}" /><input type="text" data-3b="h3" value="${escHtml(b.h3)}" /></div></label>
          </div>
        `;
      } else if (m === 'transform3d') {
        form3dEl.innerHTML = `
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">拖动进度条观察单位立方体在 3×3 矩阵作用下的线性变换：</div>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="range" min="0" max="1" step="0.02" value="${cfg3d.t ?? 1}" data-3d-tt style="flex:1;" />
            <button type="button" class="mfg-btn primary" data-3d-tplay>▶ 动画</button>
          </div>
        `;
        const tt = form3dEl.querySelector('[data-3d-tt]');
        if (tt) tt.addEventListener('input', () => { cfg3d.t = Number(tt.value); rebuild3D(); });
        const tp = form3dEl.querySelector('[data-3d-tplay]');
        if (tp) {
          tp.addEventListener('click', () => {
            clearInterval(anim3dTimer);
            let t = 0;
            anim3dTimer = setInterval(() => {
              t += 0.035;
              if (t >= 1) { t = 1; clearInterval(anim3dTimer); }
              cfg3d.t = t;
              if (tt) tt.value = String(t);
              rebuild3D();
            }, 30);
          });
        }
      }
    }

    function read3DForm() {
      form3dEl.querySelectorAll('[data-3f]').forEach(el => {
        const k = el.dataset['3f'];
        cfg3d[k] = el.type === 'number' ? Number(el.value) : el.value.trim();
      });
      form3dEl.querySelectorAll('[data-3f-chk]').forEach(el => {
        cfg3d[el.dataset['3fChk']] = el.checked;
      });
      const bEls = form3dEl.querySelectorAll('[data-3b]');
      if (bEls.length) {
        cfg3d.bounds = cfg3d.bounds || {};
        bEls.forEach(el => { cfg3d.bounds[el.dataset['3b']] = el.value.trim(); });
      }
    }

    function rebuild3D() {
      if (!engine3d) return;
      try {
        engine3d.buildScene(cfg3d);
      } catch (err) {
        onToast('3D 建模提示：' + err.message);
      }
    }

    // -----------------------------------------------------------------------
    // Sub-tab switching & event bindings
    // -----------------------------------------------------------------------
    function switchSub(sub) {
      activeSub = sub === '3d' ? '3d' : '2d';
      container.querySelectorAll('[data-gsub]').forEach(b => b.classList.toggle('active', b.dataset.gsub === activeSub));
      container.querySelectorAll('[data-gpane]').forEach(p => p.classList.toggle('active', p.dataset.gpane === activeSub));
      if (appBtn) appBtn.style.display = activeSub === '2d' ? '' : 'none';
      if (activeSub === '2d') ensure2D();
      else ensure3D();
    }

    container.querySelectorAll('[data-gsub]').forEach(btn => {
      btn.addEventListener('click', () => switchSub(btn.dataset.gsub));
    });

    // 2D buttons
    container.querySelector('[data-2d-add]').addEventListener('click', () => {
      layers2d.push({
        id: 'L' + (layerSeq++),
        type: 'explicit',
        expr: 'sin(x)',
        expr2: '',
        tMin: -6.28, tMax: 6.28,
        color: LAYER_COLORS[(layers2d.length) % LAYER_COLORS.length],
        visible: true
      });
      render2DLayersUI();
      sync2DToEngine();
    });

    container.querySelector('[data-2d-inttoggle]').addEventListener('click', () => {
      ov2d.intersections = !ov2d.intersections;
      sync2DToEngine();
    });
    container.querySelector('[data-2d-findint]').addEventListener('click', () => {
      ensure2D();
      ov2d.intersections = true;
      const hits = engine2d.focusIntersections();
      sync2DToEngine();
      onToast(hits.length ? `已定位 ${hits.length} 个交点/截距并自动居中` : '当前曲线在可视范围内暂无实交点');
    });
    container.querySelector('[data-2d-fit]').addEventListener('click', () => {
      ensure2D();
      engine2d.fitToCurves();
      syncTx0SliderBounds(engine2d.getVisibleBounds(), !ov2d.tangent);
    });
    container.querySelector('[data-2d-reset]').addEventListener('click', () => {
      ensure2D();
      engine2d.resetView();
      syncTx0SliderBounds(engine2d.getVisibleBounds(), true);
    });
    container.querySelector('[data-2d-zi]').addEventListener('click', () => {
      ensure2D();
      engine2d.zoomBy(1.25);
      syncTx0SliderBounds(engine2d.getVisibleBounds(), !ov2d.tangent);
    });
    container.querySelector('[data-2d-zo]').addEventListener('click', () => {
      ensure2D();
      engine2d.zoomBy(0.8);
      syncTx0SliderBounds(engine2d.getVisibleBounds(), !ov2d.tangent);
    });
    container.querySelector('[data-2d-png]').addEventListener('click', () => {
      ensure2D();
      savePng(engine2d.exportPNG(), 'mathforge_2d.png', onToast);
    });

    const tanChk = container.querySelector('[data-2d-tan]');
    const tx0Inp = container.querySelector('[data-2d-tx0]');
    const tx0NumInp = container.querySelector('[data-2d-tx0num]');
    tanChk.addEventListener('change', () => { ov2d.tangent = tanChk.checked; sync2DToEngine(); });
    tx0Inp.addEventListener('input', () => {
      const v = Number(tx0Inp.value);
      ov2d.tx0 = v;
      if (tx0NumInp) tx0NumInp.value = fmtCoord(v);
      if (!ov2d.tangent) { ov2d.tangent = true; tanChk.checked = true; }
      sync2DToEngine();
    });
    if (tx0NumInp) {
      tx0NumInp.addEventListener('input', () => {
        const v = Number(tx0NumInp.value);
        if (!Number.isFinite(v)) return;
        ov2d.tx0 = v;
        if (Number(tx0Inp.min) > v) tx0Inp.min = String(v - 2);
        if (Number(tx0Inp.max) < v) tx0Inp.max = String(v + 2);
        tx0Inp.value = String(v);
        if (!ov2d.tangent) { ov2d.tangent = true; tanChk.checked = true; }
        sync2DToEngine();
      });
    }
    container.querySelectorAll('[data-tan-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        ov2d.tanMode = btn.dataset.tanMode;
        if (!ov2d.tangent) { ov2d.tangent = true; tanChk.checked = true; }
        sync2DToEngine();
      });
    });
    const tanSel1 = container.querySelector('[data-2d-tan-l1]');
    const tanSel2 = container.querySelector('[data-2d-tan-l2]');
    if (tanSel1) tanSel1.addEventListener('change', () => {
      ov2d.tanIdx1 = Number(tanSel1.value);
      if (ov2d.tanIdx2 === ov2d.tanIdx1) {
        const alt = getExplicitCandidates(lastCompiled2d).find(c => c.idx !== ov2d.tanIdx1);
        if (alt) ov2d.tanIdx2 = alt.idx;
      }
      if (!ov2d.tangent) { ov2d.tangent = true; tanChk.checked = true; }
      sync2DToEngine();
    });
    if (tanSel2) tanSel2.addEventListener('change', () => {
      ov2d.tanIdx2 = Number(tanSel2.value);
      if (ov2d.tanIdx1 === ov2d.tanIdx2) {
        const alt = getExplicitCandidates(lastCompiled2d).find(c => c.idx !== ov2d.tanIdx2);
        if (alt) ov2d.tanIdx1 = alt.idx;
      }
      if (!ov2d.tangent) { ov2d.tangent = true; tanChk.checked = true; }
      sync2DToEngine();
    });

    const intChk = container.querySelector('[data-2d-int]');
    const iaInp = container.querySelector('[data-2d-ia]');
    const ibInp = container.querySelector('[data-2d-ib]');
    const riemChk = container.querySelector('[data-2d-riem]');
    intChk.addEventListener('change', () => { ov2d.integral = intChk.checked; sync2DToEngine(); });
    container.querySelectorAll('[data-int-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        ov2d.intMode = btn.dataset.intMode;
        if (!ov2d.integral) { ov2d.integral = true; intChk.checked = true; }
        sync2DToEngine();
      });
    });
    const intSel1 = container.querySelector('[data-2d-int-l1]');
    const intSel2 = container.querySelector('[data-2d-int-l2]');
    if (intSel1) intSel1.addEventListener('change', () => {
      ov2d.intIdx1 = Number(intSel1.value);
      ov2d.intPairCursor = 0;
      if (ov2d.intIdx2 === ov2d.intIdx1) {
        const alt = getExplicitCandidates(lastCompiled2d).find(c => c.idx !== ov2d.intIdx1);
        if (alt) ov2d.intIdx2 = alt.idx;
      }
      if (!ov2d.integral) { ov2d.integral = true; intChk.checked = true; }
      sync2DToEngine();
    });
    if (intSel2) intSel2.addEventListener('change', () => {
      ov2d.intIdx2 = Number(intSel2.value);
      ov2d.intPairCursor = 0;
      if (ov2d.intIdx1 === ov2d.intIdx2) {
        const alt = getExplicitCandidates(lastCompiled2d).find(c => c.idx !== ov2d.intIdx2);
        if (alt) ov2d.intIdx1 = alt.idx;
      }
      if (!ov2d.integral) { ov2d.integral = true; intChk.checked = true; }
      sync2DToEngine();
    });
    const useIntBoundsBtn = container.querySelector('[data-2d-use-intbounds]');
    if (useIntBoundsBtn) {
      useIntBoundsBtn.addEventListener('click', () => {
        ensure2D();
        const hits = engine2d.findPairIntersections(ov2d.intIdx1, ov2d.intIdx2);
        if (hits.length < 2) {
          onToast('两条所选曲线不足 2 个实交点，请手动输入区间 [a, b]');
          return;
        }
        const pairCount = hits.length - 1;
        const pIdx = ov2d.intPairCursor % pairCount;
        ov2d.intPairCursor = (pIdx + 1) % pairCount;
        const x1 = hits[pIdx].x, x2 = hits[pIdx + 1].x;
        ov2d.iaStr = fmtCoord(x1);
        ov2d.ibStr = fmtCoord(x2);
        ov2d.ia = x1;
        ov2d.ib = x2;
        ov2d.integral = true;
        ov2d.intMode = 'between';
        ov2d.intersections = true;
        intChk.checked = true;
        iaInp.value = ov2d.iaStr;
        ibInp.value = ov2d.ibStr;
        sync2DToEngine();
        onToast(`已自动填入相邻交点 [${ov2d.iaStr}, ${ov2d.ibStr}]` + (pairCount > 1 ? `（再点可切换下一组交点）` : ''));
      });
    }
    iaInp.addEventListener('input', () => {
      ov2d.iaStr = iaInp.value.trim();
      ov2d.ia = evalBoundExpr(ov2d.iaStr, { a: ov2d.pa, b: ov2d.pb, k: 1 }, ov2d.ia);
      sync2DToEngine();
    });
    ibInp.addEventListener('input', () => {
      ov2d.ibStr = ibInp.value.trim();
      ov2d.ib = evalBoundExpr(ov2d.ibStr, { a: ov2d.pa, b: ov2d.pb, k: 1 }, ov2d.ib);
      sync2DToEngine();
    });
    riemChk.addEventListener('change', () => { ov2d.showRiemann = riemChk.checked; sync2DToEngine(); });

    const paInp = container.querySelector('[data-2d-pa]');
    const pbInp = container.querySelector('[data-2d-pb]');
    paInp.addEventListener('input', () => {
      ov2d.pa = Number(paInp.value);
      container.querySelector('[data-2d-palbl]').textContent = ov2d.pa.toFixed(1);
      sync2DToEngine();
    });
    pbInp.addEventListener('input', () => {
      ov2d.pb = Number(pbInp.value);
      container.querySelector('[data-2d-pblbl]').textContent = ov2d.pb.toFixed(1);
      sync2DToEngine();
    });

    const transBox2d = container.querySelector('[data-2d-transbox]');
    const tt2d = container.querySelector('[data-2d-tt]');
    tt2d.addEventListener('input', () => {
      if (ov2d.transform) { ov2d.transform.t = Number(tt2d.value); sync2DToEngine(); }
    });
    container.querySelector('[data-2d-tplay]').addEventListener('click', () => {
      if (!ov2d.transform) return;
      clearInterval(anim2dTimer);
      let t = 0;
      anim2dTimer = setInterval(() => {
        t += 0.035;
        if (t >= 1) { t = 1; clearInterval(anim2dTimer); }
        ov2d.transform.t = t;
        tt2d.value = String(t);
        sync2DToEngine();
      }, 30);
    });
    container.querySelector('[data-2d-tclr]').addEventListener('click', () => {
      ov2d.transform = null;
      transBox2d.style.display = 'none';
      sync2DToEngine();
    });

    container.querySelectorAll('[data-p2d]').forEach(btn => {
      btn.addEventListener('click', () => load2DPreset(Number(btn.dataset.p2d), Number(btn.dataset.p2d) >= 8));
    });

    // 3D buttons
    mode3dSel.addEventListener('change', () => {
      cfg3d.mode = mode3dSel.value;
      render3DFormUI();
      rebuild3D();
    });
    container.querySelector('[data-3d-render]').addEventListener('click', () => {
      read3DForm();
      ensure3D();
      rebuild3D();
    });
    container.querySelector('[data-3d-cmap]').addEventListener('change', e => {
      ensure3D();
      engine3d.colormap = e.target.value;
      rebuild3D();
    });
    container.querySelector('[data-3d-op]').addEventListener('input', e => {
      ensure3D();
      engine3d.opacity = Number(e.target.value);
      rebuild3D();
    });
    container.querySelector('[data-3d-wire]').addEventListener('change', e => {
      ensure3D();
      engine3d.showWireframe = e.target.checked;
      rebuild3D();
    });
    container.querySelector('[data-3d-cont]').addEventListener('change', e => {
      ensure3D();
      engine3d.showContours = e.target.checked;
      rebuild3D();
    });
    container.querySelector('[data-3d-proj]').addEventListener('click', () => {
      ensure3D();
      engine3d.setProjection(engine3d.projection === 'ortho' ? 'perspective' : 'ortho');
    });
    container.querySelector('[data-3d-rot]').addEventListener('click', btn => {
      ensure3D();
      engine3d.setAutoRotate(!engine3d.autoRotate);
      btn.target.classList.toggle('active', engine3d.autoRotate);
    });
    container.querySelector('[data-3d-exp2]').addEventListener('click', () => {
      read3DForm();
      if (cfg3d.mode === 'surface') {
        cfg3d.xMin *= 2; cfg3d.xMax *= 2; cfg3d.yMin *= 2; cfg3d.yMax *= 2;
      } else if (cfg3d.mode === 'implicit') {
        cfg3d.range = Number(cfg3d.range || 2.6) * 1.6;
      }
      render3DFormUI();
      ensure3D();
      rebuild3D();
    });
    container.querySelector('[data-3d-png]').addEventListener('click', () => {
      ensure3D();
      savePng(engine3d.exportPNG(), 'mathforge_3d.png', onToast);
    });
    container.querySelector('[data-3d-obj]').addEventListener('click', () => {
      ensure3D();
      saveObj(engine3d.exportOBJ(), 'mathforge_model.obj', onToast);
    });
    container.querySelectorAll('[data-v3]').forEach(btn => {
      btn.addEventListener('click', () => { ensure3D(); engine3d.setViewPreset(btn.dataset.v3); });
    });
    container.querySelectorAll('[data-p3d]').forEach(btn => {
      btn.addEventListener('click', () => load3DPreset(Number(btn.dataset.p3d)));
    });

    // -----------------------------------------------------------------------
    // External Programmatic APIs (called from Calculator, Knowledge Hub, AI Tutor)
    // -----------------------------------------------------------------------
    function load2DPreset(index, enableInts) {
      const list = (MF.PRESETS && MF.PRESETS.plot2d) || [];
      const p = list[index];
      if (!p) return;
      switchSub('2d');
      ov2d.transform = null;
      transBox2d.style.display = 'none';
      layers2d = p.layers.map((l, i) => Object.assign({
        id: 'L' + (layerSeq++),
        type: 'explicit', expr: '', expr2: '',
        tMin: l.type === 'polar' ? 0 : -6.28, tMax: 6.28,
        color: LAYER_COLORS[i % LAYER_COLORS.length], visible: true
      }, l));
      ov2d.intersections = !!enableInts;
      render2DLayersUI();
      sync2DToEngine();
      if (enableInts) engine2d.focusIntersections();
      else engine2d.resetView();
      syncTx0SliderBounds(engine2d.getVisibleBounds(), !ov2d.tangent);
    }

    function load3DPreset(index) {
      const list = (MF.PRESETS && MF.PRESETS.plot3d) || [];
      const p = list[index];
      if (!p) return;
      switchSub('3d');
      cfg3d = Object.assign({}, cfg3d, p);
      render3DFormUI();
      ensure3D();
      rebuild3D();
    }

    function plot2DExpressions(exprs, integralBounds, varName) {
      switchSub('2d');
      ov2d.transform = null;
      transBox2d.style.display = 'none';
      layers2d = (exprs || []).map((ex, i) => ({
        id: 'L' + (layerSeq++),
        type: 'explicit', expr: ex, expr2: '',
        varAlias: varName && varName !== 'x' ? varName : undefined,
        tMin: -6.28, tMax: 6.28,
        color: LAYER_COLORS[i % LAYER_COLORS.length], visible: true
      }));
      if (integralBounds && integralBounds.length === 2) {
        ov2d.integral = true;
        ov2d.iaStr = formatBoundText(integralBounds[0]);
        ov2d.ibStr = formatBoundText(integralBounds[1]);
        ov2d.ia = evalBoundExpr(ov2d.iaStr, { a: ov2d.pa, b: ov2d.pb, k: 1 }, 0);
        ov2d.ib = evalBoundExpr(ov2d.ibStr, { a: ov2d.pa, b: ov2d.pb, k: 1 }, 1);
        intChk.checked = true;
        iaInp.value = ov2d.iaStr;
        ibInp.value = ov2d.ibStr;
      } else {
        ov2d.integral = false;
        intChk.checked = false;
      }
      render2DLayersUI();
      sync2DToEngine();
      engine2d.resetView();
    }

    function plot2DPolar(expr) {
      switchSub('2d');
      ov2d.transform = null;
      ov2d.integral = false;
      intChk.checked = false;
      transBox2d.style.display = 'none';
      layers2d = [{
        id: 'L' + (layerSeq++),
        type: 'polar', expr: expr || '2(1 - sin(θ))', expr2: '',
        tMin: 0, tMax: 6.2832,
        color: LAYER_COLORS[0], visible: true
      }];
      render2DLayersUI();
      sync2DToEngine();
      engine2d.resetView();
    }

    function append2DLayers(layerSpecs) {
      switchSub('2d');
      ov2d.transform = null;
      transBox2d.style.display = 'none';
      const toAdd = (layerSpecs || []).filter(sp => sp && sp.expr);
      if (!toAdd.length) return;
      toAdd.forEach(spec => {
        const type = spec.type || 'explicit';
        const expr = String(spec.expr || '').trim();
        layers2d.push({
          id: 'L' + (layerSeq++),
          type,
          expr,
          expr2: spec.expr2 || '',
          varAlias: spec.varAlias || undefined,
          scopeSnap: spec.scopeSnap || null,
          tMin: type === 'polar' ? 0 : -6.2832,
          tMax: 6.2832,
          color: LAYER_COLORS[layers2d.length % LAYER_COLORS.length],
          visible: true
        });
      });
      ov2d.intersections = layers2d.length > 1;
      render2DLayersUI();
      sync2DToEngine();
      if (engine2d) engine2d.fitToCurves();
    }

    function plot2DBatch(layerSpecs) {
      switchSub('2d');
      ov2d.transform = null;
      ov2d.integral = false;
      intChk.checked = false;
      transBox2d.style.display = 'none';
      layers2d = (layerSpecs || []).map((spec, i) => ({
        id: 'L' + (layerSeq++),
        type: spec.type || 'explicit',
        expr: spec.expr || '',
        expr2: spec.expr2 || '',
        varAlias: spec.varAlias || undefined,
        scopeSnap: spec.scopeSnap || null,
        tMin: spec.type === 'polar' ? 0 : -6.2832,
        tMax: 6.2832,
        color: LAYER_COLORS[i % LAYER_COLORS.length],
        visible: true
      }));
      ov2d.intersections = layers2d.length > 1;
      render2DLayersUI();
      sync2DToEngine();
      engine2d.resetView();
    }

    function plot2DImplicit(exprs) {
      switchSub('2d');
      ov2d.transform = null;
      transBox2d.style.display = 'none';
      layers2d = (exprs || []).map((ex, i) => ({
        id: 'L' + (layerSeq++),
        type: 'implicit', expr: ex, expr2: '',
        tMin: -6.28, tMax: 6.28,
        color: LAYER_COLORS[i % LAYER_COLORS.length], visible: true
      }));
      ov2d.intersections = true;
      render2DLayersUI();
      sync2DToEngine();
      engine2d.focusIntersections();
    }

    function plot2DFree(expr, varName, scopeSnap, label) {
      switchSub('2d');
      ov2d.transform = null;
      transBox2d.style.display = 'none';
      layers2d = [{
        id: 'L' + (layerSeq++),
        type: 'explicit', expr, expr2: '',
        varAlias: varName || 'x', scopeSnap, label,
        color: LAYER_COLORS[0], visible: true
      }];
      render2DLayersUI();
      sync2DToEngine();
      engine2d.resetView();
    }

    function plot2DTransform(matrix, eigenVecs) {
      switchSub('2d');
      ov2d.transform = { matrix, eigenVecs: eigenVecs || [], t: 1 };
      transBox2d.style.display = 'block';
      tt2d.value = '1';
      if (isMobile) {
        mob2dTab = 'explore';
        syncMobileSideTabs();
      }
      sync2DToEngine();
      engine2d.resetView();
    }

    function plot3DExpr(expr, scopeSnap) {
      switchSub('3d');
      cfg3d = Object.assign({}, cfg3d, { mode: 'surface', expr, scopeSnap: scopeSnap || null, xMin: -4, xMax: 4, yMin: -4, yMax: 4 });
      render3DFormUI();
      ensure3D();
      rebuild3D();
    }

    function plot3DImplicit(expr) {
      switchSub('3d');
      cfg3d = Object.assign({}, cfg3d, { mode: 'implicit', expr, range: 3.2 });
      render3DFormUI();
      ensure3D();
      rebuild3D();
    }

    function plot3DDouble(h) {
      switchSub('3d');
      cfg3d = Object.assign({}, cfg3d, {
        mode: 'double-integral',
        coord: h.coord || 'cartesian',
        expr: h.expr || 'x + y',
        uLow: h.uLow || '0', uHigh: h.uHigh || '1',
        vLow: h.vLow || '0', vHigh: h.vHigh || '1'
      });
      render3DFormUI();
      ensure3D();
      rebuild3D();
    }

    function plot3DTriple(h) {
      switchSub('3d');
      cfg3d = Object.assign({}, cfg3d, {
        mode: 'triple-integral',
        coord: h.coord || 'spherical',
        expr: h.expr || 'x^2 + y^2 + z^2',
        bounds: h.bounds || { l1: '0', h1: '2π', l2: '0', h2: 'π', l3: '0', h3: '2' }
      });
      render3DFormUI();
      ensure3D();
      rebuild3D();
    }

    function plot3DTransform(matrix) {
      switchSub('3d');
      cfg3d = Object.assign({}, cfg3d, { mode: 'transform3d', matrix, t: 1 });
      render3DFormUI();
      ensure3D();
      rebuild3D();
    }

    window.addEventListener('resize', () => {
      if (activeSub === '2d' && engine2d) engine2d.resize();
      if (activeSub === '3d' && engine3d) engine3d.resize();
    });

    return {
      onActivate(sub) {
        switchSub(sub || activeSub);
      },
      setTheme(theme) {
        if (engine2d) engine2d.setTheme(theme);
        if (engine3d) engine3d.setTheme(theme);
      },
      load2DPreset,
      load3DPreset,
      plot2DExpressions,
      plot2DPolar,
      plot2DBatch,
      append2DLayers,
      plot2DImplicit,
      plot2DFree,
      plot2DTransform,
      plot3DExpr,
      plot3DImplicit,
      plot3DDouble,
      plot3DTriple,
      plot3DTransform,
      get2DLayerCount: () => layers2d.length,
      get2DLayers: () => layers2d.slice(),
      get2DEngine: () => engine2d,
      get3DEngine: () => engine3d,
      get3DConfig: () => Object.assign({}, cfg3d)
    };
  }

  MF.GraphWorkbench = { mount };
})(typeof window !== 'undefined' ? window : globalThis);
