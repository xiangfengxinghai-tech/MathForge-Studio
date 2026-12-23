/**
 * MathForge Core — Free-Composition Mathematical Expression & Notebook Engine
 * Supports arbitrary combinations & nesting of:
 *   - Definite & indefinite integrals: int(f, x, a, b) / ∫(...)
 *   - Double integrals (variable bounds & polar): iint(f, x, a, b, y, c, d) / iint_polar(...)
 *   - Triple integrals (Cartesian / cylindrical / spherical): iiint(...) / iiint_cyl(...) / iiint_sph(...)
 *   - Symbolic & numerical derivatives (including Leibniz variable-limit integrals): diff(f, x [, n [, x0]])
 *   - Limits (finite / infinite / one-sided): lim(f, x, a [, dir])
 *   - Summations & products (finite & convergent infinite series): sum(f, k, a, b) / prod(...)
 *   - Arc length & solid of revolution volume: arclen(...) / volx(...)
 *   - Multi-line scratchpad: variable assignments, custom functions f(x)=..., ans carry-over
 *   - Equations (even containing integrals/sums!) & linear/nonlinear systems (separated by ';')
 *   - Arbitrary matrix & vector expressions: [[...]], [...], det, inv, trans, trace, rank, eye, dot, cross, norm, angle
 *   - Complex number arithmetic: a + b*i, exp(i*pi) + 1, conj, re, im, arg
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});
  const P = MF.Parser;

  // =========================================================================
  // 1. QUADRATURE NODES & NUMERIC HELPERS
  // =========================================================================

  const GL16_X = [
    -0.9894009349916499, -0.9445750230732326, -0.8656312023878318, -0.7554044083550030,
    -0.6178762444026438, -0.4580167776572274, -0.2816035507792589, -0.0950125098376374,
     0.0950125098376374,  0.2816035507792589,  0.4580167776572274,  0.6178762444026438,
     0.7554044083550030,  0.8656312023878318,  0.9445750230732326,  0.9894009349916499
  ];
  const GL16_W = [
    0.0271524594117541, 0.0622535239386479, 0.0951585116824928, 0.1246289712555339,
    0.1495959888165767, 0.1691565193950025, 0.1826034150449236, 0.1894506104550685,
    0.1894506104550685, 0.1826034150449236, 0.1691565193950025, 0.1495959888165767,
    0.1246289712555339, 0.0951585116824928, 0.0622535239386479, 0.0271524594117541
  ];
  const GL8_X = [
    -0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
     0.1834346424956498,  0.5255324099163290,  0.7966664774136267,  0.9602898564975363
  ];
  const GL8_W = [
    0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620,
    0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763
  ];

  function gl16Panel(fn, a, b) {
    const mid = 0.5 * (a + b);
    const half = 0.5 * (b - a);
    let s = 0;
    for (let i = 0; i < 16; i++) {
      const v = fn(mid + half * GL16_X[i]);
      if (Number.isFinite(v)) s += GL16_W[i] * v;
    }
    return half * s;
  }

  function adaptiveGL1D(fn, a, b, tol, depth) {
    tol = tol || 1e-10;
    depth = depth || 0;
    if (a === b) return 0;
    const mid = 0.5 * (a + b);
    const q1 = gl16Panel(fn, a, b);
    const q2 = gl16Panel(fn, a, mid) + gl16Panel(fn, mid, b);
    if (depth >= 7 || Math.abs(q2 - q1) <= tol * (1 + Math.abs(q2))) return q2;
    return adaptiveGL1D(fn, a, mid, tol * 0.5, depth + 1) + adaptiveGL1D(fn, mid, b, tol * 0.5, depth + 1);
  }

  function integrate1D(fn, a, b, fast) {
    if (a === b) return 0;
    let sign = 1;
    if (a > b) { const t = a; a = b; b = t; sign = -1; }
    if (!Number.isFinite(a) && !Number.isFinite(b)) {
      return sign * adaptiveGL1D(t => {
        const s = Math.tan(t), c = Math.cos(t);
        return fn(s) / (c * c);
      }, -Math.PI / 2 + 1e-6, Math.PI / 2 - 1e-6, fast ? 1e-6 : 1e-9, 0);
    }
    if (!Number.isFinite(b)) {
      return sign * adaptiveGL1D(t => {
        const u = 1 - t;
        return fn(a + t / u) / (u * u);
      }, 0, 1 - 1e-7, fast ? 1e-6 : 1e-9, 0);
    }
    if (!Number.isFinite(a)) {
      return sign * adaptiveGL1D(t => {
        const u = 1 - t;
        return fn(b - t / u) / (u * u);
      }, 0, 1 - 1e-7, fast ? 1e-6 : 1e-9, 0);
    }
    if (fast) {
      const panels = 4;
      const h = (b - a) / panels;
      let sum = 0;
      for (let p = 0; p < panels; p++) sum += gl16Panel(fn, a + p * h, a + (p + 1) * h);
      return sign * sum;
    }
    return sign * adaptiveGL1D(fn, a, b, 1e-10, 0);
  }

  function gl8Panels(fn, a, b, panels) {
    if (a === b) return 0;
    let sign = 1;
    if (a > b) { const t = a; a = b; b = t; sign = -1; }
    const h = (b - a) / panels;
    let total = 0;
    for (let p = 0; p < panels; p++) {
      const x0 = a + p * h;
      const mid = x0 + 0.5 * h;
      const half = 0.5 * h;
      let s = 0;
      for (let i = 0; i < 8; i++) {
        const v = fn(mid + half * GL8_X[i]);
        if (Number.isFinite(v)) s += GL8_W[i] * v;
      }
      total += half * s;
    }
    return sign * total;
  }

  function recognizeExact(val) {
    if (!Number.isFinite(val)) return null;
    if (MF.Calculus && MF.Calculus.recognizeExact) {
      const r = MF.Calculus.recognizeExact(val);
      if (r) return r;
    }
    if (Math.abs(val) < 1e-10) return '0';
    // Also check simple rational + rational*pi combinations like 2 + pi, pi - 1, etc.
    for (let d = 1; d <= 24; d++) {
      for (let k = -12; k <= 12; k++) {
        if (k === 0) continue;
        const rem = val - (k * Math.PI) / d;
        for (let dr = 1; dr <= 24; dr++) {
          const nr = Math.round(rem * dr);
          if (nr !== 0 && Math.abs(rem - nr / dr) < 1e-8) {
            const pTerm = formatCoefPi(k, d);
            const rTerm = dr === 1 ? String(Math.abs(nr)) : `\\frac{${Math.abs(nr)}}{${dr}}`;
            return nr > 0 ? `${pTerm} + ${rTerm}` : `${pTerm} - ${rTerm}`;
          }
        }
      }
    }
    return null;
  }

  function fmtExactAndApprox(val) {
    const numS = fmtNum(val);
    const ex = recognizeExact(val);
    return (ex && ex !== numS) ? `${ex} \\approx ${numS}` : numS;
  }

  function formatCoefPi(k, d) {
    const g = gcdInt(Math.abs(k), d);
    k /= g; d /= g;
    const sign = k < 0 ? '-' : '';
    const ak = Math.abs(k);
    const num = ak === 1 ? '\\pi' : `${ak}\\pi`;
    return d === 1 ? `${sign}${num}` : `${sign}\\frac{${num}}{${d}}`;
  }

  function gcdInt(a, b) {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  }

  function fmtNum(v) {
    if (!Number.isFinite(v)) return v > 0 ? '\\infty' : v < 0 ? '-\\infty' : '\\text{NaN}';
    if (Math.abs(v) < 1e-11) return '0';
    const r = Math.round(v);
    if (Math.abs(v - r) < 1e-9 && Math.abs(r) < 1e12) return String(r);
    return Number(v.toPrecision(10)).toString();
  }

  // =========================================================================
  // 2. POLYMORPHIC VALUE TYPES (REAL, COMPLEX, VECTOR, MATRIX)
  // =========================================================================

  function makeComplex(re, im) {
    re = Math.abs(re) < 1e-12 ? 0 : re;
    im = Math.abs(im) < 1e-12 ? 0 : im;
    if (im === 0) return re;
    return { __mf: 'complex', re, im };
  }
  function isComplex(v) { return !!(v && typeof v === 'object' && v.__mf === 'complex'); }
  function isVector(v) { return !!(v && typeof v === 'object' && v.__mf === 'vector'); }
  function isMatrix(v) { return !!(v && typeof v === 'object' && v.__mf === 'matrix'); }
  function isScalar(v) { return typeof v === 'number' || isComplex(v); }
  function toComplex(v) {
    if (isComplex(v)) return v;
    if (typeof v === 'number') return { __mf: 'complex', re: v, im: 0 };
    throw new Error('需要实数或复数标量');
  }
  function asReal(v, msg) {
    if (typeof v === 'number') return v;
    if (isComplex(v) && Math.abs(v.im) < 1e-9) return v.re;
    throw new Error(msg || '该运算需要实数值');
  }

  function valAdd(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a + b;
    if (isScalar(a) && isScalar(b)) {
      const ca = toComplex(a), cb = toComplex(b);
      return makeComplex(ca.re + cb.re, ca.im + cb.im);
    }
    if (isVector(a) && isVector(b)) {
      if (a.data.length !== b.data.length) throw new Error('向量维数不一致，无法相加');
      return { __mf: 'vector', data: a.data.map((x, i) => valAdd(x, b.data[i])) };
    }
    if (isMatrix(a) && isMatrix(b)) {
      if (a.rows.length !== b.rows.length || a.rows[0].length !== b.rows[0].length) {
        throw new Error('矩阵维度不一致，无法相加');
      }
      return { __mf: 'matrix', rows: a.rows.map((r, i) => r.map((x, j) => valAdd(x, b.rows[i][j]))) };
    }
    throw new Error('不同类型对象不能直接相加');
  }

  function valSub(a, b) {
    return valAdd(a, valNeg(b));
  }

  function valNeg(a) {
    if (typeof a === 'number') return -a;
    if (isComplex(a)) return makeComplex(-a.re, -a.im);
    if (isVector(a)) return { __mf: 'vector', data: a.data.map(valNeg) };
    if (isMatrix(a)) return { __mf: 'matrix', rows: a.rows.map(r => r.map(valNeg)) };
    throw new Error('无法取负');
  }

  function valMul(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a * b;
    if (isScalar(a) && isScalar(b)) {
      const ca = toComplex(a), cb = toComplex(b);
      return makeComplex(ca.re * cb.re - ca.im * cb.im, ca.re * cb.im + ca.im * cb.re);
    }
    if (isScalar(a) && isVector(b)) return { __mf: 'vector', data: b.data.map(x => valMul(a, x)) };
    if (isVector(a) && isScalar(b)) return { __mf: 'vector', data: a.data.map(x => valMul(x, b)) };
    if (isScalar(a) && isMatrix(b)) return { __mf: 'matrix', rows: b.rows.map(r => r.map(x => valMul(a, x))) };
    if (isMatrix(a) && isScalar(b)) return { __mf: 'matrix', rows: a.rows.map(r => r.map(x => valMul(x, b))) };
    if (isMatrix(a) && isMatrix(b)) {
      const m = a.rows.length, k = a.rows[0].length, k2 = b.rows.length, n = b.rows[0].length;
      if (k !== k2) throw new Error(`矩阵乘法维数不匹配：(${m}×${k}) 与 (${k2}×${n})`);
      const rows = [];
      for (let i = 0; i < m; i++) {
        const row = [];
        for (let j = 0; j < n; j++) {
          let s = 0;
          for (let t = 0; t < k; t++) s = valAdd(s, valMul(a.rows[i][t], b.rows[t][j]));
          row.push(s);
        }
        rows.push(row);
      }
      return { __mf: 'matrix', rows };
    }
    if (isMatrix(a) && isVector(b)) {
      const m = a.rows.length, k = a.rows[0].length;
      if (k !== b.data.length) throw new Error(`矩阵与向量维数不匹配：(${m}×${k}) · (${b.data.length})`);
      return {
        __mf: 'vector',
        data: a.rows.map(r => r.reduce((acc, x, j) => valAdd(acc, valMul(x, b.data[j])), 0))
      };
    }
    if (isVector(a) && isVector(b)) {
      if (a.data.length !== b.data.length) throw new Error('向量维数不一致，无法点乘');
      return a.data.reduce((acc, x, i) => valAdd(acc, valMul(x, b.data[i])), 0);
    }
    throw new Error('不支持该乘法组合');
  }

  function valDiv(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a / b;
    if (isScalar(a) && isScalar(b)) {
      const ca = toComplex(a), cb = toComplex(b);
      const d = cb.re * cb.re + cb.im * cb.im;
      if (d === 0) throw new Error('除数不能为 0');
      return makeComplex((ca.re * cb.re + ca.im * cb.im) / d, (ca.im * cb.re - ca.re * cb.im) / d);
    }
    if (isVector(a) && isScalar(b)) return { __mf: 'vector', data: a.data.map(x => valDiv(x, b)) };
    if (isMatrix(a) && isScalar(b)) return { __mf: 'matrix', rows: a.rows.map(r => r.map(x => valDiv(x, b))) };
    throw new Error('不支持该除法组合');
  }

  function complexExp(z) {
    const c = toComplex(z);
    const ea = Math.exp(c.re);
    return makeComplex(ea * Math.cos(c.im), ea * Math.sin(c.im));
  }
  function complexLn(z) {
    const c = toComplex(z);
    return makeComplex(Math.log(Math.hypot(c.re, c.im)), Math.atan2(c.im, c.re));
  }

  function valPow(a, b, useComplex) {
    if (typeof a === 'number' && typeof b === 'number') {
      if (a < 0 && Math.abs(b - Math.round(b)) > 1e-10) {
        if (!useComplex) {
          const rp = P.realPower(a, b);
          if (Number.isFinite(rp)) return rp;
          throw new MF.MathDomainError('负数在实数模式下不能开偶次方根（可切换顶部「复数」模式求复数根）');
        }
        return complexExp(valMul(b, complexLn(a)));
      }
      return Math.pow(a, b);
    }
    if (isScalar(a) && isScalar(b)) {
      if (typeof b === 'number' && Number.isInteger(b) && Math.abs(b) <= 50) {
        if (b === 0) return 1;
        let res = 1, base = b > 0 ? a : valDiv(1, a), e = Math.abs(b);
        while (e > 0) {
          if (e & 1) res = valMul(res, base);
          base = valMul(base, base);
          e >>= 1;
        }
        return res;
      }
      return complexExp(valMul(b, complexLn(a)));
    }
    if (isMatrix(a) && typeof b === 'number' && Number.isInteger(b)) {
      const n = a.rows.length;
      if (n !== a.rows[0].length) throw new MF.MathDomainError('只有方阵可以求幂');
      if (b === 0) return matEye(n);
      let base = b > 0 ? a : matInv(a);
      let e = Math.abs(b);
      let res = matEye(n);
      while (e > 0) {
        if (e & 1) res = valMul(res, base);
        base = valMul(base, base);
        e >>= 1;
      }
      return res;
    }
    throw new MF.MathDomainError('不支持该乘方组合');
  }

  // Matrix operations (bridged to BigInt exact MF.LinAlg when available!)
  function matToRealRows(M) {
    if (!isMatrix(M)) throw new MF.MathSyntaxError('需要矩阵参数，格式如 [[1,2],[3,4]]');
    return M.rows.map(r => r.map(x => asReal(x, '矩阵运算暂仅支持实数矩阵')));
  }
  function matEye(n) {
    const rows = [];
    for (let i = 0; i < n; i++) {
      const r = new Array(n).fill(0);
      r[i] = 1;
      rows.push(r);
    }
    return { __mf: 'matrix', rows };
  }
  function matTrans(M) {
    const A = M.rows;
    const m = A.length, n = A[0].length;
    const out = [];
    for (let j = 0; j < n; j++) {
      const row = [];
      for (let i = 0; i < m; i++) row.push(A[i][j]);
      out.push(row);
    }
    return { __mf: 'matrix', rows: out };
  }
  function matDet(M) {
    const A = matToRealRows(M);
    const n = A.length;
    if (n !== A[0].length) throw new MF.MathDomainError('行列式仅适用于方阵');
    if (MF.LinAlg && MF.LinAlg.exactDet && MF.LinAlg.parseMatrix) {
      try {
        const exact = MF.LinAlg.exactDet(MF.LinAlg.parseMatrix(A));
        return exact.toFloat();
      } catch (_) {}
    }
    const C = A.map(r => r.slice());
    let det = 1, swaps = 0;
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(C[r][c]) > Math.abs(C[piv][c])) piv = r;
      if (Math.abs(C[piv][c]) < 1e-12) return 0;
      if (piv !== c) { const tmp = C[c]; C[c] = C[piv]; C[piv] = tmp; swaps++; }
      det *= C[c][c];
      for (let r = c + 1; r < n; r++) {
        const f = C[r][c] / C[c][c];
        for (let j = c; j < n; j++) C[r][j] -= f * C[c][j];
      }
    }
    return swaps % 2 === 0 ? det : -det;
  }
  function matInv(M) {
    const A = matToRealRows(M);
    const n = A.length;
    if (n !== A[0].length) throw new MF.MathDomainError('逆矩阵仅适用于方阵');
    if (MF.LinAlg && MF.LinAlg.inverseWithSteps) {
      try {
        const res = MF.LinAlg.inverseWithSteps(A);
        if (!res.invertible) throw new MF.MathDomainError('矩阵奇异（行列式为 0），不存在逆矩阵');
        return {
          __mf: 'matrix',
          rows: res.inverse.map(r => r.map(f => f.toFloat())),
          exactFracRows: res.inverse
        };
      } catch (e) {
        if (e && e.isDomainError) throw e;
      }
    }
    const aug = A.map((r, i) => r.slice().concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(aug[r][c]) > Math.abs(aug[piv][c])) piv = r;
      if (Math.abs(aug[piv][c]) < 1e-11) throw new MF.MathDomainError('矩阵奇异（行列式为 0），不存在逆矩阵');
      if (piv !== c) { const t = aug[c]; aug[c] = aug[piv]; aug[piv] = t; }
      const d = aug[c][c];
      for (let j = 0; j < 2 * n; j++) aug[c][j] /= d;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = aug[r][c];
        for (let j = 0; j < 2 * n; j++) aug[r][j] -= f * aug[c][j];
      }
    }
    return { __mf: 'matrix', rows: aug.map(r => r.slice(n)) };
  }
  function matRank(M) {
    const A = matToRealRows(M);
    if (MF.LinAlg && MF.LinAlg.rrefCore && MF.LinAlg.parseMatrix) {
      try {
        return MF.LinAlg.rrefCore(MF.LinAlg.parseMatrix(A), null).rank;
      } catch (_) {}
    }
    const C = A.map(r => r.slice());
    const m = C.length, n = C[0].length;
    let rank = 0;
    for (let c = 0; c < n && rank < m; c++) {
      let piv = rank;
      for (let r = rank + 1; r < m; r++) if (Math.abs(C[r][c]) > Math.abs(C[piv][c])) piv = r;
      if (Math.abs(C[piv][c]) < 1e-10) continue;
      if (piv !== rank) { const t = C[rank]; C[rank] = C[piv]; C[piv] = t; }
      for (let r = rank + 1; r < m; r++) {
        const f = C[r][c] / C[rank][c];
        for (let j = c; j < n; j++) C[r][j] -= f * C[rank][j];
      }
      rank++;
    }
    return rank;
  }
  function matRref(M) {
    const A = matToRealRows(M);
    if (MF.LinAlg && MF.LinAlg.rrefCore && MF.LinAlg.parseMatrix) {
      const res = MF.LinAlg.rrefCore(MF.LinAlg.parseMatrix(A), null);
      return {
        __mf: 'matrix',
        rows: res.A.map(r => r.map(f => f.toFloat())),
        exactFracRows: res.A
      };
    }
    throw new Error('线性代数引擎未加载');
  }
  function matTrace(M) {
    const A = M.rows;
    if (A.length !== A[0].length) throw new Error('矩阵的迹仅适用于方阵');
    let s = 0;
    for (let i = 0; i < A.length; i++) s = valAdd(s, A[i][i]);
    return s;
  }

  function valueToLatex(val) {
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) return fmtNum(val);
      const exact = recognizeExact(val);
      if (exact) return exact;
      return fmtNum(val);
    }
    if (isComplex(val)) {
      const reS = Math.abs(val.re) < 1e-10 ? '' : (recognizeExact(val.re) || fmtNum(val.re));
      const absIm = Math.abs(val.im);
      const imMag = Math.abs(absIm - 1) < 1e-9 ? '' : (recognizeExact(absIm) || fmtNum(absIm));
      if (!reS) return `${val.im < 0 ? '-' : ''}${imMag}i`;
      return `${reS} ${val.im < 0 ? '-' : '+'} ${imMag}i`;
    }
    if (isVector(val)) {
      return `\\left[${val.data.map(valueToLatex).join(',\\; ')}\\right]`;
    }
    if (isMatrix(val)) {
      if (val.exactFracRows) {
        const body = val.exactFracRows.map(r => r.map(f => f.toLatex()).join(' & ')).join(' \\\\ ');
        return `\\begin{bmatrix}${body}\\end{bmatrix}`;
      }
      const body = val.rows.map(r => r.map(valueToLatex).join(' & ')).join(' \\\\ ');
      return `\\begin{bmatrix}${body}\\end{bmatrix}`;
    }
    return String(val);
  }

  function valueToPlain(val) {
    if (typeof val === 'number') return fmtNum(val);
    if (isComplex(val)) {
      const re = Math.abs(val.re) < 1e-10 ? 0 : val.re;
      const im = Math.abs(val.im) < 1e-10 ? 0 : val.im;
      if (re === 0) return `${fmtNum(im)}i`;
      return `${fmtNum(re)} ${im < 0 ? '-' : '+'} ${fmtNum(Math.abs(im))}i`;
    }
    if (isVector(val)) return '[' + val.data.map(valueToPlain).join(', ') + ']';
    if (isMatrix(val)) return '[' + val.rows.map(r => '[' + r.map(valueToPlain).join(', ') + ']').join(', ') + ']';
    return String(val);
  }

  // =========================================================================
  // 3. FREE-EXPRESSION NORMALIZER, TOKENIZER & PARSER
  // =========================================================================

  const FREE_KEYWORDS = new Set([
    // Compound calculus & analysis operators
    'iiint_cyl', 'iiint_sph', 'iiint', 'iint_polar', 'iint', 'int',
    'diffAt', 'diff', 'pd', 'lim', 'sum', 'prod', 'arclen', 'volx', 'solve',
    // Matrix / vector / complex
    'det', 'inv', 'rref', 'eigen', 'trans', 'transpose', 'trace', 'tr', 'rank', 'eye',
    'dot', 'cross', 'norm', 'angle', 'conj', 're', 'im', 'arg',
    // Standard functions
    'arcsin', 'arccos', 'arctan', 'asinh', 'acosh', 'atanh',
    'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinc',
    'log10', 'log2', 'log', 'lg', 'ln', 'exp',
    'sqrt', 'cbrt', 'root', 'abs', 'sign', 'sgn', 'floor', 'ceil', 'round',
    'max', 'min', 'pow', 'fact', 'nCr', 'nPr', 'gcd', 'lcm', 'deg', 'rad', 'mod', 'if',
    'mean', 'std', 'var'
  ]);

  // Unary math functions that also allow bare argument syntax like `sin x`, `sin^2(x)`, `lg 100`
  const BARE_ARG_FUNCS = new Set([
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinc',
    'arcsin', 'arccos', 'arctan', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
    'ln', 'lg', 'log10', 'log2', 'log', 'exp', 'sqrt', 'cbrt', 'abs'
  ]);

  const FREE_CONSTS = new Set(['pi', 'e', 'inf', 'oo', 'ans', 'NaN', 'undef']);
  const GREEK_WORDS = new Set([
    'theta', 'phi', 'varphi', 'rho', 'lambda', 'alpha', 'beta', 'gamma',
    'delta', 'epsilon', 'omega', 'sigma', 'tau', 'mu', 'nu', 'xi', 'eta', 'zeta'
  ]);

  const SPLIT_SORTED = Array.from(
    new Set([...FREE_KEYWORDS, ...FREE_CONSTS, ...GREEK_WORDS, 'mod'])
  ).sort((a, b) => b.length - a.length);

  function normalizeFreeInput(raw) {
    if (typeof raw !== 'string') return '';
    let s = raw.trim();
    const reps = [
      [/×/g, '*'], [/·/g, '*'], [/÷/g, '/'], [/[−–—]/g, '-'],
      [/（/g, '('], [/）/g, ')'], [/，/g, ','], [/；/g, ';'], [/＝/g, '='],
      [/：/g, ':'], [/？/g, '?'], [/≤/g, '<='], [/≥/g, '>='], [/≠/g, '!='],
      // Unicode big operators
      [/∭\s*\(/g, 'iiint('], [/∬\s*\(/g, 'iint('], [/∫\s*\(/g, 'int('],
      [/∑\s*\(/g, 'sum('], [/∏\s*\(/g, 'prod('],
      // Chinese natural operator aliases
      [/三重积分\s*\(/g, 'iiint('], [/二重积分\s*\(/g, 'iint('], [/定积分\s*\(/g, 'int('], [/积分\s*\(/g, 'int('],
      [/求导\s*\(/g, 'diff('], [/导数\s*\(/g, 'diff('], [/偏导\s*\(/g, 'pd('], [/极限\s*\(/g, 'lim('],
      [/求和\s*\(/g, 'sum('], [/连乘\s*\(/g, 'prod('],
      [/弧长\s*\(/g, 'arclen('], [/旋转体体积\s*\(/g, 'volx('],
      [/行列式\s*\(/g, 'det('], [/逆矩阵\s*\(/g, 'inv('], [/转置\s*\(/g, 'trans('],
      [/矩阵秩\s*\(/g, 'rank('], [/点积\s*\(/g, 'dot('], [/叉积\s*\(/g, 'cross('], [/模长\s*\(/g, 'norm('],
      [/立方根/g, 'cbrt'], [/三次根号/g, 'cbrt'], [/平方根/g, 'sqrt'], [/根号/g, 'sqrt'],
      [/绝对值/g, 'abs'], [/圆周率/g, 'pi'],
      [/负无穷/g, '-inf'], [/正无穷/g, 'inf'], [/无穷大/g, 'inf'], [/无穷/g, 'inf'],
      [/自然对数/g, 'ln'], [/对数/g, 'log'],
      // Symbols
      [/π/g, 'pi'], [/θ/g, 'theta'], [/[φϕ]/g, 'phi'], [/ρ/g, 'rho'], [/λ/g, 'lambda'],
      [/α/g, 'alpha'], [/β/g, 'beta'], [/γ/g, 'gamma'], [/ω/g, 'omega'], [/∞/g, 'inf'],
      [/⁰/g, '^0'], [/¹/g, '^1'], [/²/g, '^2'], [/³/g, '^3'], [/⁴/g, '^4'],
      [/⁵/g, '^5'], [/⁶/g, '^6'], [/⁷/g, '^7'], [/⁸/g, '^8'], [/⁹/g, '^9'],
      [/∛\s*\(/g, 'cbrt('], [/∛([a-zA-Z0-9_.]+)/g, 'cbrt($1)'],
      [/∜\s*\(/g, 'root(4,'],
      [/√\s*\(/g, 'sqrt('], [/√([a-zA-Z0-9_.]+)/g, 'sqrt($1)'],
      [/取余/g, ' mod '], [/％/g, '%'], [/\\bmod\b/g, ' mod '], [/\\lg\b/g, 'lg'],
      [/\*\*/g, '^']
    ];
    for (const [re, rep] of reps) s = s.replace(re, rep);
    return s;
  }

  function splitWordFree(word, knownNames) {
    if (knownNames && knownNames.has(word)) return [word];
    if (FREE_KEYWORDS.has(word) || FREE_CONSTS.has(word) || GREEK_WORDS.has(word)) return [word];
    if (/^[a-zA-Z]_[a-zA-Z0-9]+$/.test(word)) return [word];
    // Keep multi-char user-style identifiers if they contain underscore (e.g. my_var)
    if (word.includes('_')) return [word];
    const out = [];
    let i = 0;
    while (i < word.length) {
      const rest = word.slice(i);
      let matched = null;
      for (const kw of SPLIT_SORTED) {
        if (rest.startsWith(kw)) { matched = kw; break; }
      }
      if (matched) {
        out.push(matched);
        i += matched.length;
      } else {
        out.push(word[i]);
        i++;
      }
    }
    return out;
  }

  function tokenizeFree(input, knownNames) {
    const s = normalizeFreeInput(input);
    const raw = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let j = i, hasDot = false;
        while (j < s.length && (/[0-9]/.test(s[j]) || (s[j] === '.' && !hasDot))) {
          if (s[j] === '.') hasDot = true;
          j++;
        }
        j = P.scanSciExpEnd ? P.scanSciExpEnd(s, i, j) : j;
        const numStr = s.slice(i, j);
        const val = parseFloat(numStr);
        if (isNaN(val)) throw new MF.MathSyntaxError('无效数字: ' + numStr);
        raw.push({ type: 'num', value: val, raw: numStr });
        i = j;
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let j = i;
        while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++;
        const word = s.slice(i, j);
        let k = j;
        while (k < s.length && s[k] === ' ') k++;
        const followedByParen = s[k] === '(';
        if ((word === 'mod' || word === 'MOD') && !followedByParen) {
          raw.push({ type: 'op', value: 'mod' });
        } else if ((word === 'and' || word === 'AND') && !followedByParen) {
          raw.push({ type: 'logic', value: '&&' });
        } else if ((word === 'or' || word === 'OR') && !followedByParen) {
          raw.push({ type: 'logic', value: '||' });
        } else if (word === 'NaN' || word === 'undef') {
          raw.push({ type: 'ident', value: word });
        } else if (followedByParen && (FREE_KEYWORDS.has(word) || (knownNames && knownNames.has(word)) || /^[a-zA-Z][a-zA-Z0-9_]*$/.test(word) && !/^[0-9]/.test(word) && word.length <= 2)) {
          raw.push({ type: 'ident', value: word === 'varphi' ? 'phi' : word });
        } else {
          const parts = splitWordFree(word, knownNames);
          for (const p of parts) {
            if (p === 'mod' || p === 'MOD') raw.push({ type: 'op', value: 'mod' });
            else if (/^[0-9]+$/.test(p)) raw.push({ type: 'num', value: Number(p), raw: p });
            else raw.push({ type: 'ident', value: p === 'varphi' ? 'phi' : p });
          }
        }
        i = j;
        continue;
      }
      const two = s.slice(i, i + 2);
      if (two === '&&' || two === '||') {
        raw.push({ type: 'logic', value: two });
        i += 2;
        continue;
      }
      if (two === '<=' || two === '>=' || two === '==' || two === '!=') {
        raw.push({ type: 'cmp', value: two });
        i += 2;
        continue;
      }
      if (ch === '<' || ch === '>') {
        raw.push({ type: 'cmp', value: ch });
        i++;
        continue;
      }
      if ('+-*/^()[],|!?:%°'.includes(ch)) {
        raw.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      throw new MF.MathSyntaxError('无法识别的符号: "' + ch + '"');
    }

    // Insert implicit multiplication tokens (never split fn^exp from its argument like sin^2(x) or sin²x!)
    const tokens = [];
    let fnPowState = 0; // 0=none, 1=saw fn^, 2=inside fn^(...), 3=just ended exp
    let fnPowDepth = 0;
    for (let k = 0; k < raw.length; k++) {
      const cur = raw[k];
      let suppressMul = false;
      if (fnPowState === 3) {
        suppressMul = true;
        fnPowState = 0;
      }
      if (tokens.length > 0 && !suppressMul) {
        const prev = tokens[tokens.length - 1];
        const prevEndsValue =
          prev.type === 'num' ||
          (prev.type === 'ident' && !FREE_KEYWORDS.has(prev.value)) ||
          (prev.type === 'op' && (prev.value === ')' || prev.value === ']' || prev.value === '!' || prev.value === '%' || prev.value === '°'));
        const curStartsValue =
          cur.type === 'num' ||
          cur.type === 'ident' ||
          (cur.type === 'op' && (cur.value === '(' || cur.value === '['));
        // Do NOT insert '*' between identifier and '(' because ident(...) is a function call (handled in parser/eval!)
        const isCallForm = prev.type === 'ident' && cur.type === 'op' && cur.value === '(';
        if (prevEndsValue && curStartsValue && !isCallForm) {
          tokens.push({ type: 'op', value: '*' });
        }
      }
      if (fnPowState === 0 && cur.type === 'op' && cur.value === '^' && tokens.length > 0 && tokens[tokens.length - 1].type === 'ident' && BARE_ARG_FUNCS.has(tokens[tokens.length - 1].value)) {
        fnPowState = 1;
      } else if (fnPowState === 1) {
        if (cur.type === 'op' && cur.value === '(') { fnPowState = 2; fnPowDepth = 1; }
        else { fnPowState = 3; }
      } else if (fnPowState === 2) {
        if (cur.type === 'op' && cur.value === '(') fnPowDepth++;
        else if (cur.type === 'op' && cur.value === ')') {
          fnPowDepth--;
          if (fnPowDepth === 0) fnPowState = 3;
        }
      }
      tokens.push(cur);
    }
    return tokens;
  }

  function parseFreeExpr(input, knownNames) {
    const tokens = tokenizeFree(input, knownNames);
    if (!tokens.length) throw new MF.MathSyntaxError('表达式为空');
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseTernary() {
      let node = parseLogicOr();
      if (peek() && peek().type === 'op' && peek().value === '?') {
        consume();
        const t = parseTernary();
        if (!peek() || peek().value !== ':') throw new MF.MathSyntaxError('分段表达式缺少冒号 :');
        consume();
        const f = parseTernary();
        return { type: 'ternary', cond: node, thenExpr: t, elseExpr: f };
      }
      return node;
    }

    function parseLogicOr() {
      let left = parseLogicAnd();
      while (peek() && peek().type === 'logic' && peek().value === '||') {
        consume();
        const right = parseLogicAnd();
        left = { type: 'logic', op: '||', left, right };
      }
      return left;
    }

    function parseLogicAnd() {
      let left = parseCmp();
      while (peek() && peek().type === 'logic' && peek().value === '&&') {
        consume();
        const right = parseCmp();
        left = { type: 'logic', op: '&&', left, right };
      }
      return left;
    }

    function parseCmp() {
      const first = parseAdd();
      if (!(peek() && peek().type === 'cmp')) return first;
      const items = [first];
      const ops = [];
      while (peek() && peek().type === 'cmp') {
        ops.push(consume().value);
        items.push(parseAdd());
      }
      if (ops.length === 1) return { type: 'cmp', op: ops[0], left: items[0], right: items[1] };
      // Chained comparison a op1 b op2 c -> (a op1 b) && (b op2 c)
      let acc = { type: 'cmp', op: ops[0], left: items[0], right: items[1] };
      for (let k = 1; k < ops.length; k++) {
        acc = { type: 'logic', op: '&&', left: acc, right: { type: 'cmp', op: ops[k], left: items[k], right: items[k + 1] } };
      }
      return acc;
    }

    function parseAdd() {
      let left = parseMul();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMul();
        left = { type: 'bin', op, left, right };
      }
      return left;
    }

    function parseMul() {
      let left = parseUnary();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === 'mod')) {
        const op = consume().value;
        const right = parseUnary();
        left = { type: 'bin', op, left, right };
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const arg = parseUnary();
        return op === '-' ? { type: 'unary', op: '-', arg } : arg;
      }
      return parsePow();
    }

    function parsePow() {
      let base = parsePostfix();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        consume();
        const exp = parseUnary();
        return { type: 'bin', op: '^', left: base, right: exp };
      }
      return base;
    }

    function parsePostfix() {
      let node = parsePrimary();
      while (peek() && peek().type === 'op' && (peek().value === '!' || peek().value === '%' || peek().value === '°')) {
        const op = consume().value;
        if (op === '!') node = { type: 'call', name: 'fact', args: [node] };
        else if (op === '%') node = { type: 'percent', arg: node };
        else if (op === '°') node = { type: 'deg', arg: node };
      }
      return node;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new MF.MathSyntaxError('表达式不完整，请补全括号或数字');
      if (tok.type === 'num') {
        consume();
        return { type: 'num', value: tok.value, raw: tok.raw };
      }
      if (tok.type === 'ident') {
        consume();
        const name = tok.value;
        // Support sin^2(x), cos^2 x, sin²x
        let fnPower = null;
        if (BARE_ARG_FUNCS.has(name) && peek() && peek().type === 'op' && peek().value === '^') {
          consume();
          fnPower = parsePrimary();
        }
        if (peek() && peek().type === 'op' && peek().value === '(') {
          consume();
          const args = [];
          if (!peek() || peek().value !== ')') {
            args.push(parseTernary());
            while (peek() && peek().type === 'op' && peek().value === ',') {
              consume();
              args.push(parseTernary());
            }
          }
          if (!peek() || peek().value !== ')') throw new MF.MathSyntaxError(`函数 ${name}(...) 缺少右括号 )`);
          consume();
          const callNode = { type: 'call', name, args };
          return fnPower ? { type: 'bin', op: '^', left: callNode, right: fnPower } : callNode;
        }
        // Support bare unary function calls like `sin x`, `cos 2x`, `lg 100`, `sin^2 x`
        if (BARE_ARG_FUNCS.has(name)) {
          const nxt = peek();
          if (nxt && (nxt.type === 'num' || nxt.type === 'ident' || (nxt.type === 'op' && (nxt.value === '(' || nxt.value === '-' || nxt.value === '+')))) {
            const argNode = parseUnary();
            const callNode = { type: 'call', name, args: [argNode] };
            return fnPower ? { type: 'bin', op: '^', left: callNode, right: fnPower } : callNode;
          }
        }
        if (fnPower) throw new MF.MathSyntaxError(`函数 ${name}^... 缺少参数`);
        return { type: 'ident', name };
      }
      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const inner = parseTernary();
        if (!peek() || peek().value !== ')') throw new MF.MathSyntaxError('缺少右括号 )');
        consume();
        return inner;
      }
      if (tok.type === 'op' && tok.value === '[') {
        consume();
        const items = [];
        if (!peek() || peek().value !== ']') {
          items.push(parseTernary());
          while (peek() && peek().type === 'op' && peek().value === ',') {
            consume();
            items.push(parseTernary());
          }
        }
        if (!peek() || peek().value !== ']') throw new MF.MathSyntaxError('向量或矩阵缺少右方括号 ]');
        consume();
        return { type: 'list', items };
      }
      if (tok.type === 'op' && tok.value === '|') {
        consume();
        const inner = parseTernary();
        if (!peek() || peek().value !== '|') throw new MF.MathSyntaxError('绝对值缺少右侧竖线 |');
        consume();
        return { type: 'call', name: 'abs', args: [inner] };
      }
      throw new MF.MathSyntaxError('意外的符号: ' + tok.value);
    }

    const ast = parseTernary();
    if (pos < tokens.length) throw new MF.MathSyntaxError('表达式末尾有多余符号: ' + tokens[pos].value);
    return ast;
  }

  // =========================================================================
  // 4. FREE-EXPRESSION AST -> TEXTBOOK LATEX PRETTY-PRINTER
  // =========================================================================

  const GREEK_LATEX = {
    pi: '\\pi', inf: '\\infty', oo: '\\infty',
    theta: '\\theta', phi: '\\varphi', rho: '\\rho', lambda: '\\lambda',
    alpha: '\\alpha', beta: '\\beta', gamma: '\\gamma', delta: '\\delta',
    epsilon: '\\varepsilon', omega: '\\omega', sigma: '\\sigma', tau: '\\tau',
    mu: '\\mu', nu: '\\nu', xi: '\\xi', eta: '\\eta', zeta: '\\zeta'
  };

  function needsParens(node, parentOp, isRight) {
    if (!node) return false;
    if (node.type === 'bin') {
      if (parentOp === '^') return true;
      if ((parentOp === '*' || parentOp === '/') && (node.op === '+' || node.op === '-')) return true;
      if (parentOp === '-' && isRight && (node.op === '+' || node.op === '-')) return true;
    }
    if (node.type === 'unary' && parentOp === '^' && !isRight) return true;
    return false;
  }

  function freeAstToLatex(node) {
    if (!node) return '';
    if (node.type === 'num') return fmtNum(node.value);
    if (node.type === 'ident') {
      if (node.name === 'NaN' || node.name === 'undef') return '\\text{无定义}';
      if (GREEK_LATEX[node.name]) return GREEK_LATEX[node.name];
      if (node.name === 'ans') return '\\text{ans}';
      if (node.name.includes('_')) {
        const [b, sub] = node.name.split('_');
        return `${b}_{${sub}}`;
      }
      return node.name;
    }
    if (node.type === 'unary') {
      const a = freeAstToLatex(node.arg);
      return node.arg.type === 'bin' && (node.arg.op === '+' || node.arg.op === '-') ? `-\\left(${a}\\right)` : `-${a}`;
    }
    if (node.type === 'percent') {
      const a = freeAstToLatex(node.arg);
      return (node.arg.type === 'bin' ? `\\left(${a}\\right)` : a) + '\\%';
    }
    if (node.type === 'deg') {
      const a = freeAstToLatex(node.arg);
      return (node.arg.type === 'bin' ? `\\left(${a}\\right)` : a) + '^{\\circ}';
    }
    if (node.type === 'list') {
      if (node.items.length > 0 && node.items.every(it => it.type === 'list')) {
        const rows = node.items.map(r => r.items.map(freeAstToLatex).join(' & ')).join(' \\\\ ');
        return `\\begin{bmatrix}${rows}\\end{bmatrix}`;
      }
      return `\\left[${node.items.map(freeAstToLatex).join(',\\; ')}\\right]`;
    }
    if (node.type === 'cmp') {
      const m = { '<=': '\\le', '>=': '\\ge', '!=': '\\ne', '==': '=', '<': '<', '>': '>' };
      return `${freeAstToLatex(node.left)} ${m[node.op] || node.op} ${freeAstToLatex(node.right)}`;
    }
    if (node.type === 'logic') {
      const m = { '<=': '\\le', '>=': '\\ge', '!=': '\\ne', '==': '=', '<': '<', '>': '>' };
      const chain = [];
      function grab(n) {
        if (n && n.type === 'logic' && n.op === '&&') return grab(n.left) && grab(n.right);
        if (n && n.type === 'cmp') { chain.push(n); return true; }
        return false;
      }
      if (node.op === '&&' && grab(node) && chain.length >= 2) {
        let ok = true;
        for (let k = 1; k < chain.length; k++) {
          if (freeAstToPlain(chain[k - 1].right) !== freeAstToPlain(chain[k].left)) { ok = false; break; }
        }
        if (ok) {
          let out = freeAstToLatex(chain[0].left);
          for (const c of chain) out += ` ${m[c.op] || c.op} ${freeAstToLatex(c.right)}`;
          return out;
        }
      }
      const sep = node.op === '&&' ? ' \\land ' : ' \\lor ';
      return `${freeAstToLatex(node.left)}${sep}${freeAstToLatex(node.right)}`;
    }
    if (node.type === 'ternary') {
      const rows = [];
      let cur = node;
      while (cur && cur.type === 'ternary') {
        rows.push(`${freeAstToLatex(cur.thenExpr)}, & ${freeAstToLatex(cur.cond)}`);
        cur = cur.elseExpr;
      }
      const isUndef = cur && cur.type === 'ident' && (cur.name === 'NaN' || cur.name === 'undef');
      if (cur && !isUndef) rows.push(`${freeAstToLatex(cur)}, & \\text{其他}`);
      return `\\begin{cases} ${rows.join(' \\\\ ')} \\end{cases}`;
    }
    if (node.type === 'bin') {
      const { op, left, right } = node;
      if (op === '/') return `\\frac{${freeAstToLatex(left)}}{${freeAstToLatex(right)}}`;
      if (op === '^') {
        const l = needsParens(left, '^', false) ? `\\left(${freeAstToLatex(left)}\\right)` : freeAstToLatex(left);
        return `${l}^{${freeAstToLatex(right)}}`;
      }
      const l = needsParens(left, op, false) ? `\\left(${freeAstToLatex(left)}\\right)` : freeAstToLatex(left);
      const r = needsParens(right, op, true) ? `\\left(${freeAstToLatex(right)}\\right)` : freeAstToLatex(right);
      if (op === '*') {
        const needDot = right.type === 'num' || (left.type === 'list' || right.type === 'list') || (left.type === 'call' && ['int', 'iint', 'iiint', 'sum', 'prod'].includes(left.name));
        return needDot ? `${l} \\cdot ${r}` : `${l}${r}`;
      }
      if (op === 'mod') return `${l} \\bmod ${r}`;
      return `${l} ${op} ${r}`;
    }
    if (node.type === 'call') {
      const { name, args } = node;
      const a = i => (args[i] ? freeAstToLatex(args[i]) : '');
      if (name === 'int') {
        if (args.length === 2) return `\\int ${wrapSumArg(args[0])}\\,d${a(1)}`;
        if (args.length >= 4) return `\\int_{${a(2)}}^{${a(3)}} ${wrapSumArg(args[0])}\\,d${a(1)}`;
      }
      if (name === 'iint' && args.length >= 7) {
        return `\\int_{${a(2)}}^{${a(3)}}\\!\\!\\int_{${a(5)}}^{${a(6)}} ${wrapSumArg(args[0])}\\,d${a(4)}\\,d${a(1)}`;
      }
      if (name === 'iint_polar' && args.length >= 7) {
        return `\\int_{${a(2)}}^{${a(3)}}\\!\\!\\int_{${a(5)}}^{${a(6)}} ${wrapSumArg(args[0])}\\,r\\,d${a(4)}\\,d${a(1)}`;
      }
      if (name === 'iiint' && args.length >= 10) {
        return `\\int_{${a(2)}}^{${a(3)}}\\!\\!\\int_{${a(5)}}^{${a(6)}}\\!\\!\\int_{${a(8)}}^{${a(9)}} ${wrapSumArg(args[0])}\\,d${a(7)}\\,d${a(4)}\\,d${a(1)}`;
      }
      if (name === 'iiint_cyl' && args.length >= 10) {
        return `\\int_{${a(2)}}^{${a(3)}}\\!\\!\\int_{${a(5)}}^{${a(6)}}\\!\\!\\int_{${a(8)}}^{${a(9)}} ${wrapSumArg(args[0])}\\,r\\,d${a(7)}\\,d${a(4)}\\,d${a(1)}`;
      }
      if (name === 'iiint_sph' && args.length >= 10) {
        return `\\int_{${a(2)}}^{${a(3)}}\\!\\!\\int_{${a(5)}}^{${a(6)}}\\!\\!\\int_{${a(8)}}^{${a(9)}} ${wrapSumArg(args[0])}\\,\\rho^{2}\\sin\\varphi\\,d${a(7)}\\,d${a(4)}\\,d${a(1)}`;
      }
      if (name === 'diff') {
        const v = a(1) || 'x';
        const ord = args.length >= 3 && args[2].type === 'num' && args[2].value > 1 ? `^{${args[2].value}}` : '';
        const core = `\\frac{d${ord}}{d${v}${ord}}\\left(${a(0)}\\right)`;
        if (args.length >= 4) return `\\left.${core}\\right|_{${v}=${a(3)}}`;
        return core;
      }
      if (name === 'diffAt' && args.length >= 3) {
        return `\\left.\\frac{d}{d${a(1)}}\\left(${a(0)}\\right)\\right|_{${a(1)}=${a(2)}}`;
      }
      if (name === 'pd' && args.length >= 2) {
        return `\\frac{\\partial}{\\partial ${a(1)}}\\left(${a(0)}\\right)`;
      }
      if (name === 'lim' && args.length >= 3) {
        const dir = args[3] && args[3].type === 'num' ? (args[3].value > 0 ? '^{+}' : args[3].value < 0 ? '^{-}' : '') : '';
        return `\\lim_{${a(1)} \\to ${a(2)}${dir}} ${wrapSumArg(args[0])}`;
      }
      if (name === 'sum' && args.length >= 4) {
        return `\\sum_{${a(1)}=${a(2)}}^{${a(3)}} ${wrapSumArg(args[0])}`;
      }
      if (name === 'prod' && args.length >= 4) {
        return `\\prod_{${a(1)}=${a(2)}}^{${a(3)}} ${wrapSumArg(args[0])}`;
      }
      if (name === 'arclen' && args.length >= 4) {
        return `\\int_{${a(2)}}^{${a(3)}} \\sqrt{1 + \\left(\\frac{d}{d${a(1)}}(${a(0)})\\right)^{2}}\\,d${a(1)}`;
      }
      if (name === 'volx' && args.length >= 4) {
        return `\\pi\\int_{${a(2)}}^{${a(3)}} \\left(${a(0)}\\right)^{2}\\,d${a(1)}`;
      }
      if (name === 'sqrt' && args.length === 1) return `\\sqrt{${a(0)}}`;
      if (name === 'cbrt' && args.length === 1) return `\\sqrt[3]{${a(0)}}`;
      if (name === 'root' && args.length === 2) return `\\sqrt[${a(0)}]{${a(1)}}`;
      if (name === 'abs' && args.length === 1) return `\\left|${a(0)}\\right|`;
      if (name === 'fact' && args.length === 1) return `${args[0].type === 'bin' ? `\\left(${a(0)}\\right)` : a(0)}!`;
      if (name === 'exp' && args.length === 1) return `e^{${a(0)}}`;
      if (name === 'inv' && args.length === 1) return `${a(0)}^{-1}`;
      if ((name === 'trans' || name === 'transpose') && args.length === 1) return `${a(0)}^{T}`;
      if (name === 'det' && args.length === 1) return `\\det\\left(${a(0)}\\right)`;
      if (name === 'norm' && args.length === 1) return `\\left\\|${a(0)}\\right\\|`;
      if (name === 'dot' && args.length === 2) return `\\left(${a(0)}\\right) \\cdot \\left(${a(1)}\\right)`;
      if (name === 'cross' && args.length === 2) return `\\left(${a(0)}\\right) \\times \\left(${a(1)}\\right)`;
      if (name === 'nCr' && args.length === 2) return `C_{${a(0)}}^{${a(1)}}`;
      if (name === 'nPr' && args.length === 2) return `A_{${a(0)}}^{${a(1)}}`;
      if (name === 'conj' && args.length === 1) return `\\overline{${a(0)}}`;
      const std = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'ln', 'lg', 'log', 'det', 'max', 'min', 'gcd', 'lcm']);
      const fnName = name === 'log10' ? '\\lg' : (std.has(name) ? `\\${name}` : `\\operatorname{${name}}`);
      return `${fnName}\\left(${args.map(freeAstToLatex).join(', ')}\\right)`;
    }
    return '';
  }

  function wrapSumArg(node) {
    const tex = freeAstToLatex(node);
    if (node && node.type === 'bin' && (node.op === '+' || node.op === '-')) return `\\left(${tex}\\right)`;
    return tex;
  }

  function freeAstToPlain(node) {
    if (!node) return '';
    if (node.type === 'num') return node.raw !== undefined ? String(node.raw) : String(node.value);
    if (node.type === 'ident') return node.name;
    if (node.type === 'unary') return `(-(${freeAstToPlain(node.arg)}))`;
    if (node.type === 'percent') return `(${freeAstToPlain(node.arg)})%`;
    if (node.type === 'deg') return `(${freeAstToPlain(node.arg)})°`;
    if (node.type === 'bin') return `(${freeAstToPlain(node.left)} ${node.op} ${freeAstToPlain(node.right)})`;
    if (node.type === 'list') return '[' + node.items.map(freeAstToPlain).join(', ') + ']';
    if (node.type === 'cmp') return `(${freeAstToPlain(node.left)} ${node.op} ${freeAstToPlain(node.right)})`;
    if (node.type === 'logic') return `(${freeAstToPlain(node.left)} ${node.op} ${freeAstToPlain(node.right)})`;
    if (node.type === 'ternary') return `(${freeAstToPlain(node.cond)} ? ${freeAstToPlain(node.thenExpr)} : ${freeAstToPlain(node.elseExpr)})`;
    if (node.type === 'call') return `${node.name}(${node.args.map(freeAstToPlain).join(', ')})`;
    return '';
  }

  function astHasImaginary(node) {
    if (!node) return false;
    if (node.type === 'ident') return node.name === 'i';
    if (node.type === 'unary' || node.type === 'percent' || node.type === 'deg') return astHasImaginary(node.arg);
    if (node.type === 'bin' || node.type === 'cmp' || node.type === 'logic') return astHasImaginary(node.left) || astHasImaginary(node.right);
    if (node.type === 'ternary') return astHasImaginary(node.cond) || astHasImaginary(node.thenExpr) || astHasImaginary(node.elseExpr);
    if (node.type === 'list') return node.items.some(astHasImaginary);
    if (node.type === 'call') return node.args.some(astHasImaginary);
    return false;
  }

  function collectFreeVars(node, bound, out, knownFuncs) {
    bound = bound || new Set();
    out = out || new Set();
    knownFuncs = knownFuncs || new Set();
    if (!node) return out;
    if (node.type === 'ident') {
      if (!bound.has(node.name) && !FREE_CONSTS.has(node.name) && node.name !== 'i') {
        out.add(node.name);
      }
      return out;
    }
    if (node.type === 'unary' || node.type === 'percent' || node.type === 'deg') return collectFreeVars(node.arg, bound, out, knownFuncs);
    if (node.type === 'bin' || node.type === 'cmp' || node.type === 'logic') {
      collectFreeVars(node.left, bound, out, knownFuncs);
      collectFreeVars(node.right, bound, out, knownFuncs);
      return out;
    }
    if (node.type === 'ternary') {
      collectFreeVars(node.cond, bound, out, knownFuncs);
      collectFreeVars(node.thenExpr, bound, out, knownFuncs);
      collectFreeVars(node.elseExpr, bound, out, knownFuncs);
      return out;
    }
    if (node.type === 'list') {
      node.items.forEach(it => collectFreeVars(it, bound, out, knownFuncs));
      return out;
    }
    if (node.type === 'call') {
      const { name, args } = node;
      if ((name === 'int' || name === 'sum' || name === 'prod' || name === 'arclen' || name === 'volx') && args.length >= 2) {
        const vName = args[1].type === 'ident' ? args[1].name : 'x';
        const innerB = new Set(bound); innerB.add(vName);
        collectFreeVars(args[0], innerB, out, knownFuncs);
        for (let k = 2; k < args.length; k++) collectFreeVars(args[k], bound, out, knownFuncs);
        return out;
      }
      if ((name === 'iint' || name === 'iint_polar') && args.length >= 7) {
        const v1 = args[1].name || 'x', v2 = args[4].name || 'y';
        const b1 = new Set(bound); b1.add(v1);
        const b2 = new Set(b1); b2.add(v2);
        collectFreeVars(args[0], b2, out, knownFuncs);
        collectFreeVars(args[2], bound, out, knownFuncs); collectFreeVars(args[3], bound, out, knownFuncs);
        collectFreeVars(args[5], b1, out, knownFuncs); collectFreeVars(args[6], b1, out, knownFuncs);
        return out;
      }
      if ((name === 'iiint' || name === 'iiint_cyl' || name === 'iiint_sph') && args.length >= 10) {
        const v1 = args[1].name || 'x', v2 = args[4].name || 'y', v3 = args[7].name || 'z';
        const b1 = new Set(bound); b1.add(v1);
        const b2 = new Set(b1); b2.add(v2);
        const b3 = new Set(b2); b3.add(v3);
        collectFreeVars(args[0], b3, out, knownFuncs);
        collectFreeVars(args[2], bound, out, knownFuncs); collectFreeVars(args[3], bound, out, knownFuncs);
        collectFreeVars(args[5], b1, out, knownFuncs); collectFreeVars(args[6], b1, out, knownFuncs);
        collectFreeVars(args[8], b2, out, knownFuncs); collectFreeVars(args[9], b2, out, knownFuncs);
        return out;
      }
      if ((name === 'diff' || name === 'diffAt' || name === 'pd') && args.length >= 2) {
        const vName = args[1].name || 'x';
        const hasAt = (name === 'diff' && args.length >= 4) || (name === 'diffAt' && args.length >= 3);
        if (hasAt) {
          const b1 = new Set(bound); b1.add(vName);
          collectFreeVars(args[0], b1, out, knownFuncs);
          collectFreeVars(args[name === 'diff' ? 3 : 2], bound, out, knownFuncs);
        } else {
          collectFreeVars(args[0], bound, out, knownFuncs);
        }
        return out;
      }
      if (name === 'lim' && args.length >= 3) {
        const vName = args[1].name || 'x';
        const b1 = new Set(bound); b1.add(vName);
        collectFreeVars(args[0], b1, out, knownFuncs);
        collectFreeVars(args[2], bound, out, knownFuncs);
        return out;
      }
      if (!FREE_KEYWORDS.has(name) && name !== 'C' && name !== 'A' && !knownFuncs.has(name) && !bound.has(name) && !FREE_CONSTS.has(name) && args.length === 1) {
        out.add(name);
      }
      args.forEach(a => collectFreeVars(a, bound, out, knownFuncs));
      return out;
    }
    return out;
  }

  function hasCompoundOperator(node) {
    if (!node) return false;
    if (node.type === 'call') {
      if (['int', 'iint', 'iint_polar', 'iiint', 'iiint_cyl', 'iiint_sph', 'diff', 'diffAt', 'pd', 'lim', 'sum', 'prod', 'arclen', 'volx', 'det', 'inv', 'rref', 'eigen', 'trans', 'transpose', 'trace', 'tr', 'rank', 'dot', 'cross', 'norm', 'angle'].includes(node.name)) {
        return true;
      }
      return node.args.some(hasCompoundOperator);
    }
    if (node.type === 'list') return true;
    if (node.type === 'unary' || node.type === 'percent' || node.type === 'deg') return hasCompoundOperator(node.arg);
    if (node.type === 'bin' || node.type === 'cmp' || node.type === 'logic') return hasCompoundOperator(node.left) || hasCompoundOperator(node.right);
    if (node.type === 'ternary') return hasCompoundOperator(node.cond) || hasCompoundOperator(node.thenExpr) || hasCompoundOperator(node.elseExpr);
    return false;
  }

  // =========================================================================
  // 5. CORE EVALUATOR WITH NESTED OPERATORS & STEP-BY-STEP TRACE
  // =========================================================================

  function factorial(n) {
    if (!Number.isFinite(n) || n < 0 || Math.abs(n - Math.round(n)) > 1e-9 || n > 170) {
      throw new Error('阶乘仅支持 0 到 170 之间的非负整数');
    }
    let r = 1;
    for (let k = 2; k <= Math.round(n); k++) r *= k;
    return r;
  }

  function evalFreeNode(node, scope, ctx) {
    if (!node) return NaN;
    if (node.type === 'num') return node.value;

    if (node.type === 'ident') {
      const name = node.name;
      if (Object.prototype.hasOwnProperty.call(scope.vars, name)) return scope.vars[name];
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (name === 'inf' || name === 'oo') return Infinity;
      if (name === 'NaN' || name === 'undef') return NaN;
      if (name === 'i') return makeComplex(0, 1);
      if (name === 'ans') {
        if (scope.vars.ans !== undefined) return scope.vars.ans;
        throw new Error('尚无上一行结果 ans');
      }
      throw new Error(`未定义的变量: ${name}`);
    }

    if (node.type === 'unary') {
      return valNeg(evalFreeNode(node.arg, scope, ctx));
    }

    if (node.type === 'percent') {
      return valDiv(evalFreeNode(node.arg, scope, ctx), 100);
    }

    if (node.type === 'deg') {
      const v = evalFreeNode(node.arg, scope, ctx);
      const isDeg = ctx && ctx.angleMode === 'DEG';
      return isDeg ? v : valMul(v, Math.PI / 180);
    }

    if (node.type === 'list') {
      const vals = node.items.map(it => evalFreeNode(it, scope, ctx));
      if (vals.length > 0 && vals.every(isVector)) {
        const cols = vals[0].data.length;
        if (vals.some(v => v.data.length !== cols)) throw new MF.MathSyntaxError('矩阵各行的列数必须相同');
        return { __mf: 'matrix', rows: vals.map(v => v.data) };
      }
      return { __mf: 'vector', data: vals };
    }

    if (node.type === 'cmp') {
      const l = asReal(evalFreeNode(node.left, scope, ctx));
      const r = asReal(evalFreeNode(node.right, scope, ctx));
      if (node.op === '<') return l < r ? 1 : 0;
      if (node.op === '>') return l > r ? 1 : 0;
      if (node.op === '<=') return l <= r ? 1 : 0;
      if (node.op === '>=') return l >= r ? 1 : 0;
      if (node.op === '==') return Math.abs(l - r) < 1e-9 ? 1 : 0;
      if (node.op === '!=') return Math.abs(l - r) >= 1e-9 ? 1 : 0;
      return 0;
    }

    if (node.type === 'logic') {
      const l = asReal(evalFreeNode(node.left, scope, ctx));
      if (node.op === '&&') return l !== 0 ? (asReal(evalFreeNode(node.right, scope, ctx)) !== 0 ? 1 : 0) : 0;
      if (node.op === '||') return l !== 0 ? 1 : (asReal(evalFreeNode(node.right, scope, ctx)) !== 0 ? 1 : 0);
      return 0;
    }

    if (node.type === 'ternary') {
      const c = asReal(evalFreeNode(node.cond, scope, ctx));
      return c !== 0 ? evalFreeNode(node.thenExpr, scope, ctx) : evalFreeNode(node.elseExpr, scope, ctx);
    }

    if (node.type === 'bin') {
      const l = evalFreeNode(node.left, scope, ctx);
      // Calculator-style contextual percent: 100 + 15% = 115, 100 - 15% = 85
      if ((node.op === '+' || node.op === '-') && node.right.type === 'percent' && node.left.type !== 'percent') {
        const pct = evalFreeNode(node.right.arg, scope, ctx);
        const factor = node.op === '+' ? valAdd(1, valDiv(pct, 100)) : valSub(1, valDiv(pct, 100));
        return valMul(l, factor);
      }
      const r = evalFreeNode(node.right, scope, ctx);
      if (node.op === '+') return valAdd(l, r);
      if (node.op === '-') return valSub(l, r);
      if (node.op === '*') return valMul(l, r);
      if (node.op === '/') {
        if (typeof r === 'number' && r === 0) throw new MF.MathDomainError('除数不能为 0');
        return valDiv(l, r);
      }
      if (node.op === 'mod') {
        const ra = asReal(l), rb = asReal(r);
        if (rb === 0) throw new MF.MathDomainError('取余的除数不能为 0');
        return P.mathMod(ra, rb);
      }
      if (node.op === '^') return valPow(l, r, !!(ctx && ctx.complexMode));
    }

    if (node.type === 'call') {
      return evalCall(node, scope, ctx);
    }
    throw new MF.MathSyntaxError('无法求值的语法节点');
  }

  function childCtx(ctx) {
    return {
      trace: null,
      depth: (ctx ? ctx.depth : 0) + 1,
      fast: ctx ? ctx.fast : false,
      angleMode: (ctx && ctx.angleMode) || 'RAD',
      complexMode: !!(ctx && ctx.complexMode)
    };
  }

  function radChildCtx(ctx) {
    return {
      trace: null,
      depth: (ctx ? ctx.depth : 0) + 1,
      fast: ctx ? ctx.fast : false,
      angleMode: 'RAD',
      complexMode: !!(ctx && ctx.complexMode)
    };
  }

  function withVar(scope, varName, val) {
    const nextVars = Object.assign({}, scope.vars);
    nextVars[varName] = val;
    return { vars: nextVars, funcs: scope.funcs };
  }

  function evalRealSub(node, scope, ctx) {
    return asReal(evalFreeNode(node, scope, childCtx(ctx)));
  }

  function evalCall(node, scope, ctx) {
    const { name, args } = node;
    const record = ctx && ctx.trace && ctx.depth === 0;

    // 1) User-defined function
    if (scope.funcs && Object.prototype.hasOwnProperty.call(scope.funcs, name)) {
      const fnDef = scope.funcs[name];
      if (args.length !== fnDef.params.length) {
        throw new Error(`自定义函数 ${name}(${fnDef.params.join(',')}) 需要 ${fnDef.params.length} 个参数`);
      }
      const nextVars = Object.assign({}, scope.vars);
      fnDef.params.forEach((p, idx) => {
        nextVars[p] = evalFreeNode(args[idx], scope, childCtx(ctx));
      });
      return evalFreeNode(fnDef.ast, { vars: nextVars, funcs: scope.funcs }, childCtx(ctx));
    }

    // 2) Definite / Indefinite integral: int(expr, v, a, b)
    if (name === 'int') {
      if (args.length < 4) throw new MF.MathSyntaxError('定积分格式：∫(被积函数, 变量, 下限, 上限)，例如 ∫(sin(x), x, 0, π)');
      const vName = args[1].type === 'ident' ? args[1].name : 'x';
      const subC = radChildCtx(ctx);
      const a = asReal(evalFreeNode(args[2], scope, subC));
      const b = asReal(evalFreeNode(args[3], scope, subC));
      let exactNote = '';
      let val;
      // Fast exact symbolic check for elementary integrand
      if (!hasCompoundOperator(args[0]) && MF.Calculus && MF.Calculus.integrateAST && Number.isFinite(a) && Number.isFinite(b) && Object.keys(scope.funcs || {}).length === 0) {
        try {
          let exprStr = freeAstToPlain(args[0]);
          let pAst = P.simplify(P.parseExpr(exprStr));
          for (const [k, kv] of Object.entries(scope.vars)) {
            if (k !== vName && typeof kv === 'number' && Number.isFinite(kv)) {
              pAst = P.substitute(pAst, k, P.N(kv));
            }
          }
          pAst = P.simplify(pAst);
          const anti = MF.Calculus.integrateAST(pAst, vName, null, 0);
          if (anti) {
            const Fb = P.evalAST(anti, { [vName]: b }, { angleMode: 'RAD' });
            const Fa = P.evalAST(anti, { [vName]: a }, { angleMode: 'RAD' });
            const numCheck = integrate1D(x => asReal(evalFreeNode(args[0], withVar(scope, vName, x), subC)), a, b, true);
            if (Number.isFinite(Fb) && Number.isFinite(Fa) && Math.abs((Fb - Fa) - numCheck) < 1e-5 * (1 + Math.abs(numCheck))) {
              val = Fb - Fa;
              exactNote = `原函数 $F(${vName}) = ${P.astToLatex(P.simplify(anti))}$，由牛顿-莱布尼茨公式 $F(${fmtNum(b)}) - F(${fmtNum(a)})$ 得`;
            }
          }
        } catch (_) {}
      }
      if (val === undefined) {
        val = integrate1D(x => asReal(evalFreeNode(args[0], withVar(scope, vName, x), subC)), a, b, ctx && ctx.fast);
        exactNote = '采用自适应 16 阶高斯-勒让德高精度数值积分（弧度制）求得';
        if (ctx) ctx.usedNumericFallback = true;
      }
      if (record) {
        ctx.trace.push({
          badge: '定积分拆解',
          title: '计算定积分项',
          desc: exactNote + '：',
          latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(val)}`
        });
      }
      return val;
    }

    // 3) Double integral: iint(expr, x, xa, xb, y, ya, yb) or iint_polar(expr, theta, t1, t2, r, r1, r2)
    if (name === 'iint' || name === 'iint_polar') {
      if (args.length < 7) {
        throw new MF.MathSyntaxError('二重积分格式：∬(被积函数, x, x下限, x上限, y, y下限, y上限)');
      }
      const isPolar = name === 'iint_polar';
      let v1 = args[1].name || 'x', a1Node = args[2], b1Node = args[3];
      let v2 = args[4].name || 'y', a2Node = args[5], b2Node = args[6];
      if (isPolar && v1 === 'r' && (v2 === 'theta' || v2 === 't')) {
        [v1, a1Node, b1Node, v2, a2Node, b2Node] = [v2, a2Node, b2Node, v1, a1Node, b1Node];
      }
      const subC = radChildCtx(ctx);
      // Try bridging to MF.Calculus.doubleIntegral when clean (symbolic iterated steps + 16x16 quadrature!)
      if (!ctx.fast && MF.Calculus && MF.Calculus.doubleIntegral && !hasCompoundOperator(args[0]) && Object.keys(scope.funcs || {}).length === 0 && Object.keys(scope.vars || {}).filter(k => k !== 'ans').length === 0) {
        try {
          const cfg = isPolar
            ? { coord: 'polar', expr: freeAstToPlain(args[0]), thetaLow: freeAstToPlain(a1Node), thetaHigh: freeAstToPlain(b1Node), rLow: freeAstToPlain(a2Node), rHigh: freeAstToPlain(b2Node) }
            : (v1 === 'y' && v2 === 'x'
              ? { coord: 'cartesian', order: 'dxdy', expr: freeAstToPlain(args[0]), yLow: freeAstToPlain(a1Node), yHigh: freeAstToPlain(b1Node), xLow: freeAstToPlain(a2Node), xHigh: freeAstToPlain(b2Node) }
              : { coord: 'cartesian', order: 'dydx', expr: freeAstToPlain(args[0]), xLow: freeAstToPlain(a1Node), xHigh: freeAstToPlain(b1Node), yLow: freeAstToPlain(a2Node), yHigh: freeAstToPlain(b2Node) });
          const cRes = MF.Calculus.doubleIntegral(cfg);
          if (cRes && Number.isFinite(cRes.value)) {
            if (record) {
              if (cRes.steps && cRes.steps.length > 1) {
                // Include condensed symbolic steps from Calculus engine
                cRes.steps.slice(0, -1).forEach(st => ctx.trace.push(st));
              }
              ctx.trace.push({
                badge: isPolar ? '极坐标二重积分' : '二重累次积分',
                title: '二重积分结果（符号累次 + 16×16 验算）',
                desc: `先对内层变量 $${v2}$ 积分，再对外层变量 $${v1}$ 积分：`,
                latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(cRes.value)}`
              });
            }
            return cRes.value;
          }
        } catch (_) {}
      }
      const xa = asReal(evalFreeNode(a1Node, scope, subC));
      const xb = asReal(evalFreeNode(b1Node, scope, subC));
      const outerPanels = ctx && ctx.fast ? 2 : 5;
      const innerPanels = ctx && ctx.fast ? 2 : 5;
      const val = gl8Panels(xVal => {
        const s1 = withVar(scope, v1, xVal);
        const ya = asReal(evalFreeNode(a2Node, s1, subC));
        const yb = asReal(evalFreeNode(b2Node, s1, subC));
        return gl8Panels(yVal => {
          const s2 = withVar(s1, v2, yVal);
          const f = asReal(evalFreeNode(args[0], s2, subC));
          return isPolar ? f * yVal : f;
        }, ya, yb, innerPanels);
      }, xa, xb, outerPanels);

      if (record) {
        if (ctx && !recognizeExact(val)) ctx.usedNumericFallback = true;
        ctx.trace.push({
          badge: isPolar ? '极坐标二重积分' : '二重积分拆解',
          title: isPolar ? '计算极坐标二重积分项（含雅可比 r）' : '计算二重累次积分项',
          desc: isPolar ? '在极坐标面积微元 $dA = r\\,dr\\,d\\theta$ 下执行嵌套高斯数值积分：' : `先对内层变量 $${v2}$ 积分（支持变上下限），再对外层变量 $${v1}$ 积分：`,
          latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(val)}`
        });
      }
      return val;
    }

    // 4) Triple integral: iiint / iiint_cyl / iiint_sph
    if (name === 'iiint' || name === 'iiint_cyl' || name === 'iiint_sph') {
      if (args.length < 10) {
        throw new MF.MathSyntaxError('三重积分格式：∭(被积函数, x, xa, xb, y, ya, yb, z, za, zb)');
      }
      const v1 = args[1].name || 'x', v2 = args[4].name || 'y', v3 = args[7].name || 'z';
      const subC = radChildCtx(ctx);
      // Try bridging to MF.Calculus.tripleIntegral for symbolic steps + 8x8x8 tensor Gauss-Legendre!
      if (!ctx.fast && MF.Calculus && MF.Calculus.tripleIntegral && !hasCompoundOperator(args[0]) && Object.keys(scope.funcs || {}).length === 0 && Object.keys(scope.vars || {}).filter(k => k !== 'ans').length === 0) {
        try {
          const coord = name === 'iiint_sph' ? 'spherical' : name === 'iiint_cyl' ? 'cylindrical' : 'cartesian';
          const cfg = { coord, expr: freeAstToPlain(args[0]) };
          if (coord === 'spherical') {
            cfg.thetaLow = freeAstToPlain(args[2]); cfg.thetaHigh = freeAstToPlain(args[3]);
            cfg.phiLow = freeAstToPlain(args[5]); cfg.phiHigh = freeAstToPlain(args[6]);
            cfg.rhoLow = freeAstToPlain(args[8]); cfg.rhoHigh = freeAstToPlain(args[9]);
          } else if (coord === 'cylindrical') {
            cfg.thetaLow = freeAstToPlain(args[2]); cfg.thetaHigh = freeAstToPlain(args[3]);
            cfg.rLow = freeAstToPlain(args[5]); cfg.rHigh = freeAstToPlain(args[6]);
            cfg.zLow = freeAstToPlain(args[8]); cfg.zHigh = freeAstToPlain(args[9]);
          } else {
            cfg.order = (v3 === 'z' && v2 === 'y') ? 'dzdydx' : (v3 === 'y' && v2 === 'z') ? 'dydzdx' : 'dxdydz';
            cfg[v1 + 'Low'] = freeAstToPlain(args[2]); cfg[v1 + 'High'] = freeAstToPlain(args[3]);
            cfg[v2 + 'Low'] = freeAstToPlain(args[5]); cfg[v2 + 'High'] = freeAstToPlain(args[6]);
            cfg[v3 + 'Low'] = freeAstToPlain(args[8]); cfg[v3 + 'High'] = freeAstToPlain(args[9]);
          }
          const cRes = MF.Calculus.tripleIntegral(cfg);
          if (cRes && Number.isFinite(cRes.value)) {
            if (record) {
              if (cRes.steps && cRes.steps.length > 1) {
                cRes.steps.slice(0, -1).forEach(st => ctx.trace.push(st));
              }
              ctx.trace.push({
                badge: '三重积分 ∭',
                title: '三重积分结果（符号累次 + 8×8×8 验算）',
                desc: `依次沿 $${v3} \\to ${v2} \\to ${v1}$ 完成三层积分：`,
                latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(cRes.value)}`
              });
            }
            return cRes.value;
          }
        } catch (_) {}
      }
      const xa = asReal(evalFreeNode(args[2], scope, subC));
      const xb = asReal(evalFreeNode(args[3], scope, subC));
      const pN = ctx && ctx.fast ? 1 : 3;
      const val = gl8Panels(u1 => {
        const s1 = withVar(scope, v1, u1);
        const ya = asReal(evalFreeNode(args[5], s1, subC));
        const yb = asReal(evalFreeNode(args[6], s1, subC));
        return gl8Panels(u2 => {
          const s2 = withVar(s1, v2, u2);
          const za = asReal(evalFreeNode(args[8], s2, subC));
          const zb = asReal(evalFreeNode(args[9], s2, subC));
          return gl8Panels(u3 => {
            const s3 = withVar(s2, v3, u3);
            const f = asReal(evalFreeNode(args[0], s3, subC));
            if (name === 'iiint_cyl') {
              const rVal = s3.vars.r !== undefined ? s3.vars.r : u2;
              return f * rVal;
            }
            if (name === 'iiint_sph') {
              const rhoVal = s3.vars.rho !== undefined ? s3.vars.rho : u3;
              const phiVal = s3.vars.phi !== undefined ? s3.vars.phi : u2;
              return f * rhoVal * rhoVal * Math.sin(phiVal);
            }
            return f;
          }, za, zb, pN);
        }, ya, yb, pN);
      }, xa, xb, pN);

      if (record) {
        if (ctx && !recognizeExact(val)) ctx.usedNumericFallback = true;
        const modeTitle = name === 'iiint_cyl' ? '柱坐标三重积分（含雅可比 r）' : name === 'iiint_sph' ? '球坐标三重积分（含雅可比 ρ²sinφ）' : '直角坐标三重积分';
        ctx.trace.push({
          badge: '三重积分拆解',
          title: `计算${modeTitle}项`,
          desc: `依次沿 $${v3} \\to ${v2} \\to ${v1}$ 三层嵌套高斯积分求值：`,
          latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(val)}`
        });
      }
      return val;
    }

    // 5) Derivative / Partial Derivative: diff(f, x [, order [, x0]]) / diffAt(f, x, x0) / pd(f, x)
    if (name === 'diff' || name === 'diffAt' || name === 'pd') {
      if (args.length < 2) throw new MF.MathSyntaxError('求导格式：diff(表达式, 变量, 阶数, 求值点)');
      const vName = args[1].type === 'ident' ? args[1].name : 'x';
      const subC = radChildCtx(ctx);
      const order = name === 'diff' && args.length >= 3 ? Math.max(1, Math.min(6, Math.round(asReal(evalFreeNode(args[2], scope, subC))))) : 1;
      const hasAt = (name === 'diff' && args.length >= 4) || (name === 'diffAt' && args.length >= 3);
      let x0;
      if (hasAt) x0 = asReal(evalFreeNode(args[name === 'diff' ? 3 : 2], scope, subC));
      else if (Object.prototype.hasOwnProperty.call(scope.vars, vName)) x0 = asReal(scope.vars[vName]);
      else throw new MF.MathSyntaxError(`${name}(${freeAstToPlain(args[0])}, ${vName}) 参与数值组合时请指定求值点，例如 diff(x^3, x, 1, 2)`);

      let symNote = '';
      let val;
      if (!hasCompoundOperator(args[0]) && MF.Calculus && MF.Calculus.diffAST && Object.keys(scope.funcs || {}).length === 0) {
        try {
          let pAst = P.simplify(P.parseExpr(freeAstToPlain(args[0])));
          for (const [k, kv] of Object.entries(scope.vars)) {
            if (k !== vName && typeof kv === 'number' && Number.isFinite(kv)) pAst = P.substitute(pAst, k, P.N(kv));
          }
          for (let k = 0; k < order; k++) pAst = P.simplify(MF.Calculus.diffAST(pAst, vName, null));
          const ev = P.evalAST(pAst, { [vName]: x0 }, { angleMode: 'RAD' });
          if (Number.isFinite(ev)) {
            val = ev;
            symNote = `符号求导得 $${order === 1 ? "f'" : `f^{(${order})}`}(${vName}) = ${P.astToLatex(pAst)}$，代入 $${vName} = ${fmtNum(x0)}$`;
          }
        } catch (_) {}
      }
      if (val === undefined) {
        const f = t => asReal(evalFreeNode(args[0], withVar(scope, vName, t), subC));
        val = numericNthDeriv(f, x0, order);
        symNote = `应用高精度中心差分/莱布尼茨求导在 $${vName} = ${fmtNum(x0)}$ 处求 ${order} 阶导数值`;
      }
      if (record) {
        ctx.trace.push({
          badge: '导数项拆解',
          title: `计算 ${order} 阶导数值`,
          desc: symNote + '：',
          latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(val)}`
        });
      }
      return val;
    }

    // 6) Limit: lim(expr, x, target [, dir])
    if (name === 'lim') {
      if (args.length < 3) throw new MF.MathSyntaxError('极限格式：lim(表达式, 变量, 趋近点 [, 方向 0/1/-1])');
      const vName = args[1].type === 'ident' ? args[1].name : 'x';
      const subC = radChildCtx(ctx);
      const target = asReal(evalFreeNode(args[2], scope, subC));
      const dir = args.length >= 4 ? Math.sign(asReal(evalFreeNode(args[3], scope, subC))) : 0;
      const f = t => asReal(evalFreeNode(args[0], withVar(scope, vName, t), subC));
      const val = numericLimit(f, target, dir);
      if (record) {
        ctx.trace.push({
          badge: '极限项拆解',
          title: '计算函数极限项',
          desc: `沿 $${vName} \\to ${fmtNum(target)}$ 逼近并经外推收敛验证：`,
          latex: `${freeAstToLatex(node)} = ${Number.isFinite(val) ? fmtExactAndApprox(val) : fmtNum(val)}`
        });
      }
      return val;
    }

    // 7) Summation: sum(expr, k, start, end)
    if (name === 'sum') {
      if (args.length < 4) throw new Error('求和格式：∑(通项, 指标k, 起始值, 终止值)');
      const vName = args[1].type === 'ident' ? args[1].name : 'k';
      const start = Math.round(evalRealSub(args[2], scope, ctx));
      const endRaw = evalRealSub(args[3], scope, ctx);
      const subC = childCtx(ctx);
      let val;
      let isInf = !Number.isFinite(endRaw) && endRaw > 0;
      if (isInf) {
        val = sumInfiniteSeries(k => evalRealSub(args[0], withVar(scope, vName, k), subC), start);
      } else {
        const end = Math.round(endRaw);
        if (end - start > 50000) throw new Error('有限求和项数超过上限 50000');
        let acc = 0;
        for (let k = start; k <= end; k++) {
          const term = evalFreeNode(args[0], withVar(scope, vName, k), subC);
          acc = k === start ? term : valAdd(acc, term);
        }
        val = end < start ? 0 : acc;
      }
      if (record) {
        const valTex = typeof val === 'number' ? fmtExactAndApprox(val) : valueToLatex(val);
        ctx.trace.push({
          badge: isInf ? '无穷级数求和' : '求和项拆解',
          title: isInf ? '计算无穷级数收敛和' : `计算有限求和（共 ${Math.max(0, Math.round(endRaw) - start + 1)} 项）`,
          desc: isInf ? '利用部分和与序列加速外推求得收敛和：' : `令 $${vName}$ 从 ${start} 遍历至 ${Math.round(endRaw)} 累加：`,
          latex: `${freeAstToLatex(node)} = ${valTex}`
        });
      }
      return val;
    }

    // 8) Product: prod(expr, k, start, end)
    if (name === 'prod') {
      if (args.length < 4) throw new Error('连乘格式：∏(通项, 指标k, 起始值, 终止值)');
      const vName = args[1].type === 'ident' ? args[1].name : 'k';
      const start = Math.round(evalRealSub(args[2], scope, ctx));
      const end = Math.round(evalRealSub(args[3], scope, ctx));
      if (!Number.isFinite(end) || end - start > 20000) throw new Error('连乘上限必须为合理有限整数');
      const subC = childCtx(ctx);
      let acc = 1;
      for (let k = start; k <= end; k++) {
        acc = valMul(acc, evalFreeNode(args[0], withVar(scope, vName, k), subC));
      }
      if (record) {
        const valTex = typeof acc === 'number' ? fmtExactAndApprox(acc) : valueToLatex(acc);
        ctx.trace.push({
          badge: '连乘项拆解',
          title: '计算连乘积项',
          desc: `令 $${vName}$ 从 ${start} 累乘至 ${end}：`,
          latex: `${freeAstToLatex(node)} = ${valTex}`
        });
      }
      return acc;
    }

    // 9) Arc length & Solid of revolution volume
    if (name === 'arclen') {
      if (args.length < 4) throw new MF.MathSyntaxError('弧长格式：arclen(f(x), x, a, b)');
      const vName = args[1].name || 'x';
      const subC = radChildCtx(ctx);
      const a = asReal(evalFreeNode(args[2], scope, subC));
      const b = asReal(evalFreeNode(args[3], scope, subC));
      const f = t => asReal(evalFreeNode(args[0], withVar(scope, vName, t), subC));
      const val = integrate1D(t => {
        const df = numericNthDeriv(f, t, 1);
        return Math.sqrt(1 + df * df);
      }, a, b, ctx && ctx.fast);
      if (record) {
        ctx.trace.push({
          badge: '曲线弧长',
          title: '计算平面曲线弧长',
          desc: '应用弧长公式 $L = \\int_a^b \\sqrt{1 + [f\'(x)]^2}\\,dx$：',
          latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(val)}`
        });
      }
      return val;
    }

    if (name === 'volx') {
      if (args.length < 4) throw new MF.MathSyntaxError('旋转体体积格式：volx(f(x), x, a, b)');
      const vName = args[1].name || 'x';
      const subC = radChildCtx(ctx);
      const a = asReal(evalFreeNode(args[2], scope, subC));
      const b = asReal(evalFreeNode(args[3], scope, subC));
      const val = Math.PI * integrate1D(t => {
        const y = asReal(evalFreeNode(args[0], withVar(scope, vName, t), subC));
        return y * y;
      }, a, b, ctx && ctx.fast);
      if (record) {
        ctx.trace.push({
          badge: '旋转体体积',
          title: '计算绕 x 轴旋转体体积',
          desc: '应用圆盘法体积公式 $V = \\pi \\int_a^b [f(x)]^2\\,dx$：',
          latex: `${freeAstToLatex(node)} = ${fmtExactAndApprox(val)}`
        });
      }
      return val;
    }

    // 10) Evaluate arguments for standard / matrix / vector / complex functions
    const evArgs = args.map(a => evalFreeNode(a, scope, childCtx(ctx)));

    // Matrix & Vector functions (powered by BigInt exact MF.LinAlg!)
    if (name === 'det') {
      const v = matDet(evArgs[0]);
      if (record) ctx.trace.push({ badge: '精确行列式', title: '计算行列式（BigInt 精确分数）', desc: '调用精确分数线代引擎求得：', latex: `${freeAstToLatex(node)} = ${valueToLatex(v)}` });
      return v;
    }
    if (name === 'inv') {
      const v = matInv(evArgs[0]);
      if (record) ctx.trace.push({ badge: '精确逆矩阵', title: '计算逆矩阵（BigInt 精确分数）', desc: '经增广矩阵 $[A\\mid E] \\to [E\\mid A^{-1}]$ 精确求得：', latex: `${freeAstToLatex(node)} = ${valueToLatex(v)}` });
      return v;
    }
    if (name === 'rref') {
      const v = matRref(evArgs[0]);
      if (record) ctx.trace.push({ badge: '行最简形 RREF', title: '初等行变换化为行最简形', desc: '使用 BigInt 精确分数高斯-若尔当消元：', latex: `\\operatorname{RREF}(A) = ${valueToLatex(v)}` });
      return v;
    }
    if (name === 'trans' || name === 'transpose') return matTrans(evArgs[0]);
    if (name === 'trace' || name === 'tr') return matTrace(evArgs[0]);
    if (name === 'rank') return matRank(evArgs[0]);
    if (name === 'eye') return matEye(Math.max(1, Math.min(8, Math.round(asReal(evArgs[0])))));
    if (name === 'dot') {
      if (!isVector(evArgs[0]) || !isVector(evArgs[1])) throw new Error('dot(u, v) 需要两个向量，如 dot([1,2,3], [4,5,6])');
      return valMul(evArgs[0], evArgs[1]);
    }
    if (name === 'cross') {
      if (!isVector(evArgs[0]) || !isVector(evArgs[1]) || evArgs[0].data.length !== 3 || evArgs[1].data.length !== 3) {
        throw new Error('cross(u, v) 需要两个三维向量');
      }
      const [a1, a2, a3] = evArgs[0].data;
      const [b1, b2, b3] = evArgs[1].data;
      return {
        __mf: 'vector',
        data: [
          valSub(valMul(a2, b3), valMul(a3, b2)),
          valSub(valMul(a3, b1), valMul(a1, b3)),
          valSub(valMul(a1, b2), valMul(a2, b1))
        ]
      };
    }
    if (name === 'norm') {
      if (!isVector(evArgs[0])) throw new Error('norm(v) 需要向量参数');
      return Math.sqrt(evArgs[0].data.reduce((s, x) => s + Math.pow(asReal(x), 2), 0));
    }
    if (name === 'angle') {
      if (!isVector(evArgs[0]) || !isVector(evArgs[1])) throw new Error('angle(u, v) 需要两个向量');
      const d = asReal(valMul(evArgs[0], evArgs[1]));
      const n1 = Math.sqrt(evArgs[0].data.reduce((s, x) => s + asReal(x) * asReal(x), 0));
      const n2 = Math.sqrt(evArgs[1].data.reduce((s, x) => s + asReal(x) * asReal(x), 0));
      return Math.acos(Math.max(-1, Math.min(1, d / (n1 * n2))));
    }

    // Complex helpers
    if (name === 'conj') {
      const c = toComplex(evArgs[0]);
      return makeComplex(c.re, -c.im);
    }
    if (name === 're') return toComplex(evArgs[0]).re;
    if (name === 'im') return toComplex(evArgs[0]).im;
    if (name === 'arg') { const c = toComplex(evArgs[0]); return Math.atan2(c.im, c.re); }

    // Complex-aware elementary functions
    if (name === 'abs') {
      const v = evArgs[0];
      if (typeof v === 'number') return Math.abs(v);
      if (isComplex(v)) return Math.hypot(v.re, v.im);
      if (isVector(v)) return Math.sqrt(v.data.reduce((s, x) => s + Math.pow(asReal(x), 2), 0));
      if (isMatrix(v)) return matDet(v);
    }
    if (name === 'exp') return isComplex(evArgs[0]) ? complexExp(evArgs[0]) : Math.exp(evArgs[0]);
    if (name === 'ln') {
      if (isComplex(evArgs[0])) return complexLn(evArgs[0]);
      if (evArgs[0] <= 0) {
        if (ctx && ctx.complexMode && evArgs[0] < 0) return complexLn(evArgs[0]);
        throw new MF.MathDomainError('实数域中对数的真数必须大于 0');
      }
      return Math.log(evArgs[0]);
    }
    if (name === 'sqrt') {
      const v = evArgs[0];
      if (isComplex(v) || v < 0) {
        if (!isComplex(v) && !(ctx && ctx.complexMode)) {
          throw new MF.MathDomainError('实数模式下负数不能开平方（可切换顶部「复数」模式计算复数根）');
        }
        const c = toComplex(v);
        const r = Math.hypot(c.re, c.im);
        const th = Math.atan2(c.im, c.re) / 2;
        return makeComplex(Math.sqrt(r) * Math.cos(th), Math.sqrt(r) * Math.sin(th));
      }
      return Math.sqrt(v);
    }
    if (name === 'sin' && isComplex(evArgs[0])) {
      const c = evArgs[0];
      return makeComplex(Math.sin(c.re) * Math.cosh(c.im), Math.cos(c.re) * Math.sinh(c.im));
    }
    if (name === 'cos' && isComplex(evArgs[0])) {
      const c = evArgs[0];
      return makeComplex(Math.cos(c.re) * Math.cosh(c.im), -Math.sin(c.re) * Math.sinh(c.im));
    }

    // Combinatorics C(n,k), A(n,k) when called with 2 real args and not shadowed by user var/fn
    if ((name === 'C' || name === 'nCr') && evArgs.length === 2) {
      const n = Math.round(asReal(evArgs[0])), k = Math.round(asReal(evArgs[1]));
      if (k < 0 || k > n) return 0;
      return Math.round(factorial(n) / (factorial(k) * factorial(n - k)));
    }
    if ((name === 'A' || name === 'nPr') && evArgs.length === 2) {
      const n = Math.round(asReal(evArgs[0])), k = Math.round(asReal(evArgs[1]));
      if (k < 0 || k > n) return 0;
      return Math.round(factorial(n) / factorial(n - k));
    }

    // Statistics over vector or varargs
    if (name === 'mean' || name === 'var' || name === 'std') {
      const arr = (evArgs.length === 1 && isVector(evArgs[0])) ? evArgs[0].data.map(asReal) : evArgs.map(asReal);
      if (!arr.length) throw new MF.MathSyntaxError(name + ' 需要至少 1 个数据');
      const m = arr.reduce((a, b) => a + b, 0) / arr.length;
      if (name === 'mean') return m;
      const vr = arr.reduce((a, b) => a + (b - m) * (b - m), 0) / arr.length;
      return name === 'var' ? vr : Math.sqrt(vr);
    }

    // Standard real scalar functions (angleMode-aware!)
    if (evArgs.length === 0) {
      throw new MF.MathSyntaxError(`函数 ${name}(...) 缺少参数，请填入方框内容`);
    }
    const isDeg = ctx && ctx.angleMode === 'DEG';
    const toRad = x => (isDeg ? x * Math.PI / 180 : x);
    const fromRad = x => (isDeg ? x * 180 / Math.PI : x);
    const snapZ = v => (Number.isFinite(v) && Math.abs(v) < 1e-14 ? 0 : v);
    const r0 = evArgs.length > 0 && isScalar(evArgs[0]) ? asReal(evArgs[0]) : NaN;
    const r1 = evArgs.length > 1 && isScalar(evArgs[1]) ? asReal(evArgs[1]) : NaN;
    switch (name) {
      case 'sin': return snapZ(Math.sin(toRad(r0)));
      case 'cos': return snapZ(Math.cos(toRad(r0)));
      case 'tan': {
        const rad = toRad(r0);
        if (Math.abs(Math.cos(rad)) < 1e-14) throw new MF.MathDomainError('tan 在 90° + k·180° 处无定义');
        return snapZ(Math.tan(rad));
      }
      case 'cot': {
        const rad = toRad(r0);
        if (Math.abs(Math.sin(rad)) < 1e-14) throw new MF.MathDomainError('cot 在 k·180° 处无定义');
        return snapZ(Math.cos(rad) / Math.sin(rad));
      }
      case 'sec': {
        const c = Math.cos(toRad(r0));
        if (Math.abs(c) < 1e-14) throw new MF.MathDomainError('sec 在 90° + k·180° 处无定义');
        return 1 / c;
      }
      case 'csc': {
        const s = Math.sin(toRad(r0));
        if (Math.abs(s) < 1e-14) throw new MF.MathDomainError('csc 在 k·180° 处无定义');
        return 1 / s;
      }
      case 'sinc': return Math.abs(r0) < 1e-12 ? 1 : Math.sin(r0) / r0;
      case 'asin': case 'arcsin': {
        if (r0 < -1 - 1e-12 || r0 > 1 + 1e-12) throw new MF.MathDomainError('arcsin 定义域为 [-1, 1]');
        return snapZ(fromRad(Math.asin(Math.max(-1, Math.min(1, r0)))));
      }
      case 'acos': case 'arccos': {
        if (r0 < -1 - 1e-12 || r0 > 1 + 1e-12) throw new MF.MathDomainError('arccos 定义域为 [-1, 1]');
        return snapZ(fromRad(Math.acos(Math.max(-1, Math.min(1, r0)))));
      }
      case 'atan': case 'arctan': return snapZ(fromRad(Math.atan(r0)));
      case 'sinh': return Math.sinh(r0);
      case 'cosh': return Math.cosh(r0);
      case 'tanh': return Math.tanh(r0);
      case 'asinh': return Math.asinh(r0);
      case 'acosh': return Math.acosh(r0);
      case 'atanh': return Math.atanh(r0);
      case 'lg':
      case 'log10': {
        if (r0 <= 0) throw new MF.MathDomainError('常用对数 lg 的真数必须大于 0');
        return Math.log10(r0);
      }
      case 'log2': {
        if (r0 <= 0) throw new MF.MathDomainError('对数 log2 的真数必须大于 0');
        return Math.log2(r0);
      }
      case 'log': {
        if (evArgs.length >= 2) {
          if (r0 <= 0 || r0 === 1 || r1 <= 0) throw new MF.MathDomainError('对数底数需 >0 且 ≠1，真数需 >0');
          return Math.log(r1) / Math.log(r0);
        }
        if (r0 <= 0) throw new MF.MathDomainError('对数真数必须大于 0');
        return Math.log10(r0);
      }
      case 'cbrt': return Math.cbrt(r0);
      case 'root': return r1 < 0 && Math.round(r0) % 2 === 1 ? -Math.pow(-r1, 1 / r0) : Math.pow(r1, 1 / r0);
      case 'sign': case 'sgn': return Math.sign(r0);
      case 'floor': return Math.floor(r0);
      case 'ceil': return Math.ceil(r0);
      case 'round': return Math.round(r0);
      case 'max': return Math.max(...evArgs.map(asReal));
      case 'min': return Math.min(...evArgs.map(asReal));
      case 'pow': return valPow(r0, r1, !!(ctx && ctx.complexMode));
      case 'fact': return factorial(r0);
      case 'gcd': return gcdInt(r0, r1);
      case 'lcm': return Math.abs(Math.round(r0) * Math.round(r1)) / gcdInt(r0, r1);
      case 'mod': {
        if (r1 === 0) throw new MF.MathDomainError('取余的除数不能为 0');
        return P.mathMod(r0, r1);
      }
      case 'deg': return r0 * 180 / Math.PI;
      case 'rad': return r0 * Math.PI / 180;
      case 'if': return asReal(evArgs[0]) !== 0 ? evArgs[1] : evArgs[2];
    }

    // Fallback: implicit multiplication if `name` is an existing variable and single arg `a(a+1)`
    if (Object.prototype.hasOwnProperty.call(scope.vars, name) && evArgs.length === 1) {
      return valMul(scope.vars[name], evArgs[0]);
    }
    throw new Error(`未定义的函数或算子: ${name}`);
  }

  function numericNthDeriv(f, x0, order) {
    const h = order === 1 ? 1e-4 : order === 2 ? 1e-3 : 5e-3;
    if (order === 1) {
      // 4th-order central difference
      return (f(x0 - 2 * h) - 8 * f(x0 - h) + 8 * f(x0 + h) - f(x0 + 2 * h)) / (12 * h);
    }
    if (order === 2) {
      return (-f(x0 - 2 * h) + 16 * f(x0 - h) - 30 * f(x0) + 16 * f(x0 + h) - f(x0 + 2 * h)) / (12 * h * h);
    }
    // Recursive central difference for higher order
    return (numericNthDeriv(f, x0 + h, order - 1) - numericNthDeriv(f, x0 - h, order - 1)) / (2 * h);
  }

  function numericLimit(f, target, dir) {
    function oneSide(sign) {
      const vals = [];
      if (!Number.isFinite(target)) {
        const sgn = target > 0 ? 1 : -1;
        for (const t of [1e2, 5e2, 2e3, 1e4, 5e4, 2e5]) {
          const v = f(sgn * t);
          if (Number.isFinite(v)) vals.push(v);
        }
      } else {
        for (const h of [1e-2, 3e-3, 1e-3, 3e-4, 1e-4, 3e-5, 1e-5]) {
          const v = f(target + sign * h);
          if (Number.isFinite(v)) vals.push(v);
        }
      }
      if (vals.length < 2) return NaN;
      const last = vals[vals.length - 1], prev = vals[vals.length - 2];
      if (Math.abs(last) > 1e7 && Math.abs(last) > Math.abs(prev) * 2) return last > 0 ? Infinity : -Infinity;
      // Aitken delta-squared acceleration on last 3 values if available
      if (vals.length >= 3) {
        const a = vals[vals.length - 3], b = vals[vals.length - 2], c = vals[vals.length - 1];
        const denom = c - 2 * b + a;
        if (Math.abs(denom) > 1e-14 && Math.abs(c - b) < Math.abs(b - a)) {
          const acc = a - ((b - a) * (b - a)) / denom;
          if (Number.isFinite(acc) && Math.abs(acc - c) < Math.abs(c - b) * 5) return acc;
        }
      }
      return last;
    }
    if (!Number.isFinite(target)) return oneSide(target > 0 ? 1 : -1);
    if (dir > 0) return oneSide(1);
    if (dir < 0) return oneSide(-1);
    const L = oneSide(-1), R = oneSide(1);
    if (Number.isFinite(L) && Number.isFinite(R) && Math.abs(L - R) < 1e-3 * (1 + Math.abs(L))) return 0.5 * (L + R);
    if (Number.isFinite(R) && !Number.isFinite(L)) return R;
    if (Number.isFinite(L) && !Number.isFinite(R)) return L;
    if (L === Infinity && R === Infinity) return Infinity;
    if (L === -Infinity && R === -Infinity) return -Infinity;
    throw new Error(`左右极限不相等（左极限 ≈ ${fmtNum(L)}，右极限 ≈ ${fmtNum(R)}），极限不存在`);
  }

  function sumInfiniteSeries(termFn, start) {
    const S = [];
    let acc = 0;
    const N = 320;
    for (let k = 0; k < N; k++) {
      const t = termFn(start + k);
      if (!Number.isFinite(t)) throw new Error('无穷级数在 k=' + (start + k) + ' 处发散或无定义');
      acc += t;
      S.push(acc);
      if (k > 35 && Math.abs(t) < 1e-13 * (1 + Math.abs(acc))) return acc;
    }
    // Check basic divergence
    const lastDiff = Math.abs(S[N - 1] - S[N - 2]);
    if (lastDiff > 0.2 && lastDiff >= Math.abs(S[N - 10] - S[N - 11]) * 0.99) {
      throw new Error('该无穷级数可能发散，请检查通项收敛性');
    }
    // Richardson extrapolation on tail S(n) ~ L + c1/n + c2/n^2 + c3/n^3 for p-series like 1/k^2!
    const idx = [80, 160, 240, 319];
    const y = idx.map(i => S[i]);
    const h = idx.map(i => 1 / (i + 1));
    // Neville interpolation at h = 0
    const P = y.slice();
    for (let j = 1; j < idx.length; j++) {
      for (let i = idx.length - 1; i >= j; i--) {
        P[i] = (h[i - j] * P[i] - h[i] * P[i - 1]) / (h[i - j] - h[i]);
      }
    }
    const ext = P[idx.length - 1];
    return Number.isFinite(ext) && Math.abs(ext - acc) < 0.5 ? ext : acc;
  }

  // =========================================================================
  // 6. EQUATION & NONLINEAR SYSTEM SOLVER (EVEN WITH INTEGRALS / SUMS!)
  // =========================================================================

  function splitTopLevelChar(str, sep) {
    const parts = [];
    let depthP = 0, depthB = 0, cur = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') depthP++;
      else if (ch === ')') depthP--;
      else if (ch === '[') depthB++;
      else if (ch === ']') depthB--;
      if (ch === sep && depthP === 0 && depthB === 0) {
        parts.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    parts.push(cur);
    return parts;
  }

  function splitTopLevelEq(str) {
    let depthP = 0, depthB = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') depthP++;
      else if (ch === ')') depthP--;
      else if (ch === '[') depthB++;
      else if (ch === ']') depthB--;
      if (ch === '=' && depthP === 0 && depthB === 0) {
        const prev = str[i - 1], next = str[i + 1];
        if (prev !== '<' && prev !== '>' && prev !== '!' && prev !== '=' && next !== '=') {
          return [str.slice(0, i), str.slice(i + 1)];
        }
      }
    }
    return null;
  }

  function solveSingleEquation(lhsAst, rhsAst, unknown, scope) {
    const evalG = x => {
      try {
        const s = withVar(scope, unknown, x);
        const l = asReal(evalFreeNode(lhsAst, s, { trace: null, depth: 1, fast: true, angleMode: 'RAD' }));
        const r = asReal(evalFreeNode(rhsAst, s, { trace: null, depth: 1, fast: true, angleMode: 'RAD' }));
        return l - r;
      } catch (_) { return NaN; }
    };
    const evalGExact = x => {
      try {
        const s = withVar(scope, unknown, x);
        const l = asReal(evalFreeNode(lhsAst, s, { trace: null, depth: 1, fast: false, angleMode: 'RAD' }));
        const r = asReal(evalFreeNode(rhsAst, s, { trace: null, depth: 1, fast: false, angleMode: 'RAD' }));
        return l - r;
      } catch (_) { return NaN; }
    };

    // Wide multi-scale scan grid covering [-2000, 2000]
    const xs = [];
    for (let e = 3.3; e >= 2.05; e -= 0.1) xs.push(-Math.pow(10, e));
    for (let x = -100; x < -12; x += 3) xs.push(x);
    for (let x = -12; x <= 12; x += 0.15) xs.push(Number(x.toFixed(4)));
    for (let x = 15; x <= 100; x += 3) xs.push(x);
    for (let e = 2.05; e <= 3.31; e += 0.1) xs.push(Math.pow(10, e));

    const roots = [];
    function addRoot(r) {
      if (!Number.isFinite(r)) return;
      const err = Math.abs(evalGExact(r));
      if (!Number.isFinite(err) || err > 1e-4) return;
      if (roots.some(old => Math.abs(old - r) < 1e-4)) return;
      roots.push(Math.abs(r) < 1e-10 ? 0 : r);
    }

    function bisect(a, b, fa, fb) {
      for (let it = 0; it < 60; it++) {
        const m = 0.5 * (a + b);
        const fm = evalGExact(m);
        if (!Number.isFinite(fm)) return m;
        if (Math.abs(fm) < 1e-11 || Math.abs(b - a) < 1e-11) return m;
        if ((fa > 0 && fm > 0) || (fa < 0 && fm < 0)) { a = m; fa = fm; }
        else { b = m; fb = fm; }
      }
      return 0.5 * (a + b);
    }

    const ys = xs.map(evalG);
    for (let i = 0; i < xs.length; i++) {
      if (Number.isFinite(ys[i]) && Math.abs(ys[i]) < 1e-8) addRoot(xs[i]);
      if (i > 0 && Number.isFinite(ys[i - 1]) && Number.isFinite(ys[i])) {
        if (ys[i - 1] * ys[i] < 0) {
          addRoot(bisect(xs[i - 1], xs[i], ys[i - 1], ys[i]));
        } else if (i > 1 && Number.isFinite(ys[i - 2])) {
          // Local minimum of |g| for even-multiplicity tangent roots like (x-2)^2 = 0
          if (Math.abs(ys[i - 1]) < Math.abs(ys[i - 2]) && Math.abs(ys[i - 1]) < Math.abs(ys[i]) && Math.abs(ys[i - 1]) < 0.25) {
            let x = xs[i - 1];
            for (let it = 0; it < 20; it++) {
              const fx = evalGExact(x);
              const df = (evalGExact(x + 1e-5) - evalGExact(x - 1e-5)) / 2e-5;
              if (!Number.isFinite(df) || Math.abs(df) < 1e-12) break;
              const nx = x - fx / df;
              if (Math.abs(nx - x) < 1e-10) { x = nx; break; }
              x = nx;
            }
            addRoot(x);
          }
        }
      }
    }
    roots.sort((a, b) => a - b);
    return roots;
  }

  function solveSystemEquations(eqAsts, unknowns, scope) {
    const m = eqAsts.length, n = unknowns.length;
    if (m !== n) throw new Error(`方程数量（${m} 个）与未知数数量（${n} 个：${unknowns.join(', ')}）不一致`);
    if (n > 4) throw new Error('自由方程组最多支持 4 个未知数');

    function evalVec(pt, fast) {
      const nextVars = Object.assign({}, scope.vars);
      unknowns.forEach((u, idx) => { nextVars[u] = pt[idx]; });
      const s = { vars: nextVars, funcs: scope.funcs };
      const c = { trace: null, depth: 1, fast: !!fast };
      return eqAsts.map(([L, R]) => asReal(evalFreeNode(L, s, c)) - asReal(evalFreeNode(R, s, c)));
    }

    function solveLinear(A, b) {
      const k = A.length;
      const aug = A.map((r, i) => r.slice().concat([b[i]]));
      for (let c = 0; c < k; c++) {
        let piv = c;
        for (let r = c + 1; r < k; r++) if (Math.abs(aug[r][c]) > Math.abs(aug[piv][c])) piv = r;
        if (Math.abs(aug[piv][c]) < 1e-12) return null;
        if (piv !== c) { const t = aug[c]; aug[c] = aug[piv]; aug[piv] = t; }
        const d = aug[c][c];
        for (let j = c; j <= k; j++) aug[c][j] /= d;
        for (let r = 0; r < k; r++) {
          if (r === c) continue;
          const f = aug[r][c];
          for (let j = c; j <= k; j++) aug[r][j] -= f * aug[c][j];
        }
      }
      return aug.map(r => r[k]);
    }

    function newtonFrom(start) {
      let x = start.slice();
      for (let it = 0; it < 40; it++) {
        let F;
        try { F = evalVec(x, false); } catch (_) { return null; }
        if (F.some(v => !Number.isFinite(v))) return null;
        const normF = Math.hypot(...F);
        if (normF < 1e-10) return x;
        const J = Array.from({ length: n }, () => new Array(n).fill(0));
        const h = 1e-6;
        for (let j = 0; j < n; j++) {
          const xp = x.slice(); xp[j] += h;
          const xm = x.slice(); xm[j] -= h;
          let Fp, Fm;
          try { Fp = evalVec(xp, false); Fm = evalVec(xm, false); } catch (_) { return null; }
          for (let i = 0; i < n; i++) J[i][j] = (Fp[i] - Fm[i]) / (2 * h);
        }
        const dx = solveLinear(J, F.map(v => -v));
        if (!dx || dx.some(v => !Number.isFinite(v))) return null;
        // Backtracking damping
        let alpha = 1;
        let accepted = false;
        for (let ls = 0; ls < 8; ls++) {
          const nx = x.map((xi, idx) => xi + alpha * dx[idx]);
          try {
            const nF = evalVec(nx, false);
            if (!nF.some(v => !Number.isFinite(v)) && Math.hypot(...nF) < normF * (1 - 1e-4 * alpha) + 1e-12) {
              x = nx; accepted = true; break;
            }
          } catch (_) {}
          alpha *= 0.5;
        }
        if (!accepted) x = x.map((xi, idx) => xi + 0.5 * dx[idx]);
      }
      try {
        const finalF = evalVec(x, false);
        return Math.hypot(...finalF) < 1e-6 ? x : null;
      } catch (_) { return null; }
    }

    const seeds = [];
    if (n === 2) {
      for (const a of [-5, -2, 0.5, 2, 5]) for (const b of [-5, -1.5, 1.5, 4]) seeds.push([a, b]);
    } else if (n === 3) {
      for (const a of [-3, 1, 3]) for (const b of [-2, 1, 3]) for (const c of [-2, 1, 3]) seeds.push([a, b, c]);
    } else {
      seeds.push(new Array(n).fill(0.5), new Array(n).fill(-1.5), new Array(n).fill(2));
    }

    const solutions = [];
    for (const s of seeds) {
      const sol = newtonFrom(s);
      if (!sol) continue;
      const cleaned = sol.map(v => Math.abs(v) < 1e-9 ? 0 : v);
      const dup = solutions.some(old => Math.hypot(...old.map((v, i) => v - cleaned[i])) < 1e-4);
      if (!dup) solutions.push(cleaned);
      if (solutions.length >= 8) break;
    }
    return solutions;
  }

  // =========================================================================
  // 7. MULTI-LINE NOTEBOOK RUNNER (MAIN PUBLIC ENTRYPOINT)
  // =========================================================================

  function evaluateNotebook(text, opts) {
    opts = opts || {};
    const rawLines = String(text || '').split(/\r?\n/);
    const scope = { vars: Object.assign({}, opts.initialVars || {}), funcs: {} };
    const knownNames = new Set(Object.keys(scope.vars));
    const results = [];

    for (let idx = 0; idx < rawLines.length; idx++) {
      let line = rawLines[idx].trim();
      if (!line || line.startsWith('//') || line.startsWith('#')) continue;
      const cmtIdx = line.indexOf('//');
      if (cmtIdx >= 0) line = line.slice(0, cmtIdx).trim();
      if (!line) continue;

      const lineNo = results.length + 1;
      try {
        const entry = evaluateSingleLine(line, scope, knownNames, opts);
        entry.lineNo = lineNo;
        entry.raw = line;
        results.push(entry);
      } catch (err) {
        const isSyntaxOrDomain = !!(err && (err.isSyntaxError || err.isDomainError));
        let fallbackLatex = '';
        try {
          const pv = previewLines(line);
          if (pv.length && pv[0].ok) fallbackLatex = pv[0].latex;
        } catch (_) {}
        if (isSyntaxOrDomain) {
          results.push({
            lineNo,
            raw: line,
            kind: 'syntax_error',
            inputLatex: fallbackLatex,
            error: err.message || String(err),
            confidence: 'error',
            suggestAI: false,
            steps: []
          });
        } else {
          results.push({
            lineNo,
            raw: line,
            kind: 'needs_ai',
            inputLatex: fallbackLatex,
            error: err.message || String(err),
            confidence: 'needs_ai',
            suggestAI: true,
            aiReason: '本地离线数学引擎已尽力尝试，但该公式结构较复杂或含多抽象参数，暂难直接给出解析结果与过程；建议接入在线 AI 大模型 API 进行深度推导。',
            steps: []
          });
        }
      }
    }
    return { results, scope };
  }

  function tryLinearSystemMatrix(semiParts, unknowns) {
    // Check if every equation in semiParts is linear in unknowns and free of compound ops
    if (!MF.LinAlg || unknowns.length < 2 || unknowns.length > 5) return null;
    try {
      const A = [], b = [];
      for (const p of semiParts) {
        if (isCompoundExprText(p)) return null;
        const eq = splitTopLevelEq(p);
        if (!eq) return null;
        const diff = P.B('-', P.parseExpr(eq[0]), P.parseExpr(eq[1]));
        const zeroScope = {};
        unknowns.forEach(u => { zeroScope[u] = 0; });
        const c0 = P.evalAST(diff, zeroScope, { angleMode: 'RAD' });
        if (!Number.isFinite(c0)) return null;
        const row = [];
        for (const u of unknowns) {
          const sc = Object.assign({}, zeroScope, { [u]: 1 });
          const val = P.evalAST(diff, sc, { angleMode: 'RAD' });
          if (!Number.isFinite(val)) return null;
          row.push(val - c0);
        }
        // Verify linearity at random test vector
        const testSc = {};
        let expected = c0;
        unknowns.forEach((u, idx) => { const tv = 1.7 + idx * 0.63; testSc[u] = tv; expected += row[idx] * tv; });
        const actual = P.evalAST(diff, testSc, { angleMode: 'RAD' });
        if (!Number.isFinite(actual) || Math.abs(actual - expected) > 1e-6 * (1 + Math.abs(expected))) return null;
        A.push(row);
        b.push(-c0);
      }
      return { A, b };
    } catch (_) {
      return null;
    }
  }

  function evaluateSingleLine(line, scope, knownNames, opts) {
    opts = opts || {};
    const angleMode = opts.angleMode || (MF.Settings && MF.Settings.angleMode) || 'DEG';
    const globalComplex = opts.complexMode !== undefined ? !!opts.complexMode : !!(MF.Settings && MF.Settings.complexMode);

    let normLine = normalizeFreeInput(line);
    // Strip a harmless trailing lone '=' (e.g. "1 + 2 =", "sin(30°) =") so pressing '=' on a calculator NEVER errors!
    if (/[^<>!=]=\s*$/.test(normLine)) {
      normLine = normLine.replace(/=\s*$/, '').trim();
      if (!normLine) throw new MF.MathSyntaxError('表达式为空，请输入数字或公式');
    }
    const fnSet = new Set(Object.keys(scope.funcs || {}));

    // 1) Multi-equation system separated by ';'
    const semiParts = splitTopLevelChar(normLine, ';').map(s => s.trim()).filter(Boolean);
    if (semiParts.length > 1 && semiParts.every(p => splitTopLevelEq(p) !== null)) {
      const eqAsts = [];
      const unknownsSet = new Set();
      const eqLatexs = [];
      for (const p of semiParts) {
        const [ls, rs] = splitTopLevelEq(p);
        const la = parseFreeExpr(ls, knownNames);
        const ra = parseFreeExpr(rs, knownNames);
        eqAsts.push([la, ra]);
        eqLatexs.push(`${freeAstToLatex(la)} = ${freeAstToLatex(ra)}`);
        const fv = new Set([...collectFreeVars(la, null, null, fnSet), ...collectFreeVars(ra, null, null, fnSet)]);
        for (const v of fv) {
          if (!Object.prototype.hasOwnProperty.call(scope.vars, v)) unknownsSet.add(v);
        }
      }
      const unknowns = Array.from(unknownsSet);

      // 1a) Friendly 2-variable linear system (x, y) -> elimination steps via SchoolMath!
      if (semiParts.length === 2 && unknowns.length === 2 && unknowns.includes('x') && unknowns.includes('y') && !semiParts.some(isCompoundExprText) && MF.SchoolMath && Object.keys(scope.vars).filter(k => k !== 'ans').length === 0) {
        try {
          const sRes = MF.SchoolMath.solveSimpleSystem(semiParts[0], semiParts[1]);
          if (Number.isFinite(sRes.x)) scope.vars.x = sRes.x;
          if (Number.isFinite(sRes.y)) scope.vars.y = sRes.y;
          return {
            kind: 'equation',
            inputLatex: `\\begin{cases} ${eqLatexs.join(' \\\\ ')} \\end{cases}`,
            resultLatex: sRes.resultLatex,
            plainResult: Number.isFinite(sRes.x) ? `x = ${fmtNum(sRes.x)}, y = ${fmtNum(sRes.y)}` : sRes.resultLatex,
            confidence: 'full',
            suggestAI: false,
            steps: sRes.steps || [],
            plotHint: sRes.plotHint || { mode: '2d-implicit', exprs: semiParts }
          };
        } catch (_) {}
      }

      // 1b) General n-variable linear system -> exact BigInt RREF via MF.LinAlg!
      if (semiParts.length === unknowns.length && Object.keys(scope.vars).filter(k => k !== 'ans').length === 0) {
        const lin = tryLinearSystemMatrix(semiParts, unknowns);
        if (lin && MF.LinAlg) {
          try {
            const laRes = MF.LinAlg.solveLinearSystem(lin.A, lin.b);
            let resTex = laRes.resultLatex;
            let plain = laRes.status;
            if (laRes.status === 'unique' && laRes.solution) {
              resTex = unknowns.map((u, i) => `${u} = ${laRes.solution[i][0].toLatex()}`).join(',\\quad ');
              plain = unknowns.map((u, i) => `${u} = ${laRes.solution[i][0].toString()}`).join(', ');
              unknowns.forEach((u, i) => { scope.vars[u] = laRes.solution[i][0].toFloat(); knownNames.add(u); });
            }
            return {
              kind: 'equation',
              inputLatex: `\\begin{cases} ${eqLatexs.join(' \\\\ ')} \\end{cases}`,
              resultLatex: resTex,
              plainResult: plain,
              confidence: 'full',
              suggestAI: false,
              steps: laRes.steps || [],
              plotHint: unknowns.length === 2 && unknowns.includes('x') && unknowns.includes('y') ? { mode: '2d-implicit', exprs: semiParts } : null
            };
          } catch (_) {}
        }
      }

      // 1c) Nonlinear or compound system -> damped Newton-Raphson
      const sols = solveSystemEquations(eqAsts, unknowns, scope);
      const steps = [
        {
          badge: '自由方程组',
          title: `识别 ${eqAsts.length} 元方程组（未知数：${unknowns.join(', ')}）`,
          desc: '支持线性与非线性联立求解：',
          latex: `\\begin{cases} ${eqLatexs.join(' \\\\ ')} \\end{cases}`
        }
      ];
      if (!sols.length) {
        return {
          kind: 'equation',
          inputLatex: `\\begin{cases} ${eqLatexs.join(' \\\\ ')} \\end{cases}`,
          resultLatex: '\\text{未在实数域内找到满足条件的解}',
          plainResult: '无实数解',
          confidence: 'needs_ai',
          suggestAI: true,
          aiReason: '离线数值方程组求解器未找到实数解（可能为复数解、无穷多解或高度奇异系统），建议接入在线 AI 大模型 API 辅助推导。',
          steps
        };
      }
      const solLatex = sols.map((s, idx) => {
        const pair = unknowns.map((u, i) => `${u} = ${valueToLatex(s[i])}`).join(',\\; ');
        return sols.length > 1 ? `(${idx + 1})\\; ${pair}` : pair;
      }).join(' \\quad\\text{或}\\quad ');
      if (sols.length === 1) {
        unknowns.forEach((u, i) => { scope.vars[u] = sols[0][i]; knownNames.add(u); });
      }
      steps.push({
        badge: '数值验证通过',
        title: `共找到 ${sols.length} 组实数解`,
        desc: '所有解均已回代方程组验证残差 $< 10^{-6}$：',
        latex: solLatex
      });
      return {
        kind: 'equation',
        inputLatex: `\\begin{cases} ${eqLatexs.join(' \\\\ ')} \\end{cases}`,
        resultLatex: solLatex,
        plainResult: sols.map(s => '(' + unknowns.map((u, i) => `${u}=${fmtNum(s[i])}`).join(', ') + ')').join(' ; '),
        steps,
        plotHint: unknowns.length === 2 && unknowns.includes('x') && unknowns.includes('y')
          ? { mode: '2d-implicit', exprs: semiParts }
          : null
      };
    }

    // 2) Check single top-level '='
    const eqSplit = splitTopLevelEq(normLine);
    if (eqSplit) {
      const lhsStr = eqSplit[0].trim();
      const rhsStr = eqSplit[1].trim();
      if (!lhsStr) throw new MF.MathSyntaxError('等号左侧不能为空');
      if (!rhsStr) {
        // Fallback if something still produced empty RHS
        return evaluateSingleLine(lhsStr, scope, knownNames, opts);
      }

      // 2a) Function definition: f(x) = expr  or  g(x, y) = expr
      const fnDefMatch = lhsStr.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*\(\s*([a-zA-Z0-9_,\s]+)\s*\)$/);
      if (fnDefMatch && !FREE_KEYWORDS.has(fnDefMatch[1])) {
        const fnName = fnDefMatch[1];
        const params = fnDefMatch[2].split(',').map(s => s.trim()).filter(Boolean);
        const rhsAst = parseFreeExpr(rhsStr, new Set([...knownNames, fnName, ...params]));
        scope.funcs[fnName] = { params, ast: rhsAst, raw: rhsStr };
        knownNames.add(fnName);
        const defLatex = `${fnName}(${params.join(', ')}) = ${freeAstToLatex(rhsAst)}`;
        const steps = [{
          badge: '自定义函数',
          title: `已注册函数 ${fnName}(${params.join(', ')})`,
          desc: '后续任意行可直接调用该函数，也可对其进行求导、定积分、求和或直接绘图：',
          latex: defLatex
        }];
        let plotHint = null;
        if (params.length === 1) {
          plotHint = { mode: '2d-free', expr: rhsStr, varName: params[0], label: `${fnName}(${params[0]})`, scopeSnap: cloneScope(scope) };
        } else if (params.length === 2) {
          plotHint = { mode: '3d-free', expr: rhsStr, vars: params, label: `${fnName}(${params.join(',')})`, scopeSnap: cloneScope(scope) };
        }
        return {
          kind: 'funcdef',
          inputLatex: defLatex,
          resultLatex: `\\text{已定义 } ${defLatex}`,
          plainResult: `${fnName}(${params.join(',')}) = ${rhsStr}`,
          steps,
          plotHint
        };
      }

      // 2b) Variable assignment: a = expr (bare variable name on LHS, RHS has no unbound variables)
      const varMatch = lhsStr.match(/^([a-zA-Z][a-zA-Z0-9_]*)$/);
      const rhsAst = parseFreeExpr(rhsStr, knownNames);
      const rhsFreeVars = collectFreeVars(rhsAst, null, null, fnSet);
      const rhsUnbound = Array.from(rhsFreeVars).filter(v => !Object.prototype.hasOwnProperty.call(scope.vars, v));
      if (varMatch && !FREE_KEYWORDS.has(varMatch[1]) && !FREE_CONSTS.has(varMatch[1]) && rhsUnbound.length === 0) {
        const vName = varMatch[1];
        const trace = [];
        const useComplex = globalComplex || astHasImaginary(rhsAst);
        const val = evalFreeNode(rhsAst, scope, { trace, depth: 0, fast: false, angleMode, complexMode: useComplex });
        scope.vars[vName] = val;
        scope.vars.ans = val;
        knownNames.add(vName);
        const resLatex = `${vName} = ${valueToLatex(val)}`;
        const approx = (typeof val === 'number' && recognizeExact(val) && recognizeExact(val) !== fmtNum(val)) ? ` \\approx ${fmtNum(val)}` : '';
        if (trace.length > 0) {
          trace.push({
            badge: '变量赋值',
            title: `合并各项结果并存入变量 ${vName}`,
            desc: `后续算式可直接引用 $${vName}$ 或 $\\text{ans}$：`,
            latex: `${vName} = ${freeAstToLatex(rhsAst)} = ${valueToLatex(val)}${approx}`
          });
        }
        return {
          kind: 'assign',
          inputLatex: `${vName} = ${freeAstToLatex(rhsAst)}`,
          resultLatex: `${resLatex}${approx}`,
          exactLatex: resLatex,
          decimalLatex: `${vName} = ${valueToPlain(val)}`,
          plainResult: `${vName} = ${valueToPlain(val)}`,
          value: val,
          steps: trace
        };
      }

      // 2b.5) Natural Human Function & Curve Equations (NEVER throw "multi-unknown error" for these!):
      //   - Explicit 2D function:   y = f(x)  (including y = {piecewise}!)
      //   - Explicit 3D surface:    z = f(x, y)
      //   - Polar 2D curve:         r = f(theta)
      //   - Implicit 2D curve:      F(x, y) = G(x, y)  (e.g. x² + y² = 9, x²/9 + y²/4 = 1)
      //   - Implicit 3D isosurface: F(x, y, z) = G(x, y, z)  (e.g. x² + y² + z² = 4)
      if (lhsStr === 'y' && !rhsUnbound.includes('y') && rhsUnbound.length === 1) {
        const vName = rhsUnbound[0];
        const snap = cloneScope(scope);
        const isComp = hasCompoundOperator(rhsAst);
        const samples = [-2, -1, 0, 1, 2].map(xv => {
          try {
            const yv = evalFreeNode(rhsAst, withVar(snap, vName, xv), { trace: null, depth: 1, fast: true, angleMode: 'RAD' });
            return { x: xv, y: typeof yv === 'number' && Number.isFinite(yv) ? yv : NaN };
          } catch (_) { return { x: xv, y: NaN }; }
        }).filter(p => Number.isFinite(p.y));
        let isPoly = false;
        if (!isComp && MF.SchoolMath && MF.SchoolMath.extractPolyCoeffs) {
          try { isPoly = !!MF.SchoolMath.extractPolyCoeffs(P.parseExpr(rhsStr), vName); } catch (_) {}
        }
        const contextActions = isComp
          ? [{ id: 'plot2d', label: '📈 2D 绘图', expr: rhsStr, varName: vName, isCompound: true, scopeSnap: snap }]
          : [
              { id: 'analyze', label: '🔎 函数性质体检', expr: rhsStr, varName: vName },
              ...(isPoly ? [{ id: 'factor', label: '🧩 展开/因式分解', expr: rhsStr, varName: vName }] : []),
              { id: 'deriv', label: 'd/dx 求导', expr: rhsStr, varName: vName },
              { id: 'indefinite', label: '∫ 不定积分', expr: rhsStr, varName: vName },
              { id: 'plot2d', label: '📈 2D 绘图', expr: rhsStr, varName: vName, isCompound: false }
            ];
        const sampleTex = samples.map(p => `y(${p.x}) = ${fmtNum(p.y)}`).join(',\\; ');
        return {
          kind: 'function',
          varName: vName,
          exprRaw: rhsStr,
          contextActions,
          inputLatex: `y = ${freeAstToLatex(rhsAst)}`,
          resultLatex: sampleTex || '',
          plainResult: `显式函数 y = ${rhsStr}`,
          confidence: 'full',
          suggestAI: false,
          steps: [],
          plotHint: isComp
            ? { mode: '2d-free', expr: rhsStr, varName: vName, label: `y = ${rhsStr}`, scopeSnap: snap }
            : { mode: '2d', exprs: [rhsStr], varName: vName }
        };
      }

      if (lhsStr === 'z' && !rhsUnbound.includes('z') && rhsUnbound.length >= 1 && rhsUnbound.every(v => v === 'x' || v === 'y')) {
        const snap = cloneScope(scope);
        const isComp = hasCompoundOperator(rhsAst);
        const contextActions = isComp
          ? [{ id: 'plot3d', label: '🧊 3D 曲面建模', expr: rhsStr, isCompound: true, scopeSnap: snap }]
          : [
              { id: 'partial', label: '∂ 偏导/梯度/海森', expr: rhsStr },
              { id: 'plot3d', label: '🧊 3D 曲面建模', expr: rhsStr, isCompound: false }
            ];
        return {
          kind: 'surface',
          exprRaw: rhsStr,
          contextActions,
          inputLatex: `z = ${freeAstToLatex(rhsAst)}`,
          resultLatex: '',
          plainResult: `3D 显式曲面 z = ${rhsStr}`,
          confidence: 'full',
          suggestAI: false,
          steps: [{
            badge: '3D 显式曲面',
            title: '已识别三维曲面 z = f(x, y)',
            desc: '点击上方快捷按钮可直接生成可 360° 旋转的 3D 曲面模型，或求偏导数、梯度与海森矩阵。'
          }],
          plotHint: isComp ? { mode: '3d-free', expr: rhsStr, scopeSnap: snap } : { mode: '3d', expr: rhsStr }
        };
      }

      if (lhsStr === 'r' && !rhsUnbound.includes('r') && rhsUnbound.length === 1 && rhsUnbound[0] === 'theta') {
        return {
          kind: 'function',
          curveType: 'polar',
          varName: 'theta',
          exprRaw: rhsStr,
          contextActions: [{ id: 'plot2d-polar', label: '📈 2D 极坐标绘图', expr: rhsStr }],
          inputLatex: `r = ${freeAstToLatex(rhsAst)}`,
          resultLatex: '',
          plainResult: `极坐标曲线 r(θ) = ${rhsStr}`,
          confidence: 'full',
          suggestAI: false,
          steps: [{
            badge: '2D 极坐标曲线',
            title: '已识别极坐标方程 r = f(θ)',
            desc: '点击上方按钮立即切换至极坐标网格绘制完整轨迹（支持心形线、玫瑰线、螺线等）。'
          }],
          plotHint: { mode: '2d-polar', expr: rhsStr }
        };
      }

      // 2c) Single Equation to Solve or Implicit Curve/Surface!
      const lhsAst = parseFreeExpr(lhsStr, knownNames);
      const allFree = new Set([...collectFreeVars(lhsAst, null, null, fnSet), ...collectFreeVars(rhsAst, null, null, fnSet)]);
      const unknowns = Array.from(allFree).filter(v => !Object.prototype.hasOwnProperty.call(scope.vars, v));

      if (unknowns.length === 0) {
        // Pure identity/equality check (e.g. 1 + 2 = 3)
        const useComplex = globalComplex || astHasImaginary(lhsAst) || astHasImaginary(rhsAst);
        const lv = evalFreeNode(lhsAst, scope, { trace: null, depth: 0, fast: false, angleMode, complexMode: useComplex });
        const rv = evalFreeNode(rhsAst, scope, { trace: null, depth: 0, fast: false, angleMode, complexMode: useComplex });
        const eqOk = typeof lv === 'number' && typeof rv === 'number' && Math.abs(lv - rv) < 1e-8;
        const eqLatex = `${freeAstToLatex(lhsAst)} = ${freeAstToLatex(rhsAst)}`;
        return {
          kind: 'value',
          inputLatex: eqLatex,
          resultLatex: eqOk ? `\\text{等式成立 } (${valueToLatex(lv)} = ${valueToLatex(rv)})` : `\\text{等式不成立 } (${valueToLatex(lv)} \\neq ${valueToLatex(rv)})`,
          plainResult: eqOk ? `等式成立 (${valueToPlain(lv)})` : `等式不成立 (${valueToPlain(lv)} ≠ ${valueToPlain(rv)})`,
          value: lv,
          confidence: 'full',
          suggestAI: false,
          steps: [{
            badge: eqOk ? '恒等检验通过' : '等式检验',
            title: eqOk ? '等式两边数值相等' : '等式两边数值不相等',
            desc: `左端 $= ${valueToLatex(lv)}$，右端 $= ${valueToLatex(rv)}$：`,
            latex: eqOk ? `${valueToLatex(lv)} = ${valueToLatex(rv)}` : `${valueToLatex(lv)} \\neq ${valueToLatex(rv)}`
          }]
        };
      }

      if (unknowns.length === 1) {
        const u = unknowns[0];
        const eqLatex = `${freeAstToLatex(lhsAst)} = ${freeAstToLatex(rhsAst)}`;
        // Prefer exact analytic solver (SchoolMath.solveEquation) whenever no compound ops or custom funcs!
        if (!hasCompoundOperator(lhsAst) && !hasCompoundOperator(rhsAst) && Object.keys(scope.funcs || {}).length === 0 && Object.keys(scope.vars).filter(k => k !== 'ans').length === 0 && MF.SchoolMath) {
          try {
            const sRes = MF.SchoolMath.solveEquation(`${lhsStr} = ${rhsStr}`, { angleMode });
            if (sRes.roots && sRes.roots.length === 1) scope.vars.ans = sRes.roots[0];
            return {
              kind: 'equation',
              inputLatex: eqLatex,
              resultLatex: sRes.resultLatex,
              plainResult: sRes.roots && sRes.roots.length ? sRes.roots.map(r => `${u} = ${fmtNum(r)}${sRes.isAngleDeg ? '°' : ''}`).join(', ') : '无实数解',
              roots: sRes.roots || [],
              confidence: 'full',
              suggestAI: false,
              steps: sRes.steps || [],
              plotHint: sRes.plotHint || { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
            };
          } catch (_) {}
        }

        // Compound equation (e.g. ∫(x^2, x, 0, a) = 9) -> wide multi-scale solver
        const roots = solveSingleEquation(lhsAst, rhsAst, u, scope);
        const steps = [{
          badge: '自由方程求解',
          title: `构造残差函数 g(${u}) = LHS − RHS 求解未知数 ${u}`,
          desc: '支持在方程中自由包含定积分、二重积分、求和、导数、对数与三角函数：',
          latex: eqLatex
        }];
        if (!roots.length) {
          return {
            kind: 'equation',
            inputLatex: eqLatex,
            resultLatex: '\\text{在宽范围 } [-2000, 2000] \\text{ 内未找到实数根}',
            plainResult: '无实数解',
            confidence: 'needs_ai',
            suggestAI: true,
            aiReason: '离线数值扫描在 [-2000, 2000] 未发现实数根（可能为复根或无实解），可接入在线 AI 模型进一步分析。',
            steps
          };
        }
        const rootsLatex = roots.map((r, idx) => {
          const ex = recognizeExact(r);
          const lbl = roots.length > 1 ? `${u}_{${idx + 1}}` : u;
          return ex && ex !== fmtNum(r) ? `${lbl} = ${ex} \\approx ${fmtNum(r)}` : `${lbl} = ${fmtNum(r)}`;
        }).join(',\\quad ');
        if (roots.length === 1) scope.vars.ans = roots[0];
        steps.push({
          badge: '高精度求根验算',
          title: `在实数域找到 ${roots.length} 个解`,
          desc: '经宽域多尺度扫描 + 二分/牛顿精修并回代验算：',
          latex: rootsLatex
        });
        return {
          kind: 'equation',
          inputLatex: eqLatex,
          resultLatex: rootsLatex,
          plainResult: roots.map(r => `${u} = ${fmtNum(r)}`).join(', '),
          roots,
          steps,
          plotHint: {
            mode: '2d-free',
            expr: `(${lhsStr}) - (${rhsStr})`,
            varName: u,
            label: `g(${u}) = LHS - RHS`,
            scopeSnap: cloneScope(scope)
          }
        };
      }
      if (unknowns.length === 2 && unknowns.includes('x') && unknowns.includes('y')) {
        const eqLatex = `${freeAstToLatex(lhsAst)} = ${freeAstToLatex(rhsAst)}`;
        const eqRaw = `${lhsStr} = ${rhsStr}`;
        return {
          kind: 'function',
          curveType: 'implicit',
          exprRaw: eqRaw,
          contextActions: [{ id: 'plot2d-implicit', label: '📈 2D 隐函数绘图', expr: eqRaw }],
          inputLatex: eqLatex,
          resultLatex: '',
          plainResult: `2D 隐函数曲线 ${eqRaw}`,
          confidence: 'full',
          suggestAI: false,
          steps: [{
            badge: '2D 隐函数曲线',
            title: '已识别二维隐函数曲线 F(x, y) = 0（圆、椭圆、双曲线等）',
            desc: '点击上方按钮直接绘制隐函数曲线；若想解二元方程组，请用分号 `;` 隔开第二条方程（如 `2x+y=5; x-y=1`）。'
          }],
          plotHint: { mode: '2d-implicit', exprs: [eqRaw] }
        };
      }

      if (unknowns.length === 3 && unknowns.includes('x') && unknowns.includes('y') && unknowns.includes('z')) {
        const eqLatex = `${freeAstToLatex(lhsAst)} = ${freeAstToLatex(rhsAst)}`;
        const eqRaw = `${lhsStr} = ${rhsStr}`;
        return {
          kind: 'surface',
          curveType: 'implicit3d',
          exprRaw: eqRaw,
          contextActions: [{ id: 'plot3d-implicit', label: '🧊 3D 隐式曲面建模', expr: eqRaw }],
          inputLatex: eqLatex,
          resultLatex: '',
          plainResult: `3D 隐式等值面 ${eqRaw}`,
          confidence: 'full',
          suggestAI: false,
          steps: [{
            badge: '3D 隐式曲面',
            title: '已识别三维隐式等值面 F(x, y, z) = 0',
            desc: '点击上方按钮即可实时提取三维等值面模型（球面、椭球、双曲面等）。'
          }],
          plotHint: { mode: '3d-implicit', expr: eqRaw }
        };
      }

      throw new MF.MathSyntaxError(`单个方程含多个未知数 (${unknowns.join(', ')})，请用分号 ; 分隔输入方程组`);
    }

    // 3) Standalone Expression
    const ast = parseFreeExpr(normLine, knownNames);
    const inputLatex = freeAstToLatex(ast);
    const freeVars = Array.from(collectFreeVars(ast, null, null, fnSet)).filter(v => !Object.prototype.hasOwnProperty.call(scope.vars, v));

    function isInequalityAst(n) {
      if (!n) return false;
      if (n.type === 'cmp' && ['<', '>', '<=', '>='].includes(n.op)) return true;
      if (n.type === 'logic' && n.op === '&&') return isInequalityAst(n.left) && isInequalityAst(n.right);
      return false;
    }

    // 3.0) Standalone Inequality (including chained 0 < x < 5 and rational (x-1)/(x-2) > 0!)
    if (isInequalityAst(ast) && freeVars.length === 1 && !hasCompoundOperator(ast) && MF.SchoolMath) {
      const sRes = MF.SchoolMath.solveInequality(normLine);
      return {
        kind: 'inequality',
        inputLatex,
        resultLatex: sRes.resultLatex,
        plainResult: sRes.resultLatex,
        confidence: 'full',
        suggestAI: false,
        steps: sRes.steps || [],
        plotHint: sRes.plotHint || null
      };
    }

    // 3a) Direct LinAlg BigInt Step-by-Step Bridge for standalone det / inv / rref / eigen / trans
    if (ast.type === 'call' && ['det', 'inv', 'rref', 'eigen', 'trans', 'transpose'].includes(ast.name) && ast.args.length === 1 && freeVars.length === 0 && MF.LinAlg) {
      try {
        const argVal = evalFreeNode(ast.args[0], scope, { trace: null, depth: 1, fast: false, angleMode: 'RAD' });
        if (isMatrix(argVal)) {
          const rawRows = matToRealRows(argVal);
          let laRes = null;
          if (ast.name === 'det') laRes = MF.LinAlg.determinantWithSteps(rawRows);
          else if (ast.name === 'inv') laRes = MF.LinAlg.inverseWithSteps(rawRows);
          else if (ast.name === 'rref') laRes = MF.LinAlg.rrefWithSteps(rawRows);
          else if (ast.name === 'eigen') laRes = MF.LinAlg.eigenWithSteps(rawRows);
          else if (ast.name === 'trans' || ast.name === 'transpose') laRes = MF.LinAlg.transposeAndAdjugate(rawRows);
          if (laRes) {
            if (ast.name === 'det' && laRes.det) scope.vars.ans = laRes.det.toFloat();
            return {
              kind: 'value',
              inputLatex,
              resultLatex: laRes.resultLatex,
              plainResult: ast.name === 'det' && laRes.det ? laRes.det.toString() : laRes.resultLatex,
              value: ast.name === 'det' && laRes.det ? laRes.det.toFloat() : argVal,
              confidence: 'full',
              suggestAI: false,
              steps: laRes.steps || [],
              plotHint: laRes.plotHint || null
            };
          }
        }
      } catch (e) {
        if (e && (e.isDomainError || e.isSyntaxError)) throw e;
      }
    }

    // 3b) Direct Symbolic Calculus Bridge (diff, pd, indefinite/definite/double/triple int, lim)
    if (ast.type === 'call' && !hasCompoundOperator(ast.args[0]) && MF.Calculus) {
      if ((ast.name === 'pd' || (ast.name === 'diff' && ast.args.length <= 3)) && ast.args.length >= 2) {
        const vName = ast.args[1].name || 'x';
        const ord = (ast.name === 'diff' && ast.args.length === 3 && ast.args[2].type === 'num') ? ast.args[2].value : 1;
        try {
          const res = MF.Calculus.differentiateWithSteps(freeAstToPlain(ast.args[0]), vName, ord);
          return {
            kind: 'symbolic',
            inputLatex,
            resultLatex: res.resultLatex,
            plainResult: res.resultString || res.resultLatex,
            confidence: 'full',
            suggestAI: false,
            steps: res.steps || [],
            plotHint: freeVars.length === 1 ? (res.plotHint || null) : (freeVars.length === 2 && freeVars.includes('x') && freeVars.includes('y') ? { mode: '3d', expr: res.resultString } : null)
          };
        } catch (_) {}
      }
      if (ast.name === 'int' && ast.args.length === 2) {
        const vName = ast.args[1].name || 'x';
        const res = MF.Calculus.indefiniteIntegral(freeAstToPlain(ast.args[0]), vName);
        if (res && res.success) {
          return {
            kind: 'symbolic',
            inputLatex,
            resultLatex: res.resultLatex,
            plainResult: res.resultLatex,
            confidence: 'full',
            suggestAI: false,
            steps: res.steps || [],
            plotHint: freeVars.length === 1 ? (res.plotHint || null) : null
          };
        }
        return {
          kind: 'needs_ai',
          inputLatex,
          resultLatex: res ? res.resultLatex : '\\text{无初等封闭原函数}',
          plainResult: '无初等封闭原函数（建议改定积分或调用 AI 模型）',
          confidence: 'needs_ai',
          suggestAI: true,
          aiReason: '该函数没有初等封闭原函数（可能涉及误差函数 erf、正弦积分 Si 等特殊函数），本地离线引擎无法写出初等不定积分结果；建议接入在线 AI 模型获取特殊函数解析或泰勒级数展开。',
          steps: res && res.steps ? res.steps : []
        };
      }
      if (ast.name === 'lim' && ast.args.length >= 3 && freeVars.length === 0 && Object.keys(scope.funcs || {}).length === 0) {
        try {
          const vName = ast.args[1].name || 'x';
          const dirNum = ast.args[3] ? asReal(evalFreeNode(ast.args[3], scope, { trace: null, depth: 1, fast: true, angleMode: 'RAD' })) : 0;
          const dirStr = dirNum > 0 ? 'right' : dirNum < 0 ? 'left' : 'both';
          const lRes = MF.Calculus.computeLimit(freeAstToPlain(ast.args[0]), vName, freeAstToPlain(ast.args[2]), dirStr);
          if (lRes) {
            if (Number.isFinite(lRes.value)) scope.vars.ans = lRes.value;
            return {
              kind: 'symbolic',
              inputLatex,
              resultLatex: lRes.resultLatex,
              plainResult: Number.isFinite(lRes.value) ? fmtNum(lRes.value) : lRes.resultLatex,
              value: lRes.value,
              confidence: 'full',
              suggestAI: false,
              steps: lRes.steps || [],
              plotHint: lRes.plotHint || null
            };
          }
        } catch (_) {}
      }
      // Standalone double integral -> full Calculus symbolic steps + 3D plotHint!
      if ((ast.name === 'iint' || ast.name === 'iint_polar') && ast.args.length >= 7 && freeVars.length === 0 && Object.keys(scope.funcs || {}).length === 0 && Object.keys(scope.vars).filter(k => k !== 'ans').length === 0) {
        try {
          const isPolar = ast.name === 'iint_polar';
          const v1 = ast.args[1].name || 'x', v2 = ast.args[4].name || 'y';
          const cfg = isPolar
            ? { coord: 'polar', expr: freeAstToPlain(ast.args[0]), thetaLow: freeAstToPlain(ast.args[2]), thetaHigh: freeAstToPlain(ast.args[3]), rLow: freeAstToPlain(ast.args[5]), rHigh: freeAstToPlain(ast.args[6]) }
            : (v1 === 'y' && v2 === 'x'
              ? { coord: 'cartesian', order: 'dxdy', expr: freeAstToPlain(ast.args[0]), yLow: freeAstToPlain(ast.args[2]), yHigh: freeAstToPlain(ast.args[3]), xLow: freeAstToPlain(ast.args[5]), xHigh: freeAstToPlain(ast.args[6]) }
              : { coord: 'cartesian', order: 'dydx', expr: freeAstToPlain(ast.args[0]), xLow: freeAstToPlain(ast.args[2]), xHigh: freeAstToPlain(ast.args[3]), yLow: freeAstToPlain(ast.args[5]), yHigh: freeAstToPlain(ast.args[6]) });
          const cRes = MF.Calculus.doubleIntegral(cfg);
          if (cRes && Number.isFinite(cRes.value)) {
            scope.vars.ans = cRes.value;
            return {
              kind: 'value',
              inputLatex,
              resultLatex: cRes.resultLatex,
              exactLatex: recognizeExact(cRes.value) || fmtNum(cRes.value),
              decimalLatex: fmtNum(cRes.value),
              plainResult: fmtNum(cRes.value),
              value: cRes.value,
              confidence: 'full',
              suggestAI: false,
              steps: cRes.steps || [],
              plotHint: cRes.plotHint || null
            };
          }
        } catch (_) {}
      }
      // Standalone triple integral -> full Calculus symbolic steps + 3D plotHint!
      if ((ast.name === 'iiint' || ast.name === 'iiint_cyl' || ast.name === 'iiint_sph') && ast.args.length >= 10 && freeVars.length === 0 && Object.keys(scope.funcs || {}).length === 0 && Object.keys(scope.vars).filter(k => k !== 'ans').length === 0) {
        try {
          const coord = ast.name === 'iiint_sph' ? 'spherical' : ast.name === 'iiint_cyl' ? 'cylindrical' : 'cartesian';
          const v1 = ast.args[1].name || 'x', v2 = ast.args[4].name || 'y', v3 = ast.args[7].name || 'z';
          const cfg = { coord, expr: freeAstToPlain(ast.args[0]) };
          if (coord === 'spherical') {
            cfg.thetaLow = freeAstToPlain(ast.args[2]); cfg.thetaHigh = freeAstToPlain(ast.args[3]);
            cfg.phiLow = freeAstToPlain(ast.args[5]); cfg.phiHigh = freeAstToPlain(ast.args[6]);
            cfg.rhoLow = freeAstToPlain(ast.args[8]); cfg.rhoHigh = freeAstToPlain(ast.args[9]);
          } else if (coord === 'cylindrical') {
            cfg.thetaLow = freeAstToPlain(ast.args[2]); cfg.thetaHigh = freeAstToPlain(ast.args[3]);
            cfg.rLow = freeAstToPlain(ast.args[5]); cfg.rHigh = freeAstToPlain(ast.args[6]);
            cfg.zLow = freeAstToPlain(ast.args[8]); cfg.zHigh = freeAstToPlain(ast.args[9]);
          } else {
            cfg.order = (v3 === 'z' && v2 === 'y') ? 'dzdydx' : (v3 === 'y' && v2 === 'z') ? 'dydzdx' : 'dxdydz';
            cfg[v1 + 'Low'] = freeAstToPlain(ast.args[2]); cfg[v1 + 'High'] = freeAstToPlain(ast.args[3]);
            cfg[v2 + 'Low'] = freeAstToPlain(ast.args[5]); cfg[v2 + 'High'] = freeAstToPlain(ast.args[6]);
            cfg[v3 + 'Low'] = freeAstToPlain(ast.args[8]); cfg[v3 + 'High'] = freeAstToPlain(ast.args[9]);
          }
          const cRes = MF.Calculus.tripleIntegral(cfg);
          if (cRes && Number.isFinite(cRes.value)) {
            scope.vars.ans = cRes.value;
            return {
              kind: 'value',
              inputLatex,
              resultLatex: cRes.resultLatex,
              exactLatex: recognizeExact(cRes.value) || fmtNum(cRes.value),
              decimalLatex: fmtNum(cRes.value),
              plainResult: fmtNum(cRes.value),
              value: cRes.value,
              confidence: 'full',
              suggestAI: false,
              steps: cRes.steps || [],
              plotHint: cRes.plotHint || null
            };
          }
        } catch (_) {}
      }
      // Symbolic definite integral with abstract parameters (e.g. ∫_0^b a*x^2 dx = a*b^3/3)
      if (ast.name === 'int' && ast.args.length >= 4 && freeVars.length > 0 && !hasCompoundOperator(ast.args[2]) && !hasCompoundOperator(ast.args[3])) {
        const vName = ast.args[1].name || 'x';
        try {
          const pAst = P.simplify(P.parseExpr(freeAstToPlain(ast.args[0])));
          const anti = MF.Calculus.integrateAST(pAst, vName, null, 0);
          if (anti) {
            const aAst = P.simplify(P.parseExpr(freeAstToPlain(ast.args[2])));
            const bAst = P.simplify(P.parseExpr(freeAstToPlain(ast.args[3])));
            const Fb = P.simplify(P.substitute(anti, vName, bAst));
            const Fa = P.simplify(P.substitute(anti, vName, aAst));
            const diffAst = P.simplify(P.B('-', Fb, Fa));
            const resTex = P.astToLatex(diffAst);
            return {
              kind: 'symbolic',
              inputLatex,
              resultLatex: resTex,
              plainResult: P.astToString(diffAst),
              confidence: 'full',
              suggestAI: false,
              steps: [
                {
                  badge: '含参符号原函数',
                  title: `对积分变量 ${vName} 求出含参原函数`,
                  desc: `将其他字母视为常数参数，求得 $F(${vName})$：`,
                  latex: `F(${vName}) = ${P.astToLatex(P.simplify(anti))}`
                },
                {
                  badge: '牛顿-莱布尼茨公式',
                  title: '代入含参上下限并化简',
                  desc: `计算 $F(${P.astToLatex(bAst)}) - F(${P.astToLatex(aAst)})$：`,
                  latex: `${inputLatex} = ${resTex}`
                }
              ],
              plotHint: freeVars.length === 1 ? { mode: '2d', exprs: [P.astToString(diffAst)] } : null
            };
          }
        } catch (_) {}
      }
    }

    // 3c) General 1-variable function expression -> Lightweight Summary + Instant Context Action Capsules!
    if (freeVars.length === 1) {
      const vName = freeVars[0];
      const snap = cloneScope(scope);
      const isCompound = hasCompoundOperator(ast);
      const samples = [-2, -1, 0, 1, 2].map(xv => {
        try {
          const yv = evalFreeNode(ast, withVar(snap, vName, xv), { trace: null, depth: 1, fast: true, angleMode: 'RAD' });
          return { x: xv, y: typeof yv === 'number' && Number.isFinite(yv) ? yv : NaN };
        } catch (_) { return { x: xv, y: NaN }; }
      }).filter(p => Number.isFinite(p.y));

      let isPoly = false;
      if (!isCompound && MF.SchoolMath && MF.SchoolMath.extractPolyCoeffs) {
        try { isPoly = !!MF.SchoolMath.extractPolyCoeffs(P.parseExpr(normLine), vName); } catch (_) {}
      }
      const contextActions = isCompound
        ? [{ id: 'plot2d', label: '📈 2D 绘图', expr: normLine, varName: vName, isCompound: true, scopeSnap: snap }]
        : [
            { id: 'analyze', label: '🔎 函数性质体检', expr: normLine, varName: vName },
            ...(isPoly ? [{ id: 'factor', label: '🧩 展开/因式分解', expr: normLine, varName: vName }] : []),
            { id: 'deriv', label: 'd/dx 求导', expr: normLine, varName: vName },
            { id: 'indefinite', label: '∫ 不定积分', expr: normLine, varName: vName },
            { id: 'plot2d', label: '📈 2D 绘图', expr: normLine, varName: vName, isCompound: false }
          ];

      const sampleTex = samples.map(p => `f(${p.x}) = ${fmtNum(p.y)}`).join(',\\; ');
      return {
        kind: 'function',
        varName: vName,
        exprRaw: normLine,
        contextActions,
        inputLatex: `f(${vName}) = ${inputLatex}`,
        resultLatex: sampleTex || '',
        plainResult: `关于 ${vName} 的函数（点上方快捷胶囊执行体检 / 求导 / 积分 / 绘图）`,
        confidence: isCompound ? 'numeric_only' : 'full',
        suggestAI: false,
        steps: [],
        plotHint: isCompound
          ? { mode: '2d-free', expr: normLine, varName: vName, label: `f(${vName})`, scopeSnap: snap }
          : { mode: '2d', exprs: [normLine], varName: vName }
      };
    }

    if (freeVars.length === 2 && freeVars.includes('x') && freeVars.includes('y')) {
      const snap = cloneScope(scope);
      const isCompound = hasCompoundOperator(ast);
      const contextActions = isCompound
        ? [{ id: 'plot3d', label: '🧊 3D 曲面建模', expr: normLine, isCompound: true, scopeSnap: snap }]
        : [
            { id: 'partial', label: '∂ 偏导/梯度/海森', expr: normLine },
            { id: 'plot3d', label: '🧊 3D 曲面建模', expr: normLine, isCompound: false }
          ];
      return {
        kind: 'surface',
        exprRaw: normLine,
        contextActions,
        inputLatex: `z(x, y) = ${inputLatex}`,
        resultLatex: '',
        plainResult: '二元函数 / 空间曲面（支持偏导/梯度/海森与 3D 建模）',
        confidence: 'full',
        suggestAI: false,
        steps: [{
          badge: '二元函数 / 曲面',
          title: '检测到双自由变量 x, y，已识别为 z = f(x, y)',
          desc: '点击上方快捷按钮可一键计算偏导数/梯度/海森矩阵，或在 3D 立体建模中旋转查看曲面。'
        }],
        plotHint: isCompound
          ? { mode: '3d-free', expr: normLine, vars: ['x', 'y'], label: 'z(x,y)', scopeSnap: snap }
          : { mode: '3d', expr: normLine }
      };
    }

    if (freeVars.length > 0) {
      return {
        kind: 'needs_ai',
        inputLatex,
        resultLatex: '\\text{含多抽象参数 } (' + freeVars.join(', ') + ')',
        plainResult: `含未赋值符号参数：${freeVars.join(', ')}`,
        confidence: 'needs_ai',
        suggestAI: true,
        aiReason: `式子包含多个未赋值的抽象参数（${freeVars.join(', ')}），你可以先在上一行给参数赋值（如 "${freeVars[0]} = 2"），或点下方调用在线 AI 导师推导！`,
        steps: []
      };
    }

    // 3d) Concrete Pure Scalar or Compound Expression Evaluation!
    const useComplex = globalComplex || astHasImaginary(ast);
    const isCompound = hasCompoundOperator(ast);

    // Try exact BigInt rational evaluation first for non-compound real expressions (guarantees 1/7 + 1/13 + 1/17 = 431/1547!)
    let exactRatRes = null;
    if (!isCompound && !useComplex && Object.keys(scope.funcs || {}).length === 0 && P.evalExactRational) {
      try {
        const pAst = P.parseExpr(normLine);
        const scalarScope = {};
        for (const [k, v] of Object.entries(scope.vars)) {
          if (typeof v === 'number' && Number.isFinite(v)) scalarScope[k] = v;
        }
        exactRatRes = P.evalExactRational(pAst, scalarScope, { angleMode });
      } catch (e) {
        if (e && e.isDomainError) throw e;
      }
    }

    const trace = [];
    const evalCtx = { trace, depth: 0, fast: false, usedNumericFallback: false, angleMode, complexMode: useComplex };
    const val = exactRatRes ? exactRatRes.frac.toFloat() : evalFreeNode(ast, scope, evalCtx);
    scope.vars.ans = val;

    function astIsPureAngleDeg(node) {
      if (!node) return false;
      if (node.type === 'call') return ['asin', 'arcsin', 'acos', 'arccos', 'atan', 'arctan'].includes(node.name);
      if (node.type === 'unary') return astIsPureAngleDeg(node.arg);
      if (node.type === 'bin') {
        if (node.op === '+' || node.op === '-') return astIsPureAngleDeg(node.left) && astIsPureAngleDeg(node.right);
        if (node.op === '*') return (astIsPureAngleDeg(node.left) && !astIsPureAngleDeg(node.right)) || (!astIsPureAngleDeg(node.left) && astIsPureAngleDeg(node.right));
        if (node.op === '/') return astIsPureAngleDeg(node.left) && !astIsPureAngleDeg(node.right);
      }
      return false;
    }
    const isInvTrigDeg = angleMode === 'DEG' && astIsPureAngleDeg(ast);
    const degSuffix = isInvTrigDeg ? '^{\\circ}' : '';
    const hasDecimalInput = exactRatRes ? exactRatRes.hasDecimal : /\d+\.\d+/.test(normLine);

    let exactLatex = null;
    let decimalLatex = typeof val === 'number' ? (fmtNum(val) + degSuffix) : valueToLatex(val);
    let finalTex;

    if (typeof val === 'number') {
      if (exactRatRes) {
        exactLatex = exactRatRes.frac.toLatex() + degSuffix;
      } else {
        const rec = (MF.SchoolMath && MF.SchoolMath.recognizeFriendlyExact)
          ? MF.SchoolMath.recognizeFriendlyExact(val, !hasDecimalInput)
          : (hasDecimalInput ? null : recognizeExact(val));
        exactLatex = rec ? (rec + degSuffix) : decimalLatex;
      }
      if (!hasDecimalInput && exactLatex && exactLatex !== decimalLatex) {
        finalTex = `${exactLatex} \\approx ${decimalLatex}`;
      } else {
        finalTex = hasDecimalInput ? decimalLatex : exactLatex;
      }
    } else {
      exactLatex = valueToLatex(val);
      finalTex = exactLatex;
    }

    if (trace.length > 0) {
      trace.push({
        badge: '合并总结果',
        title: '汇总各子算子计算结果',
        desc: '将上述各分解步骤的结果代回原复合表达式合并化简：',
        latex: `${inputLatex} = ${finalTex}`
      });
    } else {
      trace.push({
        badge: exactRatRes && !hasDecimalInput && !exactRatRes.frac.isInt() ? 'BigInt 精确分数' : `计算结果 · ${angleMode}`,
        title: '表达式求值',
        desc: `已完成精确化简与数值计算（当前三角制式：${angleMode === 'DEG' ? '角度制 DEG' : '弧度制 RAD'}）：`,
        latex: `${inputLatex} = ${finalTex}`
      });
    }

    const isNumericOnly = !!evalCtx.usedNumericFallback;
    return {
      kind: 'value',
      inputLatex,
      resultLatex: finalTex,
      exactLatex: exactLatex || decimalLatex,
      decimalLatex,
      hasDecimalInput,
      isAngleDeg: isInvTrigDeg,
      plainResult: (exactRatRes && !hasDecimalInput && !exactRatRes.frac.isInt()) ? exactRatRes.frac.toString() : (valueToPlain(val) + (isInvTrigDeg ? '°' : '')),
      value: val,
      confidence: isNumericOnly ? 'numeric_only' : 'full',
      suggestAI: isNumericOnly,
      aiReason: isNumericOnly ? '本地引擎已尽力给出高精度数值结果，但其中部分积分无初等封闭原函数或较难展开手算步骤；如需完整解析推导过程，建议接入在线 AI 大模型 API。' : '',
      steps: trace
    };
  }

  function cloneScope(scope) {
    return {
      vars: Object.assign({}, scope.vars),
      funcs: Object.assign({}, scope.funcs)
    };
  }

  // =========================================================================
  // 8. LIVE PREVIEW LATEX & PLOTTER INTEGRATION HOOKS
  // =========================================================================

  function previewLines(text) {
    const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('//') && !s.startsWith('#'));
    if (!lines.length) return [];
    const out = [];
    const seen = new Set();
    for (const raw of lines) {
      const clean = raw.replace(/\/\/.*$/, '').trim();
      if (!clean) continue;
      try {
        const norm = normalizeFreeInput(clean);
        const semi = splitTopLevelChar(norm, ';').map(s => s.trim()).filter(Boolean);
        if (semi.length > 1) {
          const eqs = semi.map(p => {
            const eq = splitTopLevelEq(p);
            return eq ? `${freeAstToLatex(parseFreeExpr(eq[0], seen))} = ${freeAstToLatex(parseFreeExpr(eq[1], seen))}` : freeAstToLatex(parseFreeExpr(p, seen));
          });
          out.push({ ok: true, latex: `\\begin{cases} ${eqs.join(' \\\\ ')} \\end{cases}`, raw: clean });
          continue;
        }
        const eq = splitTopLevelEq(norm);
        if (eq) {
          const lStr = eq[0].trim();
          const fnM = lStr.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*\(\s*([a-zA-Z0-9_,\s]+)\s*\)$/);
          if (fnM && !FREE_KEYWORDS.has(fnM[1])) {
            seen.add(fnM[1]);
            const pSet = new Set([...seen, ...fnM[2].split(',').map(x => x.trim()).filter(Boolean)]);
            out.push({ ok: true, latex: `${fnM[1]}(${fnM[2].trim()}) = ${freeAstToLatex(parseFreeExpr(eq[1], pSet))}`, raw: clean });
          } else {
            const vm = lStr.match(/^([a-zA-Z][a-zA-Z0-9_]*)$/);
            if (vm) seen.add(vm[1]);
            out.push({ ok: true, latex: `${freeAstToLatex(parseFreeExpr(eq[0], seen))} = ${freeAstToLatex(parseFreeExpr(eq[1], seen))}`, raw: clean });
          }
        } else {
          out.push({ ok: true, latex: freeAstToLatex(parseFreeExpr(norm, seen)), raw: clean });
        }
      } catch (e) {
        out.push({ ok: false, error: e.message, raw: clean });
      }
    }
    return out;
  }

  function previewLatex(text) {
    const items = previewLines(text);
    if (!items.length || items.some(x => !x.ok)) return null;
    return items.map(x => x.latex).join(' ;\\; ');
  }

  /**
   * Compile a free compound expression (which may include int/iint/sum/diff/custom funcs)
   * into a fast real evaluator fn(varsObj) for Plot2DEngine and Plot3DEngine!
   */
  function compileRealFn(exprStr, scopeSnap, varAlias) {
    const known = new Set();
    if (scopeSnap) {
      Object.keys(scopeSnap.vars || {}).forEach(k => known.add(k));
      Object.keys(scopeSnap.funcs || {}).forEach(k => known.add(k));
    }
    const ast = parseFreeExpr(exprStr, known);
    const baseScope = scopeSnap ? cloneScope(scopeSnap) : { vars: {}, funcs: {} };
    return function (varsObj) {
      try {
        const merged = Object.assign({}, baseScope.vars, varsObj || {});
        if (varAlias && varsObj && varsObj.x !== undefined && merged[varAlias] === undefined) {
          merged[varAlias] = varsObj.x;
        }
        const v = evalFreeNode(ast, { vars: merged, funcs: baseScope.funcs }, { trace: null, depth: 1, fast: true, angleMode: 'RAD' });
        return typeof v === 'number' ? v : (isComplex(v) && Math.abs(v.im) < 1e-7 ? v.re : NaN);
      } catch (_) {
        return NaN;
      }
    };
  }

  function isCompoundExprText(str) {
    if (!str) return false;
    return /(∫|∬|∭|∑|∏|\b(?:int|iint|iint_polar|iiint|iiint_cyl|iiint_sph|diff|diffAt|pd|lim|sum|prod|arclen|volx|det|inv|rref|eigen|trans|trace|rank|dot|cross|norm|angle|conj)\s*\(|\[\[)/i.test(str);
  }

  /**
   * Instant synchronous live-preview evaluator for the Unified Calculator display bar!
   * Returns { kind, exactLatex, decimalLatex, hasDecimalInput, hint, contextActions, exprRaw, varName } or null.
   */
  function quickPreviewEval(text, opts) {
    opts = opts || {};
    const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('//') && !s.startsWith('#'));
    if (!lines.length) return { kind: 'empty' };
    if (lines.length > 1) return { kind: 'multiline', hint: `多行草稿模式（共 ${lines.length} 行），按 = 依次求解，或点「📈 画图像」同图叠加绘制` };
    let line = lines[0];
    let norm = normalizeFreeInput(line);
    if (/[^<>!=]=\s*$/.test(norm)) norm = norm.replace(/=\s*$/, '').trim();
    if (!norm) return { kind: 'empty' };

    const semi = splitTopLevelChar(norm, ';').map(s => s.trim()).filter(Boolean);
    if (semi.length > 1 && semi.every(p => splitTopLevelEq(p) !== null)) {
      return { kind: 'system', hint: `检测到 ${semi.length} 元方程组，按 = 或回车立即求解` };
    }
    const eq = splitTopLevelEq(norm);
    if (eq) {
      const ls = eq[0].trim(), rs = eq[1].trim();
      if (!ls || !rs) return { kind: 'incomplete' };
      try {
        // f(x) = ... or g(x, y) = ... -> immediate action capsules in live preview!
        const fnDefMatch = ls.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*\(\s*([a-zA-Z0-9_,\s]+)\s*\)$/);
        if (fnDefMatch && !FREE_KEYWORDS.has(fnDefMatch[1])) {
          const params = fnDefMatch[2].split(',').map(s => s.trim()).filter(Boolean);
          const ra = parseFreeExpr(rs, new Set([...Object.keys(opts.initialVars || {}), fnDefMatch[1], ...params]));
          const isComp = hasCompoundOperator(ra);
          if (params.length === 1) {
            const vName = params[0];
            let isPoly = false;
            if (!isComp && MF.SchoolMath && MF.SchoolMath.extractPolyCoeffs) {
              try { isPoly = !!MF.SchoolMath.extractPolyCoeffs(P.parseExpr(rs), vName); } catch (_) {}
            }
            return {
              kind: 'function',
              varName: vName,
              exprRaw: rs,
              hint: `函数定义 ${ls}（点击胶囊立即分析或 2D 绘图，按 = 注册）`,
              contextActions: isComp
                ? [{ id: 'plot2d', label: '📈 2D 绘图', expr: rs, varName: vName, isCompound: true }]
                : [
                    { id: 'analyze', label: '🔎 函数性质体检', expr: rs, varName: vName },
                    ...(isPoly ? [{ id: 'factor', label: '🧩 展开/因式分解', expr: rs, varName: vName }] : []),
                    { id: 'deriv', label: 'd/dx 求导', expr: rs, varName: vName },
                    { id: 'indefinite', label: '∫ 不定积分', expr: rs, varName: vName },
                    { id: 'plot2d', label: '📈 2D 绘图', expr: rs, varName: vName, isCompound: false }
                  ]
            };
          }
          if (params.length === 2) {
            return {
              kind: 'surface',
              exprRaw: rs,
              hint: `二元函数定义 ${ls}（点击直接 3D 建模或求偏导）`,
              contextActions: isComp
                ? [{ id: 'plot3d', label: '🧊 3D 曲面建模', expr: rs, isCompound: true }]
                : [
                    { id: 'partial', label: '∂ 偏导/梯度/海森', expr: rs },
                    { id: 'plot3d', label: '🧊 3D 曲面建模', expr: rs, isCompound: false }
                  ]
            };
          }
        }

        const knownInit = new Set(Object.keys(opts.initialVars || {}));
        const la = parseFreeExpr(ls, knownInit), ra = parseFreeExpr(rs, knownInit);
        const rfv = Array.from(collectFreeVars(ra)).filter(v => !knownInit.has(v));
        const fv = Array.from(new Set([...collectFreeVars(la), ...collectFreeVars(ra)])).filter(v => !knownInit.has(v));
        const isCompR = hasCompoundOperator(ra);

        // y = f(x) -> immediate 2D function capsules!
        if (ls === 'y' && !rfv.includes('y') && rfv.length === 1) {
          const vName = rfv[0];
          let isPoly = false;
          if (!isCompR && MF.SchoolMath && MF.SchoolMath.extractPolyCoeffs) {
            try { isPoly = !!MF.SchoolMath.extractPolyCoeffs(P.parseExpr(rs), vName); } catch (_) {}
          }
          return {
            kind: 'function',
            varName: vName,
            exprRaw: rs,
            hint: `显式函数 y = f(${vName})（点击胶囊直接体检/求导/积分/2D 绘图）`,
            contextActions: isCompR
              ? [{ id: 'plot2d', label: '📈 2D 绘图', expr: rs, varName: vName, isCompound: true }]
              : [
                  { id: 'analyze', label: '🔎 函数性质体检', expr: rs, varName: vName },
                  ...(isPoly ? [{ id: 'factor', label: '🧩 展开/因式分解', expr: rs, varName: vName }] : []),
                  { id: 'deriv', label: 'd/dx 求导', expr: rs, varName: vName },
                  { id: 'indefinite', label: '∫ 不定积分', expr: rs, varName: vName },
                  { id: 'plot2d', label: '📈 2D 绘图', expr: rs, varName: vName, isCompound: false }
                ]
          };
        }
        // z = f(x, y) -> immediate 3D surface capsules!
        if (ls === 'z' && !rfv.includes('z') && rfv.length >= 1 && rfv.every(v => v === 'x' || v === 'y')) {
          return {
            kind: 'surface',
            exprRaw: rs,
            hint: '3D 显式曲面 z = f(x, y)（点击直接建模或求偏导）',
            contextActions: isCompR
              ? [{ id: 'plot3d', label: '🧊 3D 曲面建模', expr: rs, isCompound: true }]
              : [
                  { id: 'partial', label: '∂ 偏导/梯度/海森', expr: rs },
                  { id: 'plot3d', label: '🧊 3D 曲面建模', expr: rs, isCompound: false }
                ]
          };
        }
        // r = f(theta) -> immediate 2D polar capsule!
        if (ls === 'r' && !rfv.includes('r') && rfv.length === 1 && rfv[0] === 'theta') {
          return {
            kind: 'function',
            exprRaw: rs,
            hint: '极坐标方程 r = f(θ)（点击一键绘制极坐标曲线）',
            contextActions: [{ id: 'plot2d-polar', label: '📈 2D 极坐标绘图', expr: rs }]
          };
        }
        // F(x, y) = G(x, y) -> immediate 2D implicit curve capsule!
        if (fv.length === 2 && fv.includes('x') && fv.includes('y')) {
          const eqRaw = `${ls} = ${rs}`;
          return {
            kind: 'function',
            exprRaw: eqRaw,
            hint: '2D 隐函数方程 F(x, y) = 0（点击一键绘图，或加分号 ; 解方程组）',
            contextActions: [{ id: 'plot2d-implicit', label: '📈 2D 隐函数绘图', expr: eqRaw }]
          };
        }
        // F(x, y, z) = G(x, y, z) -> immediate 3D implicit surface capsule!
        if (fv.length === 3 && fv.includes('x') && fv.includes('y') && fv.includes('z')) {
          const eqRaw = `${ls} = ${rs}`;
          return {
            kind: 'surface',
            exprRaw: eqRaw,
            hint: '3D 隐式等值面 F(x, y, z) = 0（点击一键三维建模）',
            contextActions: [{ id: 'plot3d-implicit', label: '🧊 3D 隐式曲面建模', expr: eqRaw }]
          };
        }
        if (fv.length === 1) return { kind: 'equation', hint: `检测到关于 ${fv[0]} 的方程，按 = 或回车立即分步求根` };
        if (fv.length === 0) return { kind: 'equation', hint: '按 = 或回车检验等式' };
        return { kind: 'equation', hint: '按 = 或回车执行' };
      } catch (_) {
        return { kind: 'incomplete' };
      }
    }

    // Avoid running slow 3D/2D quadrature on every single keystroke
    if (/\b(?:iiint|iiint_cyl|iiint_sph|iint|iint_polar)\s*\(/i.test(norm)) {
      return { kind: 'calculus', hint: '检测到多重积分表达式，按 = 或回车开始符号累次计算' };
    }

    try {
      const ast = parseFreeExpr(norm, new Set(Object.keys(opts.initialVars || {})));
      const fv = Array.from(collectFreeVars(ast)).filter(v => !(opts.initialVars && Object.prototype.hasOwnProperty.call(opts.initialVars, v)));
      const isIneq = n => n && ((n.type === 'cmp' && ['<', '>', '<=', '>='].includes(n.op)) || (n.type === 'logic' && n.op === '&&' && isIneq(n.left) && isIneq(n.right)));
      if (isIneq(ast) && fv.length === 1) {
        return { kind: 'inequality', hint: `检测到关于 ${fv[0]} 的不等式，按 = 或回车立即求区间解集` };
      }
      if (ast.type === 'call' && ['diff', 'pd', 'int', 'lim'].includes(ast.name) && (fv.length > 0 || ast.name === 'lim' || ast.args.length === 2)) {
        return { kind: 'calculus', hint: '检测到微积分运算，按 = 或回车展示完整分步推导' };
      }
      if (fv.length === 1) {
        const vName = fv[0];
        const isComp = hasCompoundOperator(ast);
        let isPoly = false;
        if (!isComp && MF.SchoolMath && MF.SchoolMath.extractPolyCoeffs) {
          try { isPoly = !!MF.SchoolMath.extractPolyCoeffs(P.parseExpr(norm), vName); } catch (_) {}
        }
        return {
          kind: 'function',
          varName: vName,
          exprRaw: norm,
          isPoly,
          hint: `含变量 ${vName} · ${isPoly ? '多项式函数' : '一元函数'}（点击下方动作胶囊直接处理）`,
          contextActions: isComp
            ? [{ id: 'plot2d', label: '📈 2D 绘图', expr: norm, varName: vName, isCompound: true }]
            : [
                { id: 'analyze', label: '🔎 函数性质体检', expr: norm, varName: vName },
                ...(isPoly ? [{ id: 'factor', label: '🧩 展开/因式分解', expr: norm, varName: vName }] : []),
                { id: 'deriv', label: 'd/dx 求导', expr: norm, varName: vName },
                { id: 'indefinite', label: '∫ 不定积分', expr: norm, varName: vName },
                { id: 'plot2d', label: '📈 2D 绘图', expr: norm, varName: vName, isCompound: false }
              ]
        };
      }
      if (fv.length === 2 && fv.includes('x') && fv.includes('y')) {
        const isComp = hasCompoundOperator(ast);
        return {
          kind: 'surface',
          exprRaw: norm,
          hint: '二元表达式 z = f(x, y)（点击下方动作胶囊求偏导或 3D 建模）',
          contextActions: isComp
            ? [{ id: 'plot3d', label: '🧊 3D 曲面建模', expr: norm, isCompound: true }]
            : [
                { id: 'partial', label: '∂ 偏导/梯度/海森', expr: norm },
                { id: 'plot3d', label: '🧊 3D 曲面建模', expr: norm, isCompound: false }
              ]
        };
      }
      if (fv.length > 0) {
        return { kind: 'symbolic', hint: `含多变量 (${fv.join(', ')})，按 = 查看详情` };
      }

      // Fast concrete evaluation for instant real-time calculator answer!
      const nb = evaluateNotebook(norm, opts);
      if (nb.results.length === 1 && nb.results[0].kind === 'value') {
        const r = nb.results[0];
        // Never flash "= NaN" on incomplete or undefined expressions!
        if (typeof r.value === 'number' && !Number.isFinite(r.value)) return { kind: 'incomplete' };
        if (r.resultLatex && /\bNaN\b/.test(r.resultLatex)) return { kind: 'incomplete' };
        return {
          kind: 'value',
          exactLatex: r.exactLatex || r.resultLatex,
          decimalLatex: r.decimalLatex || r.resultLatex,
          resultLatex: r.resultLatex,
          hasDecimalInput: !!r.hasDecimalInput,
          plainResult: r.plainResult,
          value: r.value
        };
      }
      return { kind: 'incomplete' };
    } catch (_) {
      return { kind: 'incomplete' };
    }
  }

  MF.FreeExpr = {
    normalizeFreeInput,
    parseFreeExpr,
    freeAstToLatex,
    evaluateNotebook,
    quickPreviewEval,
    previewLines,
    previewLatex,
    compileRealFn,
    isCompoundExprText,
    valueToLatex,
    valueToPlain,
    recognizeExact
  };
})(typeof window !== 'undefined' ? window : globalThis);
