/**
 * MathForge Core — High-DPI Interactive 2D Mathematical Modeling Engine
 * Supports: Explicit y=f(x), Parametric (x(t),y(t)), Polar r=r(theta),
 * Implicit F(x,y)=0 (Marching Squares), 2D Vector Fields, Definite Integral Area,
 * Tangent/Normal Explorer, Critical Points, and 2D Linear Transformation Animation.
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});
  const P = MF.Parser;

  const CURVE_PALETTE = [
    '#38bdf8', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#22d3ee'
  ];

  class Plot2DEngine {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = Object.assign({ theme: 'dark', onHover: null, onStats: null, onViewChange: null }, options);
      this._lastViewSig = '';

      // View window in math coordinates (supports independent X/Y scaling & massive zoom range!)
      this.centerX = 0;
      this.centerY = 0;
      this.scaleX = 56; // pixels per math unit (1e-6 .. 1e6)
      this.scaleY = 56;
      this.scale = 56;
      this.hasSizedVisible = false;

      // Layers & overlays
      this.layers = []; // { id, type, expr, expr2, tMin, tMax, color, visible, compiled... }
      this.params = { a: 1, b: 1, k: 1 };
      this.integralOverlay = null; // { layerIdx, a, b, showRiemann, nRects }
      this.tangentOverlay = null;  // { layerIdx, x0, showNormal }
      this.transformOverlay = null; // { matrix: [[a,b],[c,d]], t: 1, eigenVecs: [] }
      this.showPolarGrid = false;
      this.showCriticalPoints = false;
      this.showIntersections = false; // Default OFF per user request: toggleable on demand!
      this.showCurveIntersections = true;
      this.showAxisIntercepts = true;
      this.lastIntersections = [];
      this.lastAxisIntercepts = [];
      this.lastSnapPoints = [];

      // Interaction state
      this.mouse = null; // { px, py, mx, my }
      this.dragging = false;
      this.lastPtr = null;
      this.pinchDist = null;

      this._bindEvents();
      this.resize();
    }

    setTheme(theme) {
      this.opts.theme = theme;
      this.render();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const isVisible = rect.width > 40 && rect.height > 40;
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(160, Math.floor(rect.height));
      if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
      }
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      if (isVisible && !this.hasSizedVisible) {
        this.hasSizedVisible = true;
        const s = Math.min(w, h) / 11;
        this.scale = s; this.scaleX = s; this.scaleY = s;
      }
      this.render();
    }

    setShowIntersections(flag) {
      this.showIntersections = !!flag;
      this.render();
    }

    setIntersectionOptions(cfg) {
      if (cfg && cfg.showCurve !== undefined) this.showCurveIntersections = !!cfg.showCurve;
      if (cfg && cfg.showAxis !== undefined) this.showAxisIntercepts = !!cfg.showAxis;
      this.render();
    }

    centerOn(x, y, zoomIfFar) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      this.centerX = x;
      this.centerY = y;
      if (zoomIfFar && (this.scaleX < 28 || this.scaleX > 400)) {
        const s = Math.min(this.width, this.height) / 11;
        this.scaleX = s; this.scaleY = s; this.scale = s;
      }
      this.render();
    }

    focusIntersections() {
      this.showIntersections = true;
      let hits = this.findIntersectionsGlobal();
      if (!hits.length) {
        // Fallback: if single curve or no curve-curve hits, search global x/y axis intercepts!
        const ax = this._findAxisInterceptsInBounds(-30, 30, -30, 30, { steps1D: 400 });
        hits = ax;
      }
      if (!hits.length) { this.render(); return hits; }
      if (hits.length === 1) {
        this.centerOn(hits[0].x, hits[0].y, true);
        return hits;
      }
      let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
      for (const h of hits) {
        if (h.x < xMin) xMin = h.x;
        if (h.x > xMax) xMax = h.x;
        if (h.y < yMin) yMin = h.y;
        if (h.y > yMax) yMax = h.y;
      }
      const dx = Math.max(2, xMax - xMin);
      const dy = Math.max(2, yMax - yMin);
      const padX = dx * 0.38, padY = dy * 0.38;
      // Preserve 1:1 aspect ratio unless extremely skewed
      const rawSX = this.width / (dx + 2 * padX);
      const rawSY = this.height / (dy + 2 * padY);
      const ratio = Math.max(rawSX / rawSY, rawSY / rawSX);
      if (ratio < 3.5) {
        const s = Math.max(1e-6, Math.min(1e6, Math.min(rawSX, rawSY)));
        this.centerX = 0.5 * (xMin + xMax);
        this.centerY = 0.5 * (yMin + yMax);
        this.scaleX = s; this.scaleY = s; this.scale = s;
        this.render();
      } else {
        this.setViewport(xMin - padX, xMax + padX, yMin - padY, yMax + padY);
      }
      return hits;
    }

    resetView() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (rect.width > 40 && rect.height > 40) {
        this.width = Math.floor(rect.width);
        this.height = Math.floor(rect.height);
        this.dpr = dpr;
        if (this.canvas.width !== Math.floor(this.width * dpr) || this.canvas.height !== Math.floor(this.height * dpr)) {
          this.canvas.width = Math.floor(this.width * dpr);
          this.canvas.height = Math.floor(this.height * dpr);
        }
        this.hasSizedVisible = true;
      } else {
        this.hasSizedVisible = false;
      }
      this.centerX = 0;
      this.centerY = 0;
      const s = Math.min(this.width, this.height) / 11;
      this.scale = s;
      this.scaleX = s;
      this.scaleY = s;
      this.render();
    }

    setViewport(xMin, xMax, yMin, yMax) {
      if (![xMin, xMax, yMin, yMax].every(Number.isFinite) || xMax <= xMin || yMax <= yMin) return;
      this.centerX = 0.5 * (xMin + xMax);
      this.centerY = 0.5 * (yMin + yMax);
      this.scaleX = Math.max(1e-6, Math.min(1e6, this.width / (xMax - xMin)));
      this.scaleY = Math.max(1e-6, Math.min(1e6, this.height / (yMax - yMin)));
      this.scale = 0.5 * (this.scaleX + this.scaleY);
      this.render();
    }

    fitToCurves() {
      const exp = this.layers.find(l => l.visible && l.type === 'explicit' && l.fn);
      if (!exp) { this.resetView(); return; }
      const minX = this.screenToMath(0, 0).x;
      const maxX = this.screenToMath(this.width, 0).x;
      let yMin = Infinity, yMax = -Infinity;
      for (let i = 0; i <= 200; i++) {
        const x = minX + (maxX - minX) * (i / 200);
        const y = exp.fn(Object.assign({}, this.params, { x }));
        if (Number.isFinite(y) && Math.abs(y) < 1e9) {
          if (y < yMin) yMin = y;
          if (y > yMax) yMax = y;
        }
      }
      if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) return;
      const pad = Math.max(1e-3, (yMax - yMin) * 0.16);
      this.centerY = 0.5 * (yMin + yMax);
      this.scaleY = Math.max(1e-6, Math.min(1e6, this.height / (yMax - yMin + 2 * pad)));
      this.scale = this.scaleX;
      this.render();
    }

    zoomBy(factor, pivotPx, pivotPy, axis) {
      const px = pivotPx !== undefined ? pivotPx : this.width / 2;
      const py = pivotPy !== undefined ? pivotPy : this.height / 2;
      const before = this.screenToMath(px, py);
      if (!axis || axis === 'both' || axis === 'x') {
        this.scaleX = Math.max(1e-6, Math.min(1e6, this.scaleX * factor));
      }
      if (!axis || axis === 'both' || axis === 'y') {
        this.scaleY = Math.max(1e-6, Math.min(1e6, this.scaleY * factor));
      }
      this.scale = this.scaleX;
      const after = this.screenToMath(px, py);
      this.centerX += before.x - after.x;
      this.centerY += before.y - after.y;
      this.render();
    }

    mathToScreen(x, y) {
      return {
        x: this.width / 2 + (x - this.centerX) * this.scaleX,
        y: this.height / 2 - (y - this.centerY) * this.scaleY
      };
    }

    screenToMath(px, py) {
      return {
        x: this.centerX + (px - this.width / 2) / this.scaleX,
        y: this.centerY - (py - this.height / 2) / this.scaleY
      };
    }

    getVisibleBounds() {
      const minM = this.screenToMath(0, this.height);
      const maxM = this.screenToMath(this.width, 0);
      return { minX: minM.x, maxX: maxM.x, minY: minM.y, maxY: maxM.y };
    }

    findPairIntersections(idx1, idx2) {
      const A = this.layers[idx1];
      const B = this.layers[idx2];
      if (!A || !B || !A.visible || !B.visible || A.error || B.error || !A.fn || !B.fn) return [];
      if (A.type !== 'explicit' || B.type !== 'explicit') return [];
      const fA = x => A.fn(Object.assign({}, this.params, { x }));
      const fB = x => B.fn(Object.assign({}, this.params, { x }));
      const g = x => fA(x) - fB(x);
      const hits = [];
      const add = x => {
        const y = fA(x);
        if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(y) > 1e9) return;
        const cx = Math.abs(x) < 1e-7 ? 0 : x;
        const cy = Math.abs(y) < 1e-7 ? 0 : y;
        if (hits.some(h => Math.abs(h.x - cx) < 1e-3)) return;
        hits.push({ x: cx, y: cy });
      };
      const bisect = (lo, hi, vlo) => {
        let a = lo, b = hi, va = vlo;
        for (let it = 0; it < 42; it++) {
          const m = 0.5 * (a + b), vm = g(m);
          if (!Number.isFinite(vm)) return NaN;
          if (Math.abs(vm) < 1e-11) return m;
          if (va * vm <= 0) b = m; else { a = m; va = vm; }
        }
        return 0.5 * (a + b);
      };
      const scanRange = (minX, maxX, steps) => {
        const dx = (maxX - minX) / steps;
        let px = minX, pv = g(minX), ppv = NaN;
        for (let i = 1; i <= steps; i++) {
          const x = minX + i * dx, v = g(x);
          if (Number.isFinite(pv) && Number.isFinite(v)) {
            if (Math.abs(v) < 1e-8) {
              add(x);
            } else if (pv * v < 0) {
              const rx = bisect(px, x, pv);
              if (Number.isFinite(rx) && Math.abs(g(rx)) < Math.max(1e-3, Math.min(Math.abs(pv), Math.abs(v)) * 0.05)) add(rx);
            } else if (Number.isFinite(ppv) && Math.abs(pv) < Math.abs(ppv) && Math.abs(pv) < Math.abs(v) && Math.abs(pv) < 0.25) {
              let a = px - dx, b = x;
              for (let k = 0; k < 28; k++) {
                const m1 = a + (b - a) * 0.382, m2 = a + (b - a) * 0.618;
                if (Math.abs(g(m1)) < Math.abs(g(m2))) b = m2; else a = m1;
              }
              const tx = 0.5 * (a + b);
              if (Math.abs(g(tx)) < 1e-3) add(tx);
            }
          }
          ppv = pv; px = x; pv = v;
        }
      };
      const vb = this.getVisibleBounds();
      scanRange(vb.minX, vb.maxX, 420);
      if (hits.length < 4) scanRange(-30, 30, 600);
      if (hits.length < 2) scanRange(-200, 200, 800);
      hits.sort((a, b) => a.x - b.x);
      return hits;
    }

    setLayers(layerDefs) {
      this.layers = layerDefs.map((def, idx) => {
        const item = Object.assign({
          id: def.id || ('L' + idx),
          type: 'explicit',
          color: CURVE_PALETTE[idx % CURVE_PALETTE.length],
          visible: true,
          tMin: def.type === 'polar' ? 0 : -6.2832,
          tMax: def.type === 'polar' ? 6.2832 : 6.2832,
          error: null
        }, def);
        try {
          const compileAny = (exprStr, varAlias, autoAlias1D) => {
            if (item.customFn && !varAlias) return { ast: null, fn: item.customFn };
            const effAlias = varAlias || item.varAlias;
            if (MF.FreeExpr && (item.scopeSnap || MF.FreeExpr.isCompoundExprText(exprStr))) {
              return { ast: null, fn: MF.FreeExpr.compileRealFn(exprStr, item.scopeSnap, effAlias) };
            }
            try {
              const ast = P.parseExpr(exprStr);
              const rawFn = P.compileAST(ast);
              let alias = effAlias;
              if (!alias && autoAlias1D) {
                const freeV = Array.from(P.collectVars(ast)).filter(v => !['a', 'b', 'k'].includes(v));
                if (freeV.length === 1 && freeV[0] !== 'x') alias = freeV[0];
              }
              if (alias && alias !== 'x') {
                return {
                  ast,
                  fn: sc => rawFn(Object.assign({}, sc, { [alias]: sc && sc.x !== undefined ? sc.x : sc[alias] }))
                };
              }
              return { ast, fn: rawFn };
            } catch (e1) {
              if (MF.FreeExpr) {
                return { ast: null, fn: MF.FreeExpr.compileRealFn(exprStr, item.scopeSnap, effAlias) };
              }
              throw e1;
            }
          };
          if (item.type === 'explicit') {
            const cleanExp = String(item.expr || '').replace(/^\s*(?:y|[a-zA-Z]\s*\(\s*[a-zA-Z]\s*\))\s*[=＝]\s*/i, '');
            const c = compileAny(cleanExp, null, true);
            item.ast = c.ast;
            item.fn = c.fn;
          } else if (item.type === 'polar') {
            const cleanPol = String(item.expr || '').replace(/^\s*r(?:\s*\([^)]*\))?\s*[=＝]\s*/i, '');
            const c = compileAny(cleanPol);
            item.ast = c.ast;
            item.fn = c.fn;
          } else if (item.type === 'implicit') {
            let cleanImp = String(item.expr || '').replace(/＝/g, '=');
            if (cleanImp.includes('=')) {
              const parts = cleanImp.split('=');
              if (parts.length === 2 && parts[0].trim() && parts[1].trim()) {
                cleanImp = `(${parts[0].trim()}) - (${parts[1].trim()})`;
              }
            }
            const c = compileAny(cleanImp);
            item.ast = c.ast;
            item.fn = c.fn;
          } else if (item.type === 'parametric' || item.type === 'vectorfield') {
            const c1 = compileAny(item.expr);
            const c2 = compileAny(item.expr2 || '0');
            item.ast = c1.ast; item.fn = c1.fn;
            item.ast2 = c2.ast; item.fn2 = c2.fn;
          }
        } catch (e) {
          item.error = e.message;
        }
        return item;
      });
      this.showPolarGrid = this.layers.some(l => l.visible && l.type === 'polar');
      this.render();
      return this.layers;
    }

    setParams(p) {
      Object.assign(this.params, p);
      this.render();
    }

    setIntegralOverlay(cfg) {
      this.integralOverlay = cfg;
      this.render();
    }

    setTangentOverlay(cfg) {
      this.tangentOverlay = cfg;
      this.render();
    }

    setTransformOverlay(cfg) {
      this.transformOverlay = cfg;
      this.render();
    }

    _niceStep(rawStep) {
      const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
      const norm = rawStep / pow10;
      if (norm <= 1.5) return pow10;
      if (norm <= 3.5) return 2 * pow10;
      if (norm <= 7.5) return 5 * pow10;
      return 10 * pow10;
    }

    _fmtTick(v) {
      if (Math.abs(v) < 1e-12) return '0';
      const av = Math.abs(v);
      if (av >= 1e5 || av < 1e-3) return v.toExponential(1).replace(/\.0e/, 'e');
      if (av >= 1000 && Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
      return String(Number(v.toPrecision(4)));
    }

    render() {
      const ctx = this.ctx;
      if (!ctx) return;
      const isDark = this.opts.theme === 'dark';

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Background
      ctx.fillStyle = isDark ? '#090e19' : '#f8fafc';
      ctx.fillRect(0, 0, this.width, this.height);

      // Grid & Axes
      this._drawGrid(ctx, isDark);

      // 2D Linear Transform mode if active
      if (this.transformOverlay) {
        this._drawLinearTransform(ctx, isDark);
      }

      // Integral shading behind curves
      if (this.integralOverlay) {
        this._drawIntegralArea(ctx, isDark);
      }

      // Render math layers
      const stats = [];
      for (let i = 0; i < this.layers.length; i++) {
        const layer = this.layers[i];
        if (!layer.visible || layer.error || !layer.fn) continue;
        if (layer.type === 'explicit') this._drawExplicit(ctx, layer, isDark, stats);
        else if (layer.type === 'parametric') this._drawParametric(ctx, layer);
        else if (layer.type === 'polar') this._drawPolar(ctx, layer);
        else if (layer.type === 'implicit') this._drawImplicit(ctx, layer);
        else if (layer.type === 'vectorfield') this._drawVectorField(ctx, layer, isDark);
      }

      // Compute & draw intersections + x/y axis intercepts ONLY when toggle switch is ON
      this.lastIntersections = [];
      this.lastAxisIntercepts = [];
      this.lastSnapPoints = [];
      if (this.showIntersections) {
        const drawn = this._computeAndDrawAllPoints(ctx, isDark);
        this.lastIntersections = drawn.curveHits;
        this.lastAxisIntercepts = drawn.axisHits;
        this.lastSnapPoints = drawn.curveHits.concat(drawn.axisHits);
        for (const pt of drawn.curveHits) stats.push(pt);
        for (const pt of drawn.axisHits) stats.push(pt);
      }

      // Tangent & Normal overlay
      if (this.tangentOverlay) {
        this._drawTangent(ctx, isDark);
      }

      // Hover crosshair & live coordinates
      if (this.mouse) {
        this._drawCrosshair(ctx, isDark);
      }

      ctx.restore();
      if (this.opts.onStats) this.opts.onStats(stats);
      if (this.opts.onViewChange) {
        const vb = this.getVisibleBounds();
        const sig = `${vb.minX.toFixed(3)},${vb.maxX.toFixed(3)}`;
        if (sig !== this._lastViewSig) {
          this._lastViewSig = sig;
          this.opts.onViewChange(vb);
        }
      }
    }

    _drawGrid(ctx, isDark) {
      const stepX = this._niceStep(84 / this.scaleX);
      const stepY = this._niceStep(72 / this.scaleY);
      const subX = stepX / 4, subY = stepY / 4;
      const minM = this.screenToMath(0, this.height);
      const maxM = this.screenToMath(this.width, 0);

      // Minor grid (bounded loop guard for extreme zoom)
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.055)' : 'rgba(15, 23, 42, 0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const startSubX = Math.floor(minM.x / subX) * subX;
      for (let k = 0; k < 160; k++) {
        const x = startSubX + k * subX;
        if (x > maxM.x) break;
        const px = this.mathToScreen(x, 0).x;
        ctx.moveTo(px, 0); ctx.lineTo(px, this.height);
      }
      const startSubY = Math.floor(minM.y / subY) * subY;
      for (let k = 0; k < 160; k++) {
        const y = startSubY + k * subY;
        if (y > maxM.y) break;
        const py = this.mathToScreen(0, y).y;
        ctx.moveTo(0, py); ctx.lineTo(this.width, py);
      }
      ctx.stroke();

      // Major grid
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.11)';
      ctx.beginPath();
      const startX = Math.floor(minM.x / stepX) * stepX;
      for (let k = 0; k < 60; k++) {
        const x = startX + k * stepX;
        if (x > maxM.x) break;
        const px = this.mathToScreen(x, 0).x;
        ctx.moveTo(px, 0); ctx.lineTo(px, this.height);
      }
      const startY = Math.floor(minM.y / stepY) * stepY;
      for (let k = 0; k < 60; k++) {
        const y = startY + k * stepY;
        if (y > maxM.y) break;
        const py = this.mathToScreen(0, y).y;
        ctx.moveTo(0, py); ctx.lineTo(this.width, py);
      }
      ctx.stroke();

      // Optional Polar rings
      if (this.showPolarGrid) {
        const o = this.mathToScreen(0, 0);
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(37, 99, 235, 0.14)';
        const maxR = Math.hypot(this.width / this.scaleX, this.height / this.scaleY);
        for (let k = 1; k <= 25; k++) {
          const r = k * stepX;
          if (r > maxR) break;
          ctx.beginPath();
          ctx.ellipse(o.x, o.y, r * this.scaleX, r * this.scaleY, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let a = 0; a < 12; a++) {
          const ang = (a * Math.PI) / 6;
          ctx.beginPath();
          ctx.moveTo(o.x, o.y);
          ctx.lineTo(o.x + Math.cos(ang) * maxR * this.scaleX, o.y - Math.sin(ang) * maxR * this.scaleY);
          ctx.stroke();
        }
      }

      // Main X and Y axes
      const origin = this.mathToScreen(0, 0);
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.55)' : 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (origin.y >= 0 && origin.y <= this.height) {
        ctx.moveTo(0, origin.y); ctx.lineTo(this.width, origin.y);
      }
      if (origin.x >= 0 && origin.x <= this.width) {
        ctx.moveTo(origin.x, 0); ctx.lineTo(origin.x, this.height);
      }
      ctx.stroke();

      // Tick labels
      ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.9)' : 'rgba(51, 65, 85, 0.9)';
      ctx.font = '11px "Segoe UI", system-ui, sans-serif';
      const labelY = Math.max(14, Math.min(this.height - 6, origin.y + 14));
      const labelX = Math.max(6, Math.min(this.width - 42, origin.x + 6));

      ctx.textAlign = 'center';
      for (let k = 0; k < 60; k++) {
        const x = startX + k * stepX;
        if (x > maxM.x) break;
        if (Math.abs(x) < stepX * 0.01) continue;
        const px = this.mathToScreen(x, 0).x;
        if (px > 22 && px < this.width - 22) ctx.fillText(this._fmtTick(x), px, labelY);
      }
      ctx.textAlign = 'left';
      for (let k = 0; k < 60; k++) {
        const y = startY + k * stepY;
        if (y > maxM.y) break;
        if (Math.abs(y) < stepY * 0.01) continue;
        const py = this.mathToScreen(0, y).y;
        if (py > 14 && py < this.height - 14) ctx.fillText(this._fmtTick(y), labelX, py + 4);
      }
      // Axis names & viewport span indicator
      ctx.font = 'italic 600 13px Cambria, Georgia, serif';
      ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
      ctx.fillText('x', this.width - 14, Math.max(16, Math.min(this.height - 10, origin.y - 6)));
      ctx.fillText('y', Math.max(10, Math.min(this.width - 16, origin.x + 8)), 16);
    }

    _drawExplicit(ctx, layer, isDark, stats) {
      const samples = Math.min(1200, Math.max(480, Math.floor(this.width * 1.3)));
      const minX = this.screenToMath(0, 0).x;
      const maxX = this.screenToMath(this.width, 0).x;
      const dx = (maxX - minX) / samples;
      const pts = [];

      ctx.save();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (isDark) {
        ctx.shadowColor = layer.color;
        ctx.shadowBlur = 6;
      }

      ctx.beginPath();
      let drawing = false;
      let prevPy = null;
      let prevX = null;
      let prevY = null;
      for (let i = 0; i <= samples; i++) {
        const x = minX + i * dx;
        const y = layer.fn(Object.assign({}, this.params, { x }));
        pts.push({ x, y });
        if (!Number.isFinite(y)) {
          drawing = false; prevPy = null; prevX = null; prevY = null; continue;
        }
        const p = this.mathToScreen(x, y);
        if (Math.abs(p.y) > this.height * 40) {
          drawing = false; prevPy = null; prevX = null; prevY = null; continue;
        }
        if (prevPy !== null) {
          const jumpPx = Math.abs(p.y - prevPy);
          if (jumpPx > this.height * 0.65) {
            drawing = false;
          } else if (jumpPx > 8 && prevX !== null && prevY !== null) {
            // Midpoint probe to detect jump discontinuities (piecewise steps, floor, sgn) WITHOUT breaking steep continuous curves!
            const dy = Math.abs(y - prevY);
            const xm = 0.5 * (prevX + x);
            const ym = layer.fn(Object.assign({}, this.params, { x: xm }));
            if (!Number.isFinite(ym)) {
              drawing = false;
            } else {
              const distNearest = Math.min(Math.abs(ym - prevY), Math.abs(ym - y));
              if (distNearest < 0.22 * dy) {
                // Confirm with 1/4 & 3/4 probes to avoid false break on sharp smooth kinks
                const yq1 = layer.fn(Object.assign({}, this.params, { x: prevX + 0.25 * dx }));
                const yq3 = layer.fn(Object.assign({}, this.params, { x: prevX + 0.75 * dx }));
                const maxSubJump = Math.max(Math.abs(yq1 - prevY), Math.abs(ym - yq1), Math.abs(yq3 - ym), Math.abs(y - yq3));
                if (!Number.isFinite(yq1) || !Number.isFinite(yq3) || maxSubJump > 0.72 * dy) {
                  drawing = false;
                }
              }
            }
          }
        }
        if (!drawing) {
          ctx.moveTo(p.x, p.y);
          drawing = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
        prevPy = p.y;
        prevX = x;
        prevY = y;
      }
      ctx.stroke();
      ctx.restore();

      // Detect visible roots & local extrema for first explicit layer
      if (this.showCriticalPoints && stats.length < 12) {
        const markers = [];
        for (let i = 2; i < pts.length - 2; i++) {
          const y0 = pts[i - 1].y, y1 = pts[i].y, y2 = pts[i + 1].y;
          if (!Number.isFinite(y0) || !Number.isFinite(y1) || !Number.isFinite(y2)) continue;
          const ySpan = this.height / this.scaleY;
          if (y0 * y1 < 0 && Math.abs(y1 - y0) < ySpan * 0.5) {
            const rx = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * Math.abs(y0) / (Math.abs(y0) + Math.abs(y1));
            markers.push({ kind: '零点', x: rx, y: 0, color: '#34d399' });
          }
          // Local extremum
          if ((y1 > y0 && y1 > y2) || (y1 < y0 && y1 < y2)) {
            if (Math.abs(y1 - y0) < ySpan * 0.3 && Math.abs(y1 - y2) < ySpan * 0.3) {
              markers.push({ kind: y1 > y0 ? '极大值' : '极小值', x: pts[i].x, y: y1, color: '#fbbf24' });
            }
          }
        }
        // De-duplicate close markers
        const filtered = [];
        for (const m of markers) {
          if (!filtered.some(f => Math.hypot(f.x - m.x, f.y - m.y) < 12 / this.scale)) {
            filtered.push(m);
          }
          if (filtered.length >= 8) break;
        }
        for (const m of filtered) {
          const sp = this.mathToScreen(m.x, m.y);
          if (sp.y < 10 || sp.y > this.height - 10) continue;
          ctx.save();
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isDark ? '#090e19' : '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
          stats.push(m);
        }
      }
    }

    _drawParametric(ctx, layer) {
      const t0 = Number(layer.tMin);
      const t1 = Number(layer.tMax);
      const steps = 700;
      ctx.save();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= steps; i++) {
        const t = t0 + (t1 - t0) * (i / steps);
        const sc = Object.assign({}, this.params, { t });
        const x = layer.fn(sc);
        const y = layer.fn2(sc);
        if (!Number.isFinite(x) || !Number.isFinite(y)) { started = false; continue; }
        const p = this.mathToScreen(x, y);
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawPolar(ctx, layer) {
      const t0 = Number(layer.tMin);
      const t1 = Number(layer.tMax);
      const steps = 800;
      ctx.save();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= steps; i++) {
        const theta = t0 + (t1 - t0) * (i / steps);
        const r = layer.fn(Object.assign({}, this.params, { theta, t: theta, x: theta }));
        if (!Number.isFinite(r) || Math.abs(r) > 1e4) { started = false; continue; }
        const p = this.mathToScreen(r * Math.cos(theta), r * Math.sin(theta));
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Marching Squares implicit curve F(x,y) = 0
    _drawImplicit(ctx, layer) {
      const nx = 110, ny = 84;
      const minM = this.screenToMath(0, this.height);
      const maxM = this.screenToMath(this.width, 0);
      const dx = (maxM.x - minM.x) / nx;
      const dy = (maxM.y - minM.y) / ny;

      const grid = new Float64Array((nx + 1) * (ny + 1));
      for (let j = 0; j <= ny; j++) {
        const y = minM.y + j * dy;
        for (let i = 0; i <= nx; i++) {
          const x = minM.x + i * dx;
          grid[j * (nx + 1) + i] = layer.fn(Object.assign({}, this.params, { x, y }));
        }
      }

      ctx.save();
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();

      const interp = (v1, v2) => {
        const d = v2 - v1;
        return Math.abs(d) < 1e-12 ? 0.5 : Math.max(0, Math.min(1, -v1 / d));
      };

      for (let j = 0; j < ny; j++) {
        const y0 = minM.y + j * dy;
        const y1 = y0 + dy;
        for (let i = 0; i < nx; i++) {
          const x0 = minM.x + i * dx;
          const x1 = x0 + dx;
          const v00 = grid[j * (nx + 1) + i];
          const v10 = grid[j * (nx + 1) + i + 1];
          const v11 = grid[(j + 1) * (nx + 1) + i + 1];
          const v01 = grid[(j + 1) * (nx + 1) + i];
          if (!Number.isFinite(v00) || !Number.isFinite(v10) || !Number.isFinite(v11) || !Number.isFinite(v01)) continue;

          const edges = [];
          if ((v00 < 0) !== (v10 < 0)) edges.push([x0 + interp(v00, v10) * dx, y0]);
          if ((v10 < 0) !== (v11 < 0)) edges.push([x1, y0 + interp(v10, v11) * dy]);
          if ((v01 < 0) !== (v11 < 0)) edges.push([x0 + interp(v01, v11) * dx, y1]);
          if ((v00 < 0) !== (v01 < 0)) edges.push([x0, y0 + interp(v00, v01) * dy]);

          if (edges.length >= 2) {
            const p0 = this.mathToScreen(edges[0][0], edges[0][1]);
            const p1 = this.mathToScreen(edges[1][0], edges[1][1]);
            ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
            if (edges.length === 4) {
              const p2 = this.mathToScreen(edges[2][0], edges[2][1]);
              const p3 = this.mathToScreen(edges[3][0], edges[3][1]);
              ctx.moveTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
            }
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawVectorField(ctx, layer) {
      const cols = 18, rows = 13;
      const minM = this.screenToMath(20, this.height - 20);
      const maxM = this.screenToMath(this.width - 20, 20);
      const dx = (maxM.x - minM.x) / cols;
      const dy = (maxM.y - minM.y) / rows;
      const maxLenPx = Math.min(this.width / cols, this.height / rows) * 0.72;

      ctx.save();
      ctx.lineWidth = 1.6;
      for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
          const x = minM.x + i * dx;
          const y = minM.y + j * dy;
          const sc = Object.assign({}, this.params, { x, y });
          const vx = layer.fn(sc);
          const vy = layer.fn2(sc);
          const mag = Math.hypot(vx, vy);
          if (!Number.isFinite(mag) || mag < 1e-8) continue;

          const norm = Math.tanh(mag * 0.45);
          const len = maxLenPx * (0.35 + 0.65 * norm);
          const ang = Math.atan2(-vy, vx);
          const p = this.mathToScreen(x, y);
          const ex = p.x + Math.cos(ang) * len;
          const ey = p.y + Math.sin(ang) * len;

          const hue = 205 - norm * 165;
          ctx.strokeStyle = `hsl(${hue}, 88%, 60%)`;
          ctx.fillStyle = ctx.strokeStyle;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          // Arrowhead
          const ah = 5.5;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex - ah * Math.cos(ang - 0.5), ey - ah * Math.sin(ang - 0.5));
          ctx.lineTo(ex - ah * Math.cos(ang + 0.5), ey - ah * Math.sin(ang + 0.5));
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawIntegralArea(ctx, isDark) {
      const ov = this.integralOverlay;
      const layer = this.layers[ov.layerIdx ?? 0];
      if (!layer || !layer.visible || layer.error || layer.type !== 'explicit' || !layer.fn) return;
      const a = Math.min(ov.a, ov.b), b = Math.max(ov.a, ov.b);
      if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return;

      const isBetween = ov.mode === 'between' && ov.layerIdx2 !== undefined && ov.layerIdx2 !== (ov.layerIdx ?? 0);
      const layer2 = isBetween ? this.layers[ov.layerIdx2] : null;
      const validBetween = !!(layer2 && layer2.visible && !layer2.error && layer2.type === 'explicit' && layer2.fn);

      const N = 200;
      const h = (b - a) / N;
      const y0Px = this.mathToScreen(0, 0).y;

      ctx.save();
      if (validBetween) {
        // Fill enclosed area between two explicit curves f1 (layer) and f2 (layer2)!
        for (let i = 0; i < N; i++) {
          const x1 = a + i * h, x2 = x1 + h;
          const y1a = layer.fn(Object.assign({}, this.params, { x: x1 }));
          const y1b = layer.fn(Object.assign({}, this.params, { x: x2 }));
          const y2a = layer2.fn(Object.assign({}, this.params, { x: x1 }));
          const y2b = layer2.fn(Object.assign({}, this.params, { x: x2 }));
          if (!Number.isFinite(y1a) || !Number.isFinite(y1b) || !Number.isFinite(y2a) || !Number.isFinite(y2b)) continue;
          const p1a = this.mathToScreen(x1, y1a), p1b = this.mathToScreen(x2, y1b);
          const p2a = this.mathToScreen(x1, y2a), p2b = this.mathToScreen(x2, y2b);
          const diffAvg = (y1a - y2a) + (y1b - y2b);
          ctx.fillStyle = diffAvg >= 0
            ? (isDark ? 'rgba(56, 189, 248, 0.30)' : 'rgba(37, 99, 235, 0.24)')
            : (isDark ? 'rgba(244, 114, 182, 0.30)' : 'rgba(219, 39, 119, 0.22)');
          ctx.beginPath();
          ctx.moveTo(p1a.x, p1a.y);
          ctx.lineTo(p1b.x, p1b.y);
          ctx.lineTo(p2b.x, p2b.y);
          ctx.lineTo(p2a.x, p2a.y);
          ctx.closePath();
          ctx.fill();
        }
        // Dashed boundary walls at x = a and x = b
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.6)' : 'rgba(51, 65, 85, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        for (const xb of [a, b]) {
          const ya = layer.fn(Object.assign({}, this.params, { x: xb }));
          const yb = layer2.fn(Object.assign({}, this.params, { x: xb }));
          if (Number.isFinite(ya) && Number.isFinite(yb)) {
            const pa = this.mathToScreen(xb, ya), pb = this.mathToScreen(xb, yb);
            ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
          }
        }
        ctx.setLineDash([]);
        if (ov.showRiemann) {
          const nRect = Math.max(4, Math.min(60, ov.nRects || 14));
          const dx = (b - a) / nRect;
          ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.78)' : 'rgba(13, 148, 136, 0.82)';
          ctx.lineWidth = 1.1;
          for (let i = 0; i < nRect; i++) {
            const xm = a + (i + 0.5) * dx;
            const y1m = layer.fn(Object.assign({}, this.params, { x: xm }));
            const y2m = layer2.fn(Object.assign({}, this.params, { x: xm }));
            if (!Number.isFinite(y1m) || !Number.isFinite(y2m)) continue;
            const pTop = this.mathToScreen(a + i * dx, Math.max(y1m, y2m));
            const pBot = this.mathToScreen(a + (i + 1) * dx, Math.min(y1m, y2m));
            ctx.strokeRect(pTop.x, pTop.y, pBot.x - pTop.x, pBot.y - pTop.y);
          }
        }
        ctx.restore();
        return;
      }

      for (let i = 0; i < N; i++) {
        const x1 = a + i * h, x2 = x1 + h;
        const y1 = layer.fn(Object.assign({}, this.params, { x: x1 }));
        const y2 = layer.fn(Object.assign({}, this.params, { x: x2 }));
        if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
        const p1 = this.mathToScreen(x1, y1);
        const p2 = this.mathToScreen(x2, y2);
        ctx.fillStyle = (y1 + y2) >= 0
          ? (isDark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(37, 99, 235, 0.22)')
          : (isDark ? 'rgba(251, 191, 36, 0.28)' : 'rgba(217, 119, 6, 0.22)');
        ctx.beginPath();
        ctx.moveTo(p1.x, y0Px);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p2.x, y0Px);
        ctx.closePath();
        ctx.fill();
      }

      // Optional Riemann rectangles
      if (ov.showRiemann) {
        const nRect = Math.max(4, Math.min(60, ov.nRects || 14));
        const dx = (b - a) / nRect;
        ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.75)' : 'rgba(13, 148, 136, 0.8)';
        ctx.lineWidth = 1.1;
        for (let i = 0; i < nRect; i++) {
          const xm = a + (i + 0.5) * dx;
          const ym = layer.fn(Object.assign({}, this.params, { x: xm }));
          if (!Number.isFinite(ym)) continue;
          const pa = this.mathToScreen(a + i * dx, ym);
          const pb = this.mathToScreen(a + (i + 1) * dx, 0);
          ctx.strokeRect(pa.x, Math.min(pa.y, pb.y), pb.x - pa.x, Math.abs(pb.y - pa.y));
        }
      }
      ctx.restore();
    }

    _drawSingleTangent(ctx, layer, x0, showNormal, isDark, strokeCol, prefix, placedBadges) {
      const y0 = layer.fn(Object.assign({}, this.params, { x: x0 }));
      if (!Number.isFinite(y0)) return null;
      const h = 1e-5;
      const slope = (layer.fn(Object.assign({}, this.params, { x: x0 + h })) - layer.fn(Object.assign({}, this.params, { x: x0 - h }))) / (2 * h);
      if (!Number.isFinite(slope)) return null;

      const span = Math.max(this.width / this.scaleX, this.height / this.scaleY) * 1.4;
      const pA = this.mathToScreen(x0 - span, y0 - slope * span);
      const pB = this.mathToScreen(x0 + span, y0 + slope * span);
      const p0 = this.mathToScreen(x0, y0);

      // Tangent line
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();

      // Normal line
      if (showNormal && Math.abs(slope) > 1e-5) {
        const ns = -1 / slope;
        const nA = this.mathToScreen(x0 - span * 0.35, y0 - ns * span * 0.35);
        const nB = this.mathToScreen(x0 + span * 0.35, y0 + ns * span * 0.35);
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(nA.x, nA.y); ctx.lineTo(nB.x, nB.y); ctx.stroke();
      }
      ctx.setLineDash([]);

      // Point dot
      ctx.fillStyle = strokeCol;
      ctx.beginPath(); ctx.arc(p0.x, p0.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isDark ? '#090e19' : '#fff';
      ctx.lineWidth = 2; ctx.stroke();

      // Edge-clamped & collision-free badge
      const label = `${prefix}(${x0.toFixed(2)}, ${y0.toFixed(2)})  f'=${slope.toFixed(3)}`;
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 14;
      const th = 22;
      let bx = p0.x + 10;
      if (bx + tw > this.width - 8) bx = p0.x - 10 - tw;
      bx = Math.max(8, Math.min(this.width - tw - 8, bx));
      let by = p0.y - 28;
      if (by < 8) by = p0.y + 12;
      by = Math.max(8, Math.min(this.height - th - 8, by));
      for (const prev of placedBadges) {
        if (Math.abs(bx - prev.x) < Math.max(tw, prev.w) && Math.abs(by - prev.y) < th + 4) {
          const tryDown = prev.y + th + 5;
          const tryUp = prev.y - th - 5;
          by = (tryDown + th <= this.height - 8) ? tryDown : Math.max(8, tryUp);
        }
      }
      placedBadges.push({ x: bx, y: by, w: tw, h: th });

      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.94)';
      ctx.fillRect(bx, by, tw, th);
      ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.1;
      ctx.strokeRect(bx, by, tw, th);
      ctx.fillStyle = isDark ? '#fef08a' : '#0f172a';
      ctx.fillText(label, bx + 7, by + 15);
      return { x0, y0, slope, p0 };
    }

    _drawTangent(ctx, isDark) {
      const ov = this.tangentOverlay;
      const layer1 = this.layers[ov.layerIdx ?? 0];
      if (!layer1 || !layer1.visible || layer1.error || layer1.type !== 'explicit' || !layer1.fn) return;
      const x0 = ov.x0;
      if (!Number.isFinite(x0)) return;

      const isCompare = ov.mode === 'compare' && ov.layerIdx2 !== undefined && ov.layerIdx2 !== (ov.layerIdx ?? 0);
      const layer2 = isCompare ? this.layers[ov.layerIdx2] : null;
      const validCompare = !!(layer2 && layer2.visible && !layer2.error && layer2.type === 'explicit' && layer2.fn);

      ctx.save();
      const placedBadges = [];
      const r1 = this._drawSingleTangent(ctx, layer1, x0, !!ov.showNormal && !validCompare, isDark, validCompare ? (layer1.color || '#38bdf8') : '#fbbf24', validCompare ? 'f₁ ' : '', placedBadges);
      if (validCompare) {
        const r2 = this._drawSingleTangent(ctx, layer2, x0, false, isDark, layer2.color || '#f472b6', 'f₂ ', placedBadges);
        if (r1 && r2) {
          // Vertical dashed connecting segment showing Δy = |f1(x0) - f2(x0)|
          const dy = Math.abs(r1.y0 - r2.y0);
          const denom = 1 + r1.slope * r2.slope;
          const angleDeg = Math.abs(denom) < 1e-9 ? 90 : (Math.atan(Math.abs((r1.slope - r2.slope) / denom)) * 180 / Math.PI);
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(r1.p0.x, r1.p0.y);
          ctx.lineTo(r2.p0.x, r2.p0.y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Compact Δy & θ badge near midpoint of vertical segment
          const midY = 0.5 * (r1.p0.y + r2.p0.y);
          const dLabel = `Δy=${dy.toFixed(2)} · θ=${angleDeg.toFixed(1)}°`;
          ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
          const dw = ctx.measureText(dLabel).width + 12;
          const dh = 20;
          let dx = r1.p0.x + 8;
          if (dx + dw > this.width - 8) dx = r1.p0.x - dw - 8;
          dx = Math.max(8, Math.min(this.width - dw - 8, dx));
          let dby = Math.max(8, Math.min(this.height - dh - 8, midY - dh / 2));
          for (const prev of placedBadges) {
            if (Math.abs(dx - prev.x) < Math.max(dw, prev.w) && Math.abs(dby - prev.y) < dh + 4) {
              dby = Math.min(this.height - dh - 8, prev.y + prev.h + 5);
            }
          }
          ctx.fillStyle = isDark ? 'rgba(6, 78, 59, 0.92)' : 'rgba(236, 253, 245, 0.95)';
          ctx.fillRect(dx, dby, dw, dh);
          ctx.strokeStyle = '#34d399'; ctx.lineWidth = 1.1;
          ctx.strokeRect(dx, dby, dw, dh);
          ctx.fillStyle = isDark ? '#6ee7b7' : '#065f46';
          ctx.fillText(dLabel, dx + 6, dby + 13.5);
        }
      }
      ctx.restore();
    }

    _drawLinearTransform(ctx, isDark) {
      const { matrix: M, t = 1, eigenVecs = [] } = this.transformOverlay;
      const a = 1 + (M[0][0] - 1) * t;
      const b = M[0][1] * t;
      const c = M[1][0] * t;
      const d = 1 + (M[1][1] - 1) * t;
      const apply = (x, y) => this.mathToScreen(a * x + b * y, c * x + d * y);

      ctx.save();
      // Deformed grid
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(37, 99, 235, 0.22)';
      ctx.lineWidth = 1.1;
      for (let k = -6; k <= 6; k++) {
        const p1 = apply(k, -6), p2 = apply(k, 6);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        const q1 = apply(-6, k), q2 = apply(6, k);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      }

      // Transformed unit square (shows det area!)
      const o = apply(0, 0), e1 = apply(1, 0), e12 = apply(1, 1), e2 = apply(0, 1);
      ctx.fillStyle = (a * d - b * c) >= 0 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(244, 114, 182, 0.24)';
      ctx.beginPath();
      ctx.moveTo(o.x, o.y); ctx.lineTo(e1.x, e1.y); ctx.lineTo(e12.x, e12.y); ctx.lineTo(e2.x, e2.y);
      ctx.closePath(); ctx.fill();

      // Transformed unit circle -> ellipse
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const ang = (i / 96) * Math.PI * 2;
        const p = apply(Math.cos(ang), Math.sin(ang));
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      // Eigenvector invariant lines
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.6;
      for (const ev of eigenVecs) {
        if (!ev.vec || ev.vec.length < 2) continue;
        const [vx, vy] = ev.vec;
        const p1 = this.mathToScreen(-vx * 5, -vy * 5);
        const p2 = this.mathToScreen(vx * 5, vy * 5);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      ctx.setLineDash([]);

      // Basis vectors e1 (red), e2 (green)
      this._drawArrow(ctx, o, e1, '#fb7185', 'Ae₁');
      this._drawArrow(ctx, o, e2, '#34d399', 'Ae₂');

      // Determinant info badge
      const detNow = a * d - b * c;
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(14, 14, 215, 32);
      ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`面积缩放比 det(M) = ${detNow.toFixed(3)}`, 24, 34);
      ctx.restore();
    }

    _drawArrow(ctx, p0, p1, color, label) {
      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      const ah = 10;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p1.x - ah * Math.cos(ang - 0.42), p1.y - ah * Math.sin(ang - 0.42));
      ctx.lineTo(p1.x - ah * Math.cos(ang + 0.42), p1.y - ah * Math.sin(ang + 0.42));
      ctx.closePath(); ctx.fill();
      if (label) {
        ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(label, p1.x + 8, p1.y - 6);
      }
    }

    // =========================================================================
    // MULTI-CURVE INTERSECTION SOLVER (Explicit<->Explicit, Explicit<->Implicit, Implicit<->Implicit)
    // =========================================================================
    _findIntersectionsInBounds(minX, maxX, minY, maxY, opts) {
      opts = opts || {};
      const vis = this.layers.filter(l => l.visible && !l.error && l.fn && (l.type === 'explicit' || l.type === 'implicit'));
      if (vis.length < 2) return [];

      const xSpan = Math.max(1e-9, maxX - minX);
      const ySpan = Math.max(1e-9, maxY - minY);
      const found = [];
      const mathTol = opts.mathTol || Math.max(xSpan, ySpan) * 0.008;

      const addHit = (x, y, pairLabel) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (!opts.ignoreYBounds) {
          if (y < minY - ySpan * 0.02 || y > maxY + ySpan * 0.02) return;
        }
        if (x < minX - xSpan * 0.02 || x > maxX + xSpan * 0.02) return;
        if (Math.abs(y) > 1e9) return;
        if (opts.useScreenTol) {
          const sp = this.mathToScreen(x, y);
          if (found.some(f => {
            const fp = this.mathToScreen(f.x, f.y);
            return Math.hypot(fp.x - sp.x, fp.y - sp.y) < 10;
          })) return;
        } else {
          if (found.some(f => Math.hypot(f.x - x, f.y - y) < mathTol)) return;
        }
        const cx = Math.abs(x) < xSpan * 1e-7 ? 0 : x;
        const cy = Math.abs(y) < Math.max(1, Math.abs(y)) * 1e-9 ? 0 : y;
        found.push({ kind: '交点', x: cx, y: cy, color: '#f43f5e', pair: pairLabel || '' });
      };

      const bisect1D = (g, a, b, ga) => {
        let lo = a, hi = b, vlo = ga;
        for (let iter = 0; iter < 40; iter++) {
          const mid = 0.5 * (lo + hi);
          const vm = g(mid);
          if (!Number.isFinite(vm)) return NaN;
          if (Math.abs(vm) < 1e-11) return mid;
          if (vlo * vm <= 0) hi = mid; else { lo = mid; vlo = vm; }
        }
        return 0.5 * (lo + hi);
      };

      const scan1D = (g, yFromX, pairLabel) => {
        const N = opts.steps1D || 360;
        const dx = xSpan / N;
        let prevX = minX, prevV = g(minX), prevPrevV = NaN;
        for (let i = 1; i <= N; i++) {
          const x = minX + i * dx;
          const v = g(x);
          if (Number.isFinite(prevV) && Number.isFinite(v)) {
            if (Math.abs(v) < 1e-8) {
              addHit(x, yFromX(x), pairLabel);
            } else if (prevV * v < 0) {
              const rx = bisect1D(g, prevX, x, prevV);
              const gr = Number.isFinite(rx) ? g(rx) : NaN;
              const edgeScale = Math.min(Math.abs(prevV), Math.abs(v));
              if (Number.isFinite(gr) && Math.abs(gr) < Math.max(1e-3, edgeScale * 0.05)) {
                const yr = yFromX(rx);
                if (Number.isFinite(yr)) addHit(rx, yr, pairLabel);
              }
            } else if (Number.isFinite(prevPrevV) && Math.abs(prevV) < Math.abs(prevPrevV) && Math.abs(prevV) < Math.abs(v) && Math.abs(prevV) < Math.max(0.5, ySpan * 0.04)) {
              // Possible tangent touch: golden section search on |g(x)|
              let a = prevX - dx, b = x;
              for (let k = 0; k < 28; k++) {
                const m1 = a + (b - a) * 0.382, m2 = a + (b - a) * 0.618;
                if (Math.abs(g(m1)) < Math.abs(g(m2))) b = m2; else a = m1;
              }
              const tx = 0.5 * (a + b);
              if (Math.abs(g(tx)) < Math.max(1e-4, ySpan * 2e-4)) addHit(tx, yFromX(tx), pairLabel);
            }
          }
          prevPrevV = prevV; prevX = x; prevV = v;
        }
      };

      for (let i = 0; i < vis.length; i++) {
        for (let j = i + 1; j < vis.length; j++) {
          const A = vis[i], B = vis[j];
          const pairLabel = `曲线${i + 1} ∩ 曲线${j + 1}`;
          if (A.type === 'explicit' && B.type === 'explicit') {
            const fA = x => A.fn(Object.assign({}, this.params, { x }));
            const fB = x => B.fn(Object.assign({}, this.params, { x }));
            scan1D(x => fA(x) - fB(x), fA, pairLabel);
          } else if (A.type === 'explicit' && B.type === 'implicit') {
            const fA = x => A.fn(Object.assign({}, this.params, { x }));
            const gB = (x, y) => B.fn(Object.assign({}, this.params, { x, y }));
            scan1D(x => { const y = fA(x); return Number.isFinite(y) ? gB(x, y) : NaN; }, fA, pairLabel);
          } else if (A.type === 'implicit' && B.type === 'explicit') {
            const fB = x => B.fn(Object.assign({}, this.params, { x }));
            const gA = (x, y) => A.fn(Object.assign({}, this.params, { x, y }));
            scan1D(x => { const y = fB(x); return Number.isFinite(y) ? gA(x, y) : NaN; }, fB, pairLabel);
          } else if (A.type === 'implicit' && B.type === 'implicit') {
            const gA = (x, y) => A.fn(Object.assign({}, this.params, { x, y }));
            const gB = (x, y) => B.fn(Object.assign({}, this.params, { x, y }));
            const nx = opts.grid2D || 44, ny = Math.round((opts.grid2D || 44) * 0.82);
            const dx = xSpan / nx, dy = ySpan / ny;
            for (let ix = 0; ix < nx; ix++) {
              const x0 = minX + ix * dx, x1 = x0 + dx;
              for (let iy = 0; iy < ny; iy++) {
                const y0 = minY + iy * dy, y1 = y0 + dy;
                const aVals = [gA(x0, y0), gA(x1, y0), gA(x1, y1), gA(x0, y1)];
                const bVals = [gB(x0, y0), gB(x1, y0), gB(x1, y1), gB(x0, y1)];
                const hasSign = arr => arr.some(v => v <= 0) && arr.some(v => v >= 0);
                if (!hasSign(aVals) || !hasSign(bVals)) continue;
                let cx = 0.5 * (x0 + x1), cy = 0.5 * (y0 + y1);
                const hx = dx * 1e-4, hy = dy * 1e-4;
                for (let it = 0; it < 18; it++) {
                  const fa = gA(cx, cy), fb = gB(cx, cy);
                  if (!Number.isFinite(fa) || !Number.isFinite(fb)) break;
                  if (Math.hypot(fa, fb) < 1e-7) { addHit(cx, cy, pairLabel); break; }
                  const dAx = (gA(cx + hx, cy) - gA(cx - hx, cy)) / (2 * hx);
                  const dAy = (gA(cx, cy + hy) - gA(cx, cy - hy)) / (2 * hy);
                  const dBx = (gB(cx + hx, cy) - gB(cx - hx, cy)) / (2 * hx);
                  const dBy = (gB(cx, cy + hy) - gB(cx, cy - hy)) / (2 * hy);
                  const det = dAx * dBy - dAy * dBx;
                  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) break;
                  const stepX = (fa * dBy - fb * dAy) / det;
                  const stepY = (dAx * fb - dBx * fa) / det;
                  cx -= stepX; cy -= stepY;
                  if (cx < x0 - dx || cx > x1 + dx || cy < y0 - dy || cy > y1 + dy) break;
                  if (Math.hypot(stepX, stepY) < 1e-8 && Math.hypot(gA(cx, cy), gB(cx, cy)) < 1e-4) {
                    addHit(cx, cy, pairLabel); break;
                  }
                }
              }
            }
          }
          if (found.length >= 20) break;
        }
      }
      found.sort((a, b) => a.x - b.x || a.y - b.y);
      return found;
    }

    findIntersectionsGlobal() {
      const minM = this.screenToMath(0, this.height);
      const maxM = this.screenToMath(this.width, 0);
      const all = [];
      const merge = list => {
        for (const h of list) {
          if (!all.some(e => Math.hypot(e.x - h.x, e.y - h.y) < 1e-3)) all.push(h);
        }
      };
      // 1. Current viewport
      merge(this._findIntersectionsInBounds(minM.x, maxM.x, minM.y, maxM.y, { steps1D: 360, grid2D: 44 }));
      // 2. Medium global window [-30, 30]
      if (all.length < 12) {
        merge(this._findIntersectionsInBounds(-30, 30, -30, 30, { steps1D: 480, grid2D: 48, ignoreYBounds: true, mathTol: 1e-3 }));
      }
      // 3. Wide global window [-200, 200] if still none found
      if (all.length === 0) {
        merge(this._findIntersectionsInBounds(-200, 200, -200, 200, { steps1D: 600, grid2D: 48, ignoreYBounds: true, mathTol: 1e-2 }));
      }
      all.sort((a, b) => a.x - b.x || a.y - b.y);
      return all.slice(0, 16);
    }

    _findAxisInterceptsInBounds(minX, maxX, minY, maxY, opts) {
      opts = opts || {};
      const vis = this.layers.filter(l => l.visible && !l.error && l.fn && (l.type === 'explicit' || l.type === 'implicit'));
      if (!vis.length) return [];

      const xSpan = Math.max(1e-9, maxX - minX);
      const ySpan = Math.max(1e-9, maxY - minY);
      const found = [];

      const addAxisHit = (kind, x, y, color) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (x < minX - xSpan * 0.02 || x > maxX + xSpan * 0.02 || y < minY - ySpan * 0.02 || y > maxY + ySpan * 0.02) return;
        if (Math.abs(x) > 1e9 || Math.abs(y) > 1e9) return;
        const cx = Math.abs(x) < xSpan * 1e-6 ? 0 : x;
        const cy = Math.abs(y) < ySpan * 1e-6 ? 0 : y;
        if (opts.useScreenTol) {
          const sp = this.mathToScreen(cx, cy);
          if (found.some(f => {
            const fp = this.mathToScreen(f.x, f.y);
            return Math.hypot(fp.x - sp.x, fp.y - sp.y) < 10;
          })) return;
        } else {
          const tol = Math.max(xSpan, ySpan) * 0.006;
          if (found.some(f => Math.hypot(f.x - cx, f.y - cy) < tol)) return;
        }
        found.push({ kind, x: cx, y: cy, color });
      };

      const bisect1D = (g, a, b, ga) => {
        let lo = a, hi = b, vlo = ga;
        for (let it = 0; it < 38; it++) {
          const mid = 0.5 * (lo + hi);
          const vm = g(mid);
          if (!Number.isFinite(vm)) return NaN;
          if (Math.abs(vm) < 1e-11) return mid;
          if (vlo * vm <= 0) hi = mid; else { lo = mid; vlo = vm; }
        }
        return 0.5 * (lo + hi);
      };

      const scanRoots1D = (g, loB, hiB, spanRef, onRoot) => {
        const N = opts.steps1D || 320;
        const h = (hiB - loB) / N;
        let prevT = loB, prevV = g(loB), prevPrevV = NaN;
        for (let i = 1; i <= N; i++) {
          const t = loB + i * h;
          const v = g(t);
          if (Number.isFinite(prevV) && Number.isFinite(v)) {
            if (Math.abs(v) < 1e-8) {
              onRoot(t);
            } else if (prevV * v < 0) {
              const rt = bisect1D(g, prevT, t, prevV);
              const gr = Number.isFinite(rt) ? g(rt) : NaN;
              const edgeScale = Math.min(Math.abs(prevV), Math.abs(v));
              if (Number.isFinite(gr) && Math.abs(gr) < Math.max(1e-3, edgeScale * 0.05)) onRoot(rt);
            } else if (Number.isFinite(prevPrevV) && Math.abs(prevV) < Math.abs(prevPrevV) && Math.abs(prevV) < Math.abs(v) && Math.abs(prevV) < Math.max(0.5, spanRef * 0.04)) {
              let a = prevT - h, b = t;
              for (let k = 0; k < 26; k++) {
                const m1 = a + (b - a) * 0.382, m2 = a + (b - a) * 0.618;
                if (Math.abs(g(m1)) < Math.abs(g(m2))) b = m2; else a = m1;
              }
              const tt = 0.5 * (a + b);
              if (Math.abs(g(tt)) < Math.max(1e-4, spanRef * 2e-4)) onRoot(tt);
            }
          }
          prevPrevV = prevV; prevT = t; prevV = v;
        }
      };

      for (const L of vis) {
        if (L.type === 'explicit') {
          const f = x => L.fn(Object.assign({}, this.params, { x }));
          // 1. Y-axis intercept: (0, f(0))
          if (minX - xSpan * 0.02 <= 0 && maxX + xSpan * 0.02 >= 0) {
            const y0 = f(0);
            if (Number.isFinite(y0)) addAxisHit('y轴交点', 0, y0, '#38bdf8');
          }
          // 2. X-axis intercepts: f(x) = 0
          if (minY - ySpan * 0.02 <= 0 && maxY + ySpan * 0.02 >= 0) {
            scanRoots1D(f, minX, maxX, ySpan, rx => addAxisHit('x轴交点', rx, 0, '#34d399'));
          }
        } else if (L.type === 'implicit') {
          const F = (x, y) => L.fn(Object.assign({}, this.params, { x, y }));
          // 1. Y-axis intercepts: F(0, y) = 0
          if (minX - xSpan * 0.02 <= 0 && maxX + xSpan * 0.02 >= 0) {
            scanRoots1D(y => F(0, y), minY, maxY, xSpan, ry => addAxisHit('y轴交点', 0, ry, '#38bdf8'));
          }
          // 2. X-axis intercepts: F(x, 0) = 0
          if (minY - ySpan * 0.02 <= 0 && maxY + ySpan * 0.02 >= 0) {
            scanRoots1D(x => F(x, 0), minX, maxX, ySpan, rx => addAxisHit('x轴交点', rx, 0, '#34d399'));
          }
        }
        if (found.length >= 24) break;
      }
      return found;
    }

    _computeAndDrawAllPoints(ctx, isDark) {
      const minM = this.screenToMath(0, this.height);
      const maxM = this.screenToMath(this.width, 0);
      const curveHits = this.showCurveIntersections
        ? this._findIntersectionsInBounds(minM.x, maxM.x, minM.y, maxM.y, { useScreenTol: true })
        : [];
      let axisHits = this.showAxisIntercepts
        ? this._findAxisInterceptsInBounds(minM.x, maxM.x, minM.y, maxM.y, { useScreenTol: true })
        : [];

      // Avoid drawing an axis intercept directly on top of a curve-curve intersection
      if (curveHits.length && axisHits.length) {
        axisHits = axisHits.filter(ah => {
          const ap = this.mathToScreen(ah.x, ah.y);
          return !curveHits.some(ch => {
            const cp = this.mathToScreen(ch.x, ch.y);
            return Math.hypot(cp.x - ap.x, cp.y - ap.y) < 10;
          });
        });
      }

      const placedLabels = [];
      const fmtCoord = v => {
        if (Math.abs(v) < 1e-9) return '0';
        if (Math.abs(v - Math.round(v)) < 1e-4) return String(Math.round(v));
        return Number(v.toPrecision(4)).toString();
      };

      const drawMarkerSet = (list, haloRgba, ringHex, textDark, textLight, radius, maxShow) => {
        for (const hit of list.slice(0, maxShow)) {
          const sp = this.mathToScreen(hit.x, hit.y);
          if (sp.x < 4 || sp.x > this.width - 4 || sp.y < 4 || sp.y > this.height - 4) continue;

          ctx.fillStyle = haloRgba;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, radius + 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ringHex;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          const txt = `(${fmtCoord(hit.x)}, ${fmtCoord(hit.y)})`;
          ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
          const tw = ctx.measureText(txt).width + 11;
          const th = 20;
          let lx = sp.x + 10, ly = sp.y - 24;
          if (lx + tw > this.width - 8) lx = sp.x - tw - 10;
          if (ly < 8) ly = sp.y + 10;
          for (const prev of placedLabels) {
            if (Math.abs(lx - prev.x) < tw && Math.abs(ly - prev.y) < th + 2) ly += th + 4;
          }
          placedLabels.push({ x: lx, y: ly });

          ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
          ctx.strokeStyle = ringHex;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(lx, ly, tw, th, 6); else ctx.rect(lx, ly, tw, th);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = isDark ? textDark : textLight;
          ctx.fillText(txt, lx + 5.5, ly + 13.8);
        }
      };

      ctx.save();
      drawMarkerSet(curveHits, 'rgba(244, 63, 94, 0.28)', '#f43f5e', '#fda4af', '#be123c', 5.2, 10);
      drawMarkerSet(axisHits.filter(h => h.kind === 'x轴交点'), 'rgba(52, 211, 153, 0.24)', '#10b981', '#6ee7b7', '#047857', 4.5, 8);
      drawMarkerSet(axisHits.filter(h => h.kind === 'y轴交点'), 'rgba(56, 189, 248, 0.26)', '#0ea5e9', '#7dd3fc', '#0369a1', 4.5, 8);
      ctx.restore();

      return { curveHits, axisHits };
    }

    _drawCrosshair(ctx, isDark) {
      let { px, py, mx, my } = this.mouse;
      let snapInfo = `x = ${mx.toFixed(3)},  y = ${my.toFixed(3)}`;
      let snapped = false;

      // Priority 1: Magnetic snap to any visible intersection OR x/y axis intercept within 24px!
      if (this.lastSnapPoints && this.lastSnapPoints.length) {
        let best = null, bestD = 24;
        for (const hit of this.lastSnapPoints) {
          const sp = this.mathToScreen(hit.x, hit.y);
          const d = Math.hypot(sp.x - px, sp.y - py);
          if (d < bestD) { bestD = d; best = { hit, sp }; }
        }
        if (best) {
          px = best.sp.x; py = best.sp.y;
          mx = best.hit.x; my = best.hit.y;
          const tag = best.hit.kind === '交点' ? '✕ 曲线交点' : `● ${best.hit.kind}`;
          snapInfo = `${tag} (${Number(mx.toPrecision(6))}, ${Number(my.toPrecision(6))})`;
          snapped = true;
        }
      }

      ctx.save();
      ctx.strokeStyle = snapped ? 'rgba(244, 63, 94, 0.65)' : (isDark ? 'rgba(148, 163, 184, 0.3)' : 'rgba(15, 23, 42, 0.22)');
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = snapped ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(px, 0); ctx.lineTo(px, this.height);
      ctx.moveTo(0, py); ctx.lineTo(this.width, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Priority 2: Snap to first explicit curve if not already snapped to an intersection
      if (!snapped) {
        const firstExp = this.layers.find(l => l.visible && l.type === 'explicit' && l.fn);
        if (firstExp) {
          const fy = firstExp.fn(Object.assign({}, this.params, { x: mx }));
          if (Number.isFinite(fy)) {
            const sp = this.mathToScreen(mx, fy);
            if (Math.abs(sp.y - py) < 42) {
              ctx.fillStyle = firstExp.color;
              ctx.beginPath(); ctx.arc(sp.x, sp.y, 4.8, 0, Math.PI * 2); ctx.fill();
              snapInfo = `x = ${mx.toFixed(3)},  f(x) = ${fy.toFixed(4)}`;
            }
          }
        }
      }

      ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
      const w = ctx.measureText(snapInfo).width + 16;
      const bx = Math.min(this.width - w - 10, Math.max(10, px + 12));
      const by = Math.max(10, py - 32);
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(bx, by, w, 24);
      ctx.strokeStyle = snapped ? '#f43f5e' : (isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(37, 99, 235, 0.4)');
      ctx.strokeRect(bx, by, w, 24);
      ctx.fillStyle = snapped ? (isDark ? '#fda4af' : '#be123c') : (isDark ? '#e2e8f0' : '#0f172a');
      ctx.fillText(snapInfo, bx + 8, by + 16);
      ctx.restore();
    }

    _bindEvents() {
      const el = this.canvas;
      const getPos = e => {
        const r = el.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      el.addEventListener('mousedown', e => {
        this.dragging = true;
        this.lastPtr = getPos(e);
      });
      window.addEventListener('mouseup', () => { this.dragging = false; });
      el.addEventListener('mousemove', e => {
        const pos = getPos(e);
        if (this.dragging && this.lastPtr) {
          this.centerX -= (pos.x - this.lastPtr.x) / this.scaleX;
          this.centerY += (pos.y - this.lastPtr.y) / this.scaleY;
          this.lastPtr = pos;
          this.render();
        } else {
          const m = this.screenToMath(pos.x, pos.y);
          this.mouse = { px: pos.x, py: pos.y, mx: m.x, my: m.y };
          if (this.opts.onHover) this.opts.onHover(m);
          this.render();
        }
      });
      el.addEventListener('mouseleave', () => { this.mouse = null; this.render(); });
      el.addEventListener('wheel', e => {
        e.preventDefault();
        const pos = getPos(e);
        const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        const axis = e.shiftKey ? 'y' : (e.ctrlKey || e.altKey) ? 'x' : 'both';
        this.zoomBy(factor, pos.x, pos.y, axis);
      }, { passive: false });

      // Touch pan + pinch zoom
      el.addEventListener('touchstart', e => {
        if (e.touches.length === 1) {
          const r = el.getBoundingClientRect();
          this.dragging = true;
          this.lastPtr = { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
        } else if (e.touches.length === 2) {
          this.dragging = false;
          this.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });

      el.addEventListener('touchmove', e => {
        e.preventDefault();
        const r = el.getBoundingClientRect();
        if (e.touches.length === 1 && this.dragging && this.lastPtr) {
          const cur = { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
          this.centerX -= (cur.x - this.lastPtr.x) / this.scaleX;
          this.centerY += (cur.y - this.lastPtr.y) / this.scaleY;
          this.lastPtr = cur;
          this.render();
        } else if (e.touches.length === 2 && this.pinchDist) {
          const d = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
          const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
          this.zoomBy(d / this.pinchDist, midX, midY);
          this.pinchDist = d;
        }
      }, { passive: false });

      el.addEventListener('touchend', () => { this.dragging = false; this.pinchDist = null; });
    }

    exportPNG() {
      return this.canvas.toDataURL('image/png');
    }
  }

  MF.Plot2D = Plot2DEngine;
})(typeof window !== 'undefined' ? window : globalThis);
