/**
 * MathForge Studio Desktop — Clean 3-Tab Lazy-Loaded Controller
 * Default home: 🧮 计算器 (Unified Scientific Calculator & Smart Solver)
 * Secondary views: 📈 图像 (2D/3D) | 📚 知识与刷题 (初高中/大学) | 🤖 AI 导师 (Top-bar Drawer)
 */
(function () {
  'use strict';

  const MF = window.MathForge;
  let currentView = 'calc';
  let cameFromStudy = false;
  let theme = 'dark';
  let calcCtrl = null;
  let graphCtrl = null;
  let studyCtrl = null;
  let aiCtrl = null;
  let toastTimer = null;

  function updateBackStudyBtn() {
    const btn = document.getElementById('btnBackStudy');
    if (btn) btn.style.display = (cameFromStudy && currentView !== 'study') ? 'inline-flex' : 'none';
  }

  function updateThemeBtnLabel() {
    const lbl = document.querySelector('#btnTheme .theme-lbl');
    if (lbl) lbl.textContent = theme === 'light' ? '深色' : '白纸';
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function ensureCalc() {
    if (!calcCtrl && MF.FreeStudio) {
      calcCtrl = MF.FreeStudio.mount(document.getElementById('calcMount'), {
        mobile: false,
        onAction: dispatchAction,
        onToast: showToast
      });
    }
    return calcCtrl;
  }

  function ensureGraph() {
    if (!graphCtrl && MF.GraphWorkbench) {
      graphCtrl = MF.GraphWorkbench.mount(document.getElementById('graphMount'), {
        mobile: false,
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
      studyCtrl = MF.StudyHub.mount(document.getElementById('studyMount'), {
        mobile: false,
        initialStage: 'high',
        onAction: dispatchAction
      });
    }
    return studyCtrl;
  }

  function ensureAI() {
    if (!aiCtrl && MF.AIAssistant) {
      const aiBtn = document.getElementById('btnAiToggle');
      aiCtrl = MF.AIAssistant.init({
        mobile: false,
        onAction: dispatchAction,
        getCalcContext: () => (calcCtrl && calcCtrl.getContextSummary ? calcCtrl.getContextSummary() : { code: '', plainResult: '' }),
        onOpenChange: open => { if (aiBtn) aiBtn.classList.toggle('active', open); }
      });
    }
    return aiCtrl;
  }

  function switchView(viewName, subOpt) {
    currentView = ['calc', 'graph', 'study'].includes(viewName) ? viewName : 'calc';
    if (currentView === 'study') cameFromStudy = false;
    updateBackStudyBtn();
    document.querySelectorAll('#mainTabs .nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === currentView);
    });
    document.querySelectorAll('.workspace .view').forEach(sec => {
      sec.classList.toggle('active', sec.id === 'view-' + currentView);
    });

    if (currentView === 'calc') {
      const c = ensureCalc();
      if (c && c.focus) setTimeout(() => c.focus(), 0);
    } else if (currentView === 'graph') {
      const g = ensureGraph();
      if (g) g.onActivate(subOpt);
    } else if (currentView === 'study') {
      ensureStudy();
    }
  }

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('theme-light', theme === 'light');
    document.body.classList.toggle('theme-dark', theme === 'dark');
    try { localStorage.setItem('mf_theme', theme); } catch (_) {}
    updateThemeBtnLabel();
    if (graphCtrl) graphCtrl.setTheme(theme);
    showToast(theme === 'light' ? '已切换为学术白纸主题' : '已切换为深邃墨蓝主题');
  }

  function dispatchAction(cmd) {
    if (!cmd || !cmd.type) return;
    const prevWasStudy = currentView === 'study';
    switch (cmd.type) {
      case 'switch-view': {
        if (cmd.view === '2d') switchView('graph', '2d');
        else if (cmd.view === '3d') switchView('graph', '3d');
        else if (cmd.view === 'graph') switchView('graph', cmd.sub || '2d');
        else if (cmd.view === 'study') switchView('study');
        else if (cmd.view === 'linalg') {
          switchView('calc');
          const c = ensureCalc();
          if (c) c.openHelper('matrix');
        } else switchView('calc');
        break;
      }
      case 'toggle-theme':
        toggleTheme();
        break;
      case 'open-free': {
        switchView('calc');
        const c = ensureCalc();
        if (c && cmd.code) c.setCode(cmd.code, true);
        break;
      }
      case 'open-helper': {
        switchView('calc');
        const c = ensureCalc();
        if (c) c.openHelper(cmd.tab || 'matrix');
        break;
      }
      case 'run-school':
      case 'open-school':
      case 'run-calc':
      case 'open-calc': {
        switchView('calc');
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
        switchView('calc');
        const c = ensureCalc();
        if (c) c.runToolAction('linalg', { A: cmd.A, b: cmd.b, B: cmd.B, op: cmd.op || 'rref' });
        break;
      }
      case 'open-study': {
        switchView('study');
        const s = ensureStudy();
        if (s) s.openStage(cmd.stage || 'high', cmd.chapter || null, cmd.subTab || 'formulas');
        break;
      }
      case 'open-2d-preset': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.load2DPreset(cmd.index || 0, !!cmd.ints);
        break;
      }
      case 'open-3d-preset': {
        switchView('graph', '3d');
        const g = ensureGraph();
        if (g) g.load3DPreset(cmd.index || 0);
        break;
      }
      case 'plot-2d-expr': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DExpressions([cmd.expr]);
        break;
      }
      case 'plot-2d-multi': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DExpressions(cmd.exprs || [], cmd.integralBounds, cmd.varName);
        break;
      }
      case 'plot-2d-polar': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DPolar(cmd.expr);
        break;
      }
      case 'plot-2d-batch': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DBatch(cmd.layers || []);
        break;
      }
      case 'plot-2d-append': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.append2DLayers(cmd.layers || []);
        break;
      }
      case 'plot-2d-implicit': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DImplicit(cmd.exprs || []);
        break;
      }
      case 'plot-2d-free': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DFree(cmd.expr, cmd.varName, cmd.scopeSnap, cmd.label);
        break;
      }
      case 'plot-2d-transform': {
        switchView('graph', '2d');
        const g = ensureGraph();
        if (g) g.plot2DTransform(cmd.matrix, cmd.eigenVecs);
        break;
      }
      case 'plot-3d-expr': {
        switchView('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DExpr(cmd.expr, null);
        break;
      }
      case 'plot-3d-implicit': {
        switchView('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DImplicit(cmd.expr);
        break;
      }
      case 'plot-3d-free': {
        switchView('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DExpr(cmd.expr, cmd.scopeSnap);
        break;
      }
      case 'plot-3d-double': {
        switchView('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DDouble(cmd.cfg || {});
        break;
      }
      case 'plot-3d-triple': {
        switchView('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DTriple(cmd.cfg || {});
        break;
      }
      case 'plot-3d-transform': {
        switchView('graph', '3d');
        const g = ensureGraph();
        if (g) g.plot3DTransform(cmd.matrix);
        break;
      }
    }
    if (prevWasStudy && currentView !== 'study') {
      cameFromStudy = true;
      updateBackStudyBtn();
    }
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
    updateThemeBtnLabel();

    document.querySelectorAll('#mainTabs .nav-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        cameFromStudy = false;
        switchView(btn.dataset.view);
      });
    });

    const backStudyBtn = document.getElementById('btnBackStudy');
    if (backStudyBtn) {
      backStudyBtn.addEventListener('click', () => {
        cameFromStudy = false;
        switchView('study');
      });
    }

    document.getElementById('btnTheme').addEventListener('click', toggleTheme);

    const SOUND_ON_SVG = '<svg class="mf-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
    const SOUND_OFF_SVG = '<svg class="mf-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
    const hapticBtn = document.getElementById('btnHaptic');
    const soundBtn = document.getElementById('btnSound');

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

    const aiBtn = document.getElementById('btnAiToggle');
    aiBtn.addEventListener('click', () => {
      const ai = ensureAI();
      if (!ai) return;
      ai.toggle();
    });

    // Lazy startup: ONLY mount the visible default home view (🧮 计算器)!
    const params = new URLSearchParams(window.location.search);
    const initView = params.get('view') || 'calc';
    switchView(initView === '2d' || initView === '3d' ? 'graph' : initView, initView === '3d' ? '3d' : '2d');

    window.MathForgeDesktop = { switchView, dispatchAction, getCalc: ensureCalc, getGraph: ensureGraph, getStudy: ensureStudy, getAI: ensureAI };
  });
})();
