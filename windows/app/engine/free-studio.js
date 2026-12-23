/**
 * MathForge Studio — Unified Scientific Calculator & Smart Auto-Routing Math Workbench
 * Combines:
 *   1. Standard ergonomic scientific calculator (DEG/RAD, Real/Complex, S<=>D, live preview, Ans, History Tape)
 *   2. Zero-category smart auto-routing (arithmetic, BigInt fractions, equations, inequalities, systems,
 *      context action capsules for 1-var/2-var functions, calculus, matrices)
 *   3. Collapsible Visual Helper Drawer (Matrix A/B, Multiple Integrals, Taylor / 1st & 2nd-Order ODE / Div-Curl)
 *   4. Single shared Online AI API configuration modal (MF.AIConfig)
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});
  const P = MF.Parser;

  const HISTORY_KEY = 'mf_calc_history_v1';
  const API_CFG_KEY = 'mf_ai_api_cfg';

  const EXAMPLES = [
    { id: 'daily-pct', group: '日常', label: '125×8 + 15%', code: '125*8 + 15%' },
    { id: 'exact-frac', group: '分数', label: '1/7 + 1/13 + 1/17', code: '1/7 + 1/13 + 1/17' },
    { id: 'trig-rad', group: '三角', label: 'sin(30°) + √8', code: 'sin(30°) + sqrt(8)' },
    { id: 'quad-eq', group: '方程', label: '2x² − 5x − 3 = 0', code: '2x^2 - 5x - 3 = 0' },
    { id: 'ineq', group: '不等式', label: 'x² − 5x + 6 > 0', code: 'x^2 - 5x + 6 > 0' },
    { id: 'sys2', group: '方程组', label: '二元方程组', code: '2x + y = 5; x - y = 1' },
    { id: 'func-cap', group: '函数', label: 'x² − 4x + 3 (体检/求导)', code: 'x^2 - 4x + 3' },
    { id: 'def-int', group: '积分', label: '∫₀^π sin(x) dx', code: 'int(sin(x), x, 0, pi)' },
    { id: 'iint-ex', group: '重积分', label: '∬(x+y) dxdy', code: 'iint(x + y, x, 0, 1, y, 0, x)' },
    { id: 'mat-det', group: '矩阵', label: '行列式与逆矩阵', code: 'det([[1, 2], [3, 4]])' },
    { id: 'eq-int', group: '反求', label: '∫₀^a x² dx = 9', code: 'int(x^2, x, 0, a) = 9' }
  ];

  const API_PRESETS = [
    { name: 'DeepSeek', url: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-reasoner' },
    { name: '通义千问 Qwen', url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', model: 'qwen-plus' },
    { name: '硅基流动 SiliconFlow', url: 'https://api.siliconflow.cn/v1/chat/completions', model: 'deepseek-ai/DeepSeek-R1' },
    { name: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
    { name: 'Gemini (OpenAI兼容)', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.5-flash' }
  ];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderRichText(str) {
    let s = escHtml(str || '');
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => `<div style="margin:6px 0;overflow-x:auto;">${P.renderLatex(tex.trim(), true)}</div>`);
    s = s.replace(/\$([^$\n]+?)\$/g, (_, tex) => P.renderLatex(tex.trim(), false));
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\n/g, '<br/>');
    return s;
  }

  // =========================================================================
  // 1. SINGLE SHARED AI API CONFIGURATION (MF.AIConfig)
  // =========================================================================

  const _cfgListeners = [];

  function getApiCfg() {
    try {
      const c = JSON.parse(localStorage.getItem(API_CFG_KEY) || '{}');
      return { endpoint: c.endpoint || '', apiKey: c.apiKey || '', model: c.model || '' };
    } catch (_) {
      return { endpoint: '', apiKey: '', model: '' };
    }
  }

  function saveApiCfg(cfg) {
    try {
      localStorage.setItem(API_CFG_KEY, JSON.stringify(cfg));
    } catch (_) {}
    _cfgListeners.forEach(fn => { try { fn(hasApi()); } catch (_) {} });
  }

  function clearApiCfg() {
    try { localStorage.removeItem(API_CFG_KEY); } catch (_) {}
    _cfgListeners.forEach(fn => { try { fn(false); } catch (_) {} });
  }

  function hasApi() {
    const c = getApiCfg();
    return !!(c.endpoint && c.apiKey);
  }

  function onApiCfgChange(fn) {
    if (typeof fn === 'function') _cfgListeners.push(fn);
  }

  async function callOnlineMathAI(formulaLatex, rawExpr, localNote) {
    const cfg = getApiCfg();
    if (!cfg.endpoint || !cfg.apiKey) {
      throw new Error('尚未配置在线 AI 大模型 API Key');
    }
    const prompt = [
      '请作为严谨的数学导师，用中文给出以下数学问题的完整分步推导过程与最终结果。',
      '要求：行内公式用 $...$，独立公式用 $$...$$，步骤清晰编号。',
      '',
      '待求解公式 (LaTeX):',
      formulaLatex || rawExpr,
      rawExpr ? `\n原始表达式: ${rawExpr}` : '',
      localNote ? `\n本地离线引擎参考信息: ${localNote}` : ''
    ].join('\n');

    const resp = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + cfg.apiKey
      },
      body: JSON.stringify({
        model: cfg.model || 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是数绘工坊（MathForge）的数学推导专家，擅长初高中数学、微积分、重积分、线性代数与微分方程。' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2
      })
    });
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      throw new Error(`API 请求失败 (HTTP ${resp.status})${errTxt ? '：' + errTxt.slice(0, 120) : ''}`);
    }
    const data = await resp.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error('API 返回内容为空，请检查模型名与接口地址');
    return content;
  }

  function openApiModal(onSaved) {
    let modal = document.getElementById('mfsApiModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'mfsApiModal';
      modal.className = 'mfs-api-backdrop';
      modal.innerHTML = `
        <div class="mfs-api-dialog">
          <div class="mfs-head" style="margin-bottom:2px;">
            <span class="mfs-title">🤖 统一在线 AI API 配置（可选增强）</span>
            <button type="button" class="mfs-mini-btn" id="mfsApiClose">✕</button>
          </div>
          <div style="font-size:12px;color:var(--text-muted);line-height:1.5;">
            计算器、方程、微积分、重积分、矩阵与 2D/3D 绘图全部 <strong>100% 离线运行</strong>。配置 API 后，计算器难题推导与 AI 导师自由对话将共享此配置（密钥仅保存在本机）。
          </div>
          <div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:5px;font-weight:600;">一键填充主流大模型预设：</div>
            <div class="mfs-api-presets">
              ${API_PRESETS.map((p, i) => `<button type="button" class="mfs-mini-btn" data-apip="${i}">${escHtml(p.name)}</button>`).join('')}
            </div>
          </div>
          <div class="mfs-api-field">
            <label>API 接口地址（OpenAI 兼容 Chat Completions URL）</label>
            <input id="mfsApiUrl" placeholder="例如 https://api.deepseek.com/v1/chat/completions" />
          </div>
          <div class="mfs-api-field">
            <label>API Key（仅存在本机，不会上传到第三方）</label>
            <input id="mfsApiKey" type="password" placeholder="粘贴你的 sk-... 密钥" />
          </div>
          <div class="mfs-api-field">
            <label>模型名称</label>
            <input id="mfsApiModel" placeholder="例如 deepseek-reasoner / qwen-plus / gpt-4o-mini" />
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:4px;">
            <button type="button" class="mfs-mini-btn" id="mfsApiClear">恢复纯离线</button>
            <button type="button" class="mfs-mini-btn primary" id="mfsApiSave">💾 保存配置</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
      modal.querySelector('#mfsApiClose').addEventListener('click', () => modal.classList.remove('open'));
      modal.querySelectorAll('[data-apip]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = API_PRESETS[Number(btn.dataset.apip)];
          modal.querySelector('#mfsApiUrl').value = p.url;
          modal.querySelector('#mfsApiModel').value = p.model;
        });
      });
      modal.querySelector('#mfsApiClear').addEventListener('click', () => {
        clearApiCfg();
        modal.querySelector('#mfsApiUrl').value = '';
        modal.querySelector('#mfsApiKey').value = '';
        modal.querySelector('#mfsApiModel').value = '';
        modal.classList.remove('open');
        if (modal._onSaved) modal._onSaved(false);
      });
      modal.querySelector('#mfsApiSave').addEventListener('click', () => {
        const cfg = {
          endpoint: modal.querySelector('#mfsApiUrl').value.trim(),
          apiKey: modal.querySelector('#mfsApiKey').value.trim(),
          model: modal.querySelector('#mfsApiModel').value.trim()
        };
        saveApiCfg(cfg);
        modal.classList.remove('open');
        if (modal._onSaved) modal._onSaved(!!(cfg.endpoint && cfg.apiKey));
      });
    }
    const cur = getApiCfg();
    modal.querySelector('#mfsApiUrl').value = cur.endpoint || API_PRESETS[0].url;
    modal.querySelector('#mfsApiKey').value = cur.apiKey || '';
    modal.querySelector('#mfsApiModel').value = cur.model || API_PRESETS[0].model;
    modal._onSaved = onSaved;
    modal.classList.add('open');
  }

  function isModalOpen() {
    const modal = document.getElementById('mfsApiModal');
    return !!(modal && modal.classList.contains('open'));
  }

  function closeModal() {
    const modal = document.getElementById('mfsApiModal');
    if (modal && modal.classList.contains('open')) {
      modal.classList.remove('open');
      return true;
    }
    return false;
  }

  MF.AIConfig = {
    getCfg: getApiCfg,
    saveCfg: saveApiCfg,
    clearCfg: clearApiCfg,
    hasApi,
    openModal: openApiModal,
    closeModal,
    isModalOpen,
    onChange: onApiCfgChange,
    callOnlineMathAI,
    API_PRESETS
  };

  // =========================================================================
  // 2. HISTORY TAPE PERSISTENCE
  // =========================================================================

  function loadHistory() {
    try {
      const arr = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistory(arr) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(0, 40)));
    } catch (_) {}
  }

  // =========================================================================
  // 3. UNIFIED CALCULATOR WORKBENCH MOUNT
  // =========================================================================

  function mount(container, opts) {
    if (!container) return null;
    opts = opts || {};
    const isMobile = !!opts.mobile;
    const onAction = opts.onAction || function () {};
    const onToast = opts.onToast || function () {};

    let lastRunResult = null;
    let lastDirectResult = null;
    let lastPreviewVal = null;
    let currentCode = '';
    let currentLatexLines = [];
    let sdOverrideMode = null; // null | 'exact' | 'decimal' (user-triggered S⇔D override for current expr!)
    let history = loadHistory();

    function isValidAnsValue(v) {
      if (typeof v === 'number') return Number.isFinite(v);
      if (v && typeof v === 'object') {
        if ((v.__mf === 'complex' || v.__complex) && Number.isFinite(v.re) && Number.isFinite(v.im)) return true;
        if (v.__mf === 'vector' && Array.isArray(v.data) && v.data.length > 0) return true;
        if (v.__mf === 'matrix' && Array.isArray(v.rows) && v.rows.length > 0) return true;
      }
      if (Array.isArray(v) && v.length > 0) return true;
      return false;
    }

    function cloneAnsValue(v) {
      if (typeof v === 'number') return v;
      if (v && typeof v === 'object') {
        if (v.__mf === 'complex' || v.__complex) return { __mf: 'complex', re: v.re, im: v.im };
        if (v.__mf === 'vector' && Array.isArray(v.data)) return { __mf: 'vector', data: v.data.map(cloneAnsValue) };
        if (v.__mf === 'matrix' && Array.isArray(v.rows)) return { __mf: 'matrix', rows: v.rows.map(r => r.map(cloneAnsValue)) };
      }
      if (Array.isArray(v)) return v.map(x => (Array.isArray(x) ? x.slice() : cloneAnsValue(x)));
      return null;
    }

    let lastAns = history.length
      ? (isValidAnsValue(history[0].ansValue) ? cloneAnsValue(history[0].ansValue)
        : (typeof history[0].numValue === 'number' ? history[0].numValue : null))
      : null;
    let helperOpen = false;
    let helperTab = 'matrix';
    let showHistory = false;
    let mobileResultOpen = false;
    let modebarCollapsed = false;
    try {
      const savedMb = localStorage.getItem('mf_modebar_collapsed');
      modebarCollapsed = savedMb === null ? isMobile : (savedMb === '1');
    } catch (_) {
      modebarCollapsed = isMobile;
    }
    let modeReevalRaf = 0;

    // Matrix A/B state (independent dimensions for A & B so non-square A·B works!)
    const matState = {
      rows: 3, cols: 3,
      bRows: 3, bCols: 3,
      A: [['4', '1', '0'], ['0', '2', '0'], ['0', '1', '3']],
      b: ['5', '4', '6'],
      B: [['1', '0', '1'], ['0', '1', '0'], ['2', '0', '1']]
    };

    // Multiple integral wizard state (persisted fields for StudyHub sync & tweaking!)
    const intState = {
      sub: 'triple',
      dCoord: 'polar',
      dOrder: 'dydx',
      tCoord: 'spherical',
      tOrder: 'dzdydx',
      lastFocusedBound: null,
      defExpr: 'x*sin(x)', defV: 'x', defLow: '0', defHigh: 'π',
      dExprPolar: 'x² + y²', dExprCart: 'x + y',
      dThetaLow: '0', dThetaHigh: '2π', dRLow: '0', dRHigh: '2',
      dXLow: '0', dXHigh: '1', dYLow: '0', dYHigh: 'x',
      tExprSph: 'x² + y² + z²', tExprCyl: 'z', tExprCart: 'x + y + z',
      tThetaLow: '0', tThetaHigh: '2π', tPhiLow: '0', tPhiHigh: 'π', tRhoLow: '0', tRhoHigh: '2',
      tCylThetaLow: '0', tCylThetaHigh: '2π', tCylRLow: '0', tCylRHigh: '2', tCylZLow: 'r', tCylZHigh: '2',
      tXLow: '0', tXHigh: '1', tYLow: '0', tYHigh: '1-x', tZLow: '0', tZHigh: '1-x-y'
    };

    // Advanced calculus helper state (persisted fields for StudyHub sync & tweaking!)
    const advState = {
      sub: 'ode',
      odeType: 'second-const',
      odeA: '1', odeB: '2', odeC: '5',
      odeP: '2*x', odeQ: 'x',
      tayExpr: 'sin(x)', tayV: 'x', tayCenter: '0', tayOrder: '5',
      vecP: 'x*y', vecQ: 'y*z', vecR: 'z*x'
    };

    container.innerHTML = `
      <div class="mfs-shell ${isMobile ? 'mfs-mobile' : ''}">
        <div class="mfs-left">
          <div class="mfs-modebar${modebarCollapsed ? ' is-collapsed' : ''}" data-modebar>
            <div class="mfs-mode-compact">
              <button type="button" class="mfs-mode-pill" data-modebar-toggle title="展开/收起角度、复数、S⇔D 与 API 设置">
                <span data-modebar-summary>${MF.Settings.angleMode} · ${MF.Settings.complexMode ? '复数' : '实数'} · ${MF.Settings.displayMode === 'decimal' ? '小数' : '精确'}</span>
                <span class="mfs-mode-caret" data-modebar-caret>${modebarCollapsed ? '▾' : '▴'}</span>
              </button>
              <div class="mfs-mode-quick">
                <button type="button" class="mfs-mini-btn" data-toggle-helper title="可视化矩阵/重积分/泰勒/ODE辅助输入">🧩 ${isMobile ? '模板' : '辅助模板'}</button>
                <button type="button" class="mfs-mini-btn" data-toggle-hist title="查看可复用的历史计算纸带">🕒 历史 <span data-hist-cnt>${history.length ? `(${history.length})` : ''}</span></button>
              </div>
            </div>
            <div class="mfs-mode-extra" data-modebar-extra>
              <div class="mfs-mode-group">
                <div class="mfs-seg" data-seg="angle" title="切换角度制 DEG 与弧度制 RAD">
                  <button type="button" class="mfs-seg-btn ${MF.Settings.angleMode === 'DEG' ? 'active' : ''}" data-angle="DEG">DEG</button>
                  <button type="button" class="mfs-seg-btn ${MF.Settings.angleMode === 'RAD' ? 'active' : ''}" data-angle="RAD">RAD</button>
                </div>
                <div class="mfs-seg" data-seg="complex" title="切换实数模式与复数模式">
                  <button type="button" class="mfs-seg-btn ${!MF.Settings.complexMode ? 'active' : ''}" data-cplx="0">实数</button>
                  <button type="button" class="mfs-seg-btn ${MF.Settings.complexMode ? 'active' : ''}" data-cplx="1">复数</button>
                </div>
                <button type="button" class="mfs-sd-btn ${MF.Settings.displayMode === 'decimal' ? 'is-dec' : ''}" data-toggle-sd title="一键切换精确分数/根式与小数显示 (S⇔D)">
                  S⇔D <span class="mfs-sd-tag" data-sd-lbl>${MF.Settings.displayMode === 'decimal' ? '小数' : '精确'}</span>
                </button>
              </div>
              <div class="mfs-mode-actions">
                <button type="button" class="mfs-mini-btn" data-mfs-apicfg title="配置可选的在线 AI 大模型 API">⚙ API</button>
              </div>
            </div>
          </div>

          <div data-mfs-wps-host></div>

          <div class="mfs-sheet-backdrop" data-sheet-backdrop style="display:none;"></div>

          ${isMobile ? '<div class="mfs-hist-panel" data-hist-panel style="display:none;"></div>' : ''}

          <div class="mfs-helper-drawer" data-helper-drawer style="display:none;">
            <div class="mfs-sheet-handle" aria-hidden="true"></div>
            <div class="mfs-helper-tabs">
              <button type="button" class="mfs-htab active" data-htab="matrix">矩阵 A/B</button>
              <button type="button" class="mfs-htab" data-htab="integral">重积分</button>
              <button type="button" class="mfs-htab" data-htab="adv">泰勒·ODE</button>
              <button type="button" class="mfs-mini-btn" data-close-helper style="margin-left:auto;">收起 ✕</button>
            </div>
            <div class="mfs-helper-body" data-helper-body></div>
          </div>
        </div>

        <div class="mfs-right" data-mfs-right>
          ${isMobile ? '' : '<div class="mfs-hist-panel" data-hist-panel style="display:none;"></div>'}
          <div class="mfs-out-stage" data-mfs-output></div>
        </div>
      </div>
    `;

    const wpsHost = container.querySelector('[data-mfs-wps-host]');
    const rightPaneEl = container.querySelector('[data-mfs-right]');
    const outputEl = container.querySelector('[data-mfs-output]');
    const histPanelEl = container.querySelector('[data-hist-panel]');
    const histCntEl = container.querySelector('[data-hist-cnt]');
    const helperDrawerEl = container.querySelector('[data-helper-drawer]');
    const helperBodyEl = container.querySelector('[data-helper-body]');
    const helperToggleBtn = container.querySelector('[data-toggle-helper]');
    const histToggleBtn = container.querySelector('[data-toggle-hist]');
    const sheetBackdropEl = container.querySelector('[data-sheet-backdrop]');

    function syncSheetChrome() {
      if (helperToggleBtn) helperToggleBtn.classList.toggle('active', helperOpen);
      if (histToggleBtn) histToggleBtn.classList.toggle('active', showHistory);
      const isNarrow = isMobile || (typeof window !== 'undefined' && window.innerWidth <= 1080);
      if (sheetBackdropEl) {
        sheetBackdropEl.style.display = (isNarrow && (helperOpen || showHistory)) ? 'block' : 'none';
      }
    }

    if (sheetBackdropEl) {
      sheetBackdropEl.addEventListener('click', () => {
        if (helperOpen) { helperOpen = false; renderHelperDrawer(); }
        if (showHistory) { showHistory = false; renderHistoryPanel(); }
      });
    }

    let liveTimer = null;

    const editor = MF.WPSEditor.createEditor(wpsHost, {
      mobile: isMobile,
      canUseAns: () => lastAns !== null,
      onChange(code, latexLines) {
        if (code !== currentCode) sdOverrideMode = null;
        currentCode = code;
        currentLatexLines = latexLines || [];
        clearTimeout(liveTimer);
        liveTimer = setTimeout(updateLivePreview, 85);
      },
      onRun() {
        runNow();
      },
      onPlot() {
        sendCurrentToGraph('replace');
      },
      onRibbonToggle(collapsed) {
        // Mutual anti-squish on mobile: expanding scientific ribbon automatically folds top modebar back to pill
        if (isMobile && !collapsed && !modebarCollapsed) {
          setModebarCollapsed(true);
        }
        syncBothOpenClass();
      }
    });

    // Prevent top modebar buttons from stealing keyboard focus from formula editor on Desktop
    const modeBarEl = container.querySelector('.mfs-modebar');
    if (modeBarEl && !isMobile) {
      modeBarEl.addEventListener('mousedown', e => {
        if (e.target && e.target.closest('button')) e.preventDefault();
      });
    }

    const liveSlotEl = editor.getLiveSlotEl();

    function getEvalOpts() {
      return {
        angleMode: MF.Settings.angleMode,
        complexMode: MF.Settings.complexMode,
        initialVars: lastAns !== null ? { ans: cloneAnsValue(lastAns) } : {}
      };
    }

    function isItemDecimal(item) {
      if (sdOverrideMode !== null) return sdOverrideMode === 'decimal';
      if (MF.Settings.displayMode === 'decimal') return true;
      return !!(item && item.hasDecimalInput);
    }

    function getActiveValueItem() {
      if (lastRunResult && lastRunResult.results && lastRunResult.results.length) {
        const v = [...lastRunResult.results].reverse().find(r => r.kind === 'value');
        if (v) return v;
      }
      if (lastPreviewVal && lastPreviewVal.kind === 'value') return lastPreviewVal;
      return null;
    }

    // Pure-display thousands comma formatting for integer/decimal answers (>=4 integer digits).
    // Preserves fractional parts, \frac{...}{...}, scientific notation 10^{...}, exponents, matrices & coordinates!
    function addCommasToInt(intPart) {
      return intPart.length >= 4 ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : intPart;
    }

    function skipBraceGroup(str, pos) {
      while (pos < str.length && /\s/.test(str[pos])) pos++;
      if (str[pos] !== '{') return pos;
      let depth = 1;
      pos++;
      while (pos < str.length && depth > 0) {
        if (str[pos] === '{') depth++;
        else if (str[pos] === '}') depth--;
        pos++;
      }
      return pos;
    }

    function formatThousandsLatex(tex) {
      if (!tex || typeof tex !== 'string') return tex || '';
      if (/\\begin\{/.test(tex)) return tex;
      if (/^\s*(?:\\left)?\(\s*[^,()]+,\s*[^,()]+\s*(?:\\right)?\)\s*$/.test(tex)) return tex;
      let out = '';
      let i = 0;
      const n = tex.length;
      while (i < n) {
        const ch = tex[i];
        if (ch === '\\') {
          let j = i + 1;
          if (j < n && /[a-zA-Z]/.test(tex[j])) {
            while (j < n && /[a-zA-Z]/.test(tex[j])) j++;
            const cmd = tex.slice(i + 1, j);
            if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
              j = skipBraceGroup(tex, j);
              j = skipBraceGroup(tex, j);
            } else if (cmd === 'text' || cmd === 'mathrm' || cmd === 'operatorname' || cmd === 'mathbb') {
              j = skipBraceGroup(tex, j);
            }
          } else if (j < n) {
            j++;
          }
          out += tex.slice(i, j);
          i = j;
          continue;
        }
        if (ch === '^' || ch === '_') {
          let j = i + 1;
          while (j < n && /\s/.test(tex[j])) j++;
          if (j < n && tex[j] === '{') {
            j = skipBraceGroup(tex, j);
          } else if (j < n && tex[j] === '\\') {
            j++;
            while (j < n && /[a-zA-Z]/.test(tex[j])) j++;
          } else if (j < n) {
            while (j < n && /[0-9]/.test(tex[j])) j++;
            if (j === i + 1) j++;
          }
          out += tex.slice(i, j);
          i = j;
          continue;
        }
        if (/[0-9]/.test(ch) && (i === 0 || !/[a-zA-Z0-9._]/.test(tex[i - 1]))) {
          let j = i;
          while (j < n && /[0-9]/.test(tex[j])) j++;
          const intPart = tex.slice(i, j);
          let fracPart = '';
          if (j < n && tex[j] === '.' && j + 1 < n && /[0-9]/.test(tex[j + 1])) {
            let k = j + 1;
            while (k < n && /[0-9]/.test(tex[k])) k++;
            fracPart = tex.slice(j, k);
            j = k;
          }
          if (j < n && (tex[j] === 'e' || tex[j] === 'E') && j + 1 < n && /[+-0-9]/.test(tex[j + 1])) {
            let k = j + 1;
            if (tex[k] === '+' || tex[k] === '-') k++;
            while (k < n && /[0-9]/.test(tex[k])) k++;
            out += tex.slice(i, k);
            i = k;
            continue;
          }
          if (/^\s*\\times\s*10\^/.test(tex.slice(j))) {
            out += intPart + fracPart;
            i = j;
            continue;
          }
          out += addCommasToInt(intPart) + fracPart;
          i = j;
          continue;
        }
        out += ch;
        i++;
      }
      return out;
    }

    function formatThousandsPlain(str) {
      if (!str || typeof str !== 'string') return str || '';
      if (/[\/\[\]()]/.test(str) || /\d[eE][+-]?\d/.test(str)) return str;
      return str.replace(/(^|[^0-9.a-zA-Z])(\d{4,})(\.\d+)?/g, (_, pre, intPart, frac) => pre + addCommasToInt(intPart) + (frac || ''));
    }

    function formatDisplayLatex(r) {
      if (!r) return '';
      const isDec = isItemDecimal(r);
      if (isDec && r.decimalLatex) return r.decimalLatex;
      if (sdOverrideMode === 'exact' && r.exactLatex) return r.exactLatex;
      if (r.exactLatex && r.decimalLatex && r.exactLatex !== r.decimalLatex) {
        return `${r.exactLatex} \\approx ${r.decimalLatex}`;
      }
      return r.exactLatex || r.resultLatex || r.decimalLatex || '';
    }

    function formatLiveLatex(pv) {
      if (!pv) return '';
      const isDec = isItemDecimal(pv);
      if (isDec) return pv.decimalLatex || pv.exactLatex || '';
      return pv.exactLatex || pv.decimalLatex || '';
    }

    // -----------------------------------------------------------------------
    // Real-Time Live Preview Bar + Context Action Capsules
    // -----------------------------------------------------------------------
    function updateLivePreview() {
      if (!liveSlotEl || !MF.FreeExpr) return;
      if (editor.hasIncompleteTemplate && editor.hasIncompleteTemplate()) {
        lastPreviewVal = null;
        syncModeButtons();
        liveSlotEl.innerHTML = `<div class="mfs-live-bar is-idle"><span>请填完公式方框中的空缺内容，按 <strong>=</strong> 或 <strong>Enter</strong> 计算</span></div>`;
        return;
      }
      const trimmedCode = currentCode.trim();
      const isStacked = isMobile || (typeof window !== 'undefined' && window.innerWidth <= 1080);
      // Once the exact current formula has been calculated:
      // - On desktop side-by-side layout, collapse preview bar into a quiet status line to avoid duplicating the right panel.
      // - On mobile / stacked 1-column layout, keep the final answer visible right under the formula box + "看步骤 ↓" button (never mention "右侧")!
      if (trimmedCode && lastRunResult && lastRunResult.sourceCode === trimmedCode && lastRunResult.results && lastRunResult.results.length) {
        const lastItem = lastRunResult.results[lastRunResult.results.length - 1];
        if (lastItem && lastItem.kind !== 'syntax_error' && lastItem.kind !== 'error') {
          lastPreviewVal = lastItem.kind === 'value' ? lastItem : null;
          syncModeButtons();
          if (isStacked) {
            if (lastItem.kind === 'value' || lastItem.kind === 'assign') {
              const tex = lastItem.kind === 'value'
                ? formatLiveLatex(lastItem)
                : (lastItem.resultLatex || lastItem.exactLatex || lastItem.decimalLatex || '');
              const canToggleSD = lastItem.kind === 'value' && lastItem.exactLatex && lastItem.decimalLatex && lastItem.exactLatex !== lastItem.decimalLatex;
              liveSlotEl.innerHTML = `
                <div class="mfs-live-bar is-val is-done-mobile">
                  <span class="mfs-live-eq">=</span>
                  <div class="mfs-live-math">${tex ? P.renderLatex(formatThousandsLatex(tex), false) : escHtml(formatThousandsPlain(lastItem.plainResult || ''))}</div>
                  ${canToggleSD ? `<button type="button" class="mfs-live-sd" data-live-sd title="切换精确值/小数">S⇔D</button>` : ''}
                  <button type="button" class="mfs-live-jump" data-jump-steps title="展开详细步骤解析">详细步骤 ▾</button>
                </div>
              `;
              const sdBtn = liveSlotEl.querySelector('[data-live-sd]');
              if (sdBtn) sdBtn.addEventListener('click', toggleSDMode);
              const jmpBtn = liveSlotEl.querySelector('[data-jump-steps]');
              if (jmpBtn) jmpBtn.addEventListener('click', () => openMobileResult());
              return;
            }
            if ((lastItem.kind === 'equation' || lastItem.kind === 'inequality' || lastItem.kind === 'symbolic') && (lastItem.resultLatex || lastItem.plainResult)) {
              const resHtml = lastItem.resultLatex ? P.renderLatex(formatThousandsLatex(lastItem.resultLatex), false) : escHtml(formatThousandsPlain(lastItem.plainResult));
              liveSlotEl.innerHTML = `
                <div class="mfs-live-bar is-val is-done-mobile">
                  <span class="mfs-live-eq">✓</span>
                  <div class="mfs-live-math">${resHtml}</div>
                  <button type="button" class="mfs-live-jump" data-jump-steps title="展开详细步骤推导">详细步骤 ▾</button>
                </div>
              `;
              const jmpBtn = liveSlotEl.querySelector('[data-jump-steps]');
              if (jmpBtn) jmpBtn.addEventListener('click', () => openMobileResult());
              return;
            }
            if ((lastItem.kind === 'function' || lastItem.kind === 'surface') && lastItem.contextActions && lastItem.contextActions.length) {
              liveSlotEl.innerHTML = `
                <div class="mfs-live-bar is-caps">
                  <div class="mfs-live-hint-row">
                    <span class="mfs-live-hint">✓ 已识别函数/曲线 · 点快捷操作或查看详情</span>
                    <button type="button" class="mfs-live-jump" data-jump-steps>详细步骤 ▾</button>
                  </div>
                  <div class="mfs-cap-row">
                    ${lastItem.contextActions.map((a, i) => `<button type="button" class="mfs-cap-btn" data-cap-idx="${i}">${escHtml(a.label)}</button>`).join('')}
                  </div>
                </div>
              `;
              liveSlotEl.querySelectorAll('[data-cap-idx]').forEach(btn => {
                btn.addEventListener('click', () => executeContextAction(lastItem.contextActions[Number(btn.dataset.capIdx)]));
              });
              const jmpBtn = liveSlotEl.querySelector('[data-jump-steps]');
              if (jmpBtn) jmpBtn.addEventListener('click', () => openMobileResult());
              return;
            }
            liveSlotEl.innerHTML = `
              <div class="mfs-live-bar is-done is-done-mobile">
                <span>✓ 已完成计算</span>
                <button type="button" class="mfs-live-jump" data-jump-steps style="margin-left:auto;">详细步骤 ▾</button>
              </div>
            `;
            const jmpBtn = liveSlotEl.querySelector('[data-jump-steps]');
            if (jmpBtn) jmpBtn.addEventListener('click', () => openMobileResult());
            return;
          }
          let doneMsg = '✓ 已在右侧显示结果与分步解析';
          if (lastItem.kind === 'value' || lastItem.kind === 'assign') {
            doneMsg = '✓ 已计算 · 紧接按 <strong>+ − × ÷ ^</strong> 自动用 <strong>Ans</strong> 续算，按数字开新式';
          } else if (lastItem.kind === 'function' || lastItem.kind === 'surface') {
            doneMsg = '✓ 已识别函数/曲线 · 请在右侧点击快捷分析或绘图操作';
          }
          liveSlotEl.innerHTML = `<div class="mfs-live-bar is-done"><span>${doneMsg}</span></div>`;
          return;
        }
      }
      const pv = MF.FreeExpr.quickPreviewEval(currentCode, getEvalOpts());
      lastPreviewVal = pv && pv.kind === 'value' ? pv : null;
      syncModeButtons();
      if (!pv || pv.kind === 'empty') {
        liveSlotEl.innerHTML = `<div class="mfs-live-bar is-idle"><span>直接输入算式、方程、不等式、函数或微积分 · 当前 <strong>${MF.Settings.angleMode}</strong></span></div>`;
        return;
      }
      if (pv.kind === 'value') {
        const tex = formatLiveLatex(pv);
        const canToggleSD = pv.exactLatex && pv.decimalLatex && pv.exactLatex !== pv.decimalLatex;
        liveSlotEl.innerHTML = `
          <div class="mfs-live-bar is-val">
            <span class="mfs-live-eq">=</span>
            <div class="mfs-live-math">${P.renderLatex(formatThousandsLatex(tex), false)}</div>
            ${canToggleSD ? `<button type="button" class="mfs-live-sd" data-live-sd title="切换精确值/小数">S⇔D</button>` : ''}
          </div>
        `;
        const sdBtn = liveSlotEl.querySelector('[data-live-sd]');
        if (sdBtn) sdBtn.addEventListener('click', toggleSDMode);
        return;
      }
      if ((pv.kind === 'function' || pv.kind === 'surface') && pv.contextActions && pv.contextActions.length) {
        liveSlotEl.innerHTML = `
          <div class="mfs-live-bar is-caps">
            <div class="mfs-live-hint">${escHtml(pv.hint)}</div>
            <div class="mfs-cap-row">
              ${pv.contextActions.map((a, i) => `<button type="button" class="mfs-cap-btn" data-cap-idx="${i}">${escHtml(a.label)}</button>`).join('')}
            </div>
          </div>
        `;
        liveSlotEl.querySelectorAll('[data-cap-idx]').forEach(btn => {
          btn.addEventListener('click', () => executeContextAction(pv.contextActions[Number(btn.dataset.capIdx)]));
        });
        return;
      }
      if (pv.hint) {
        liveSlotEl.innerHTML = `<div class="mfs-live-bar is-hint"><span>✨ ${escHtml(pv.hint)}</span></div>`;
        return;
      }
      liveSlotEl.innerHTML = `<div class="mfs-live-bar is-idle"><span>继续输入完成公式，按 <strong>=</strong> 或 <strong>Enter</strong> 计算</span></div>`;
    }

    function executeContextAction(act) {
      if (!act) return;
      if (act.id === 'plot2d') {
        const expr = act.expr || currentCode.trim();
        if (!expr) return;
        const isComp = !!act.isCompound || (MF.FreeExpr && MF.FreeExpr.isCompoundExprText(expr));
        if (isComp) {
          onAction({ type: 'plot-2d-free', expr, varName: act.varName || 'x', scopeSnap: act.scopeSnap || null, label: `y = ${expr}` });
        } else {
          onAction({ type: 'plot-2d-multi', exprs: [expr], varName: act.varName || 'x' });
        }
        return;
      }
      if (act.id === 'plot2d-polar') {
        onAction({ type: 'plot-2d-polar', expr: act.expr });
        return;
      }
      if (act.id === 'plot2d-implicit') {
        onAction({ type: 'plot-2d-implicit', exprs: [act.expr] });
        return;
      }
      if (act.id === 'plot3d') {
        const expr = act.expr || currentCode.trim();
        if (!expr) return;
        const isComp = !!act.isCompound || (MF.FreeExpr && MF.FreeExpr.isCompoundExprText(expr));
        if (isComp) {
          onAction({ type: 'plot-3d-free', expr, scopeSnap: act.scopeSnap || null, label: `z = ${expr}` });
        } else {
          onAction({ type: 'plot-3d-expr', expr });
        }
        return;
      }
      if (act.id === 'plot3d-implicit') {
        onAction({ type: 'plot-3d-implicit', expr: act.expr });
        return;
      }
      try {
        if (act.id === 'analyze') {
          const res = MF.SchoolMath.analyzeFunction(act.expr, '');
          renderDirectResult({ title: '函数全性质体检', badge: '初高中/高数通用', inputLatex: `f(${act.varName || 'x'}) = ${P.astToLatex(P.parseExpr(act.expr))}` }, res);
        } else if (act.id === 'factor') {
          const res = MF.SchoolMath.factorAndExpand(act.expr);
          renderDirectResult({ title: '多项式展开与因式分解', badge: '代数化简', inputLatex: P.astToLatex(P.parseExpr(act.expr)) }, res);
        } else if (act.id === 'deriv') {
          const res = MF.Calculus.differentiateWithSteps(act.expr, act.varName || 'x', 1);
          renderDirectResult({ title: '符号求导', badge: '微积分求导', inputLatex: `\\frac{d}{d${act.varName || 'x'}}\\left(${P.astToLatex(P.parseExpr(act.expr))}\\right)` }, res);
        } else if (act.id === 'indefinite') {
          const res = MF.Calculus.indefiniteIntegral(act.expr, act.varName || 'x');
          renderDirectResult({ title: '不定积分分步求解', badge: '不定积分', inputLatex: `\\int ${P.astToLatex(P.parseExpr(act.expr))}\\,d${act.varName || 'x'}` }, res);
        } else if (act.id === 'partial') {
          const res = MF.Calculus.computePartialAndVector('partial', { expr: act.expr, variable: 'x' });
          renderDirectResult({ title: '偏导数 · 梯度 · 海森矩阵', badge: '多元微积分', inputLatex: `f(x, y) = ${P.astToLatex(P.parseExpr(act.expr))}` }, res);
        }
      } catch (err) {
        renderErrorCard(act.label, err.message);
      }
    }

    // -----------------------------------------------------------------------
    // History Tape Rendering & Management
    // -----------------------------------------------------------------------
    function recordHistory(expr, r) {
      if (!expr || !r || r.kind === 'syntax_error' || r.kind === 'error') return;
      const ansVal = isValidAnsValue(r.value) ? cloneAnsValue(r.value) : null;
      const numValue = typeof r.value === 'number' && Number.isFinite(r.value) ? r.value : null;
      if (ansVal !== null) lastAns = ansVal;
      const entry = {
        expr,
        kind: r.kind || 'value',
        inputLatex: r.inputLatex || '',
        exactLatex: r.exactLatex || r.resultLatex || '',
        decimalLatex: r.decimalLatex || r.resultLatex || '',
        plainResult: r.plainResult || '',
        numValue,
        ansValue: ansVal,
        ts: Date.now()
      };
      if (history.length && history[0].expr === entry.expr && history[0].plainResult === entry.plainResult) {
        history[0].ts = entry.ts;
        history[0].ansValue = entry.ansValue;
        history[0].kind = entry.kind;
      } else {
        history.unshift(entry);
        if (history.length > 40) history.length = 40;
      }
      saveHistory(history);
      if (histCntEl) histCntEl.textContent = history.length ? `(${history.length})` : '';
      if (showHistory) renderHistoryPanel();
    }

    const HIST_KIND_TAGS = {
      value: '数值算式',
      assign: '变量赋值',
      function: '一元函数',
      surface: '二元曲面',
      equation: '方程求解',
      inequality: '不等式',
      symbolic: '符号推导',
      funcdef: '函数定义'
    };

    function getShortHistValue(h) {
      if (!h) return null;
      if (MF.Settings.displayMode === 'decimal' && typeof h.numValue === 'number' && Number.isFinite(h.numValue)) {
        const s = String(Number(h.numValue.toPrecision(10)));
        return { display: s, insert: s };
      }
      const raw = String(h.plainResult || '').trim();
      if (raw && raw.length <= 36 && !/[\r\n]/.test(raw) && (h.kind === 'value' || h.kind === 'assign' || !h.kind || typeof h.numValue === 'number')) {
        return { display: raw, insert: raw.replace(/°$/, '') };
      }
      if (typeof h.numValue === 'number' && Number.isFinite(h.numValue)) {
        const s = String(Number(h.numValue.toPrecision(10)));
        return { display: s, insert: s };
      }
      return null;
    }

    function renderHistCardHtml(h, i, rowAttr) {
      const shortVal = getShortHistValue(h);
      const kindTag = HIST_KIND_TAGS[h.kind] || '历史记录';
      const dispShort = shortVal ? formatThousandsPlain(shortVal.display) : '';
      const metaLeft = shortVal
        ? `<button type="button" class="mfs-hist-res-pill" data-hist-ins="${i}" title="点击将结果 ${escHtml(shortVal.insert)} 插入当前光标续算">= ${escHtml(dispShort)}</button>`
        : `<span class="mfs-hist-kind">${escHtml(kindTag)}</span>`;
      return `
        <div class="mfs-hist-item" ${rowAttr}="${i}">
          <div class="mfs-hist-expr">${h.inputLatex ? P.renderLatex(h.inputLatex, false) : escHtml(h.expr)}</div>
          <div class="mfs-hist-meta">
            ${metaLeft}
            <button type="button" class="mfs-hist-del" data-del-hidx="${i}" title="删除此条记录" aria-label="删除">✕</button>
          </div>
        </div>
      `;
    }

    function bindHistCardActions(rootEl, rowAttr, closeDrawerAfter) {
      rootEl.querySelectorAll('[data-hist-ins]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const item = history[Number(btn.dataset.histIns)];
          const sv = getShortHistValue(item);
          if (!sv) return;
          if (closeDrawerAfter) {
            showHistory = false;
            renderHistoryPanel();
          }
          if (editor.pasteText) editor.pasteText(sv.insert);
          else editor.insertChar(sv.insert);
          scrollMobileToTop();
          editor.focus();
          onToast(`已将结果 ${sv.display} 插入当前光标处`);
        });
      });
      rootEl.querySelectorAll('[data-del-hidx]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const idx = Number(btn.dataset.delHidx);
          if (idx >= 0 && idx < history.length) {
            history.splice(idx, 1);
            saveHistory(history);
            if (histCntEl) histCntEl.textContent = history.length ? `(${history.length})` : '';
            if (showHistory) renderHistoryPanel();
            if (!lastRunResult && !lastDirectResult) renderWelcome();
          }
        });
      });
      rootEl.querySelectorAll(`[${rowAttr}]`).forEach(el => {
        el.addEventListener('click', e => {
          if (e.target && e.target.closest('button')) return;
          const item = history[Number(el.getAttribute(rowAttr))];
          if (!item) return;
          if (closeDrawerAfter) {
            showHistory = false;
            renderHistoryPanel();
          }
          editor.setCode(item.expr);
          runNow();
          if (isSimpleOneStepValue(lastRunResult)) scrollMobileToTop();
          editor.focus();
        });
      });
    }

    function renderHistoryPanel() {
      syncSheetChrome();
      if (!showHistory) {
        histPanelEl.style.display = 'none';
        return;
      }
      histPanelEl.style.display = 'flex';
      if (!history.length) {
        histPanelEl.innerHTML = `
          <div class="mfs-sheet-handle" aria-hidden="true"></div>
          <div class="mfs-card">
            <div class="mfs-head mfs-hist-head" style="margin-bottom:0;">
              <span class="mfs-title">🕒 历史 (0)</span>
              <button type="button" class="mfs-mini-btn" data-close-hist aria-label="关闭">✕</button>
            </div>
            <div class="mfs-out-sub" style="margin-top:8px;">暂无历史记录，算完算式后会自动保存在这里，点算式复用、点结果胶囊直接续算。</div>
          </div>
        `;
      } else {
        histPanelEl.innerHTML = `
          <div class="mfs-sheet-handle" aria-hidden="true"></div>
          <div class="mfs-card">
            <div class="mfs-head mfs-hist-head">
              <span class="mfs-title">🕒 历史 (${history.length})</span>
              <div class="mfs-hist-head-acts">
                <button type="button" class="mfs-mini-btn" data-clear-hist>清空</button>
                <button type="button" class="mfs-mini-btn" data-close-hist aria-label="关闭">✕</button>
              </div>
            </div>
            <div class="mfs-hist-list">
              ${history.map((h, i) => renderHistCardHtml(h, i, 'data-hidx')).join('')}
            </div>
          </div>
        `;
      }
      const closeBtn = histPanelEl.querySelector('[data-close-hist]');
      if (closeBtn) closeBtn.addEventListener('click', () => { showHistory = false; renderHistoryPanel(); });
      const clrBtn = histPanelEl.querySelector('[data-clear-hist]');
      if (clrBtn) {
        clrBtn.addEventListener('click', () => {
          history = [];
          saveHistory(history);
          if (histCntEl) histCntEl.textContent = '';
          renderHistoryPanel();
          if (!lastRunResult && !lastDirectResult) renderWelcome();
          onToast('计算历史已清空');
        });
      }
      bindHistCardActions(histPanelEl, 'data-hidx', true);
    }

    // -----------------------------------------------------------------------
    // Welcome / Recent History Tape Empty State
    // -----------------------------------------------------------------------
    function renderWelcome() {
      // Mobile uses the dedicated topbar 「🕒 历史」 bottom sheet & locked 1-screen calculator —
      // NEVER render home welcome/history cards below the mobile keypad!
      if (isMobile) {
        outputEl.innerHTML = '';
        closeMobileResult();
        return;
      }
      const apiOk = hasApi();
      const exChipsHtml = EXAMPLES.map(ex =>
        `<button type="button" class="mfs-ex-chip" data-ex="${ex.id}"><span class="mfs-ex-grp">${escHtml(ex.group)}</span> ${escHtml(ex.label)}</button>`
      ).join('');

      if (history.length > 0) {
        const recent = history.slice(0, 14);
        outputEl.innerHTML = `
          <div class="mfs-welcome-card is-hist-home">
            <div class="mfs-head mfs-hist-head" style="margin-bottom:2px;">
              <span class="mfs-title">🕒 历史 (${history.length})</span>
              <div class="mfs-hist-head-acts">
                ${lastAns !== null ? `<button type="button" class="mfs-mini-btn primary" data-home-ans>➕ Ans</button>` : ''}
                <button type="button" class="mfs-mini-btn" data-home-clear-hist>清空</button>
              </div>
            </div>
            <div class="mfs-hist-list mfs-hist-home-list">
              ${recent.map((h, i) => renderHistCardHtml(h, i, 'data-home-hidx')).join('')}
            </div>
          </div>
          <details class="mfs-ex-fold">
            <summary>💡 快速体验示例（日常计算 / 初高中 / 高数 / 线代）</summary>
            <div class="mfs-examples" style="margin-top:8px;">${exChipsHtml}</div>
          </details>
        `;
        const ansBtn = outputEl.querySelector('[data-home-ans]');
        if (ansBtn) {
          ansBtn.addEventListener('click', () => {
            editor.clear();
            editor.insertChar('ans');
            editor.insertChar('+');
            scrollMobileToTop();
            editor.focus();
          });
        }
        const clrBtn = outputEl.querySelector('[data-home-clear-hist]');
        if (clrBtn) {
          clrBtn.addEventListener('click', () => {
            history = [];
            saveHistory(history);
            if (histCntEl) histCntEl.textContent = '';
            renderWelcome();
            onToast('计算历史已清空');
          });
        }
        bindHistCardActions(outputEl, 'data-home-hidx', false);
      } else {
        outputEl.innerHTML = `
          <div class="mfs-welcome-card">
            <div class="mfs-welcome-title">准备就绪 · 输入任意算式即可计算</div>
            <div class="mfs-welcome-desc">
              支持日常四则/精确分数/百分号、方程与不等式、函数分析与绘图、微积分与矩阵${apiOk ? ' · 已连接在线 AI' : ''}。
            </div>
            <div class="mfs-welcome-sub">点一个示例快速开始：</div>
            <div class="mfs-examples">${exChipsHtml}</div>
          </div>
        `;
      }

      outputEl.querySelectorAll('[data-ex]').forEach(btn => {
        btn.addEventListener('click', () => {
          const ex = EXAMPLES.find(x => x.id === btn.dataset.ex);
          if (!ex) return;
          editor.setCode(ex.code);
          runNow();
          if (isSimpleOneStepValue(lastRunResult)) scrollMobileToTop();
        });
      });
    }

    // -----------------------------------------------------------------------
    // Run Evaluation & Render Results
    // -----------------------------------------------------------------------
    function getMobileScroller() {
      return container.closest('.m-page') || (typeof document !== 'undefined' ? document.getElementById('mpage-calc') : null);
    }

    function openMobileResult() {
      if (!isMobile || !rightPaneEl) return;
      mobileResultOpen = true;
      rightPaneEl.classList.add('is-open');
      rightPaneEl.scrollTop = 0;
    }

    function closeMobileResult() {
      if (!isMobile || !rightPaneEl) return;
      mobileResultOpen = false;
      rightPaneEl.classList.remove('is-open');
    }

    function scrollMobileToTop() {
      if (!isMobile) return;
      closeMobileResult();
      const sc = getMobileScroller();
      if (sc) sc.scrollTop = 0;
      try { window.scrollTo(0, 0); } catch (_) {}
    }

    function scrollOutputIfMobile() {
      if (!isMobile) return;
      openMobileResult();
    }

    function isSimpleOneStepValue(run) {
      if (!run || !run.results || run.results.length !== 1) return false;
      const r = run.results[0];
      if (!r || (r.kind !== 'value' && r.kind !== 'assign')) return false;
      if (r.plotHint || r.suggestAI) return false;
      if (r.steps && r.steps.length > 1) return false;
      return true;
    }

    function runNow() {
      if (modeReevalRaf) { cancelAnimationFrame(modeReevalRaf); modeReevalRaf = 0; }
      const FE = MF.FreeExpr;
      if (!FE) return;
      currentCode = editor.getCode();
      currentLatexLines = editor.getLatexLines();
      if (!currentCode.trim()) {
        lastRunResult = null;
        lastDirectResult = null;
        if (editor.setEvaluated) editor.setEvaluated(false);
        renderWelcome();
        return;
      }
      const run = FE.evaluateNotebook(currentCode, getEvalOpts());
      run.sourceCode = currentCode.trim();
      lastRunResult = run;
      lastDirectResult = null;
      let canContAns = false;
      if (run.results.length > 0) {
        const lastOk = [...run.results].reverse().find(r => r.kind !== 'syntax_error' && r.kind !== 'error');
        if (lastOk) {
          recordHistory(currentCode, lastOk);
          if ((lastOk.kind === 'value' || lastOk.kind === 'assign') && isValidAnsValue(lastOk.value)) {
            canContAns = true;
          }
        }
      }
      if (editor.setEvaluated) editor.setEvaluated(canContAns);
      renderResults(run);
      updateLivePreview();
      // For quick 1-step arithmetic on mobile, stay on the locked single-screen calculator (answer right in the bottom live bar);
      // for equations/inequalities/multi-step calculus/matrices/multi-line drafts/errors, open the cover overlay!
      if (isSimpleOneStepValue(run)) {
        closeMobileResult();
      } else {
        openMobileResult();
      }
    }

    function renderErrorCard(title, msg) {
      outputEl.innerHTML = `
        <div class="mfs-res-card is-syntax-err">
          <div class="mfs-res-top">
            <span class="mfs-res-tag err">⚠ ${escHtml(title || '输入检查')}</span>
            ${isMobile ? `<button type="button" class="mfs-mini-btn primary" data-back-to-input>← 返回计算器</button>` : ''}
          </div>
          <div class="mfs-err-msg">${escHtml(msg || '请检查输入格式是否正确')}</div>
        </div>
      `;
      const backBtn = outputEl.querySelector('[data-back-to-input]');
      if (backBtn) backBtn.addEventListener('click', closeMobileResult);
      openMobileResult();
    }

    function dispatchPlotHint(h) {
      if (!h) return;
      if (h.mode === '2d-free') onAction({ type: 'plot-2d-free', expr: h.expr, varName: h.varName, scopeSnap: h.scopeSnap, label: h.label });
      else if (h.mode === '2d') onAction({ type: 'plot-2d-multi', exprs: h.exprs, integralBounds: h.integralBounds, varName: h.varName });
      else if (h.mode === '2d-polar') onAction({ type: 'plot-2d-polar', expr: h.expr });
      else if (h.mode === '2d-implicit') onAction({ type: 'plot-2d-implicit', exprs: h.exprs });
      else if (h.mode === '3d-free') onAction({ type: 'plot-3d-free', expr: h.expr, scopeSnap: h.scopeSnap, label: h.label });
      else if (h.mode === '3d') onAction({ type: 'plot-3d-expr', expr: h.expr });
      else if (h.mode === '3d-implicit') onAction({ type: 'plot-3d-implicit', expr: h.expr });
      else if (h.mode === '3d-double') onAction({ type: 'plot-3d-double', cfg: h });
      else if (h.mode === '3d-triple') onAction({ type: 'plot-3d-triple', cfg: h });
      else if (h.mode === '2d-transform') onAction({ type: 'plot-2d-transform', matrix: h.matrix, eigenVecs: h.eigenVecs });
      else if (h.mode === '3d-transform') onAction({ type: 'plot-3d-transform', matrix: h.matrix, eigenVecs: h.eigenVecs });
    }

    function sendCurrentToGraph(mode) {
      const isAppend = mode === 'append';
      const code = editor.getCode().trim();
      if (!code) {
        onToast('请先在计算器输入要绘制的函数或曲线方程（如 y = x²、x² + y² = 9、z = x² + y²）');
        return false;
      }
      const FE = MF.FreeExpr;
      const rawLines = code.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('//') && !s.startsWith('#'));
      if (!rawLines.length) return false;

      // Helper: convert evaluateNotebook results into 2D overlay layer specs
      function collect2DLayers(nb) {
        const layers = [];
        if (!nb || !nb.results) return layers;
        for (const r of nb.results) {
          const h = r.plotHint;
          if (!h) {
            if (r.kind === 'value' && typeof r.value === 'number' && Number.isFinite(r.value)) {
              layers.push({ type: 'explicit', expr: String(r.value) });
            }
            continue;
          }
          if (h.mode === '2d') {
            (h.exprs || []).forEach(ex => layers.push({ type: 'explicit', expr: ex, varAlias: h.varName || undefined }));
          } else if (h.mode === '2d-free') {
            layers.push({ type: 'explicit', expr: h.expr, varAlias: h.varName || 'x', scopeSnap: h.scopeSnap });
          } else if (h.mode === '2d-implicit') {
            (h.exprs || []).forEach(ex => layers.push({ type: 'implicit', expr: ex }));
          } else if (h.mode === '2d-polar') {
            layers.push({ type: 'polar', expr: h.expr });
          }
        }
        return layers;
      }

      if (isAppend) {
        const nb = FE ? FE.evaluateNotebook(code, getEvalOpts()) : null;
        const layers = collect2DLayers(nb);
        if (layers.length) {
          onAction({ type: 'plot-2d-append', layers });
          onToast(`已将 ${layers.length} 条公式叠加为 2D 新图层`);
          return true;
        }
        // Fallback: if it's 3D or raw expr, dispatch normally
      }

      // Multi-line batch plotting onto the same 2D coordinate plane!
      if (rawLines.length > 1) {
        const nb = FE ? FE.evaluateNotebook(code, getEvalOpts()) : null;
        const layers = collect2DLayers(nb);
        if (layers.length) {
          onAction({ type: 'plot-2d-batch', layers });
          onToast(`已将 ${layers.length} 条公式同步导入 2D 同图绘制`);
          return true;
        }
      }

      // Single line: evaluate via unified engine and dispatch its plotHint directly!
      if (FE) {
        const nb = FE.evaluateNotebook(rawLines[0], getEvalOpts());
        const r = nb.results && nb.results[0];
        if (r && r.plotHint) {
          dispatchPlotHint(r.plotHint);
          return true;
        }
        if (r && r.kind === 'value' && typeof r.value === 'number' && Number.isFinite(r.value)) {
          onAction({ type: 'plot-2d-multi', exprs: [String(r.value)] });
          onToast(`已绘制常函数 y = ${r.value}`);
          return true;
        }
      }
      onAction({ type: isAppend ? 'plot-2d-append' : 'plot-2d-multi', exprs: [rawLines[0]], layers: [{ type: 'explicit', expr: rawLines[0] }] });
      return true;
    }

    function plotBtnLabel(h) {
      if (!h) return '';
      if (h.mode === '2d-transform') return '🎬 2D 变换动画';
      if (h.mode === '3d-transform') return '🎬 3D 变换动画';
      if (h.mode && h.mode.startsWith('3d')) return '🧊 3D 立体建模';
      return '📈 2D 图像演示';
    }

    function renderDirectResult(meta, res) {
      lastDirectResult = { meta, res };
      lastRunResult = null;
      const stepsHtml = (res.steps || []).map((st, si) => `
        <div class="mfs-step">
          <div class="mfs-step-head">
            <span class="mfs-step-title">${si + 1}. ${escHtml(st.title || '')}</span>
            ${st.badge ? `<span class="mfs-step-badge">${escHtml(st.badge)}</span>` : ''}
          </div>
          ${st.desc ? `<div class="mfs-step-desc">${renderRichText(st.desc)}</div>` : ''}
          ${st.latex ? `<div class="mfs-step-math">${P.renderLatex(st.latex, true)}</div>` : ''}
        </div>
      `).join('');

      outputEl.innerHTML = `
        <div class="mfs-out-header">
          <span class="mfs-title" style="font-size:15px;">✨ ${escHtml(meta.title || '分步解析结果')}</span>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="mfs-out-sub">${res.verified ? '✓ 离线引擎已数值交叉验算' : '离线符号/精确分数引擎'}</span>
            ${isMobile ? `<button type="button" class="mfs-mini-btn primary" data-back-to-input>← 返回计算器</button>` : ''}
          </div>
        </div>
        <div class="mfs-res-card">
          <div class="mfs-res-top">
            <span class="mfs-res-tag">${escHtml(meta.badge || '求解完成')}</span>
            <div class="mfs-res-actions">
              <button type="button" class="mfs-mini-btn" data-direct-copy>📋 复制 LaTeX</button>
              ${res.plotHint ? `<button type="button" class="mfs-mini-btn primary" data-direct-plot>${plotBtnLabel(res.plotHint)}</button>` : ''}
            </div>
          </div>
          ${meta.inputLatex ? `<div class="mfs-res-input">${P.renderLatex(meta.inputLatex, true)}</div>` : ''}
          ${res.resultLatex ? `<div class="mfs-res-final">${P.renderLatex(formatThousandsLatex(res.resultLatex), true)}</div>` : ''}
          ${stepsHtml ? `<div class="mfs-steps">${stepsHtml}</div>` : ''}
        </div>
      `;

      const backBtn = outputEl.querySelector('[data-back-to-input]');
      if (backBtn) backBtn.addEventListener('click', scrollMobileToTop);
      const copyBtn = outputEl.querySelector('[data-direct-copy]');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          const tex = res.resultLatex || meta.inputLatex || '';
          if (navigator.clipboard) navigator.clipboard.writeText(tex).catch(() => {});
          onToast('已复制 LaTeX 公式');
        });
      }
      const plotBtn = outputEl.querySelector('[data-direct-plot]');
      if (plotBtn && res.plotHint) {
        plotBtn.addEventListener('click', () => dispatchPlotHint(res.plotHint));
      }
      scrollOutputIfMobile();
    }

    function renderResults(run) {
      if (!run || !run.results.length) {
        renderWelcome();
        return;
      }

      const apiOk = hasApi();
      const kindLabels = {
        value: ['✓ 精确/数值计算', ''],
        assign: ['📌 变量已存储', ''],
        funcdef: ['🧩 自定义函数', 'fn'],
        function: ['📈 一元函数', 'fn'],
        surface: ['🧊 二元曲面', 'fn'],
        symbolic: ['✨ 符号解析推导', ''],
        equation: ['⚖ 方程求解', 'eq'],
        inequality: ['📐 不等式求解', 'eq'],
        syntax_error: ['⚠ 语法与输入纠错', 'err'],
        needs_ai: ['🧠 超出离线能力 · 可选 AI 深度解', 'warn'],
        error: ['⚠ 运算提示', 'err']
      };

      const headerHtml = `
        <div class="mfs-out-header">
          <span class="mfs-title" style="font-size:15px;">✨ 计算结果与分步解析</span>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="mfs-out-sub">${MF.Settings.angleMode} · ${MF.Settings.complexMode ? '复数' : '实数'} · ${MF.Settings.displayMode === 'decimal' ? '小数' : '精确'} · ${apiOk ? '已配在线 AI' : '纯离线'}</span>
            ${isMobile ? `<button type="button" class="mfs-mini-btn primary" data-back-to-input>← 返回计算器</button>` : ''}
          </div>
        </div>
      `;

      const cardsHtml = run.results.map((r, idx) => {
        const [lbl, cls] = kindLabels[r.kind] || ['结果', ''];
        const dispInputLatex = r.inputLatex || currentLatexLines[idx] || '';
        const isSyntaxErr = r.kind === 'syntax_error' || (r.kind === 'error' && !r.suggestAI);
        const showAiCallout = !isSyntaxErr && (r.suggestAI || r.kind === 'needs_ai');

        const dispResultLatex = r.kind === 'value' ? formatDisplayLatex(r) : (r.resultLatex || '');
        const canSD = r.kind === 'value' && r.exactLatex && r.decimalLatex && r.exactLatex !== r.decimalLatex;

        const stepsHtml = (r.steps || []).map((st, si) => `
          <div class="mfs-step">
            <div class="mfs-step-head">
              <span class="mfs-step-title">${si + 1}. ${escHtml(st.title || '')}</span>
              ${st.badge ? `<span class="mfs-step-badge">${escHtml(st.badge)}</span>` : ''}
            </div>
            ${st.desc ? `<div class="mfs-step-desc">${renderRichText(st.desc)}</div>` : ''}
            ${st.latex ? `<div class="mfs-step-math">${P.renderLatex(st.latex, true)}</div>` : ''}
          </div>
        `).join('');

        let capsHtml = '';
        if (r.contextActions && r.contextActions.length) {
          capsHtml = `
            <div class="mfs-cap-row" style="margin-top:2px;">
              ${r.contextActions.map((a, ai) => `<button type="button" class="mfs-cap-btn" data-rcap="${idx}:${ai}">${escHtml(a.label)}</button>`).join('')}
            </div>
          `;
        }

        let actionBtns = '';
        if (!isSyntaxErr) {
          actionBtns += `<button type="button" class="mfs-mini-btn" data-copy-tex="${idx}">📋 复制 LaTeX</button>`;
        }
        if (canSD) {
          actionBtns += `<button type="button" class="mfs-mini-btn" data-card-sd="${idx}">S⇔D</button>`;
        }
        if ((r.kind === 'value' || r.kind === 'assign') && isValidAnsValue(r.value)) {
          actionBtns += `<button type="button" class="mfs-mini-btn" data-use-ans="${idx}">➕ 用 Ans 续算</button>`;
        }
        const hasPlotCap = (r.contextActions || []).some(a => a && a.id && a.id.startsWith('plot'));
        if (r.plotHint && !hasPlotCap) {
          actionBtns += `<button type="button" class="mfs-mini-btn primary" data-plot-idx="${idx}">${plotBtnLabel(r.plotHint)}</button>`;
        }
        if (!showAiCallout && !isSyntaxErr) {
          actionBtns += `<button type="button" class="mfs-mini-btn" data-ai-solve="${idx}" title="用在线 AI 补充讲解">🤖 AI 讲解</button>`;
        }

        let aiCalloutHtml = '';
        if (showAiCallout) {
          const title = r.confidence === 'numeric_only'
            ? '💡 已给出高精度数值结果 — 如需完整手写解析推导，可按需调用在线 AI'
            : '🧠 当前公式超出纯离线解析范围 — 可选接入在线 AI 模型深度求解';
          aiCalloutHtml = `
            <div class="mfs-ai-callout">
              <div class="mfs-ai-callout-title">${title}</div>
              <div class="mfs-ai-callout-desc">${escHtml(r.aiReason || r.error || '')}</div>
              <div class="mfs-res-actions">
                ${apiOk
                  ? `<button type="button" class="mfs-mini-btn ai-cta" data-ai-solve="${idx}">✨ 调用已配置 AI 推导</button><button type="button" class="mfs-mini-btn" data-open-apicfg="${idx}">⚙ 切换 API</button>`
                  : `<button type="button" class="mfs-mini-btn ai-cta" data-open-apicfg="${idx}">⚙ 配置 AI 模型 API（DeepSeek / 通义 / Gemini）</button>`}
              </div>
            </div>
          `;
        }

        return `
          <div class="mfs-res-card ${isSyntaxErr ? 'is-syntax-err' : (showAiCallout ? 'is-needs-ai' : '')}" data-res-idx="${idx}">
            <div class="mfs-res-top">
              <span class="mfs-res-tag ${cls}">${run.results.length > 1 ? `第 ${r.lineNo} 行 · ` : ''}${lbl}</span>
              <div class="mfs-res-actions">${actionBtns}</div>
            </div>
            ${dispInputLatex && !isSyntaxErr ? `<div class="mfs-res-input">${P.renderLatex(dispInputLatex, true)}</div>` : ''}
            ${isSyntaxErr
              ? `<div class="mfs-err-msg">${escHtml(r.error || '语法错误，请检查表达式')}</div>`
              : (dispResultLatex ? `<div class="mfs-res-final">${P.renderLatex(formatThousandsLatex(dispResultLatex), true)}</div>` : '')}
            ${capsHtml}
            ${stepsHtml ? `<div class="mfs-steps">${stepsHtml}</div>` : ''}
            ${aiCalloutHtml}
            <div data-ai-out="${idx}"></div>
          </div>
        `;
      }).join('');

      outputEl.innerHTML = headerHtml + cardsHtml;

      const backInputBtn = outputEl.querySelector('[data-back-to-input]');
      if (backInputBtn) backInputBtn.addEventListener('click', scrollMobileToTop);

      outputEl.querySelectorAll('[data-copy-tex]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.copyTex);
          const r = run.results[idx];
          const tex = r.resultLatex ? `${r.inputLatex || currentLatexLines[idx] || ''} = ${r.resultLatex}` : (r.inputLatex || currentLatexLines[idx] || '');
          if (navigator.clipboard) navigator.clipboard.writeText(tex).catch(() => {});
          onToast('已复制 LaTeX 公式');
        });
      });

      outputEl.querySelectorAll('[data-card-sd]').forEach(btn => {
        btn.addEventListener('click', toggleSDMode);
      });

      outputEl.querySelectorAll('[data-use-ans]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = run.results[Number(btn.dataset.useAns)];
          if (r && isValidAnsValue(r.value)) lastAns = cloneAnsValue(r.value);
          editor.clear();
          editor.insertChar('ans');
          editor.insertChar('+');
          scrollMobileToTop();
          editor.focus();
          onToast('已插入 Ans +（支持实数/复数/矩阵），可直接续算');
        });
      });

      outputEl.querySelectorAll('[data-plot-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = run.results[Number(btn.dataset.plotIdx)];
          if (r && r.plotHint) dispatchPlotHint(r.plotHint);
        });
      });

      outputEl.querySelectorAll('[data-rcap]').forEach(btn => {
        btn.addEventListener('click', () => {
          const [ri, ai] = btn.dataset.rcap.split(':').map(Number);
          const r = run.results[ri];
          if (r && r.contextActions && r.contextActions[ai]) {
            executeContextAction(r.contextActions[ai]);
          }
        });
      });

      async function triggerAiForIdx(idx) {
        const cfg = getApiCfg();
        if (!cfg.endpoint || !cfg.apiKey) {
          openApiModal(ok => {
            if (ok) {
              onToast('API 配置已保存，正在调用 AI 推导…');
              triggerAiForIdx(idx);
            }
          });
          return;
        }
        const r = run.results[idx];
        const outBox = outputEl.querySelector(`[data-ai-out="${idx}"]`);
        if (!outBox) return;
        outBox.innerHTML = `<div class="mfs-ai-answer">⏳ 正在调用在线 AI 模型（${escHtml(cfg.model || '自定义模型')}）进行深度推导，请稍候…</div>`;
        try {
          const tex = r.inputLatex || currentLatexLines[idx] || r.raw;
          const localRef = r.plainResult && r.kind !== 'needs_ai' ? `本地已算得参考结果：${r.plainResult}` : '';
          const reply = await callOnlineMathAI(tex, r.raw, localRef);
          outBox.innerHTML = `<div class="mfs-ai-answer"><div style="font-weight:700;color:#a5b4fc;margin-bottom:6px;">🤖 在线 AI 深度解析（${escHtml(cfg.model || 'API')}）：</div>${renderRichText(reply)}</div>`;
        } catch (err) {
          outBox.innerHTML = `<div class="mfs-ai-answer" style="border-color:rgba(248,113,113,0.45);color:#fca5a5;">❌ ${escHtml(err.message)}</div>`;
        }
      }

      outputEl.querySelectorAll('[data-ai-solve]').forEach(btn => {
        btn.addEventListener('click', () => triggerAiForIdx(Number(btn.dataset.aiSolve)));
      });
      outputEl.querySelectorAll('[data-open-apicfg]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.openApicfg);
          openApiModal(ok => {
            renderResults(run);
            if (ok) triggerAiForIdx(idx);
          });
        });
      });
    }

    // -----------------------------------------------------------------------
    // Visual Helper Drawer (Matrix A/B, Multiple Integrals, Taylor/ODE/Vec)
    // -----------------------------------------------------------------------
    function resizeMatrixA(rows, cols) {
      matState.rows = rows;
      matState.cols = cols;
      matState.A = Array.from({ length: rows }, (_, i) =>
        Array.from({ length: cols }, (_, j) => (matState.A[i] && matState.A[i][j] !== undefined ? matState.A[i][j] : (i === j ? '1' : '0')))
      );
      matState.b = Array.from({ length: rows }, (_, i) => (matState.b[i] !== undefined ? matState.b[i] : '1'));
    }

    function resizeMatrixB(bRows, bCols) {
      matState.bRows = bRows;
      matState.bCols = bCols;
      matState.B = Array.from({ length: bRows }, (_, i) =>
        Array.from({ length: bCols }, (_, j) => (matState.B[i] && matState.B[i][j] !== undefined ? matState.B[i][j] : (i === j ? '1' : '0')))
      );
    }

    function resizeMatrixData(rows, cols, bRows, bCols) {
      resizeMatrixA(rows, cols);
      resizeMatrixB(bRows || rows, bCols || cols);
    }

    function readMatrixInputs() {
      matState.A = Array.from({ length: matState.rows }, (_, i) =>
        Array.from({ length: matState.cols }, (_, j) => {
          const inp = helperBodyEl.querySelector(`[data-mat="A-${i}-${j}"]`);
          return inp ? (inp.value.trim() || '0') : (matState.A[i] && matState.A[i][j] !== undefined ? matState.A[i][j] : '0');
        })
      );
      matState.B = Array.from({ length: matState.bRows }, (_, i) =>
        Array.from({ length: matState.bCols }, (_, j) => {
          const inp = helperBodyEl.querySelector(`[data-mat="B-${i}-${j}"]`);
          return inp ? (inp.value.trim() || '0') : (matState.B[i] && matState.B[i][j] !== undefined ? matState.B[i][j] : '0');
        })
      );
      matState.b = Array.from({ length: matState.rows }, (_, i) => {
        const inp = helperBodyEl.querySelector(`[data-mat="b-${i}"]`);
        return inp ? (inp.value.trim() || '0') : (matState.b[i] !== undefined ? matState.b[i] : '0');
      });
    }

    function runMatrixOp(op) {
      readMatrixInputs();
      const LA = MF.LinAlg;
      if (!LA) return;
      try {
        let res, title, badge;
        if (op === 'rref') { res = LA.rrefWithSteps(matState.A); title = '矩阵行最简形 (RREF) 与秩'; badge = 'BigInt 精确分数'; }
        else if (op === 'det') { res = LA.determinantWithSteps(matState.A); title = '行列式精确计算'; badge = 'BigInt 行列式'; }
        else if (op === 'inv') { res = LA.inverseWithSteps(matState.A); title = '高斯-若尔当求逆矩阵 A⁻¹'; badge = '逆矩阵'; }
        else if (op === 'solve') { res = LA.solveLinearSystem(matState.A, matState.b); title = '线性方程组 Ax = b 通解'; badge = '高斯消元'; }
        else if (op === 'eigen') { res = LA.eigenWithSteps(matState.A); title = '特征值、特征向量与相似对角化'; badge = '特征分解'; }
        else if (op === 'trans') { res = LA.transposeAndAdjugate(matState.A); title = '转置矩阵 Aᵀ 与伴随矩阵 A*'; badge = '矩阵性质'; }
        else if (op === 'gs') { res = LA.gramSchmidtWithSteps(matState.A); title = '施密特正交化 (Gram-Schmidt)'; badge = '标准正交基'; }
        else if (op === 'add' || op === 'sub' || op === 'mul') {
          res = LA.matrixBinaryOp(op, matState.A, matState.B);
          title = op === 'add' ? '矩阵加法 A + B' : op === 'sub' ? '矩阵减法 A − B' : '矩阵乘法 A · B';
          badge = '双矩阵精确运算';
        } else if (op === 'anim') {
          const n = matState.rows;
          if (n !== matState.cols || (n !== 2 && n !== 3)) {
            onToast('线性变换动画支持 2×2 或 3×3 方阵');
            return;
          }
          const numM = LA.parseMatrix(matState.A).map(r => r.map(f => f.toFloat()));
          dispatchPlotHint({ mode: n === 2 ? '2d-transform' : '3d-transform', matrix: numM });
          return;
        } else if (op === 'insert') {
          const expr = '[' + matState.A.map(r => '[' + r.join(', ') + ']').join(', ') + ']';
          editor.setCode(expr);
          helperOpen = false;
          renderHelperDrawer();
          editor.focus();
          onToast('已将矩阵 A 插入公式画布');
          return;
        }
        if (res) {
          if (isMobile) {
            helperOpen = false;
            renderHelperDrawer();
          }
          renderDirectResult({ title, badge }, res);
        }
      } catch (err) {
        renderErrorCard('矩阵运算提示', err.message);
      }
    }

    function renderHelperDrawer() {
      syncSheetChrome();
      helperDrawerEl.style.display = helperOpen ? 'block' : 'none';
      if (!helperOpen) return;
      helperDrawerEl.querySelectorAll('[data-htab]').forEach(b => b.classList.toggle('active', b.dataset.htab === helperTab));

      if (helperTab === 'matrix') {
        const presets = (MF.PRESETS && MF.PRESETS.linalg) || [];
        helperBodyEl.innerHTML = `
          <div class="mfs-hrow">
            <label>A 行 <select data-m-rows>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${matState.rows === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label>A 列 <select data-m-cols>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${matState.cols === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label>B 行 <select data-mb-rows>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${matState.bRows === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label>B 列 <select data-mb-cols>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${matState.bCols === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <button type="button" class="mfs-mini-btn" data-mb-match title="令 B 的行数等于 A 的列数，方便算 A·B">配 A·B</button>
          </div>
          <div class="mfs-hchips" style="margin-bottom:6px;">
            ${presets.map((p, i) => `<button type="button" class="mfs-mini-btn" data-mpreset="${i}">${escHtml(p.name)}</button>`).join('')}
          </div>
          <div class="mfs-mat-panels">
            <div class="mfs-mat-box">
              <div class="mfs-mat-lbl">矩阵 A (${matState.rows}×${matState.cols})</div>
              <div class="mfs-mat-grid" style="grid-template-columns:repeat(${matState.cols}, minmax(44px, 1fr));">
                ${matState.A.map((r, i) => r.map((v, j) => `<input class="mfs-mat-cell" data-mat="A-${i}-${j}" value="${escHtml(v)}" />`).join('')).join('')}
              </div>
            </div>
            <div class="mfs-mat-box is-vec">
              <div class="mfs-mat-lbl">右端向量 b</div>
              <div class="mfs-mat-grid" style="grid-template-columns:1fr;">
                ${matState.b.map((v, i) => `<input class="mfs-mat-cell" data-mat="b-${i}" value="${escHtml(v)}" />`).join('')}
              </div>
            </div>
            <div class="mfs-mat-box">
              <div class="mfs-mat-lbl">矩阵 B (${matState.bRows}×${matState.bCols}，独立维度支持 A·B)</div>
              <div class="mfs-mat-grid" style="grid-template-columns:repeat(${matState.bCols}, minmax(44px, 1fr));">
                ${matState.B.map((r, i) => r.map((v, j) => `<input class="mfs-mat-cell" data-mat="B-${i}-${j}" value="${escHtml(v)}" />`).join('')).join('')}
              </div>
            </div>
          </div>
          <div class="mfs-hop-grid">
            <button type="button" class="mfs-mini-btn primary" data-mop="rref">RREF 行最简</button>
            <button type="button" class="mfs-mini-btn primary" data-mop="det">det(A) 行列式</button>
            <button type="button" class="mfs-mini-btn primary" data-mop="inv">A⁻¹ 求逆</button>
            <button type="button" class="mfs-mini-btn primary" data-mop="solve">解 Ax = b</button>
            <button type="button" class="mfs-mini-btn" data-mop="eigen">特征值 λ/v</button>
            <button type="button" class="mfs-mini-btn" data-mop="trans">Aᵀ / 伴随 A*</button>
            <button type="button" class="mfs-mini-btn" data-mop="gs">施密特正交化</button>
            <button type="button" class="mfs-mini-btn" data-mop="add">A + B</button>
            <button type="button" class="mfs-mini-btn" data-mop="sub">A − B</button>
            <button type="button" class="mfs-mini-btn" data-mop="mul">A · B</button>
            <button type="button" class="mfs-mini-btn" data-mop="anim">🎬 变换动画</button>
            <button type="button" class="mfs-mini-btn" data-mop="insert">⬆ 插入画布</button>
          </div>
        `;
        helperBodyEl.querySelector('[data-m-rows]').addEventListener('change', e => {
          readMatrixInputs();
          resizeMatrixA(Number(e.target.value), matState.cols);
          renderHelperDrawer();
        });
        helperBodyEl.querySelector('[data-m-cols]').addEventListener('change', e => {
          readMatrixInputs();
          resizeMatrixA(matState.rows, Number(e.target.value));
          renderHelperDrawer();
        });
        helperBodyEl.querySelector('[data-mb-rows]').addEventListener('change', e => {
          readMatrixInputs();
          resizeMatrixB(Number(e.target.value), matState.bCols);
          renderHelperDrawer();
        });
        helperBodyEl.querySelector('[data-mb-cols]').addEventListener('change', e => {
          readMatrixInputs();
          resizeMatrixB(matState.bRows, Number(e.target.value));
          renderHelperDrawer();
        });
        helperBodyEl.querySelector('[data-mb-match]').addEventListener('click', () => {
          readMatrixInputs();
          resizeMatrixB(matState.cols, matState.rows);
          renderHelperDrawer();
          onToast(`已将矩阵 B 调整为 ${matState.bRows}×${matState.bCols}，可直接计算 A·B`);
        });
        helperBodyEl.querySelectorAll('[data-mpreset]').forEach(btn => {
          btn.addEventListener('click', () => {
            const p = presets[Number(btn.dataset.mpreset)];
            if (!p) return;
            matState.rows = p.A.length;
            matState.cols = p.A[0].length;
            matState.A = p.A.map(r => r.slice());
            matState.b = (p.b || []).slice();
            resizeMatrixData(matState.rows, matState.cols, matState.rows, matState.cols);
            renderHelperDrawer();
          });
        });
        helperBodyEl.querySelectorAll('[data-mop]').forEach(btn => {
          btn.addEventListener('click', () => runMatrixOp(btn.dataset.mop));
        });
      } else if (helperTab === 'integral') {
        const chips = MF.BOUND_CHIPS || [];
        const regions = MF.TRIPLE_REGIONS || [];
        const dExprVal = intState.dCoord === 'polar' ? intState.dExprPolar : intState.dExprCart;
        const tExprVal = intState.tCoord === 'spherical' ? intState.tExprSph : (intState.tCoord === 'cylindrical' ? intState.tExprCyl : intState.tExprCart);
        helperBodyEl.innerHTML = `
          <div class="mfs-hrow">
            <button type="button" class="mfs-mini-btn ${intState.sub === 'definite' ? 'primary' : ''}" data-isub="definite">∫ 定积分</button>
            <button type="button" class="mfs-mini-btn ${intState.sub === 'double' ? 'primary' : ''}" data-isub="double">∬ 二重积分</button>
            <button type="button" class="mfs-mini-btn ${intState.sub === 'triple' ? 'primary' : ''}" data-isub="triple">∭ 三重积分</button>
          </div>
          ${intState.sub === 'definite' ? `
            <div class="mfs-hform">
              <label>被积函数 f(x) <input data-if="expr" value="${escHtml(intState.defExpr)}" /></label>
              <div class="mfs-hgrid3">
                <label>变量 <input data-if="v" value="${escHtml(intState.defV)}" /></label>
                <label>下限 a <input data-if="low" data-bound value="${escHtml(intState.defLow)}" /></label>
                <label>上限 b <input data-if="high" data-bound value="${escHtml(intState.defHigh)}" /></label>
              </div>
            </div>
          ` : intState.sub === 'double' ? `
            <div class="mfs-hrow">
              <label>坐标系 <select data-id-coord>
                <option value="cartesian" ${intState.dCoord === 'cartesian' ? 'selected' : ''}>直角坐标 (x, y)</option>
                <option value="polar" ${intState.dCoord === 'polar' ? 'selected' : ''}>极坐标 (r, θ)</option>
              </select></label>
              ${intState.dCoord === 'cartesian' ? `<label>积分次序 <select data-id-order>
                <option value="dydx" ${intState.dOrder === 'dydx' ? 'selected' : ''}>先 y 后 x (dy dx)</option>
                <option value="dxdy" ${intState.dOrder === 'dxdy' ? 'selected' : ''}>先 x 后 y (dx dy)</option>
              </select></label>` : ''}
            </div>
            <div class="mfs-hform">
              <label>被积函数 <input data-if="expr" value="${escHtml(dExprVal)}" /></label>
              ${intState.dCoord === 'polar' ? `
                <div class="mfs-hgrid2">
                  <label>θ 下限 <input data-if="thetaLow" data-bound value="${escHtml(intState.dThetaLow)}" /></label>
                  <label>θ 上限 <input data-if="thetaHigh" data-bound value="${escHtml(intState.dThetaHigh)}" /></label>
                  <label>r 下限 <input data-if="rLow" data-bound value="${escHtml(intState.dRLow)}" /></label>
                  <label>r 上限 <input data-if="rHigh" data-bound value="${escHtml(intState.dRHigh)}" /></label>
                </div>
              ` : intState.dOrder === 'dxdy' ? `
                <div class="mfs-hgrid2">
                  <label>y 外层下限 <input data-if="yLow" data-bound value="${escHtml(intState.dYLow)}" /></label>
                  <label>y 外层上限 <input data-if="yHigh" data-bound value="${escHtml(intState.dYHigh)}" /></label>
                  <label>x 内层下限 <input data-if="xLow" data-bound value="${escHtml(intState.dXLow)}" /></label>
                  <label>x 内层上限 <input data-if="xHigh" data-bound value="${escHtml(intState.dXHigh)}" /></label>
                </div>
              ` : `
                <div class="mfs-hgrid2">
                  <label>x 外层下限 <input data-if="xLow" data-bound value="${escHtml(intState.dXLow)}" /></label>
                  <label>x 外层上限 <input data-if="xHigh" data-bound value="${escHtml(intState.dXHigh)}" /></label>
                  <label>y 内层下限 <input data-if="yLow" data-bound value="${escHtml(intState.dYLow)}" /></label>
                  <label>y 内层上限 <input data-if="yHigh" data-bound value="${escHtml(intState.dYHigh)}" /></label>
                </div>
              `}
            </div>
          ` : `
            <div class="mfs-hrow">
              <label>坐标系 <select data-it-coord>
                <option value="spherical" ${intState.tCoord === 'spherical' ? 'selected' : ''}>球坐标 (ρ, φ, θ)</option>
                <option value="cylindrical" ${intState.tCoord === 'cylindrical' ? 'selected' : ''}>柱坐标 (r, θ, z)</option>
                <option value="cartesian" ${intState.tCoord === 'cartesian' ? 'selected' : ''}>直角坐标 (x, y, z)</option>
              </select></label>
            </div>
            <div class="mfs-hchips" style="margin-bottom:6px;">
              ${regions.map((rg, i) => `<button type="button" class="mfs-mini-btn" data-treg="${i}">${escHtml(rg.name)}</button>`).join('')}
            </div>
            <div class="mfs-hform">
              <label>被积函数 f(x,y,z) <input data-if="expr" value="${escHtml(tExprVal)}" /></label>
              ${intState.tCoord === 'spherical' ? `
                <div class="mfs-hgrid2">
                  <label>θ 范围 <div class="mfs-pair"><input data-if="thetaLow" data-bound value="${escHtml(intState.tThetaLow)}" /><input data-if="thetaHigh" data-bound value="${escHtml(intState.tThetaHigh)}" /></div></label>
                  <label>φ 范围 <div class="mfs-pair"><input data-if="phiLow" data-bound value="${escHtml(intState.tPhiLow)}" /><input data-if="phiHigh" data-bound value="${escHtml(intState.tPhiHigh)}" /></div></label>
                  <label>ρ 范围 <div class="mfs-pair"><input data-if="rhoLow" data-bound value="${escHtml(intState.tRhoLow)}" /><input data-if="rhoHigh" data-bound value="${escHtml(intState.tRhoHigh)}" /></div></label>
                </div>
              ` : intState.tCoord === 'cylindrical' ? `
                <div class="mfs-hgrid2">
                  <label>θ 范围 <div class="mfs-pair"><input data-if="thetaLow" data-bound value="${escHtml(intState.tCylThetaLow)}" /><input data-if="thetaHigh" data-bound value="${escHtml(intState.tCylThetaHigh)}" /></div></label>
                  <label>r 范围 <div class="mfs-pair"><input data-if="rLow" data-bound value="${escHtml(intState.tCylRLow)}" /><input data-if="rHigh" data-bound value="${escHtml(intState.tCylRHigh)}" /></div></label>
                  <label>z 范围 <div class="mfs-pair"><input data-if="zLow" data-bound value="${escHtml(intState.tCylZLow)}" /><input data-if="zHigh" data-bound value="${escHtml(intState.tCylZHigh)}" /></div></label>
                </div>
              ` : `
                <div class="mfs-hgrid2">
                  <label>x 范围 <div class="mfs-pair"><input data-if="xLow" data-bound value="${escHtml(intState.tXLow)}" /><input data-if="xHigh" data-bound value="${escHtml(intState.tXHigh)}" /></div></label>
                  <label>y 范围 <div class="mfs-pair"><input data-if="yLow" data-bound value="${escHtml(intState.tYLow)}" /><input data-if="yHigh" data-bound value="${escHtml(intState.tYHigh)}" /></div></label>
                  <label>z 范围 <div class="mfs-pair"><input data-if="zLow" data-bound value="${escHtml(intState.tZLow)}" /><input data-if="zHigh" data-bound value="${escHtml(intState.tZHigh)}" /></div></label>
                </div>
              `}
            </div>
          `}
          <div class="mfs-hchips" style="margin-top:6px;">
            <span style="font-size:11px;color:var(--text-muted);align-self:center;">快填上下限:</span>
            ${chips.slice(0, 14).map(c => `<button type="button" class="mfs-mini-btn" data-bchip="${escHtml(c.val)}">${escHtml(c.label)}</button>`).join('')}
          </div>
          <div style="display:flex;gap:8px;margin-top:8px;">
            <button type="button" class="mfs-mini-btn primary" data-int-run style="flex:1;padding:8px;">⚡ 立即符号累次分步计算</button>
            <button type="button" class="mfs-mini-btn" data-int-ins>⬆ 插入公式画布</button>
          </div>
        `;

        const readIF = () => {
          const obj = {};
          helperBodyEl.querySelectorAll('[data-if]').forEach(el => { obj[el.dataset.if] = el.value.trim(); });
          // Persist back to intState
          if (intState.sub === 'definite') {
            if (obj.expr !== undefined) intState.defExpr = obj.expr;
            if (obj.v !== undefined) intState.defV = obj.v;
            if (obj.low !== undefined) intState.defLow = obj.low;
            if (obj.high !== undefined) intState.defHigh = obj.high;
          } else if (intState.sub === 'double') {
            if (intState.dCoord === 'polar') {
              if (obj.expr !== undefined) intState.dExprPolar = obj.expr;
              if (obj.thetaLow !== undefined) intState.dThetaLow = obj.thetaLow;
              if (obj.thetaHigh !== undefined) intState.dThetaHigh = obj.thetaHigh;
              if (obj.rLow !== undefined) intState.dRLow = obj.rLow;
              if (obj.rHigh !== undefined) intState.dRHigh = obj.rHigh;
            } else {
              if (obj.expr !== undefined) intState.dExprCart = obj.expr;
              if (obj.xLow !== undefined) intState.dXLow = obj.xLow;
              if (obj.xHigh !== undefined) intState.dXHigh = obj.xHigh;
              if (obj.yLow !== undefined) intState.dYLow = obj.yLow;
              if (obj.yHigh !== undefined) intState.dYHigh = obj.yHigh;
            }
          } else {
            if (intState.tCoord === 'spherical') {
              if (obj.expr !== undefined) intState.tExprSph = obj.expr;
              if (obj.thetaLow !== undefined) intState.tThetaLow = obj.thetaLow;
              if (obj.thetaHigh !== undefined) intState.tThetaHigh = obj.thetaHigh;
              if (obj.phiLow !== undefined) intState.tPhiLow = obj.phiLow;
              if (obj.phiHigh !== undefined) intState.tPhiHigh = obj.phiHigh;
              if (obj.rhoLow !== undefined) intState.tRhoLow = obj.rhoLow;
              if (obj.rhoHigh !== undefined) intState.tRhoHigh = obj.rhoHigh;
            } else if (intState.tCoord === 'cylindrical') {
              if (obj.expr !== undefined) intState.tExprCyl = obj.expr;
              if (obj.thetaLow !== undefined) intState.tCylThetaLow = obj.thetaLow;
              if (obj.thetaHigh !== undefined) intState.tCylThetaHigh = obj.thetaHigh;
              if (obj.rLow !== undefined) intState.tCylRLow = obj.rLow;
              if (obj.rHigh !== undefined) intState.tCylRHigh = obj.rHigh;
              if (obj.zLow !== undefined) intState.tCylZLow = obj.zLow;
              if (obj.zHigh !== undefined) intState.tCylZHigh = obj.zHigh;
            } else {
              if (obj.expr !== undefined) intState.tExprCart = obj.expr;
              if (obj.xLow !== undefined) intState.tXLow = obj.xLow;
              if (obj.xHigh !== undefined) intState.tXHigh = obj.xHigh;
              if (obj.yLow !== undefined) intState.tYLow = obj.yLow;
              if (obj.yHigh !== undefined) intState.tYHigh = obj.yHigh;
              if (obj.zLow !== undefined) intState.tZLow = obj.zLow;
              if (obj.zHigh !== undefined) intState.tZHigh = obj.zHigh;
            }
          }
          return obj;
        };

        helperBodyEl.querySelectorAll('[data-isub]').forEach(btn => {
          btn.addEventListener('click', () => { readIF(); intState.sub = btn.dataset.isub; renderHelperDrawer(); });
        });
        const dc = helperBodyEl.querySelector('[data-id-coord]');
        if (dc) dc.addEventListener('change', () => { readIF(); intState.dCoord = dc.value; renderHelperDrawer(); });
        const dord = helperBodyEl.querySelector('[data-id-order]');
        if (dord) dord.addEventListener('change', () => { readIF(); intState.dOrder = dord.value; renderHelperDrawer(); });
        const tc = helperBodyEl.querySelector('[data-it-coord]');
        if (tc) tc.addEventListener('change', () => { readIF(); intState.tCoord = tc.value; renderHelperDrawer(); });

        helperBodyEl.querySelectorAll('[data-bound]').forEach(inp => {
          inp.addEventListener('focus', () => { intState.lastFocusedBound = inp; });
        });
        helperBodyEl.querySelectorAll('[data-bchip]').forEach(btn => {
          btn.addEventListener('click', () => {
            const target = intState.lastFocusedBound && helperBodyEl.contains(intState.lastFocusedBound)
              ? intState.lastFocusedBound
              : helperBodyEl.querySelector('[data-bound]');
            if (target) { target.value = btn.dataset.bchip; readIF(); target.focus(); }
          });
        });
        helperBodyEl.querySelectorAll('[data-treg]').forEach(btn => {
          btn.addEventListener('click', () => {
            const rg = regions[Number(btn.dataset.treg)];
            if (!rg) return;
            applyTripleCfgToState(rg);
            renderHelperDrawer();
          });
        });

        helperBodyEl.querySelector('[data-int-run]').addEventListener('click', () => {
          const f = readIF();
          try {
            if (isMobile) {
              helperOpen = false;
              renderHelperDrawer();
            }
            if (intState.sub === 'definite') {
              const res = MF.Calculus.definiteIntegral(f.expr, f.v || 'x', f.low || '0', f.high || '1');
              renderDirectResult({ title: '定积分分步计算', badge: '定积分' }, res);
            } else if (intState.sub === 'double') {
              const res = MF.Calculus.doubleIntegral(Object.assign({ coord: intState.dCoord, order: intState.dOrder }, f));
              renderDirectResult({ title: '二重积分累次推导', badge: intState.dCoord === 'polar' ? '极坐标二重' : '直角二重' }, res);
            } else {
              const res = MF.Calculus.tripleIntegral(Object.assign({ coord: intState.tCoord, order: intState.tOrder }, f));
              renderDirectResult({ title: '三重积分累次推导', badge: intState.tCoord === 'spherical' ? '球坐标三重' : intState.tCoord === 'cylindrical' ? '柱坐标三重' : '直角三重' }, res);
            }
          } catch (err) {
            renderErrorCard('积分计算提示', err.message);
          }
        });

        helperBodyEl.querySelector('[data-int-ins]').addEventListener('click', () => {
          const f = readIF();
          let expr = '';
          if (intState.sub === 'definite') {
            expr = `int(${f.expr}, ${f.v || 'x'}, ${f.low || '0'}, ${f.high || '1'})`;
          } else if (intState.sub === 'double') {
            if (intState.dCoord === 'polar') {
              expr = `iint_polar(${f.expr}, theta, ${f.thetaLow || '0'}, ${f.thetaHigh || '2*pi'}, r, ${f.rLow || '0'}, ${f.rHigh || '2'})`;
            } else if (intState.dOrder === 'dxdy') {
              expr = `iint(${f.expr}, y, ${f.yLow || '0'}, ${f.yHigh || '1'}, x, ${f.xLow || '0'}, ${f.xHigh || 'y'})`;
            } else {
              expr = `iint(${f.expr}, x, ${f.xLow || '0'}, ${f.xHigh || '1'}, y, ${f.yLow || '0'}, ${f.yHigh || 'x'})`;
            }
          } else {
            expr = intState.tCoord === 'spherical'
              ? `iiint_sph(${f.expr}, theta, ${f.thetaLow || '0'}, ${f.thetaHigh || '2*pi'}, phi, ${f.phiLow || '0'}, ${f.phiHigh || 'pi'}, rho, ${f.rhoLow || '0'}, ${f.rhoHigh || '2'})`
              : intState.tCoord === 'cylindrical'
                ? `iiint_cyl(${f.expr}, theta, ${f.thetaLow || '0'}, ${f.thetaHigh || '2*pi'}, r, ${f.rLow || '0'}, ${f.rHigh || '2'}, z, ${f.zLow || 'r'}, ${f.zHigh || '2'})`
                : `iiint(${f.expr}, x, ${f.xLow || '0'}, ${f.xHigh || '1'}, y, ${f.yLow || '0'}, ${f.yHigh || '1-x'}, z, ${f.zLow || '0'}, ${f.zHigh || '1-x-y'})`;
          }
          editor.setCode(expr);
          helperOpen = false;
          renderHelperDrawer();
          runNow();
        });
      } else {
        // Advanced Calculus Helper: Taylor / 1st & 2nd Order ODE / 3D Vector Field
        helperBodyEl.innerHTML = `
          <div class="mfs-hrow">
            <button type="button" class="mfs-mini-btn ${advState.sub === 'ode' ? 'primary' : ''}" data-asub="ode">🌊 常微分方程 ODE</button>
            <button type="button" class="mfs-mini-btn ${advState.sub === 'taylor' ? 'primary' : ''}" data-asub="taylor">Σ 泰勒展开</button>
            <button type="button" class="mfs-mini-btn ${advState.sub === 'vecfield' ? 'primary' : ''}" data-asub="vecfield">∇ 三维散度/旋度</button>
          </div>
          ${advState.sub === 'ode' ? `
            <div class="mfs-hrow">
              <label>方程类型 <select data-ode-type>
                <option value="second-const" ${advState.odeType === 'second-const' ? 'selected' : ''}>二阶常系数齐次 ay'' + by' + cy = 0</option>
                <option value="first-linear" ${advState.odeType === 'first-linear' ? 'selected' : ''}>一阶线性 y' + P(x)y = Q(x)</option>
              </select></label>
            </div>
            ${advState.odeType === 'second-const' ? `
              <div class="mfs-hgrid3">
                <label>a (y''系数) <input data-af="a" value="${escHtml(advState.odeA)}" /></label>
                <label>b (y'系数) <input data-af="b" value="${escHtml(advState.odeB)}" /></label>
                <label>c (y系数) <input data-af="c" value="${escHtml(advState.odeC)}" /></label>
              </div>
            ` : `
              <div class="mfs-hgrid2">
                <label>P(x) <input data-af="P" value="${escHtml(advState.odeP)}" /></label>
                <label>Q(x) <input data-af="Q" value="${escHtml(advState.odeQ)}" /></label>
              </div>
            `}
          ` : advState.sub === 'taylor' ? `
            <div class="mfs-hform">
              <label>函数 f(x) <input data-af="expr" value="${escHtml(advState.tayExpr)}" /></label>
              <div class="mfs-hgrid3">
                <label>变量 <input data-af="v" value="${escHtml(advState.tayV)}" /></label>
                <label>展开点 x₀ <input data-af="center" value="${escHtml(advState.tayCenter)}" /></label>
                <label>展开阶数 n <input data-af="order" type="number" min="1" max="8" value="${escHtml(advState.tayOrder)}" /></label>
              </div>
            </div>
          ` : `
            <div class="mfs-hgrid3">
              <label>P(x,y,z) <input data-af="P" value="${escHtml(advState.vecP)}" /></label>
              <label>Q(x,y,z) <input data-af="Q" value="${escHtml(advState.vecQ)}" /></label>
              <label>R(x,y,z) <input data-af="R" value="${escHtml(advState.vecR)}" /></label>
            </div>
          `}
          <div style="margin-top:8px;">
            <button type="button" class="mfs-mini-btn primary" data-adv-run style="width:100%;padding:8px;">⚡ 立即分步求解</button>
          </div>
        `;
        const readAF = () => {
          const f = {};
          helperBodyEl.querySelectorAll('[data-af]').forEach(el => { f[el.dataset.af] = el.value.trim(); });
          if (advState.sub === 'ode') {
            if (advState.odeType === 'second-const') {
              if (f.a !== undefined) advState.odeA = f.a;
              if (f.b !== undefined) advState.odeB = f.b;
              if (f.c !== undefined) advState.odeC = f.c;
            } else {
              if (f.P !== undefined) advState.odeP = f.P;
              if (f.Q !== undefined) advState.odeQ = f.Q;
            }
          } else if (advState.sub === 'taylor') {
            if (f.expr !== undefined) advState.tayExpr = f.expr;
            if (f.v !== undefined) advState.tayV = f.v;
            if (f.center !== undefined) advState.tayCenter = f.center;
            if (f.order !== undefined) advState.tayOrder = f.order;
          } else {
            if (f.P !== undefined) advState.vecP = f.P;
            if (f.Q !== undefined) advState.vecQ = f.Q;
            if (f.R !== undefined) advState.vecR = f.R;
          }
          return f;
        };
        helperBodyEl.querySelectorAll('[data-asub]').forEach(btn => {
          btn.addEventListener('click', () => { readAF(); advState.sub = btn.dataset.asub; renderHelperDrawer(); });
        });
        const ot = helperBodyEl.querySelector('[data-ode-type]');
        if (ot) ot.addEventListener('change', () => { readAF(); advState.odeType = ot.value; renderHelperDrawer(); });

        helperBodyEl.querySelector('[data-adv-run]').addEventListener('click', () => {
          const f = readAF();
          try {
            if (isMobile) {
              helperOpen = false;
              renderHelperDrawer();
            }
            if (advState.sub === 'ode') {
              const res = MF.Calculus.solveODE(Object.assign({ odeType: advState.odeType }, f));
              renderDirectResult({ title: advState.odeType === 'second-const' ? '二阶常系数微分方程求解' : '一阶线性微分方程求解', badge: 'ODE 通解' }, res);
            } else if (advState.sub === 'taylor') {
              const res = MF.Calculus.taylorSeries(f.expr || 'sin(x)', f.v || 'x', f.center || '0', Number(f.order || 5));
              renderDirectResult({ title: '泰勒 / 麦克劳林级数展开', badge: '级数展开' }, res);
            } else {
              const res = MF.Calculus.computePartialAndVector('vecfield', { P: f.P || 'x*y', Q: f.Q || 'y*z', R: f.R || 'z*x' });
              renderDirectResult({ title: '三维向量场散度 div F 与旋度 curl F', badge: '场论分析' }, res);
            }
          } catch (err) {
            renderErrorCard('求解提示', err.message);
          }
        });
      }
    }

    function applyDoubleCfgToState(cfg) {
      intState.sub = 'double';
      intState.dCoord = cfg.coord || 'cartesian';
      intState.dOrder = cfg.order || 'dydx';
      if (intState.dCoord === 'polar') {
        if (cfg.expr !== undefined) intState.dExprPolar = String(cfg.expr);
        if (cfg.thetaLow !== undefined) intState.dThetaLow = String(cfg.thetaLow);
        if (cfg.thetaHigh !== undefined) intState.dThetaHigh = String(cfg.thetaHigh);
        if (cfg.rLow !== undefined) intState.dRLow = String(cfg.rLow);
        if (cfg.rHigh !== undefined) intState.dRHigh = String(cfg.rHigh);
      } else {
        if (cfg.expr !== undefined) intState.dExprCart = String(cfg.expr);
        if (cfg.xLow !== undefined) intState.dXLow = String(cfg.xLow);
        if (cfg.xHigh !== undefined) intState.dXHigh = String(cfg.xHigh);
        if (cfg.yLow !== undefined) intState.dYLow = String(cfg.yLow);
        if (cfg.yHigh !== undefined) intState.dYHigh = String(cfg.yHigh);
      }
    }

    function applyTripleCfgToState(cfg) {
      intState.sub = 'triple';
      intState.tCoord = cfg.coord || 'spherical';
      intState.tOrder = cfg.order || 'dzdydx';
      if (intState.tCoord === 'spherical') {
        if (cfg.expr !== undefined) intState.tExprSph = String(cfg.expr);
        if (cfg.thetaLow !== undefined) intState.tThetaLow = String(cfg.thetaLow);
        if (cfg.thetaHigh !== undefined) intState.tThetaHigh = String(cfg.thetaHigh);
        if (cfg.phiLow !== undefined) intState.tPhiLow = String(cfg.phiLow);
        if (cfg.phiHigh !== undefined) intState.tPhiHigh = String(cfg.phiHigh);
        if (cfg.rhoLow !== undefined) intState.tRhoLow = String(cfg.rhoLow);
        if (cfg.rhoHigh !== undefined) intState.tRhoHigh = String(cfg.rhoHigh);
      } else if (intState.tCoord === 'cylindrical') {
        if (cfg.expr !== undefined) intState.tExprCyl = String(cfg.expr);
        if (cfg.thetaLow !== undefined) intState.tCylThetaLow = String(cfg.thetaLow);
        if (cfg.thetaHigh !== undefined) intState.tCylThetaHigh = String(cfg.thetaHigh);
        if (cfg.rLow !== undefined) intState.tCylRLow = String(cfg.rLow);
        if (cfg.rHigh !== undefined) intState.tCylRHigh = String(cfg.rHigh);
        if (cfg.zLow !== undefined) intState.tCylZLow = String(cfg.zLow);
        if (cfg.zHigh !== undefined) intState.tCylZHigh = String(cfg.zHigh);
      } else {
        if (cfg.expr !== undefined) intState.tExprCart = String(cfg.expr);
        if (cfg.xLow !== undefined) intState.tXLow = String(cfg.xLow);
        if (cfg.xHigh !== undefined) intState.tXHigh = String(cfg.xHigh);
        if (cfg.yLow !== undefined) intState.tYLow = String(cfg.yLow);
        if (cfg.yHigh !== undefined) intState.tYHigh = String(cfg.yHigh);
        if (cfg.zLow !== undefined) intState.tZLow = String(cfg.zLow);
        if (cfg.zHigh !== undefined) intState.tZHigh = String(cfg.zHigh);
      }
    }

    // -----------------------------------------------------------------------
    // Mode Bar Controls (Instant active paint + rAF deferred recomputation)
    // -----------------------------------------------------------------------
    function syncModeButtons() {
      container.querySelectorAll('[data-angle]').forEach(b => b.classList.toggle('active', b.dataset.angle === MF.Settings.angleMode));
      container.querySelectorAll('[data-cplx]').forEach(b => b.classList.toggle('active', (b.dataset.cplx === '1') === MF.Settings.complexMode));
      const activeVal = getActiveValueItem();
      const showDec = activeVal ? isItemDecimal(activeVal) : (sdOverrideMode !== null ? sdOverrideMode === 'decimal' : MF.Settings.displayMode === 'decimal');
      const sdBtn = container.querySelector('[data-toggle-sd]');
      const sdLbl = container.querySelector('[data-sd-lbl]');
      if (sdBtn) sdBtn.classList.toggle('is-dec', showDec);
      if (sdLbl) sdLbl.textContent = showDec ? '小数' : '精确';
      const sumEl = container.querySelector('[data-modebar-summary]');
      if (sumEl) {
        sumEl.textContent = `${MF.Settings.angleMode} · ${MF.Settings.complexMode ? '复数' : '实数'} · ${showDec ? '小数' : '精确'}`;
      }
    }

    function scheduleModeReeval() {
      if (modeReevalRaf) cancelAnimationFrame(modeReevalRaf);
      modeReevalRaf = requestAnimationFrame(() => {
        modeReevalRaf = 0;
        updateLivePreview();
        if (lastRunResult && currentCode.trim()) runNow();
      });
    }

    const shellEl = container.querySelector('.mfs-shell');
    function syncBothOpenClass() {
      if (!isMobile || !shellEl) return;
      const ribOpen = editor && editor.isRibbonCollapsed ? !editor.isRibbonCollapsed() : true;
      shellEl.classList.toggle('is-both-open', !modebarCollapsed && ribOpen);
    }

    function setModebarCollapsed(flag) {
      modebarCollapsed = !!flag;
      if (modeBarEl) modeBarEl.classList.toggle('is-collapsed', modebarCollapsed);
      const caret = container.querySelector('[data-modebar-caret]');
      if (caret) caret.textContent = modebarCollapsed ? '▾' : '▴';
      try { localStorage.setItem('mf_modebar_collapsed', modebarCollapsed ? '1' : '0'); } catch (_) {}
      syncBothOpenClass();
    }

    const modeBarToggleBtn = container.querySelector('[data-modebar-toggle]');
    if (modeBarToggleBtn && modeBarEl) {
      modeBarToggleBtn.addEventListener('click', () => {
        if (MF.Feedback) MF.Feedback.tap('key');
        setModebarCollapsed(!modebarCollapsed);
      });
    }
    syncBothOpenClass();

    function toggleSDMode() {
      if (MF.Feedback) MF.Feedback.tap('key');
      const activeVal = getActiveValueItem();
      const currentlyDec = activeVal ? isItemDecimal(activeVal) : (MF.Settings.displayMode === 'decimal');
      const nextMode = currentlyDec ? 'exact' : 'decimal';
      sdOverrideMode = nextMode;
      MF.Settings.displayMode = nextMode;
      syncModeButtons();
      updateLivePreview();
      if (lastRunResult) renderResults(lastRunResult);
      if (showHistory) renderHistoryPanel();
    }

    container.querySelectorAll('[data-angle]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (MF.Feedback) MF.Feedback.tap('key');
        MF.Settings.angleMode = btn.dataset.angle;
        syncModeButtons();
        onToast(`已切换为 ${MF.Settings.angleMode === 'DEG' ? '角度制 DEG (sin30=0.5)' : '弧度制 RAD (sin(π/6)=0.5)'}`);
        scheduleModeReeval();
      });
    });

    container.querySelectorAll('[data-cplx]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (MF.Feedback) MF.Feedback.tap('key');
        MF.Settings.complexMode = btn.dataset.cplx === '1';
        syncModeButtons();
        onToast(MF.Settings.complexMode ? '已切换为复数模式（支持 (-8)^(1/3) 主值与 √(-4)=2i）' : '已切换为实数模式（(-8)^(1/3) = -2）');
        scheduleModeReeval();
      });
    });

    container.querySelector('[data-toggle-sd]').addEventListener('click', toggleSDMode);

    container.querySelector('[data-toggle-helper]').addEventListener('click', () => {
      helperOpen = !helperOpen;
      if (helperOpen && showHistory) {
        showHistory = false;
        renderHistoryPanel();
      }
      renderHelperDrawer();
      if (helperOpen && !isMobile && window.innerWidth > 1080) {
        try { helperDrawerEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
      }
    });
    container.querySelector('[data-close-helper]').addEventListener('click', () => {
      helperOpen = false;
      renderHelperDrawer();
    });
    helperDrawerEl.querySelectorAll('[data-htab]').forEach(btn => {
      btn.addEventListener('click', () => {
        helperTab = btn.dataset.htab;
        renderHelperDrawer();
      });
    });

    container.querySelector('[data-toggle-hist]').addEventListener('click', () => {
      showHistory = !showHistory;
      if (showHistory && helperOpen) {
        helperOpen = false;
        renderHelperDrawer();
      }
      renderHistoryPanel();
    });

    container.querySelector('[data-mfs-apicfg]').addEventListener('click', () => {
      openApiModal(ok => {
        if (ok) onToast('AI 大模型 API 已保存');
        if (lastRunResult) renderResults(lastRunResult);
        else if (!lastDirectResult) renderWelcome();
      });
    });

    // -----------------------------------------------------------------------
    // External Routing Entry (from Knowledge Hub / AI Tutor)
    // -----------------------------------------------------------------------
    function runToolAction(tool, cfg) {
      cfg = cfg || {};
      try {
        if (tool === 'eval') {
          editor.setCode(cfg.expr || '');
          runNow();
          return;
        }
        if (tool === 'equation' || tool === 'ineq') {
          editor.setCode(cfg.expr || '');
          runNow();
          return;
        }
        if (tool === 'sys2') {
          editor.setCode(`${cfg.eq1 || '2x + y = 5'}; ${cfg.eq2 || 'x - y = 1'}`);
          runNow();
          return;
        }
        if (tool === 'analyze') {
          editor.setCode(cfg.expr || 'x^2 - 4x + 3');
          const res = MF.SchoolMath.analyzeFunction(cfg.expr || 'x^2 - 4x + 3', cfg.x0 || '');
          renderDirectResult({ title: '函数全性质体检', badge: '函数分析', inputLatex: `f(x) = ${P.astToLatex(P.parseExpr(cfg.expr || 'x^2 - 4x + 3'))}` }, res);
          return;
        }
        if (tool === 'factor') {
          editor.setCode(cfg.expr || 'x^3 - 6x^2 + 11x - 6');
          const res = MF.SchoolMath.factorAndExpand(cfg.expr || 'x^3 - 6x^2 + 11x - 6');
          renderDirectResult({ title: '展开与因式分解', badge: '多项式化简' }, res);
          return;
        }
        if (tool === 'deriv') {
          const expr = cfg.expr || 'x^2*sin(x)', v = cfg.v || 'x', ord = cfg.order || 1;
          editor.setCode(`diff(${expr}, ${v}, ${ord})`);
          runNow();
          return;
        }
        if (tool === 'indefinite') {
          const expr = cfg.expr || 'x*exp(x)', v = cfg.v || 'x';
          editor.setCode(`int(${expr}, ${v})`);
          runNow();
          return;
        }
        if (tool === 'definite') {
          const expr = cfg.expr || 'sin(x)', v = cfg.v || 'x', low = cfg.low || '0', high = cfg.high || 'pi';
          editor.setCode(`int(${expr}, ${v}, ${low}, ${high})`);
          runNow();
          return;
        }
        if (tool === 'limit') {
          const expr = cfg.expr || 'sin(x)/x', v = cfg.v || 'x', target = cfg.target || '0';
          editor.setCode(`lim(${expr}, ${v}, ${target})`);
          runNow();
          return;
        }
        if (tool === 'partial') {
          const expr = cfg.expr || 'x^3 - 3*x*y + y^3';
          editor.setCode(expr);
          const res = MF.Calculus.computePartialAndVector('partial', { expr, variable: cfg.variable || 'x' });
          renderDirectResult({ title: '偏导数 · 梯度 · 海森矩阵', badge: '多元微积分' }, res);
          return;
        }
        if (tool === 'double') {
          applyDoubleCfgToState(cfg);
          helperOpen = true;
          helperTab = 'integral';
          renderHelperDrawer();
          const eqExpr = intState.dCoord === 'polar'
            ? `iint_polar(${intState.dExprPolar}, theta, ${intState.dThetaLow}, ${intState.dThetaHigh}, r, ${intState.dRLow}, ${intState.dRHigh})`
            : (intState.dOrder === 'dxdy'
              ? `iint(${intState.dExprCart}, y, ${intState.dYLow}, ${intState.dYHigh}, x, ${intState.dXLow}, ${intState.dXHigh})`
              : `iint(${intState.dExprCart}, x, ${intState.dXLow}, ${intState.dXHigh}, y, ${intState.dYLow}, ${intState.dYHigh})`);
          editor.setCode(eqExpr);
          const res = MF.Calculus.doubleIntegral(cfg);
          renderDirectResult({ title: '二重积分累次推导', badge: '二重积分' }, res);
          return;
        }
        if (tool === 'triple') {
          applyTripleCfgToState(cfg);
          helperOpen = true;
          helperTab = 'integral';
          renderHelperDrawer();
          const eqExpr = intState.tCoord === 'spherical'
            ? `iiint_sph(${intState.tExprSph}, theta, ${intState.tThetaLow}, ${intState.tThetaHigh}, phi, ${intState.tPhiLow}, ${intState.tPhiHigh}, rho, ${intState.tRhoLow}, ${intState.tRhoHigh})`
            : (intState.tCoord === 'cylindrical'
              ? `iiint_cyl(${intState.tExprCyl}, theta, ${intState.tCylThetaLow}, ${intState.tCylThetaHigh}, r, ${intState.tCylRLow}, ${intState.tCylRHigh}, z, ${intState.tCylZLow}, ${intState.tCylZHigh})`
              : `iiint(${intState.tExprCart}, x, ${intState.tXLow}, ${intState.tXHigh}, y, ${intState.tYLow}, ${intState.tYHigh}, z, ${intState.tZLow}, ${intState.tZHigh})`);
          editor.setCode(eqExpr);
          const res = MF.Calculus.tripleIntegral(cfg);
          renderDirectResult({ title: '三重积分累次推导', badge: '三重积分' }, res);
          return;
        }
        if (tool === 'taylor') {
          advState.sub = 'taylor';
          if (cfg.expr !== undefined) advState.tayExpr = String(cfg.expr);
          if (cfg.v !== undefined) advState.tayV = String(cfg.v);
          if (cfg.center !== undefined) advState.tayCenter = String(cfg.center);
          if (cfg.order !== undefined) advState.tayOrder = String(cfg.order);
          helperOpen = true;
          helperTab = 'adv';
          renderHelperDrawer();
          editor.setCode(advState.tayExpr);
          const res = MF.Calculus.taylorSeries(advState.tayExpr, advState.tayV, advState.tayCenter, Number(advState.tayOrder || 5));
          renderDirectResult({ title: '泰勒 / 麦克劳林展开', badge: '级数展开' }, res);
          return;
        }
        if (tool === 'ode') {
          advState.sub = 'ode';
          advState.odeType = cfg.odeType || (cfg.P !== undefined ? 'first-linear' : 'second-const');
          if (advState.odeType === 'second-const') {
            if (cfg.a !== undefined) advState.odeA = String(cfg.a);
            if (cfg.b !== undefined) advState.odeB = String(cfg.b);
            if (cfg.c !== undefined) advState.odeC = String(cfg.c);
          } else {
            if (cfg.P !== undefined) advState.odeP = String(cfg.P);
            if (cfg.Q !== undefined) advState.odeQ = String(cfg.Q);
          }
          helperOpen = true;
          helperTab = 'adv';
          renderHelperDrawer();
          const res = MF.Calculus.solveODE(cfg);
          renderDirectResult({ title: '常微分方程 ODE 求解', badge: 'ODE 通解' }, res);
          return;
        }
        if (tool === 'vecfield') {
          advState.sub = 'vecfield';
          if (cfg.P !== undefined) advState.vecP = String(cfg.P);
          if (cfg.Q !== undefined) advState.vecQ = String(cfg.Q);
          if (cfg.R !== undefined) advState.vecR = String(cfg.R);
          helperOpen = true;
          helperTab = 'adv';
          renderHelperDrawer();
          const res = MF.Calculus.computePartialAndVector('vecfield', cfg);
          renderDirectResult({ title: '三维向量场散度/旋度', badge: '场论分析' }, res);
          return;
        }
        if (tool === 'linalg') {
          if (cfg.A) {
            matState.rows = cfg.A.length;
            matState.cols = cfg.A[0].length;
            matState.A = cfg.A.map(r => r.map(String));
            if (cfg.b) matState.b = cfg.b.map(String);
            if (cfg.B) {
              matState.bRows = cfg.B.length;
              matState.bCols = cfg.B[0].length;
              matState.B = cfg.B.map(r => r.map(String));
              resizeMatrixData(matState.rows, matState.cols, matState.bRows, matState.bCols);
            } else {
              resizeMatrixA(matState.rows, matState.cols);
            }
          }
          helperOpen = true;
          helperTab = 'matrix';
          renderHelperDrawer();
          if (cfg.op) runMatrixOp(cfg.op);
          return;
        }
      } catch (err) {
        renderErrorCard('求解提示', err.message);
      }
    }

    // Clean blank startup (NO heavy initial computation!)
    updateLivePreview();
    renderWelcome();

    return {
      setCode(code, autoRun) {
        closeMobileResult();
        editor.setCode(code || '');
        if (autoRun !== false && String(code || '').trim()) runNow();
        else updateLivePreview();
      },
      run: runNow,
      runToolAction,
      openHelper(tab) {
        closeMobileResult();
        helperOpen = true;
        if (tab) helperTab = tab;
        renderHelperDrawer();
      },
      handleBack() {
        if (editor.closeSourceSheet && editor.closeSourceSheet()) return true;
        if (closeModal()) return true;
        if (helperOpen) { helperOpen = false; renderHelperDrawer(); return true; }
        if (showHistory) { showHistory = false; renderHistoryPanel(); return true; }
        if (mobileResultOpen) { closeMobileResult(); return true; }
        return false;
      },
      getCode: () => editor.getCode(),
      getContextSummary() {
        const code = editor.getCode().trim();
        let plainResult = '';
        if (lastRunResult && lastRunResult.results && lastRunResult.results.length) {
          const last = lastRunResult.results[lastRunResult.results.length - 1];
          plainResult = last.plainResult || '';
        } else if (lastDirectResult && lastDirectResult.meta) {
          plainResult = lastDirectResult.meta.title || '';
        }
        return { code, plainResult };
      },
      sendToGraph: sendCurrentToGraph,
      getEditor: () => editor,
      getLastResult: () => lastRunResult,
      formatThousandsLatex,
      formatThousandsPlain,
      focus: () => editor.focus()
    };
  }

  MF.FreeStudio = { mount, EXAMPLES, API_PRESETS };
  MF.CalcWorkbench = MF.FreeStudio;
})(typeof window !== 'undefined' ? window : globalThis);
