/**
 * MathForge Core — Interactive 3D Mathematical Modeling Engine
 * Supports: Explicit Surface z=f(x,y), Parametric Surface r(u,v), Space Curve r(t) + Frenet Frame,
 * Implicit Isosurface F(x,y,z)=0 (Marching Tetrahedra), Double Integral Curved-Top Solid,
 * Triple Integral Volume Region Ω (Cartesian / Cylindrical / Spherical) with Volumetric Field,
 * 3D Tangent Plane & Normal Vector, 3D Linear Transformation Animation, and Wavefront .OBJ Export.
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});
  const P = MF.Parser;

  // Color ramps (returns [r, g, b])
  function sampleColormap(name, t) {
    t = Math.max(0, Math.min(1, t));
    const lerp = (a, b, k) => [
      Math.round(a[0] + (b[0] - a[0]) * k),
      Math.round(a[1] + (b[1] - a[1]) * k),
      Math.round(a[2] + (b[2] - a[2]) * k)
    ];
    const maps = {
      aurora: [[30, 41, 128], [14, 165, 233], [45, 212, 191], [167, 243, 208]],
      thermal: [[49, 16, 104], [185, 28, 124], [245, 158, 11], [254, 240, 138]],
      topo: [[29, 78, 216], [16, 185, 129], [234, 179, 8], [248, 250, 252]],
      academic: [[37, 99, 235], [56, 189, 248], [251, 191, 36], [249, 115, 22]]
    };
    const stops = maps[name] || maps.aurora;
    const scaled = t * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    return lerp(stops[idx], stops[idx + 1], scaled - idx);
  }

  // Vector helpers
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross3 = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm3 = a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };

  // Marching Tetrahedra cube decomposition into 6 tetrahedra
  const CUBE_TETS = [
    [0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6],
    [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]
  ];
  const CUBE_OFFSETS = [
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]
  ];

  class Plot3DEngine {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = Object.assign({ theme: 'dark' }, options);

      // Camera spherical coordinates (math Z-up!)
      this.yaw = -0.68;
      this.pitch = 0.46;
      this.distance = 11.5;
      this.fov = 560;
      this.panX = 0;
      this.panY = 0;
      this.projection = 'perspective'; // 'perspective' | 'ortho'
      this.currentPreset = 'iso';
      this._animRaf = null;

      // Visual settings
      this.colormap = 'aurora';
      this.showWireframe = true;
      this.showContours = true;
      this.opacity = 0.90;
      this.resolution = 34;
      this.autoRotate = false;
      this.sliceZ = null; // optional z-clipping ceiling
      this.params = { a: 1, b: 1, k: 1 };

      // Current scene geometry
      this.sceneMode = 'surface';
      this.sceneConfig = null;
      this.faces = [];   // { verts: [[x,y,z]...], color, stroke, alpha, normal, isDoubleSided }
      this.lines = [];   // { a, b, color, width, dash }
      this.points = [];  // { p, color, size, label }
      this.bounds = { min: [-3, -3, -3], max: [3, 3, 3] };

      // Interaction
      this.dragging = false;
      this.lastPtr = null;
      this.pinchDist = null;
      this._rafId = null;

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
      const w = Math.max(220, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
      }
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.fov = Math.min(w, h) * 1.15;
      this.render();
    }

    setProjection(mode) {
      this.projection = mode === 'ortho' ? 'ortho' : 'perspective';
      this.render();
    }

    setViewPreset(preset, instant) {
      const PRESETS = {
        iso:        { yaw: -0.68,           pitch: 0.46 },
        'iso-back': { yaw: Math.PI - 0.68,  pitch: 0.46 },
        top:        { yaw: 0,               pitch: 1.568 },
        bottom:     { yaw: 0,               pitch: -1.568 },
        front:      { yaw: 0,               pitch: 0.0 },
        back:       { yaw: Math.PI,         pitch: 0.0 },
        right:      { yaw: -Math.PI / 2,    pitch: 0.0 },
        left:       { yaw: Math.PI / 2,     pitch: 0.0 },
        side:       { yaw: -Math.PI / 2,    pitch: 0.0 }
      };
      const target = PRESETS[preset] || PRESETS.iso;
      this.currentPreset = preset || 'iso';
      this.setAutoRotate(false);
      if (this._animRaf) { cancelAnimationFrame(this._animRaf); this._animRaf = null; }

      if (instant || typeof requestAnimationFrame !== 'function') {
        this.yaw = target.yaw;
        this.pitch = target.pitch;
        this.panX = 0;
        this.panY = 0;
        this.render();
        return;
      }

      // Smooth shortest-angle cubic ease-out camera transition (240ms)
      const startYaw = this.yaw, startPitch = this.pitch, startPX = this.panX, startPY = this.panY;
      let dYaw = (target.yaw - startYaw) % (Math.PI * 2);
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const dPitch = target.pitch - startPitch;
      const t0 = performance.now();
      const dur = 240;

      const step = now => {
        const u = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - u, 3);
        this.yaw = startYaw + dYaw * ease;
        this.pitch = startPitch + dPitch * ease;
        this.panX = startPX * (1 - ease);
        this.panY = startPY * (1 - ease);
        this.render();
        if (u < 1) {
          this._animRaf = requestAnimationFrame(step);
        } else {
          this.yaw = target.yaw;
          this.pitch = target.pitch;
          this.panX = 0;
          this.panY = 0;
          this._animRaf = null;
          this.render();
        }
      };
      this._animRaf = requestAnimationFrame(step);
    }

    zoomBy(factor) {
      this.distance = Math.max(1.5, Math.min(220, this.distance * factor));
      this.render();
    }

    setAutoRotate(flag) {
      this.autoRotate = !!flag;
      if (this.autoRotate && !this._rafId) {
        const tick = () => {
          if (!this.autoRotate) { this._rafId = null; return; }
          this.yaw += 0.008;
          this.render();
          this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
      }
    }

    // Build scene based on config
    buildScene(cfg) {
      this.sceneConfig = cfg;
      this.sceneMode = cfg.mode || 'surface';
      this.faces = [];
      this.lines = [];
      this.points = [];

      if (this.sceneMode === 'surface') this._buildExplicitSurface(cfg);
      else if (this.sceneMode === 'parametric') this._buildParametricSurface(cfg);
      else if (this.sceneMode === 'curve') this._buildSpaceCurve(cfg);
      else if (this.sceneMode === 'implicit') this._buildImplicitSurface(cfg);
      else if (this.sceneMode === 'double-integral') this._buildDoubleIntegralSolid(cfg);
      else if (this.sceneMode === 'triple-integral') this._buildTripleIntegralRegion(cfg);
      else if (this.sceneMode === 'transform3d') this._buildTransform3D(cfg);

      this.render();
    }

    _buildExplicitSurface(cfg) {
      const exprText = String(cfg.expr || 'sin(sqrt(x^2+y^2))')
        .replace(/^\s*(?:z|[a-zA-Z]\s*\(\s*x\s*,\s*y\s*\))\s*[=＝]\s*/i, '')
        .trim();
      let fn;
      if (MF.FreeExpr && (cfg.scopeSnap || MF.FreeExpr.isCompoundExprText(exprText))) {
        fn = MF.FreeExpr.compileRealFn(exprText, cfg.scopeSnap);
      } else {
        try {
          fn = P.compileAST(P.parseExpr(exprText));
        } catch (e) {
          if (MF.FreeExpr) fn = MF.FreeExpr.compileRealFn(exprText, cfg.scopeSnap);
          else throw e;
        }
      }
      const xMin = Number(cfg.xMin ?? -3), xMax = Number(cfg.xMax ?? 3);
      const yMin = Number(cfg.yMin ?? -3), yMax = Number(cfg.yMax ?? 3);
      const N = Math.max(16, Math.min(54, this.resolution));
      const rawGrid = [];
      const finiteZs = [];

      for (let i = 0; i <= N; i++) {
        const row = [];
        const x = xMin + (xMax - xMin) * (i / N);
        for (let j = 0; j <= N; j++) {
          const y = yMin + (yMax - yMin) * (j / N);
          let z = fn(Object.assign({}, this.params, { x, y }));
          if (!Number.isFinite(z) || Math.abs(z) > 1e7) z = NaN;
          else finiteZs.push(z);
          row.push([x, y, z]);
        }
        rawGrid.push(row);
      }

      // Dynamic robust outlier guard (replaces hardcoded |z|>30 that tore holes in z=x^2+y^2!)
      let zCapLo = -Infinity, zCapHi = Infinity;
      if (finiteZs.length >= 16) {
        finiteZs.sort((a, b) => a - b);
        const p02 = finiteZs[Math.floor(finiteZs.length * 0.02)];
        const p98 = finiteZs[Math.min(finiteZs.length - 1, Math.floor(finiteZs.length * 0.98))];
        const spread = Math.max(p98 - p02, 1);
        zCapLo = p02 - 4 * spread;
        zCapHi = p98 + 4 * spread;
      }

      const grid = [];
      let zMin = Infinity, zMax = -Infinity;
      for (let i = 0; i <= N; i++) {
        const row = [];
        for (let j = 0; j <= N; j++) {
          const pt = rawGrid[i][j];
          let z = pt[2];
          if (!Number.isFinite(z) || z < zCapLo || z > zCapHi) z = NaN;
          else {
            if (z < zMin) zMin = z;
            if (z > zMax) zMax = z;
          }
          row.push([pt[0], pt[1], z]);
        }
        grid.push(row);
      }
      if (!Number.isFinite(zMin)) { zMin = -2; zMax = 2; }
      const zSpan = Math.max(1e-4, zMax - zMin);
      this.bounds = { min: [xMin, yMin, Math.min(0, zMin)], max: [xMax, yMax, Math.max(0.5, zMax)] };

      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const p00 = grid[i][j], p10 = grid[i + 1][j], p11 = grid[i + 1][j + 1], p01 = grid[i][j + 1];
          if (isNaN(p00[2]) || isNaN(p10[2]) || isNaN(p11[2]) || isNaN(p01[2])) continue;
          const zAvg = (p00[2] + p10[2] + p11[2] + p01[2]) * 0.25;
          if (this.sliceZ !== null && zAvg > this.sliceZ) continue;
          const t = (zAvg - zMin) / zSpan;
          const rgb = sampleColormap(this.colormap, t);
          const normal = norm3(cross3(sub3(p10, p00), sub3(p01, p00)));
          this.faces.push({
            verts: [p00, p10, p11, p01],
            rgb,
            normal,
            alpha: this.opacity,
            wire: this.showWireframe
          });
        }
      }

      // Projected contour lines onto floor z = zFloor
      if (this.showContours) {
        const zFloor = this.bounds.min[2];
        const levels = 7;
        for (let lv = 1; lv < levels; lv++) {
          const iso = zMin + (zMax - zMin) * (lv / levels);
          const col = sampleColormap(this.colormap, lv / levels);
          const strokeCol = `rgba(${col[0]},${col[1]},${col[2]},0.75)`;
          for (let i = 0; i < N; i++) {
            for (let j = 0; j < N; j++) {
              const p00 = grid[i][j], p10 = grid[i + 1][j], p11 = grid[i + 1][j + 1], p01 = grid[i][j + 1];
              if (isNaN(p00[2]) || isNaN(p10[2]) || isNaN(p11[2]) || isNaN(p01[2])) continue;
              const segs = [];
              const checkEdge = (a, b) => {
                if ((a[2] < iso) !== (b[2] < iso)) {
                  const k = (iso - a[2]) / (b[2] - a[2]);
                  segs.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, zFloor]);
                }
              };
              checkEdge(p00, p10); checkEdge(p10, p11); checkEdge(p11, p01); checkEdge(p01, p00);
              if (segs.length >= 2) {
                this.lines.push({ a: segs[0], b: segs[1], color: strokeCol, width: 1.25 });
              }
            }
          }
        }
      }

      // Optional 3D Tangent Plane & Normal Vector at (tx, ty)
      if (cfg.showTangent) {
        const x0 = Number(cfg.tx || 0.8), y0 = Number(cfg.ty || 0.6);
        const z0 = fn(Object.assign({}, this.params, { x: x0, y: y0 }));
        if (Number.isFinite(z0)) {
          const h = 1e-4;
          const fx = (fn(Object.assign({}, this.params, { x: x0 + h, y: y0 })) - fn(Object.assign({}, this.params, { x: x0 - h, y: y0 }))) / (2 * h);
          const fy = (fn(Object.assign({}, this.params, { x: x0, y: y0 + h })) - fn(Object.assign({}, this.params, { x: x0, y: y0 - h }))) / (2 * h);
          const r = (xMax - xMin) * 0.22;
          const corners = [
            [x0 - r, y0 - r, z0 - fx * r - fy * r],
            [x0 + r, y0 - r, z0 + fx * r - fy * r],
            [x0 + r, y0 + r, z0 + fx * r + fy * r],
            [x0 - r, y0 + r, z0 - fx * r + fy * r]
          ];
          const nVec = norm3([-fx, -fy, 1]);
          this.faces.push({
            verts: corners, rgb: [251, 191, 36], normal: nVec, alpha: 0.45, wire: true
          });
          const tip = [x0 + nVec[0] * 1.4, y0 + nVec[1] * 1.4, z0 + nVec[2] * 1.4];
          this.lines.push({ a: [x0, y0, z0], b: tip, color: '#fb7185', width: 3.2 });
          this.points.push({ p: [x0, y0, z0], color: '#fbbf24', size: 6, label: `P(${x0.toFixed(1)}, ${y0.toFixed(1)}, ${z0.toFixed(2)})` });
          this.points.push({ p: tip, color: '#fb7185', size: 4.5, label: '法向量 n' });
        }
      }
    }

    _buildParametricSurface(cfg) {
      const fx = P.compileAST(P.parseExpr(cfg.exprX || '(2 + 0.7*cos(v))*cos(u)'));
      const fy = P.compileAST(P.parseExpr(cfg.exprY || '(2 + 0.7*cos(v))*sin(u)'));
      const fz = P.compileAST(P.parseExpr(cfg.exprZ || '0.7*sin(v)'));
      const uMin = P.evalAST(P.parseExpr(String(cfg.uMin ?? '0')), {});
      const uMax = P.evalAST(P.parseExpr(String(cfg.uMax ?? '2*pi')), {});
      const vMin = P.evalAST(P.parseExpr(String(cfg.vMin ?? '0')), {});
      const vMax = P.evalAST(P.parseExpr(String(cfg.vMax ?? '2*pi')), {});
      const Nu = Math.max(20, Math.min(48, this.resolution + 4));
      const Nv = Math.max(16, Math.min(36, Math.round(this.resolution * 0.8)));

      const grid = [];
      let minB = [Infinity, Infinity, Infinity], maxB = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i <= Nu; i++) {
        const u = uMin + (uMax - uMin) * (i / Nu);
        const row = [];
        for (let j = 0; j <= Nv; j++) {
          const v = vMin + (vMax - vMin) * (j / Nv);
          const sc = Object.assign({}, this.params, { u, v });
          const pt = [fx(sc), fy(sc), fz(sc)];
          if (pt.every(Number.isFinite)) {
            for (let k = 0; k < 3; k++) {
              minB[k] = Math.min(minB[k], pt[k]);
              maxB[k] = Math.max(maxB[k], pt[k]);
            }
          }
          row.push(pt);
        }
        grid.push(row);
      }
      if (!Number.isFinite(minB[0])) { minB = [-3, -3, -3]; maxB = [3, 3, 3]; }
      this.bounds = { min: minB, max: maxB };
      const zSpan = Math.max(1e-4, maxB[2] - minB[2]);

      for (let i = 0; i < Nu; i++) {
        for (let j = 0; j < Nv; j++) {
          const p00 = grid[i][j], p10 = grid[i + 1][j], p11 = grid[i + 1][j + 1], p01 = grid[i][j + 1];
          if (!p00.every(Number.isFinite) || !p10.every(Number.isFinite) || !p11.every(Number.isFinite) || !p01.every(Number.isFinite)) continue;
          const zAvg = (p00[2] + p10[2] + p11[2] + p01[2]) * 0.25;
          const rgb = sampleColormap(this.colormap, (zAvg - minB[2]) / zSpan);
          const normal = norm3(cross3(sub3(p10, p00), sub3(p01, p00)));
          this.faces.push({ verts: [p00, p10, p11, p01], rgb, normal, alpha: this.opacity, wire: this.showWireframe });
        }
      }
    }

    _buildSpaceCurve(cfg) {
      const fx = P.compileAST(P.parseExpr(cfg.exprX || '2*cos(t)'));
      const fy = P.compileAST(P.parseExpr(cfg.exprY || '2*sin(t)'));
      const fz = P.compileAST(P.parseExpr(cfg.exprZ || '0.35*t'));
      const tMin = P.evalAST(P.parseExpr(String(cfg.tMin ?? '0')), {});
      const tMax = P.evalAST(P.parseExpr(String(cfg.tMax ?? '6*pi')), {});
      const N = 320;
      const pts = [];
      let minB = [Infinity, Infinity, Infinity], maxB = [-Infinity, -Infinity, -Infinity];

      for (let i = 0; i <= N; i++) {
        const t = tMin + (tMax - tMin) * (i / N);
        const sc = Object.assign({}, this.params, { t });
        const pt = [fx(sc), fy(sc), fz(sc)];
        if (pt.every(Number.isFinite)) {
          pts.push(pt);
          for (let k = 0; k < 3; k++) { minB[k] = Math.min(minB[k], pt[k]); maxB[k] = Math.max(maxB[k], pt[k]); }
        }
      }
      if (!pts.length) return;
      this.bounds = { min: minB.map(v => v - 0.6), max: maxB.map(v => v + 0.6) };

      for (let i = 0; i < pts.length - 1; i++) {
        const rgb = sampleColormap(this.colormap, i / (pts.length - 1));
        this.lines.push({ a: pts[i], b: pts[i + 1], color: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`, width: 3.4 });
        // Shadow onto XY plane
        this.lines.push({
          a: [pts[i][0], pts[i][1], this.bounds.min[2]],
          b: [pts[i + 1][0], pts[i + 1][1], this.bounds.min[2]],
          color: 'rgba(148,163,184,0.28)', width: 1.2
        });
      }

      // Frenet T, N, B frame at mid-curve (or cfg.frenetT)
      const idx = Math.max(2, Math.min(pts.length - 3, Math.floor((pts.length - 1) * (cfg.frenetPos ?? 0.55))));
      const p = pts[idx];
      const T = norm3(sub3(pts[idx + 1], pts[idx - 1]));
      const dT = sub3(sub3(pts[idx + 2], pts[idx]), sub3(pts[idx], pts[idx - 2]));
      const Nvec = norm3(dT);
      const Bvec = norm3(cross3(T, Nvec));
      const scale = Math.max(0.8, (maxB[0] - minB[0]) * 0.28);
      this.lines.push({ a: p, b: [p[0] + T[0] * scale, p[1] + T[1] * scale, p[2] + T[2] * scale], color: '#38bdf8', width: 3 });
      this.lines.push({ a: p, b: [p[0] + Nvec[0] * scale, p[1] + Nvec[1] * scale, p[2] + Nvec[2] * scale], color: '#34d399', width: 3 });
      this.lines.push({ a: p, b: [p[0] + Bvec[0] * scale, p[1] + Bvec[1] * scale, p[2] + Bvec[2] * scale], color: '#f472b6', width: 3 });
      this.points.push({ p, color: '#fbbf24', size: 6, label: 'Frenet 标架 (T, N, B)' });
    }

    // Marching Tetrahedra for Implicit Isosurface F(x,y,z) = 0 (also accepts LHS = RHS!)
    _buildImplicitSurface(cfg) {
      let cleanImp = String(cfg.expr || 'x^2 + y^2 + z^2 - 4').replace(/＝/g, '=').trim();
      if (cleanImp.includes('=')) {
        const parts = cleanImp.split('=');
        if (parts.length === 2 && parts[0].trim() && parts[1].trim()) {
          cleanImp = `(${parts[0].trim()}) - (${parts[1].trim()})`;
        }
      }
      const fn = P.compileAST(P.parseExpr(cleanImp));
      const R = Number(cfg.range ?? 3);
      const N = 18;
      const step = (2 * R) / N;
      this.bounds = { min: [-R, -R, -R], max: [R, R, R] };

      const vals = new Float32Array((N + 1) * (N + 1) * (N + 1));
      const idx = (i, j, k) => (i * (N + 1) + j) * (N + 1) + k;
      for (let i = 0; i <= N; i++) {
        const x = -R + i * step;
        for (let j = 0; j <= N; j++) {
          const y = -R + j * step;
          for (let k = 0; k <= N; k++) {
            const z = -R + k * step;
            vals[idx(i, j, k)] = fn(Object.assign({}, this.params, { x, y, z }));
          }
        }
      }

      const lerpPt = (p1, p2, v1, v2) => {
        const d = v2 - v1;
        const t = Math.abs(d) < 1e-10 ? 0.5 : Math.max(0, Math.min(1, -v1 / d));
        return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t, p1[2] + (p2[2] - p1[2]) * t];
      };

      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          for (let k = 0; k < N; k++) {
            const cp = CUBE_OFFSETS.map(o => [-R + (i + o[0]) * step, -R + (j + o[1]) * step, -R + (k + o[2]) * step]);
            const cv = CUBE_OFFSETS.map(o => vals[idx(i + o[0], j + o[1], k + o[2])]);

            for (const tet of CUBE_TETS) {
              const neg = [], pos = [];
              for (const vi of tet) {
                if (!Number.isFinite(cv[vi])) { neg.length = 0; pos.length = 0; break; }
                if (cv[vi] < 0) neg.push(vi); else pos.push(vi);
              }
              if (neg.length === 0 || pos.length === 0) continue;

              const addTri = (a, b, c) => {
                const nrm = norm3(cross3(sub3(b, a), sub3(c, a)));
                const zAvg = (a[2] + b[2] + c[2]) / 3;
                const rgb = sampleColormap(this.colormap, (zAvg + R) / (2 * R));
                this.faces.push({ verts: [a, b, c], rgb, normal: nrm, alpha: this.opacity, wire: this.showWireframe });
              };

              if (neg.length === 1 || pos.length === 1) {
                const solo = neg.length === 1 ? neg[0] : pos[0];
                const trio = neg.length === 1 ? pos : neg;
                const a = lerpPt(cp[solo], cp[trio[0]], cv[solo], cv[trio[0]]);
                const b = lerpPt(cp[solo], cp[trio[1]], cv[solo], cv[trio[1]]);
                const c = lerpPt(cp[solo], cp[trio[2]], cv[solo], cv[trio[2]]);
                addTri(a, b, c);
              } else {
                // 2 neg, 2 pos -> quad split into 2 tris
                const [n0, n1] = neg, [p0, p1] = pos;
                const q0 = lerpPt(cp[n0], cp[p0], cv[n0], cv[p0]);
                const q1 = lerpPt(cp[n0], cp[p1], cv[n0], cv[p1]);
                const q2 = lerpPt(cp[n1], cp[p1], cv[n1], cv[p1]);
                const q3 = lerpPt(cp[n1], cp[p0], cv[n1], cv[p0]);
                addTri(q0, q1, q2);
                addTri(q0, q2, q3);
              }
            }
          }
        }
      }
    }

    // Double integral curved-top prism visualizer
    _buildDoubleIntegralSolid(cfg) {
      const coord = cfg.coord || 'cartesian';
      const fn = P.compileAST(P.parseExpr(cfg.expr || '4 - x^2 - y^2'));
      const uLow = P.evalAST(P.parseExpr(String(cfg.uLow ?? '0')), {});
      const uHigh = P.evalAST(P.parseExpr(String(cfg.uHigh ?? '1')), {});
      const vLowFn = P.compileAST(P.parseExpr(String(cfg.vLow ?? '0')));
      const vHighFn = P.compileAST(P.parseExpr(String(cfg.vHigh ?? '1')));
      const Nu = 22, Nv = 22;

      const topGrid = [], botGrid = [];
      let minB = [Infinity, Infinity, 0], maxB = [-Infinity, -Infinity, 0.5];

      for (let i = 0; i <= Nu; i++) {
        const u = uLow + (uHigh - uLow) * (i / Nu);
        const uVar = coord === 'polar' ? 'theta' : 'x';
        const v0 = vLowFn({ [uVar]: u });
        const v1 = vHighFn({ [uVar]: u });
        const rowT = [], rowB = [];
        for (let j = 0; j <= Nv; j++) {
          const v = v0 + (v1 - v0) * (j / Nv);
          const x = coord === 'polar' ? v * Math.cos(u) : u;
          const y = coord === 'polar' ? v * Math.sin(u) : v;
          const z = fn({ x, y, r: v, theta: u });
          const zSafe = Number.isFinite(z) ? z : 0;
          rowT.push([x, y, zSafe]);
          rowB.push([x, y, 0]);
          minB = [Math.min(minB[0], x), Math.min(minB[1], y), Math.min(minB[2], zSafe)];
          maxB = [Math.max(maxB[0], x), Math.max(maxB[1], y), Math.max(maxB[2], zSafe)];
        }
        topGrid.push(rowT);
        botGrid.push(rowB);
      }
      this.bounds = { min: minB.map(v => v - 0.3), max: maxB.map(v => v + 0.3) };
      const zSpan = Math.max(1e-4, maxB[2] - minB[2]);

      // Top & bottom faces
      for (let i = 0; i < Nu; i++) {
        for (let j = 0; j < Nv; j++) {
          const t00 = topGrid[i][j], t10 = topGrid[i + 1][j], t11 = topGrid[i + 1][j + 1], t01 = topGrid[i][j + 1];
          const zAvg = (t00[2] + t10[2] + t11[2] + t01[2]) * 0.25;
          const rgb = sampleColormap(this.colormap, (zAvg - minB[2]) / zSpan);
          this.faces.push({
            verts: [t00, t10, t11, t01], rgb,
            normal: norm3(cross3(sub3(t10, t00), sub3(t01, t00))),
            alpha: 0.85, wire: true
          });
          // Base region D on z=0
          this.faces.push({
            verts: [botGrid[i][j], botGrid[i + 1][j], botGrid[i + 1][j + 1], botGrid[i][j + 1]],
            rgb: [56, 189, 248], normal: [0, 0, 1], alpha: 0.22, wire: false
          });
        }
      }
      // 4 side walls
      const addWall = (ptsT, ptsB) => {
        for (let k = 0; k < ptsT.length - 1; k++) {
          const v = [ptsB[k], ptsB[k + 1], ptsT[k + 1], ptsT[k]];
          this.faces.push({
            verts: v, rgb: [56, 189, 248],
            normal: norm3(cross3(sub3(v[1], v[0]), sub3(v[3], v[0]))),
            alpha: 0.32, wire: false
          });
        }
      };
      addWall(topGrid[0], botGrid[0]);
      addWall(topGrid[Nu], botGrid[Nu]);
      addWall(topGrid.map(r => r[0]), botGrid.map(r => r[0]));
      addWall(topGrid.map(r => r[Nv]), botGrid.map(r => r[Nv]));
    }

    // Triple integral 3D volume region Ω visualizer (Cartesian / Cylindrical / Spherical)
    _buildTripleIntegralRegion(cfg) {
      const coord = cfg.coord || 'spherical';
      const fIntegrand = P.compileAST(P.parseExpr(cfg.expr || 'x^2 + y^2 + z^2'));
      const b = cfg.bounds || {};
      const l1 = P.evalAST(P.parseExpr(String(b.l1 ?? '0')), {});
      const h1 = P.evalAST(P.parseExpr(String(b.h1 ?? (coord === 'cartesian' ? '1' : '2*pi'))), {});
      const l2Fn = P.compileAST(P.parseExpr(String(b.l2 ?? '0')));
      const h2Fn = P.compileAST(P.parseExpr(String(b.h2 ?? (coord === 'spherical' ? 'pi' : '1.5'))));
      const l3Fn = P.compileAST(P.parseExpr(String(b.l3 ?? '0')));
      const h3Fn = P.compileAST(P.parseExpr(String(b.h3 ?? '2')));

      const v1Name = coord === 'cartesian' ? 'x' : 'theta';
      const v2Name = coord === 'cartesian' ? 'y' : (coord === 'cylindrical' ? 'r' : 'phi');

      const mapPoint = (u, v, w) => {
        if (coord === 'cylindrical') return [v * Math.cos(u), v * Math.sin(u), w];
        if (coord === 'spherical') return [w * Math.sin(v) * Math.cos(u), w * Math.sin(v) * Math.sin(u), w * Math.cos(v)];
        return [u, v, w];
      };

      let minB = [Infinity, Infinity, Infinity], maxB = [-Infinity, -Infinity, -Infinity];
      const track = pt => {
        for (let k = 0; k < 3; k++) { minB[k] = Math.min(minB[k], pt[k]); maxB[k] = Math.max(maxB[k], pt[k]); }
      };

      const evalParam = (s1, s2, s3) => {
        const u = l1 + (h1 - l1) * s1;
        const vMin = l2Fn({ [v1Name]: u }), vMax = h2Fn({ [v1Name]: u });
        const v = vMin + (vMax - vMin) * s2;
        const wMin = l3Fn({ [v1Name]: u, [v2Name]: v }), wMax = h3Fn({ [v1Name]: u, [v2Name]: v });
        const w = wMin + (wMax - wMin) * s3;
        const pt = mapPoint(u, v, w);
        track(pt);
        return pt;
      };

      // Render outer boundary faces of Ω (s3 = 0, s3 = 1, s2 = 1, and cut caps if partial angle)
      const addShell = (fixAxis, fixVal, rgb, alpha) => {
        const N = 16;
        const grid = [];
        for (let i = 0; i <= N; i++) {
          const row = [];
          for (let j = 0; j <= N; j++) {
            const a = i / N, c = j / N;
            const pt = fixAxis === 3 ? evalParam(a, c, fixVal)
              : fixAxis === 2 ? evalParam(a, fixVal, c)
              : evalParam(fixVal, a, c);
            row.push(pt);
          }
          grid.push(row);
        }
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            const p00 = grid[i][j], p10 = grid[i + 1][j], p11 = grid[i + 1][j + 1], p01 = grid[i][j + 1];
            const areaCheck = Math.hypot(...cross3(sub3(p10, p00), sub3(p01, p00)));
            if (areaCheck < 1e-6) continue;
            this.faces.push({
              verts: [p00, p10, p11, p01],
              rgb,
              normal: norm3(cross3(sub3(p10, p00), sub3(p01, p00))),
              alpha,
              wire: true
            });
          }
        }
      };

      addShell(3, 1, [56, 189, 248], 0.34); // outer cap / top surface
      addShell(3, 0, [167, 139, 250], 0.25); // inner / bottom surface
      addShell(2, 1, [45, 212, 191], 0.24); // lateral wall
      if (coord === 'cartesian' || Math.abs((h1 - l1) - 2 * Math.PI) > 0.08) {
        addShell(1, 0, [251, 191, 36], 0.22);
        addShell(1, 1, [251, 191, 36], 0.22);
      }

      // Populate internal volumetric density points colored by f(x,y,z)
      const samples = [];
      let fMin = Infinity, fMax = -Infinity;
      const M = 6;
      for (let i = 0; i < M; i++) {
        for (let j = 0; j < M; j++) {
          for (let k = 0; k < M; k++) {
            const pt = evalParam((i + 0.5) / M, (j + 0.5) / M, (k + 0.5) / M);
            const r = Math.hypot(pt[0], pt[1]);
            const rho = Math.hypot(pt[0], pt[1], pt[2]);
            const fv = fIntegrand({ x: pt[0], y: pt[1], z: pt[2], r, rho, theta: Math.atan2(pt[1], pt[0]), phi: Math.acos(rho > 1e-8 ? pt[2] / rho : 1) });
            if (Number.isFinite(fv)) {
              fMin = Math.min(fMin, fv); fMax = Math.max(fMax, fv);
              samples.push({ pt, fv });
            }
          }
        }
      }
      const fSpan = Math.max(1e-4, fMax - fMin);
      for (const s of samples) {
        const rgb = sampleColormap('thermal', (s.fv - fMin) / fSpan);
        this.points.push({ p: s.pt, color: `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.85)`, size: 3.4 });
      }

      if (!Number.isFinite(minB[0])) { minB = [-2, -2, -2]; maxB = [2, 2, 2]; }
      this.bounds = { min: minB.map(v => v - 0.4), max: maxB.map(v => v + 0.4) };
    }

    // 3D Linear Transformation Cube Visualizer
    _buildTransform3D(cfg) {
      const M = cfg.matrix || [[1.5, 0.4, 0], [0, 1.2, 0.3], [0, 0, 1.1]];
      const t = cfg.t ?? 1;
      const A = [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? 1 : 0) + (M[i][j] - (i === j ? 1 : 0)) * t));
      const mul = v => [
        A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
        A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
        A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]
      ];

      // Reference unit cube wireframe
      const uVerts = CUBE_OFFSETS.map(o => [o[0], o[1], o[2]]);
      const cubeEdges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      for (const [a, b] of cubeEdges) {
        this.lines.push({ a: uVerts[a], b: uVerts[b], color: 'rgba(148,163,184,0.35)', width: 1.3, dash: [4, 4] });
      }

      // Transformed parallelepiped faces
      const tv = uVerts.map(mul);
      const quadDefs = [
        [0,1,2,3], [4,5,6,7], [0,1,5,4], [2,3,7,6], [1,2,6,5], [0,3,7,4]
      ];
      const faceCols = [[56,189,248],[45,212,191],[167,139,250],[251,191,36],[244,114,182],[96,165,250]];
      quadDefs.forEach((q, idx) => {
        const verts = q.map(i => tv[i]);
        this.faces.push({
          verts,
          rgb: faceCols[idx],
          normal: norm3(cross3(sub3(verts[1], verts[0]), sub3(verts[3], verts[0]))),
          alpha: 0.45,
          wire: true
        });
      });

      // Basis vectors i, j, k
      const o = [0, 0, 0];
      const e1 = mul([1, 0, 0]), e2 = mul([0, 1, 0]), e3 = mul([0, 0, 1]);
      this.lines.push({ a: o, b: e1, color: '#fb7185', width: 3.6 });
      this.lines.push({ a: o, b: e2, color: '#34d399', width: 3.6 });
      this.lines.push({ a: o, b: e3, color: '#38bdf8', width: 3.6 });
      this.points.push({ p: e1, color: '#fb7185', size: 5, label: 'Ae₁' });
      this.points.push({ p: e2, color: '#34d399', size: 5, label: 'Ae₂' });
      this.points.push({ p: e3, color: '#38bdf8', size: 5, label: 'Ae₃' });

      // Bounds
      let maxCoord = 2.2;
      tv.forEach(p => p.forEach(c => { maxCoord = Math.max(maxCoord, Math.abs(c) + 0.6); }));
      this.bounds = { min: [-maxCoord * 0.5, -maxCoord * 0.5, -maxCoord * 0.5], max: [maxCoord, maxCoord, maxCoord] };
    }

    // Project 3D math point (X, Y, Z-up) to 2D canvas screen + depth
    _project(p) {
      const cx = (this.bounds.min[0] + this.bounds.max[0]) * 0.5;
      const cy = (this.bounds.min[1] + this.bounds.max[1]) * 0.5;
      const cz = (this.bounds.min[2] + this.bounds.max[2]) * 0.5;
      const xSpan = Math.max(this.bounds.max[0] - this.bounds.min[0], 1e-4);
      const ySpan = Math.max(this.bounds.max[1] - this.bounds.min[1], 1e-4);
      const zSpan = Math.max(this.bounds.max[2] - this.bounds.min[2], 1e-4);
      const xyExtent = Math.max(xSpan, ySpan, 2);
      const extent = Math.max(xyExtent, zSpan, 2);
      // Keep tall explicit surfaces (e.g. z = x^2 + y^2 on [-6, 6] -> z up to 72) visually well-proportioned!
      const stretchZ = (this.sceneMode === 'surface' && zSpan > xyExtent * 2.2);
      const normXY = 5.4 / (stretchZ ? xyExtent : extent);
      const normZ = stretchZ ? (4.4 / zSpan) : normXY;

      // Normalized world coordinates centered at origin
      const wx = (p[0] - cx) * normXY;
      const wy = (p[1] - cy) * normXY;
      const wz = (p[2] - cz) * normZ;

      // Rotate around Z by yaw, then around X by pitch
      const cyw = Math.cos(this.yaw), syw = Math.sin(this.yaw);
      const x1 = wx * cyw - wy * syw;
      const y1 = wx * syw + wy * cyw;

      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const y2 = y1 * cp - wz * sp;
      const z2 = y1 * sp + wz * cp;

      // Camera sits at y_cam = -distance looking toward +y_cam
      const depth = this.distance + y2;
      const scale = this.projection === 'ortho'
        ? (this.fov / Math.max(1.5, this.distance))
        : (this.fov / Math.max(1.2, depth));
      return {
        x: this.width / 2 + this.panX + x1 * scale,
        y: this.height / 2 + this.panY - z2 * scale,
        depth,
        camNormalZ: y2
      };
    }

    render() {
      const ctx = this.ctx;
      if (!ctx) return;
      const isDark = this.opts.theme === 'dark';

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Subtle studio radial background
      const grad = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.45, 20,
        this.width * 0.5, this.height * 0.5, Math.max(this.width, this.height) * 0.72
      );
      if (isDark) {
        grad.addColorStop(0, '#111a2e');
        grad.addColorStop(1, '#070b14');
      } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Draw 3D bounding grid floor & coordinate axes
      this._draw3DAxesBox(ctx, isDark);

      // Collect all renderables into depth-sorted Painter queue
      const drawList = [];
      const lightDir1 = norm3([0.55, -0.45, 0.72]);
      const lightDir2 = norm3([-0.6, 0.5, 0.45]);

      for (const f of this.faces) {
        const proj = f.verts.map(v => this._project(v));
        const avgDepth = proj.reduce((s, p) => s + p.depth, 0) / proj.length;

        // Two-sided Blinn-Phong lighting
        const n = f.normal;
        const d1 = Math.abs(dot3(n, lightDir1));
        const d2 = Math.abs(dot3(n, lightDir2));
        const lit = 0.28 + 0.58 * d1 + 0.22 * d2;
        const spec = Math.pow(Math.max(0, d1), 16) * 48;
        const r = Math.min(255, Math.round(f.rgb[0] * lit + spec));
        const g = Math.min(255, Math.round(f.rgb[1] * lit + spec));
        const b = Math.min(255, Math.round(f.rgb[2] * lit + spec));

        drawList.push({
          kind: 'face',
          depth: avgDepth,
          proj,
          fill: `rgba(${r},${g},${b},${f.alpha})`,
          wire: f.wire,
          wireCol: isDark ? `rgba(15,23,42,${Math.min(0.45, f.alpha * 0.5)})` : `rgba(15,23,42,${Math.min(0.28, f.alpha * 0.35)})`
        });
      }

      for (const ln of this.lines) {
        const pa = this._project(ln.a);
        const pb = this._project(ln.b);
        drawList.push({
          kind: 'line',
          depth: (pa.depth + pb.depth) * 0.5 - 0.02,
          pa, pb,
          color: ln.color,
          width: ln.width || 2,
          dash: ln.dash || null
        });
      }

      for (const pt of this.points) {
        const pp = this._project(pt.p);
        drawList.push({
          kind: 'point',
          depth: pp.depth - 0.05,
          pp,
          color: pt.color,
          size: pt.size || 4,
          label: pt.label || null
        });
      }

      // Painter's sort: farthest first
      drawList.sort((a, b) => b.depth - a.depth);

      for (const item of drawList) {
        if (item.kind === 'face') {
          ctx.beginPath();
          ctx.moveTo(item.proj[0].x, item.proj[0].y);
          for (let i = 1; i < item.proj.length; i++) ctx.lineTo(item.proj[i].x, item.proj[i].y);
          ctx.closePath();
          ctx.fillStyle = item.fill;
          ctx.fill();
          if (item.wire) {
            ctx.strokeStyle = item.wireCol;
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        } else if (item.kind === 'line') {
          ctx.save();
          ctx.strokeStyle = item.color;
          ctx.lineWidth = item.width;
          if (item.dash) ctx.setLineDash(item.dash);
          ctx.beginPath();
          ctx.moveTo(item.pa.x, item.pa.y);
          ctx.lineTo(item.pb.x, item.pb.y);
          ctx.stroke();
          ctx.restore();
        } else if (item.kind === 'point') {
          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.arc(item.pp.x, item.pp.y, item.size, 0, Math.PI * 2);
          ctx.fill();
          if (item.label) {
            ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
            ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
            ctx.fillText(item.label, item.pp.x + 8, item.pp.y - 6);
          }
        }
      }

      // Foreground HUD axis legend
      this._drawAxisTriadHUD(ctx, isDark);
      ctx.restore();
    }

    _draw3DAxesBox(ctx, isDark) {
      const [x0, y0, z0] = this.bounds.min;
      const [x1, y1, z1] = this.bounds.max;
      const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.11)';

      ctx.save();
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;

      // Floor grid at z = z0
      const steps = 6;
      for (let i = 0; i <= steps; i++) {
        const tx = x0 + (x1 - x0) * (i / steps);
        const ty = y0 + (y1 - y0) * (i / steps);
        const a = this._project([tx, y0, z0]), b = this._project([tx, y1, z0]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        const c = this._project([x0, ty, z0]), d = this._project([x1, ty, z0]);
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      }

      // Main colored X, Y, Z axes anchored at box corner or origin
      const ox = (x0 <= 0 && x1 >= 0) ? 0 : x0;
      const oy = (y0 <= 0 && y1 >= 0) ? 0 : y0;
      const oz = (z0 <= 0 && z1 >= 0) ? 0 : z0;

      const axes = [
        { from: [x0, oy, oz], to: [x1 + (x1 - x0) * 0.08, oy, oz], color: '#fb7185', label: 'X' },
        { from: [ox, y0, oz], to: [ox, y1 + (y1 - y0) * 0.08, oz], color: '#34d399', label: 'Y' },
        { from: [ox, oy, z0], to: [ox, oy, z1 + (z1 - z0) * 0.1], color: '#38bdf8', label: 'Z' }
      ];
      for (const ax of axes) {
        const p0 = this._project(ax.from);
        const p1 = this._project(ax.to);
        ctx.strokeStyle = ax.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.fillStyle = ax.color;
        ctx.font = 'bold 12.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(ax.label, p1.x + 5, p1.y + 4);
      }

      // Min/Max numeric tick labels along bottom edges
      ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.78)' : 'rgba(51, 65, 85, 0.8)';
      ctx.font = '10px "Segoe UI", system-ui, sans-serif';
      const ticks = [
        { p: [x0, y0, z0], t: `(${x0.toFixed(1)}, ${y0.toFixed(1)}, ${z0.toFixed(1)})` },
        { p: [x1, y0, z0], t: `x=${x1.toFixed(1)}` },
        { p: [x0, y1, z0], t: `y=${y1.toFixed(1)}` },
        { p: [ox, oy, z1], t: `z=${z1.toFixed(1)}` }
      ];
      for (const tk of ticks) {
        const sp = this._project(tk.p);
        ctx.fillText(tk.t, sp.x + 4, sp.y + 11);
      }
      ctx.restore();
    }

    _drawAxisTriadHUD(ctx, isDark) {
      const cx = 42, cy = 44, r = 22;
      const cyw = Math.cos(this.yaw), syw = Math.sin(this.yaw);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const projDir = v => {
        const x1 = v[0] * cyw - v[1] * syw;
        const y1 = v[0] * syw + v[1] * cyw;
        const z2 = y1 * sp + v[2] * cp;
        return { x: cx + x1 * r, y: cy - z2 * r };
      };
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.82)';
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 23, 42, 0.16)';
      ctx.stroke();

      [
        { v: [1, 0, 0], c: '#fb7185', l: 'X' },
        { v: [0, 1, 0], c: '#34d399', l: 'Y' },
        { v: [0, 0, 1], c: '#38bdf8', l: 'Z' }
      ].forEach(d => {
        const p = projDir(d.v);
        ctx.strokeStyle = d.c; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = d.c; ctx.font = 'bold 10px sans-serif';
        ctx.fillText(d.l, p.x + (p.x >= cx ? 3 : -9), p.y + 3);
      });

      // Compact active camera angle + projection mode badge right next to XYZ compass
      const viewNames = {
        iso: '等轴视角', 'iso-back': '背面等轴', top: '俯视图 (XOY)', bottom: '仰视图 (底面)',
        front: '正视图 (XOZ)', back: '后视图', left: '左视图 (YOZ)', right: '右视图 (YOZ)', custom: '自由视角'
      };
      const projLbl = this.projection === 'ortho' ? '正交' : '透视';
      const badgeTxt = `${projLbl} · ${viewNames[this.currentPreset] || '自由视角'}`;
      ctx.font = '600 11px "Segoe UI", "Microsoft YaHei", sans-serif';
      const bw = ctx.measureText(badgeTxt).width + 16;
      const isCompact = this.width < 560;
      const bx = isCompact ? 12 : 80;
      const by = isCompact ? 80 : 32;
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.74)' : 'rgba(255, 255, 255, 0.86)';
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, 24, 12); else ctx.rect(bx, by, bw, 24);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isDark ? '#e0f2fe' : '#0f172a';
      ctx.fillText(badgeTxt, bx + 8, by + 15.5);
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
        this.dragButton = e.button;
        this.shiftDrag = e.shiftKey;
        this.lastPtr = getPos(e);
        this.setAutoRotate(false);
      });
      window.addEventListener('mouseup', () => { this.dragging = false; });
      el.addEventListener('mousemove', e => {
        if (!this.dragging || !this.lastPtr) return;
        const pos = getPos(e);
        const dx = pos.x - this.lastPtr.x;
        const dy = pos.y - this.lastPtr.y;
        if (this.shiftDrag || this.dragButton === 2) {
          this.panX += dx;
          this.panY += dy;
        } else {
          this.yaw += dx * 0.009;
          this.pitch = Math.max(-1.568, Math.min(1.568, this.pitch + dy * 0.009));
          this.currentPreset = 'custom';
        }
        this.lastPtr = pos;
        this.render();
      });
      el.addEventListener('contextmenu', e => e.preventDefault());
      el.addEventListener('wheel', e => {
        e.preventDefault();
        this.distance = Math.max(1.5, Math.min(220, this.distance * (e.deltaY > 0 ? 1.12 : 0.89)));
        this.render();
      }, { passive: false });

      // Mobile touch: 1-finger orbit, 2-finger pinch zoom
      el.addEventListener('touchstart', e => {
        this.setAutoRotate(false);
        const r = el.getBoundingClientRect();
        if (e.touches.length === 1) {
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
          const pos = { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
          this.yaw += (pos.x - this.lastPtr.x) * 0.011;
          this.pitch = Math.max(-1.568, Math.min(1.568, this.pitch + (pos.y - this.lastPtr.y) * 0.011));
          this.currentPreset = 'custom';
          this.lastPtr = pos;
          this.render();
        } else if (e.touches.length === 2 && this.pinchDist) {
          const d = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          this.distance = Math.max(1.5, Math.min(220, this.distance * (this.pinchDist / d)));
          this.pinchDist = d;
          this.render();
        }
      }, { passive: false });

      el.addEventListener('touchend', () => { this.dragging = false; this.pinchDist = null; });
    }

    exportPNG() {
      return this.canvas.toDataURL('image/png');
    }

    // Export current 3D surface geometry as standard Wavefront .OBJ mesh!
    exportOBJ() {
      const lines = ['# Exported by MathForge Studio (数绘工坊)', '# 3D Mathematical Model Mesh', 'o MathForgeModel'];
      let vIdx = 1;
      for (const f of this.faces) {
        const ids = [];
        for (const v of f.verts) {
          lines.push(`v ${v[0].toFixed(5)} ${v[1].toFixed(5)} ${v[2].toFixed(5)}`);
          ids.push(vIdx++);
        }
        lines.push('f ' + ids.join(' '));
      }
      return lines.join('\n');
    }
  }

  MF.Plot3D = Plot3DEngine;
})(typeof window !== 'undefined' ? window : globalThis);
