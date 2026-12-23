/**
 * MathForge Studio Mobile — Clean 3-Tab Lazy-Loaded Controller (100% Desktop Parity)
 * Preserves Android MainActivity.kt native back-button & AndroidBridge contracts.
 */
(function () {
  'use strict';

  const MF = window.MathForge;
  let currentPage = 'calc';
  let theme = 'dark';
  let pageHistory = [];
  let calcCtrl = null;
  let graphCtrl = null;
  let studyCtrl = null;
  let aiCtrl = null;
  let toastTimer = null;

  function showToast(msg) {
    // Prefer instant Web overlay #mToast (0ms overwrite, 1.2s auto-fade, NEVER queues Android Toasts!)
    const el = document.getElementById('mToast');
    if (el) {
      el.textContent = String(msg == null ? '' : msg);
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 1200);
      return;
    }
    if (window.AndroidBridge && typeof window.AndroidBridge.showToast === 'function') {
      try { window.AndroidBridge.showToast(String(msg)); } catch (_) {}
    }
  }

  function updateBackBtn() {
    const btn = document.getElementById('mBackBtn');
    if (btn) btn.style.display = pageHistory.length > 0 ? 'inline-flex' : 'none';
  }

  function ensureCalc() {
    if (!calcCtrl && MF.FreeStudio) {
      calcCtrl = MF.FreeStudio.mount(document.getElementById('mCalcMount'), {
        mobile: true,
        onAction: dispatchAction,
        onToast: showToast
      });
    }
    return calcCtrl;
  }

  function ensureGraph() {
    if (!graphCtrl && MF.GraphWorkbench) {
      graphCtrl = MF.GraphWorkbench.mount(document.getElementById('mGraphMount'), {
        mobile: true,
        getTheme: () => theme,
        onToast: showToast,
        onImportFromCalc: mode => {
          const c = ensureCalc();
          if (!c || !c.sendToGraph || !c.sendToGraph(mode || 'replace')) {
            showToast('计算器当前为空，请先输入公式后再导入');
          }
        }
      });
    }
    return graphCtrl;
  }

  function ensureStudy() {
    if (!studyCtrl && MF.StudyHub) {
      studyCtrl = MF.StudyHub.mount(document.getElementById('mStudyMount'), {
        mobile: true,
        initialStage: 'high',
        onAction: dispatchAction
      });
    }
    return studyCtrl;
  }

  function ensureAI() {
    if (!aiCtrl && MF.AIAssistant) {
      const aiBtn = document.getElementById('mBtnAi');
      aiCtrl = MF.AIAssistant.init({
        mobile: true,
        onAction: dispatchAction,
        getCalcContext: () => (calcCtrl && calcCtrl.getContextSummary ? calcCtrl.getContextSummary() : { code: '', plainResult: '' }),
        onOpenChange: open => { if (aiBtn) aiBtn.classList.toggle('active', open); }
      });
    }
    return aiCtrl;
  }

  function switchPage(pageName, subOpt, skipHistory) {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      try { document.activeElement.blur(); } catch (_) {}
    }
    const target = ['calc', 'graph', 'study'].includes(pageName) ? pageName : 'calc';
    if (!skipHistory && target !== currentPage) {
      pageHistory.push(currentPage);
      if (pageHistory.length > 15) pageHistory.shift();
    }
    currentPage = target;
    updateBackBtn();

    document.querySelectorAll('#mTabbar .m-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.page === currentPage);
    });
    document.querySelectorAll('.m-main .m-page').forEach(sec => {
      sec.classList.toggle('active', sec.id === 'mpage-' + currentPage);
    });

    if (currentPage === 'calc') {
      ensureCalc();
    } else if (currentPage === 'graph') {
      const g = ensureGraph();
      if (g) g.onActivate(subOpt);
    } else if (currentPage === 'study') {
      ensureStudy();
    }
  }

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('theme-light', theme === 'light');
    document.body.classList.toggle('theme-dark', theme === 'dark');
    try { localStorage.setItem('mf_theme', theme); } catch (_) {}
    if (graphCtrl) graphCtrl.setTheme(theme);
    showToast(theme === 'light' ? '已切换学术白纸主题' : '已切换深邃墨蓝主题');
  }

  function dispatchAction(cmd) {
    if (!cmd || !cmd.type) return;
    switch (cmd.type) {
      case 'switch-view': {
        if (cmd.view === '2d') switchPage('graph', '2d');
        else if (cmd.view === '3d') switchPage('graph', '3d');
        else if (cmd.view === 'graph') switchPage('graph', cmd.sub || '2d');
        else if (cmd.view === 'study') switchPage('study');
        else if (cmd.view === 'linalg') {
          switchPage('calc');
          const c = ensureCalc();
          if (c) c.openHelper('matrix');
        } else switchPage('calc');
        break;
      }
      case 'toggle-theme':
        toggleTheme();
        break;
      case 'open-free': {
        switchPage('calc');
        const c = ensureCalc();
        if (c && cmd.code) c.setCode(cmd.code, true);
        break;
      }
      case 'open-helper': {
        switchPage('calc');
        const c = ensureCalc();
        if (c) c.openHelper(cmd.tab || 'matrix');
        break;
      }
      case 'run-school':
      case 'open-school':
      case 'run-calc':
      case 'open-calc': {
        switchPage('calc');
        const c = ensureCalc();
        if (!c) break;
        if (cmd.tool === 'double' || cmd.tool === 'triple') {
          if (cmd.cfg) c.runToolAction(cmd.tool, cmd.cfg);
          else c.openHelper('integral');
        } else if (cmd.tool === 'ode' || cmd.tool === 'taylor' || cmd.tool === 'vecfield') {
          if (cmd.cfg) c.runToolAction(cmd.tool, cmd.cfg);
          else c.openHelper('adv');
        } else if (cmd.cfg) {
          c.runToolAction(cmd.tool, cmd.cfg);
        } else {
          const defaults = {
            analyze: { expr: 'x^2 - 4x + 3' },
            deriv: { expr: 'x^2*sin(x)', v: 'x', order: 1 },
            indefinite: { expr: 'x*exp(x)', v: 'x' },
            definite: { expr: 'sin(x)', v: 'x', low: '0', high: 'pi' },
            limit: { expr: '(sin(x)-x)/x^3', v: 'x', target: '0' },
            partial: { expr: 'x^3 - 3*x*y + y^3', variable: 'x' }
          };
          c.runToolAction(cmd.tool || 'eval', defaults[cmd.tool] || { expr: '' });
        }
        break;
      }
      case 'run-linalg': {
        switchPage('calc');
        const c = ensureCalc();
        if (c) c.runToolAction('linalg', { A: cmd.A, b: cmd.b, B: cmd.B, op: cmd.op || 'rref' });
        break;
      }
      case 'open-study': {
        switchPage('study');
        const s = ensureStudy();
        if (s) s.openStage(cmd.stage || 'high', cmd.chapter || null, cmd.subTab || 'formulas');
        break;
      }
      case 'open-2d-preset': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.load2DPreset(cmd.index || 0, !!cmd.ints);
        break;
      }
      case 'open-3d-preset': {
        switchPage('graph', '3d');
        const g = ensureGraph();
        if (g) g.load3DPreset(cmd.index || 0);
        break;
      }
      case 'plot-2d-expr': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DExpressions([cmd.expr]);
        break;
      }
      case 'plot-2d-multi': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DExpressions(cmd.exprs || [], cmd.integralBounds, cmd.varName);
        break;
      }
      case 'plot-2d-polar': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DPolar(cmd.expr);
        break;
      }
      case 'plot-2d-batch': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DBatch(cmd.layers || []);
        break;
      }
      case 'plot-2d-append': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.append2DLayers(cmd.layers || []);
        break;
      }
      case 'plot-2d-implicit': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DImplicit(cmd.exprs || []);
        break;
      }
      case 'plot-2d-free': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DFree(cmd.expr, cmd.varName, cmd.scopeSnap, cmd.label);
        break;
      }
      case 'plot-2d-transform': {
        switchPage('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DTransform(cmd.matrix, cmd.eigenVecs);
        break;
      }
      case 'plot-3d-expr': {
        switchPage('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DExpr(cmd.expr, null);
        break;
      }
      case 'plot-3d-implicit': {
        switchPage('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DImplicit(cmd.expr);
        break;
      }
      case 'plot-3d-free': {
        switchPage('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DExpr(cmd.expr, cmd.scopeSnap);
        break;
      }
      case 'plot-3d-double': {
        switchPage('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DDouble(cmd.cfg || {});
        break;
      }
      case 'plot-3d-triple': {
        switchPage('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DTriple(cmd.cfg || {});
        break;
      }
      case 'plot-3d-transform': {
        switchPage('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DTransform(cmd.matrix);
        break;
      }
    }
  }

  // Android Native Back Button Handler (called by MainActivity.kt)
  function handleBack() {
    if (aiCtrl && aiCtrl.isOpen()) {
      aiCtrl.close();
      const aiBtn = document.getElementById('mBtnAi');
      if (aiBtn) aiBtn.classList.remove('active');
      return true;
    }
    if (calcCtrl && calcCtrl.handleBack()) return true;
    if (pageHistory.length > 0) {
      const prev = pageHistory.pop();
      switchPage(prev, null, true);
      return true;
    }
    return false;
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      const savedTheme = localStorage.getItem('mf_theme');
      if (savedTheme === 'light') {
        theme = 'light';
        document.body.classList.add('theme-light');
        document.body.classList.remove('theme-dark');
      }
    } catch (_) {}

    // Optional splash only if explicitly requested (?splash=1 or ?splash=hold) — instant startup otherwise!
    const params = new URLSearchParams(window.location.search);
    const splashMode = params.get('splash');
    const splashEl = document.getElementById('mSplashOverlay');
    let splashTimer = null;
    const hideSplash = () => {
      clearTimeout(splashTimer);
      if (splashEl) splashEl.style.display = 'none';
    };
    const replaySplash = () => {
      if (!splashEl) return;
      clearTimeout(splashTimer);
      splashEl.style.display = 'flex';
      splashTimer = setTimeout(hideSplash, 1200);
    };
    if (splashEl) {
      const skipBtn = document.getElementById('mSplashSkip');
      if (skipBtn) skipBtn.addEventListener('click', hideSplash);
      if (splashMode === '1' || splashMode === 'hold') {
        splashEl.style.display = 'flex';
        if (splashMode === '1') splashTimer = setTimeout(hideSplash, 900);
      }
    }

    document.querySelectorAll('#mTabbar .m-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        // Switching between top-level bottom navigation tabs resets cross-page back stack!
        pageHistory = [];
        switchPage(btn.dataset.page, null, true);
      });
    });

    document.getElementById('mBackBtn').addEventListener('click', handleBack);
    document.getElementById('mBtnTheme').addEventListener('click', toggleTheme);

    const SOUND_ON_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    const SOUND_OFF_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    const hapticBtn = document.getElementById('mBtnHaptic');
    const soundBtn = document.getElementById('mBtnSound');

    function syncFeedbackButtons() {
      if (!MF.Feedback) return;
      const hOn = MF.Feedback.isHapticEnabled();
      const sOn = MF.Feedback.isSoundEnabled();
      if (hapticBtn) {
        hapticBtn.classList.toggle('active', hOn);
        hapticBtn.setAttribute('aria-pressed', hOn ? 'true' : 'false');
        hapticBtn.title = hOn ? '按键震动：开' : '按键震动：关';
      }
      if (soundBtn) {
        soundBtn.classList.toggle('active', sOn);
        soundBtn.setAttribute('aria-pressed', sOn ? 'true' : 'false');
        soundBtn.title = sOn ? '按键音效：开' : '按键音效：关';
        soundBtn.innerHTML = sOn ? SOUND_ON_SVG : SOUND_OFF_SVG;
      }
    }
    syncFeedbackButtons();
    if (hapticBtn && MF.Feedback) {
      hapticBtn.addEventListener('click', () => {
        const on = MF.Feedback.toggleHaptic();
        syncFeedbackButtons();
        showToast(on ? '按键震动已开启' : '按键震动已关闭');
      });
    }
    if (soundBtn && MF.Feedback) {
      soundBtn.addEventListener('click', () => {
        const on = MF.Feedback.toggleSound();
        syncFeedbackButtons();
        showToast(on ? '按键音效已开启' : '按键音效已关闭');
      });
    }

    const aiBtn = document.getElementById('mBtnAi');
    aiBtn.addEventListener('click', () => {
      const ai = ensureAI();
      if (!ai) return;
      ai.toggle();
      aiBtn.classList.toggle('active', ai.isOpen());
    });

    // Register PWA Service Worker when served over http(s)
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Lazy startup: ONLY mount visible target page (supports clean URL params + legacy preview params!)
    const rawPage = params.get('page') || params.get('view') || 'calc';
    const rawSub = params.get('sub') || '';
    if (rawPage === '2d' || rawPage === 'mp-2d') {
      switchPage('graph', '2d', true);
    } else if (rawPage === '3d' || rawPage === 'mp-3d') {
      switchPage('graph', '3d', true);
    } else if (rawPage === 'graph') {
      switchPage('graph', rawSub === '3d' ? '3d' : '2d', true);
    } else if (rawPage === 'study' || rawPage === 'mp-study') {
      switchPage('study', null, true);
    } else {
      switchPage('calc', null, true);
    }

    // Optional deep-link actions from preview shell
    const preset2d = params.get('preset2d');
    if (preset2d !== null && preset2d !== '') {
      const g = ensureGraph();
      if (g) g.load2DPreset(Number(preset2d), params.get('ints') === '1');
    }
    const helperParam = params.get('helper') || (rawPage === 'mp-calc' ? 'integral' : '');
    if (helperParam) {
      const c = ensureCalc();
      if (c) c.openHelper(helperParam);
    }
    const aiQuery = params.get('ai');
    if (aiQuery) {
      const ai = ensureAI();
      if (ai) {
        if (typeof ai.ask === 'function') ai.ask(aiQuery);
        else ai.open();
        aiBtn.classList.add('active');
      }
    }

    window.MathForgeMobile = { handleBack, switchPage, dispatchAction, replaySplash, getCalc: ensureCalc, getGraph: ensureGraph, getStudy: ensureStudy };
  });
})();
