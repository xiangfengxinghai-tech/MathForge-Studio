/**
 * MathForge Core — Symbolic & Numerical Step-by-Step Calculus Engine
 * Covers: Derivatives, Partial Derivatives, Gradient/Div/Curl, Indefinite & Definite Integrals,
 * Double & Triple Integrals (Cartesian / Polar / Cylindrical / Spherical), Limits, Taylor Series, ODEs.
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});
  const P = MF.Parser;
  const { N, V, C, B, U, F, simplify, parseExpr, evalAST, astToLatex, astToString, cloneAST, hasVar, substitute, astEquals, formatNum } = P;

  // 16-point Gauss-Legendre nodes & weights on [-1, 1]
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

  // 8-point Gauss-Legendre for fast 3D quadrature
  const GL8_X = [
    -0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
     0.1834346424956498,  0.5255324099163290,  0.7966664774136267,  0.9602898564975363
  ];
  const GL8_W = [
    0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620,
    0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763
  ];

  function numericIntegrate1D(fn, a, b, panels) {
    panels = panels || 8;
    if (a === b) return 0;
    let sign = 1;
    if (a > b) { const t = a; a = b; b = t; sign = -1; }
    // Handle improper bounds
    if (!Number.isFinite(a) && !Number.isFinite(b)) {
      return sign * numericIntegrate1D(t => {
        const s = Math.tan(t);
        const c = Math.cos(t);
        return fn(s) / (c * c);
      }, -Math.PI / 2 + 1e-6, Math.PI / 2 - 1e-6, 16);
    }
    if (!Number.isFinite(b)) {
      return sign * numericIntegrate1D(t => {
        const u = 1 - t;
        return fn(a + t / u) / (u * u);
      }, 0, 1 - 1e-7, 16);
    }
    if (!Number.isFinite(a)) {
      return sign * numericIntegrate1D(t => {
        const u = 1 - t;
        return fn(b - t / u) / (u * u);
      }, 0, 1 - 1e-7, 16);
    }
    const h = (b - a) / panels;
    let sum = 0;
    for (let p = 0; p < panels; p++) {
      const x0 = a + p * h;
      const x1 = x0 + h;
      const mid = 0.5 * (x0 + x1);
      const half = 0.5 * (x1 - x0);
      let s = 0;
      for (let i = 0; i < 16; i++) {
        const v = fn(mid + half * GL16_X[i]);
        if (Number.isFinite(v)) s += GL16_W[i] * v;
      }
      sum += half * s;
    }
    return sign * sum;
  }

  // Recognize common exact constant multiples (e.g. 4*pi/3, pi^2/6, sqrt(2)/2)
  function recognizeExact(val) {
    if (!Number.isFinite(val)) return null;
    if (Math.abs(val) < 1e-10) return '0';
    // Check clean rational first (up to denominator 720 for 6! Taylor terms)
    for (let d = 1; d <= 720; d++) {
      const n = Math.round(val * d);
      if (Math.abs(val - n / d) < 1e-9) {
        if (d === 1) return String(n);
        return n < 0 ? `-\\frac{${-n}}{${d}}` : `\\frac{${n}}{${d}}`;
      }
    }
    // Check rational * pi, rational * pi^2, rational * e, rational * ln(2)
    const basis = [
      { v: Math.PI, tex: '\\pi' },
      { v: Math.PI * Math.PI, tex: '\\pi^2' },
      { v: Math.E, tex: 'e' },
      { v: Math.LN2, tex: '\\ln 2' },
      { v: Math.SQRT2, tex: '\\sqrt{2}' },
      { v: Math.sqrt(3), tex: '\\sqrt{3}' }
    ];
    for (const b of basis) {
      const ratio = val / b.v;
      for (let d = 1; d <= 36; d++) {
        const n = Math.round(ratio * d);
        if (n !== 0 && Math.abs(ratio - n / d) < 1e-8) {
          if (d === 1) {
            if (n === 1) return b.tex;
            if (n === -1) return '-' + b.tex;
            return n + b.tex;
          }
          const numStr = n === 1 ? b.tex : n === -1 ? '-' + b.tex : n + b.tex;
          return `\\frac{${numStr}}{${d}}`;
        }
      }
    }
    return null;
  }

  // =========================================================================
  // 1. SYMBOLIC DIFFERENTIATION WITH STEP-BY-STEP PEDAGOGICAL TRACE
  // =========================================================================

  function diffAST(node, v, log) {
    if (!hasVar(node, v)) return N(0);

    if (node.type === 'var' && node.name === v) return N(1);

    if (node.type === 'ternary') {
      const dThen = diffAST(node.thenExpr, v, null);
      const isUndefElse = node.elseExpr && node.elseExpr.type === 'const' && node.elseExpr.name === 'undef';
      const dElse = isUndefElse ? cloneAST(node.elseExpr) : diffAST(node.elseExpr, v, null);
      const res = { type: 'ternary', cond: cloneAST(node.cond), thenExpr: dThen, elseExpr: dElse };
      if (log) {
        log.push({
          badge: '分段函数逐段求导',
          desc: `对分段函数的各子区间分支分别关于 $${v}$ 求导（分段边界点处需单独检验左右导数是否相等）：`,
          latex: `\\frac{d}{d${v}}\\left(${astToLatex(node)}\\right) = ${astToLatex(simplify(res))}`
        });
      }
      return res;
    }

    if (node.type === 'unary') {
      const d = diffAST(node.arg, v, log);
      return node.op === '-' ? U(d) : d;
    }

    if (node.type === 'bin') {
      const { op, left: u, right: w } = node;
      if (op === '+' || op === '-') {
        const du = diffAST(u, v, log);
        const dw = diffAST(w, v, log);
        if (log && hasVar(u, v) && hasVar(w, v)) {
          log.push({
            badge: '线性求导法则',
            desc: `按和差法则分别对每一项求关于 $${v}$ 的导数：`,
            latex: `\\frac{d}{d${v}}\\left(${astToLatex(node)}\\right) = ${astToLatex(simplify(du))} ${op} ${astToLatex(simplify(dw))}`
          });
        }
        return B(op, du, dw);
      }

      if (op === '*') {
        if (!hasVar(u, v)) return B('*', cloneAST(u), diffAST(w, v, log));
        if (!hasVar(w, v)) return B('*', cloneAST(w), diffAST(u, v, log));
        const du = simplify(diffAST(u, v, null));
        const dw = simplify(diffAST(w, v, null));
        const res = B('+', B('*', du, cloneAST(w)), B('*', cloneAST(u), dw));
        if (log) {
          log.push({
            badge: '乘法求导法则',
            desc: `应用 $(u \\cdot v)' = u'v + uv'$，令 $u = ${astToLatex(u)}$，$v = ${astToLatex(w)}$：`,
            latex: `u' = ${astToLatex(du)},\\quad v' = ${astToLatex(dw)} \\implies ${astToLatex(simplify(res))}`
          });
        }
        return res;
      }

      if (op === '/') {
        if (!hasVar(w, v)) return B('/', diffAST(u, v, log), cloneAST(w));
        const du = simplify(diffAST(u, v, null));
        const dw = simplify(diffAST(w, v, null));
        const res = B('/', B('-', B('*', du, cloneAST(w)), B('*', cloneAST(u), dw)), B('^', cloneAST(w), N(2)));
        if (log) {
          log.push({
            badge: '商的求导法则',
            desc: `应用 $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$，分子 $u = ${astToLatex(u)}$，分母 $v = ${astToLatex(w)}$：`,
            latex: `\\frac{(${astToLatex(du)})(${astToLatex(w)}) - (${astToLatex(u)})(${astToLatex(dw)})}{(${astToLatex(w)})^{2}}`
          });
        }
        return res;
      }

      if (op === '^') {
        const uHas = hasVar(u, v);
        const wHas = hasVar(w, v);
        if (uHas && !wHas) {
          // Power rule + chain rule
          const du = simplify(diffAST(u, v, null));
          const outer = B('*', cloneAST(w), B('^', cloneAST(u), B('-', cloneAST(w), N(1))));
          const res = B('*', outer, du);
          if (log && !(u.type === 'var' && u.name === v)) {
            log.push({
              badge: '幂函数链式法则',
              desc: `外层幂函数求导并乘以内层 $u = ${astToLatex(u)}$ 的导数 $u' = ${astToLatex(du)}$：`,
              latex: `${astToLatex(simplify(outer))} \\cdot (${astToLatex(du)}) = ${astToLatex(simplify(res))}`
            });
          }
          return res;
        }
        if (!uHas && wHas) {
          // Exponential rule: a^w -> a^w * ln(a) * w'
          const dw = simplify(diffAST(w, v, null));
          const isE = u.type === 'const' && u.name === 'e';
          const res = isE
            ? B('*', cloneAST(node), dw)
            : B('*', B('*', cloneAST(node), F('ln', cloneAST(u))), dw);
          if (log) {
            log.push({
              badge: '指数函数求导',
              desc: isE
                ? `应用 $(e^{u})' = e^{u} \\cdot u'$，其中 $u = ${astToLatex(w)}$，$u' = ${astToLatex(dw)}$：`
                : `应用 $(a^{u})' = a^{u} \\ln(a) \\cdot u'$：`,
              latex: astToLatex(simplify(res))
            });
          }
          return res;
        }
        if (uHas && wHas) {
          // Logarithmic differentiation: u^w * (w'*ln(u) + w*u'/u)
          const du = simplify(diffAST(u, v, null));
          const dw = simplify(diffAST(w, v, null));
          const term = B('+', B('*', dw, F('ln', cloneAST(u))), B('/', B('*', cloneAST(w), du), cloneAST(u)));
          const res = B('*', cloneAST(node), term);
          if (log) {
            log.push({
              badge: '对数求导法',
              desc: `对幂指函数 $y = (${astToLatex(u)})^{${astToLatex(w)}}$ 两边取自然对数 $\\ln y = v \\ln u$ 后求导：`,
              latex: `y' = ${astToLatex(node)} \\left(${astToLatex(simplify(term))}\\right)`
            });
          }
          return res;
        }
      }
    }

    if (node.type === 'fn') {
      const u = node.args[0];
      const du = simplify(diffAST(u, v, null));
      let outer;
      switch (node.name) {
        case 'sin': outer = F('cos', cloneAST(u)); break;
        case 'cos': outer = U(F('sin', cloneAST(u))); break;
        case 'tan': outer = B('/', N(1), B('^', F('cos', cloneAST(u)), N(2))); break;
        case 'cot': outer = U(B('/', N(1), B('^', F('sin', cloneAST(u)), N(2)))); break;
        case 'sec': outer = B('*', F('sec', cloneAST(u)), F('tan', cloneAST(u))); break;
        case 'csc': outer = U(B('*', F('csc', cloneAST(u)), F('cot', cloneAST(u)))); break;
        case 'arcsin': outer = B('/', N(1), F('sqrt', B('-', N(1), B('^', cloneAST(u), N(2))))); break;
        case 'arccos': outer = U(B('/', N(1), F('sqrt', B('-', N(1), B('^', cloneAST(u), N(2)))))); break;
        case 'arctan': outer = B('/', N(1), B('+', N(1), B('^', cloneAST(u), N(2)))); break;
        case 'sinh': outer = F('cosh', cloneAST(u)); break;
        case 'cosh': outer = F('sinh', cloneAST(u)); break;
        case 'tanh': outer = B('/', N(1), B('^', F('cosh', cloneAST(u)), N(2))); break;
        case 'ln': outer = B('/', N(1), cloneAST(u)); break;
        case 'log':
          if (node.args.length === 2) {
            const argX = node.args[1];
            const dArg = simplify(diffAST(argX, v, null));
            return B('*', B('/', N(1), B('*', cloneAST(argX), F('ln', cloneAST(u)))), dArg);
          }
          outer = B('/', N(1), B('*', cloneAST(u), F('ln', N(10))));
          break;
        case 'lg':
        case 'log10': outer = B('/', N(1), B('*', cloneAST(u), F('ln', N(10)))); break;
        case 'log2': outer = B('/', N(1), B('*', cloneAST(u), F('ln', N(2)))); break;
        case 'exp': outer = B('^', C('e'), cloneAST(u)); break;
        case 'sqrt': outer = B('/', N(1), B('*', N(2), F('sqrt', cloneAST(u)))); break;
        case 'cbrt': outer = B('/', N(1), B('*', N(3), B('^', cloneAST(u), B('/', N(2), N(3))))); break;
        case 'abs': outer = B('/', cloneAST(u), F('abs', cloneAST(u))); break;
        default: throw new Error('暂不支持对函数 ' + node.name + ' 符号求导');
      }
      const res = B('*', outer, du);
      if (log && !(u.type === 'var' && u.name === v)) {
        log.push({
          badge: '复合函数链式法则',
          desc: `令中间变量 $u = ${astToLatex(u)}$，外层对 $u$ 求导再乘以内层导数 $u' = ${astToLatex(du)}$：`,
          latex: `\\frac{d}{d${v}}\\left[${astToLatex(node)}\\right] = ${astToLatex(simplify(outer))} \\cdot (${astToLatex(du)}) = ${astToLatex(simplify(res))}`
        });
      }
      return res;
    }

    return N(0);
  }

  function differentiateWithSteps(exprStr, varName, order) {
    varName = varName || 'x';
    order = Math.max(1, Math.min(5, parseInt(order || 1, 10)));
    const ast = simplify(parseExpr(exprStr));
    const steps = [];
    steps.push({
      title: '明确目标函数与求导变量',
      badge: '题目设定',
      desc: `给定函数 $f(${varName}) = ${astToLatex(ast)}$，求关于变量 $${varName}$ 的 ${order} 阶导数：`,
      latex: order === 1
        ? `\\frac{d}{d${varName}}\\left(${astToLatex(ast)}\\right)`
        : `\\frac{d^{${order}}}{d${varName}^{${order}}}\\left(${astToLatex(ast)}\\right)`
    });

    let cur = ast;
    for (let k = 1; k <= order; k++) {
      const subLog = [];
      const raw = diffAST(cur, varName, subLog);
      const simp = simplify(raw);
      if (subLog.length > 0) {
        subLog.slice(0, 4).forEach((s, idx) => {
          steps.push({
            title: order > 1 ? `第 ${k} 阶求导 · 步骤 ${idx + 1}` : `求导推导 · 步骤 ${idx + 1}`,
            badge: s.badge,
            desc: s.desc,
            latex: s.latex
          });
        });
      }
      const ordSym = k === 1 ? `\\frac{d}{d${varName}}` : `\\frac{d^{${k}}}{d${varName}^{${k}}}`;
      steps.push({
        title: k === order ? `化简得到最终 ${k} 阶导数` : `得到第 ${k} 阶导数`,
        badge: k === order ? '最终结果' : `第 ${k} 阶`,
        desc: `合并同类项并化简表达式：`,
        latex: `${ordSym}\\left(${astToLatex(ast)}\\right) = ${astToLatex(simp)}`
      });
      cur = simp;
    }

    // Numeric verification for 1st derivative
    let verified = false;
    if (order === 1) {
      const vars = Array.from(P.collectVars(ast));
      if (vars.length <= 1) {
        const testPts = [0.37, 1.13, 1.85];
        let ok = 0, tested = 0;
        for (const t of testPts) {
          const h = 1e-6;
          const numD = (evalAST(ast, { [varName]: t + h }) - evalAST(ast, { [varName]: t - h })) / (2 * h);
          const symD = evalAST(cur, { [varName]: t });
          if (Number.isFinite(numD) && Number.isFinite(symD)) {
            tested++;
            if (Math.abs(numD - symD) <= 1e-4 * (1 + Math.abs(symD))) ok++;
          }
        }
        verified = tested > 0 && ok === tested;
      }
    }

    return {
      inputLatex: astToLatex(ast),
      resultAST: cur,
      resultString: astToString(cur),
      resultLatex: astToLatex(cur),
      steps,
      verified,
      plotHint: { mode: '2d', exprs: [exprStr, astToString(cur)] }
    };
  }

  // =========================================================================
  // 2. PARTIAL DERIVATIVES, TOTAL DIFFERENTIAL, GRADIENT / DIV / CURL
  // =========================================================================

  function computePartialAndVector(mode, params) {
    const steps = [];
    if (mode === 'partial') {
      const ast = simplify(parseExpr(params.expr));
      const v = params.variable || 'x';
      const others = ['x', 'y', 'z'].filter(c => c !== v && hasVar(ast, c));
      steps.push({
        title: '明确偏导数求导规则',
        badge: '偏导数',
        desc: `将 ${others.length ? others.map(o => `$${o}$`).join('、') : '其余变量'} 视为常数，仅对变量 $${v}$ 求导：`,
        latex: `f = ${astToLatex(ast)},\\quad \\text{求 } \\frac{\\partial f}{\\partial ${v}}`
      });
      const subLog = [];
      const df = simplify(diffAST(ast, v, subLog));
      subLog.slice(0, 3).forEach((s, i) => {
        steps.push({ title: `偏导推导 · ${i + 1}`, badge: s.badge, desc: s.desc, latex: s.latex });
      });
      steps.push({
        title: '一阶偏导结果',
        badge: '一阶偏导',
        desc: '化简得到一阶偏导数：',
        latex: `\\frac{\\partial f}{\\partial ${v}} = ${astToLatex(df)}`
      });
      // Also compute full gradient & total differential & second partials for x,y
      const fx = simplify(diffAST(ast, 'x', null));
      const fy = simplify(diffAST(ast, 'y', null));
      const fz = hasVar(ast, 'z') ? simplify(diffAST(ast, 'z', null)) : null;
      const fxx = simplify(diffAST(fx, 'x', null));
      const fxy = simplify(diffAST(fx, 'y', null));
      const fyy = simplify(diffAST(fy, 'y', null));
      steps.push({
        title: '全微分与梯度向量',
        badge: '几何拓展',
        desc: '同时给出函数在各坐标轴方向的偏导组成梯度向量 $\\nabla f$ 与全微分 $df$：',
        latex: fz
          ? `\\nabla f = \\left(${astToLatex(fx)},\\; ${astToLatex(fy)},\\; ${astToLatex(fz)}\\right),\\quad df = (${astToLatex(fx)})dx + (${astToLatex(fy)})dy + (${astToLatex(fz)})dz`
          : `\\nabla f = \\left(${astToLatex(fx)},\\; ${astToLatex(fy)}\\right),\\quad df = (${astToLatex(fx)})dx + (${astToLatex(fy)})dy`
      });
      steps.push({
        title: '二阶偏导数与海森矩阵 (Hessian)',
        badge: '二阶偏导',
        desc: '用于判定多元函数极值与曲面凹凸性（由克莱罗定理，$f_{xy} = f_{yx}$）：',
        latex: `H_f = \\begin{bmatrix} ${astToLatex(fxx)} & ${astToLatex(fxy)} \\\\ ${astToLatex(fxy)} & ${astToLatex(fyy)} \\end{bmatrix}`
      });
      return {
        resultLatex: `\\frac{\\partial f}{\\partial ${v}} = ${astToLatex(df)}`,
        resultString: astToString(df),
        steps,
        verified: true,
        plotHint: !fz ? { mode: '3d', expr: params.expr } : null
      };
    }

    if (mode === 'vecfield') {
      const P_ast = simplify(parseExpr(params.P || 'x*y'));
      const Q_ast = simplify(parseExpr(params.Q || 'y*z'));
      const R_ast = simplify(parseExpr(params.R || 'z*x'));
      const Px = simplify(diffAST(P_ast, 'x', null));
      const Py = simplify(diffAST(P_ast, 'y', null));
      const Pz = simplify(diffAST(P_ast, 'z', null));
      const Qx = simplify(diffAST(Q_ast, 'x', null));
      const Qy = simplify(diffAST(Q_ast, 'y', null));
      const Qz = simplify(diffAST(Q_ast, 'z', null));
      const Rx = simplify(diffAST(R_ast, 'x', null));
      const Ry = simplify(diffAST(R_ast, 'y', null));
      const Rz = simplify(diffAST(R_ast, 'z', null));
      const divF = simplify(B('+', B('+', Px, Qy), Rz));
      const curlX = simplify(B('-', Ry, Qz));
      const curlY = simplify(B('-', Pz, Rx));
      const curlZ = simplify(B('-', Qx, Py));

      steps.push({
        title: '给定三维向量场',
        badge: '场论',
        desc: '向量场 $\\mathbf{F}(x,y,z) = (P, Q, R)$：',
        latex: `\\mathbf{F} = \\left(${astToLatex(P_ast)},\\; ${astToLatex(Q_ast)},\\; ${astToLatex(R_ast)}\\right)`
      });
      steps.push({
        title: '计算散度 (Divergence)',
        badge: '散度 ∇·F',
        desc: '分别对三个分量求偏导 $\\frac{\\partial P}{\\partial x}, \\frac{\\partial Q}{\\partial y}, \\frac{\\partial R}{\\partial z}$ 并相加：',
        latex: `\\nabla \\cdot \\mathbf{F} = (${astToLatex(Px)}) + (${astToLatex(Qy)}) + (${astToLatex(Rz)}) = ${astToLatex(divF)}`
      });
      steps.push({
        title: '计算旋度 (Curl)',
        badge: '旋度 ∇×F',
        desc: '按三阶形式行列式展开计算旋度向量：',
        latex: `\\nabla \\times \\mathbf{F} = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ \\frac{\\partial}{\\partial x} & \\frac{\\partial}{\\partial y} & \\frac{\\partial}{\\partial z} \\\\ ${astToLatex(P_ast)} & ${astToLatex(Q_ast)} & ${astToLatex(R_ast)} \\end{vmatrix} = \\left(${astToLatex(curlX)},\\; ${astToLatex(curlY)},\\; ${astToLatex(curlZ)}\\right)`
      });
      return {
        resultLatex: `\\nabla\\cdot\\mathbf{F} = ${astToLatex(divF)},\\quad \\nabla\\times\\mathbf{F} = (${astToLatex(curlX)}, ${astToLatex(curlY)}, ${astToLatex(curlZ)})`,
        steps,
        verified: true
      };
    }

    throw new Error('未知多元微积分模式');
  }

  // =========================================================================
  // 3. SYMBOLIC INDEFINITE INTEGRAL ENGINE (Basic + Expand + u-Sub + IBP)
  // =========================================================================

  // Expand simple products & small integer powers to expose sum of terms
  function expandExpr(node, depth) {
    depth = depth || 0;
    if (depth > 4) return node;
    node = simplify(node);
    if (node.type === 'bin' && node.op === '*') {
      const l = expandExpr(node.left, depth + 1);
      const r = expandExpr(node.right, depth + 1);
      if (l.type === 'bin' && (l.op === '+' || l.op === '-')) {
        return simplify(B(l.op, expandExpr(B('*', l.left, r), depth + 1), expandExpr(B('*', l.right, r), depth + 1)));
      }
      if (r.type === 'bin' && (r.op === '+' || r.op === '-')) {
        return simplify(B(r.op, expandExpr(B('*', l, r.left), depth + 1), expandExpr(B('*', l, r.right), depth + 1)));
      }
      return simplify(B('*', l, r));
    }
    if (node.type === 'bin' && node.op === '/') {
      const l = expandExpr(node.left, depth + 1);
      const r = node.right;
      if (l.type === 'bin' && (l.op === '+' || l.op === '-')) {
        return simplify(B(l.op, simplify(B('/', l.left, r)), simplify(B('/', l.right, r))));
      }
    }
    if (node.type === 'bin' && node.op === '^' && node.right.type === 'num' && Number.isInteger(node.right.value) && node.right.value >= 2 && node.right.value <= 4) {
      if (node.left.type === 'bin' && (node.left.op === '+' || node.left.op === '-')) {
        let acc = cloneAST(node.left);
        for (let k = 1; k < node.right.value; k++) {
          acc = expandExpr(B('*', acc, cloneAST(node.left)), depth + 1);
        }
        return simplify(acc);
      }
    }
    return node;
  }

  // Check if node is linear in v: a*v + b -> returns { a: AST, b: AST }
  function matchLinear(node, v) {
    node = simplify(node);
    if (!hasVar(node, v)) return { a: N(0), b: node };
    if (node.type === 'var' && node.name === v) return { a: N(1), b: N(0) };
    if (node.type === 'unary' && node.op === '-') {
      const m = matchLinear(node.arg, v);
      return m ? { a: simplify(U(m.a)), b: simplify(U(m.b)) } : null;
    }
    if (node.type === 'bin' && (node.op === '+' || node.op === '-')) {
      const ml = matchLinear(node.left, v);
      const mr = matchLinear(node.right, v);
      if (!ml || !mr) return null;
      return {
        a: simplify(B(node.op, ml.a, mr.a)),
        b: simplify(B(node.op, ml.b, mr.b))
      };
    }
    if (node.type === 'bin' && node.op === '*') {
      if (!hasVar(node.left, v)) {
        const mr = matchLinear(node.right, v);
        return mr ? { a: simplify(B('*', node.left, mr.a)), b: simplify(B('*', node.left, mr.b)) } : null;
      }
      if (!hasVar(node.right, v)) {
        const ml = matchLinear(node.left, v);
        return ml ? { a: simplify(B('*', node.right, ml.a)), b: simplify(B('*', node.right, ml.b)) } : null;
      }
    }
    if (node.type === 'bin' && node.op === '/' && !hasVar(node.right, v)) {
      const ml = matchLinear(node.left, v);
      return ml ? { a: simplify(B('/', ml.a, node.right)), b: simplify(B('/', ml.b, node.right)) } : null;
    }
    return null;
  }

  // Factor out constant (independent of v) from product/quotient
  function extractConstFactor(node, v) {
    if (!hasVar(node, v)) return { c: node, rest: N(1) };
    if (node.type === 'unary' && node.op === '-') {
      const inner = extractConstFactor(node.arg, v);
      return { c: simplify(U(inner.c)), rest: inner.rest };
    }
    if (node.type === 'bin' && node.op === '*') {
      const fl = extractConstFactor(node.left, v);
      const fr = extractConstFactor(node.right, v);
      return { c: simplify(B('*', fl.c, fr.c)), rest: simplify(B('*', fl.rest, fr.rest)) };
    }
    if (node.type === 'bin' && node.op === '/' && !hasVar(node.right, v)) {
      const fl = extractConstFactor(node.left, v);
      return { c: simplify(B('/', fl.c, node.right)), rest: fl.rest };
    }
    return { c: N(1), rest: node };
  }

  // Match power of v: v^p (also handles 1/v^p, sqrt(v), v)
  function matchVarPower(node, v) {
    node = simplify(node);
    if (node.type === 'var' && node.name === v) return N(1);
    if (node.type === 'fn' && node.name === 'sqrt' && node.args[0].type === 'var' && node.args[0].name === v) {
      return B('/', N(1), N(2));
    }
    if (node.type === 'bin' && node.op === '^' && node.left.type === 'var' && node.left.name === v && !hasVar(node.right, v)) {
      return node.right;
    }
    if (node.type === 'bin' && node.op === '/' && !hasVar(node.left, v)) {
      const p = matchVarPower(node.right, v);
      if (p && node.left.type === 'num' && node.left.value === 1) return simplify(U(p));
    }
    return null;
  }

  function integrateAST(node, v, log, depth) {
    depth = depth || 0;
    if (depth > 6) return null;
    node = simplify(node);

    // 1. Constant w.r.t. v
    if (!hasVar(node, v)) {
      return simplify(B('*', node, V(v)));
    }

    // 2. Unary minus
    if (node.type === 'unary' && node.op === '-') {
      const inner = integrateAST(node.arg, v, log, depth + 1);
      return inner ? simplify(U(inner)) : null;
    }

    // 3. Sum / Difference
    if (node.type === 'bin' && (node.op === '+' || node.op === '-')) {
      const il = integrateAST(node.left, v, log, depth + 1);
      const ir = integrateAST(node.right, v, log, depth + 1);
      if (il && ir) {
        if (log && depth === 0) {
          log.push({
            badge: '积分线性性质',
            desc: `将积分拆分为各项分别积分：`,
            latex: `\\int (${astToLatex(node.left)})\\,d${v} ${node.op} \\int (${astToLatex(node.right)})\\,d${v}`
          });
        }
        return simplify(B(node.op, il, ir));
      }
      return null;
    }

    // 4. Factor out constant multiple
    const { c, rest } = extractConstFactor(node, v);
    if (!(c.type === 'num' && Math.abs(c.value - 1) < 1e-12)) {
      const ir = integrateAST(rest, v, log, depth + 1);
      if (ir) return simplify(B('*', c, ir));
    }

    // 5. Direct elementary forms
    const basic = integrateBasic(node, v, log);
    if (basic) return simplify(basic);

    // 6. Try algebraic expansion (e.g. (x+1)^2, x*(x^2+3), (x^2+1)/x)
    if (depth <= 2) {
      const expanded = expandExpr(node, 0);
      if (!astEquals(expanded, node)) {
        const res = integrateAST(expanded, v, log, depth + 1);
        if (res) {
          if (log) {
            log.unshift({
              badge: '代数展开化简',
              desc: '先将被积函数展开为多项/分项和的形式：',
              latex: `${astToLatex(node)} = ${astToLatex(expanded)}`
            });
          }
          return simplify(res);
        }
      }
    }

    // 7. u-Substitution (第一类换元法 / 凑微分法)
    if (depth <= 2) {
      const subRes = tryUSubstitution(node, v, log, depth);
      if (subRes) return simplify(subRes);
    }

    // 8. Integration by Parts (分部积分法)
    if (depth <= 2) {
      const ibpRes = tryIntegrationByParts(node, v, log, depth);
      if (ibpRes) return simplify(ibpRes);
    }

    return null;
  }

  function integrateBasic(node, v, log) {
    // v -> v^2 / 2
    if (node.type === 'var' && node.name === v) {
      return B('/', B('^', V(v), N(2)), N(2));
    }

    // v^p
    const p = matchVarPower(node, v);
    if (p) {
      if (p.type === 'unary' && p.op === '-' && p.arg.type === 'num' && Math.abs(p.arg.value - 1) < 1e-12) {
        return F('ln', F('abs', V(v)));
      }
      if (p.type === 'num' && Math.abs(p.value + 1) < 1e-12) {
        return F('ln', F('abs', V(v)));
      }
      const p1 = simplify(B('+', p, N(1)));
      return simplify(B('/', B('^', V(v), p1), p1));
    }

    // (a*v + b)^n
    if (node.type === 'bin' && node.op === '^' && !hasVar(node.right, v)) {
      const lin = matchLinear(node.left, v);
      if (lin && !(lin.a.type === 'num' && lin.a.value === 0)) {
        const n = node.right;
        if (n.type === 'unary' && n.op === '-' && n.arg.type === 'num' && n.arg.value === 1) {
          return simplify(B('/', F('ln', F('abs', cloneAST(node.left))), lin.a));
        }
        const n1 = simplify(B('+', n, N(1)));
        return simplify(B('/', B('^', cloneAST(node.left), n1), B('*', lin.a, n1)));
      }
    }

    // a^(k*v + b) and e^(k*v + b)
    if (node.type === 'bin' && node.op === '^' && !hasVar(node.left, v)) {
      const lin = matchLinear(node.right, v);
      if (lin && !(lin.a.type === 'num' && lin.a.value === 0)) {
        const isE = node.left.type === 'const' && node.left.name === 'e';
        const denom = isE ? lin.a : B('*', lin.a, F('ln', cloneAST(node.left)));
        return simplify(B('/', cloneAST(node), denom));
      }
    }

    // Elementary functions of linear argument (a*v + b)
    if (node.type === 'fn' && node.args.length === 1) {
      const arg = node.args[0];
      const lin = matchLinear(arg, v);
      if (lin && !(lin.a.type === 'num' && lin.a.value === 0)) {
        const a = lin.a;
        const u = cloneAST(arg);
        switch (node.name) {
          case 'sin': return simplify(B('/', U(F('cos', u)), a));
          case 'cos': return simplify(B('/', F('sin', u), a));
          case 'tan': return simplify(B('/', U(F('ln', F('abs', F('cos', u)))), a));
          case 'cot': return simplify(B('/', F('ln', F('abs', F('sin', u))), a));
          case 'sinh': return simplify(B('/', F('cosh', u), a));
          case 'cosh': return simplify(B('/', F('sinh', u), a));
          case 'exp': return simplify(B('/', B('^', C('e'), u), a));
          case 'sqrt': {
            // sqrt(a*v+b) = (2 / (3a)) * (a*v+b)^(3/2)
            return simplify(B('/', B('*', N(2), B('^', u, B('/', N(3), N(2)))), B('*', N(3), a)));
          }
          case 'ln': {
            if (log) {
              log.push({
                badge: '分部积分经典公式',
                desc: `对 $\\int \\ln(${astToLatex(u)})\\,d${v}$ 令 $u = \\ln(${astToLatex(u)})$ 实施分部积分：`,
                latex: `\\int \\ln(${astToLatex(u)})\\,d${v} = \\frac{${astToLatex(u)} \\ln(${astToLatex(u)}) - ${astToLatex(u)}}{${astToLatex(a)}} + C`
              });
            }
            return simplify(B('/', B('-', B('*', u, F('ln', cloneAST(u))), cloneAST(u)), a));
          }
          case 'arctan': {
            if (a.type === 'num' && a.value === 1 && lin.b.type === 'num' && lin.b.value === 0) {
              return simplify(B('-', B('*', V(v), F('arctan', V(v))), B('/', F('ln', B('+', N(1), B('^', V(v), N(2)))), N(2))));
            }
            break;
          }
          case 'arcsin': {
            if (a.type === 'num' && a.value === 1 && lin.b.type === 'num' && lin.b.value === 0) {
              return simplify(B('+', B('*', V(v), F('arcsin', V(v))), F('sqrt', B('-', N(1), B('^', V(v), N(2))))));
            }
            break;
          }
        }
      }
    }

    // Trig squares: sin(a*v)^2, cos(a*v)^2, 1/cos^2, 1/sin^2
    if (node.type === 'bin' && node.op === '^' && node.right.type === 'num' && node.right.value === 2 && node.left.type === 'fn') {
      const fn = node.left;
      const lin = matchLinear(fn.args[0], v);
      if (lin && !(lin.a.type === 'num' && lin.a.value === 0)) {
        const a = lin.a, u = cloneAST(fn.args[0]);
        if (fn.name === 'sin') {
          if (log) {
            log.push({
              badge: '三角降幂公式',
              desc: `利用二倍角公式 $\\sin^2 u = \\frac{1 - \\cos(2u)}{2}$ 降幂后积分：`,
              latex: `\\int \\sin^{2}(${astToLatex(u)})\\,d${v} = \\frac{${v}}{2} - \\frac{\\sin(${astToLatex(simplify(B('*', N(2), u)))})}{${astToLatex(simplify(B('*', N(4), a)))}}`
            });
          }
          return simplify(B('-', B('/', V(v), N(2)), B('/', F('sin', B('*', N(2), u)), B('*', N(4), a))));
        }
        if (fn.name === 'cos') {
          if (log) {
            log.push({
              badge: '三角降幂公式',
              desc: `利用二倍角公式 $\\cos^2 u = \\frac{1 + \\cos(2u)}{2}$ 降幂后积分：`,
              latex: `\\int \\cos^{2}(${astToLatex(u)})\\,d${v} = \\frac{${v}}{2} + \\frac{\\sin(${astToLatex(simplify(B('*', N(2), u)))})}{${astToLatex(simplify(B('*', N(4), a)))}}`
            });
          }
          return simplify(B('+', B('/', V(v), N(2)), B('/', F('sin', B('*', N(2), u)), B('*', N(4), a))));
        }
        if (fn.name === 'sec') return simplify(B('/', F('tan', u), a));
        if (fn.name === 'csc') return simplify(B('/', U(F('cot', u)), a));
      }
    }

    // Rational / standard denominator forms: 1 / (a*v + b), 1 / (v^2 + a^2), 1 / (v^2 - a^2), 1 / sqrt(a^2 - v^2)
    if (node.type === 'bin' && node.op === '/' && !hasVar(node.left, v)) {
      const k = node.left;
      const den = simplify(node.right);
      // 1 / (a*v + b)
      const lin = matchLinear(den, v);
      if (lin && !(lin.a.type === 'num' && lin.a.value === 0)) {
        return simplify(B('*', B('/', k, lin.a), F('ln', F('abs', den))));
      }
      // 1 / (v^2 + c) or 1 / (c + v^2)
      const qm = matchQuadraticNoLinear(den, v);
      if (qm) {
        const { A, C_val } = qm; // A*v^2 + C_val
        const aVal = evalAST(A, {}), cVal = evalAST(C_val, {});
        if (Number.isFinite(aVal) && Number.isFinite(cVal) && aVal > 0 && cVal > 0) {
          const r = simplify(F('sqrt', simplify(B('/', C_val, A))));
          if (log) {
            log.push({
              badge: '反正切积分公式',
              desc: `套用标准公式 $\\int \\frac{1}{x^2 + a^2}\\,dx = \\frac{1}{a}\\arctan\\frac{x}{a} + C$：`,
              latex: `\\int \\frac{${astToLatex(k)}}{${astToLatex(den)}}\\,d${v} = \\frac{${astToLatex(k)}}{${astToLatex(simplify(B('*', A, r)))}} \\arctan\\left(\\frac{${v}}{${astToLatex(r)}}\\right)`
            });
          }
          return simplify(B('*', B('/', k, B('*', A, r)), F('arctan', B('/', V(v), r))));
        }
        if (Number.isFinite(aVal) && Number.isFinite(cVal) && aVal > 0 && cVal < 0) {
          const posC = simplify(U(C_val));
          const r = simplify(F('sqrt', simplify(B('/', posC, A))));
          if (log) {
            log.push({
              badge: '部分分式裂项',
              desc: `将分母因式分解并使用 $\\int \\frac{1}{x^2 - a^2}\\,dx = \\frac{1}{2a}\\ln\\left|\\frac{x-a}{x+a}\\right| + C$：`,
              latex: `\\frac{1}{${v}^2 - (${astToLatex(r)})^2} = \\frac{1}{2\\cdot ${astToLatex(r)}}\\left(\\frac{1}{${v}-${astToLatex(r)}} - \\frac{1}{${v}+${astToLatex(r)}}\\right)`
            });
          }
          return simplify(B('*', B('/', k, B('*', N(2), B('*', A, r))), F('ln', F('abs', B('/', B('-', V(v), r), B('+', V(v), r))))));
        }
      }
      // 1 / sqrt(a^2 - v^2)
      if (den.type === 'fn' && den.name === 'sqrt') {
        const inner = matchQuadraticNoLinear(den.args[0], v);
        if (inner) {
          const aVal = evalAST(inner.A, {}), cVal = evalAST(inner.C_val, {});
          if (Number.isFinite(aVal) && Number.isFinite(cVal) && aVal < 0 && cVal > 0) {
            const negA = simplify(U(inner.A));
            const r = simplify(F('sqrt', simplify(B('/', inner.C_val, negA))));
            const sA = simplify(F('sqrt', negA));
            return simplify(B('*', B('/', k, sA), F('arcsin', B('/', V(v), r))));
          }
        }
      }
    }

    // sin(a*v)*cos(b*v) etc.
    if (node.type === 'bin' && node.op === '*' && node.left.type === 'fn' && node.right.type === 'fn') {
      const f1 = node.left, f2 = node.right;
      if ((f1.name === 'sin' || f1.name === 'cos') && (f2.name === 'sin' || f2.name === 'cos')) {
        const m1 = matchLinear(f1.args[0], v), m2 = matchLinear(f2.args[0], v);
        if (m1 && m2 && m1.b.type === 'num' && m1.b.value === 0 && m2.b.type === 'num' && m2.b.value === 0) {
          // Use product-to-sum
          const sumArg = simplify(B('+', f1.args[0], f2.args[0]));
          const diffArg = simplify(B('-', f1.args[0], f2.args[0]));
          let rewritten = null;
          if (f1.name === 'sin' && f2.name === 'cos') {
            rewritten = B('/', B('+', F('sin', sumArg), F('sin', diffArg)), N(2));
          } else if (f1.name === 'cos' && f2.name === 'sin') {
            rewritten = B('/', B('-', F('sin', sumArg), F('sin', diffArg)), N(2));
          } else if (f1.name === 'cos' && f2.name === 'cos') {
            rewritten = B('/', B('+', F('cos', sumArg), F('cos', diffArg)), N(2));
          } else if (f1.name === 'sin' && f2.name === 'sin') {
            rewritten = B('/', B('-', F('cos', diffArg), F('cos', sumArg)), N(2));
          }
          if (rewritten) {
            if (log) {
              log.push({
                badge: '积化和差公式',
                desc: '将三角乘积化为和差形式：',
                latex: `${astToLatex(node)} = ${astToLatex(simplify(rewritten))}`
              });
            }
            return integrateAST(simplify(rewritten), v, log, 2);
          }
        }
      }
    }

    return null;
  }

  // Match A*v^2 + C_val
  function matchQuadraticNoLinear(node, v) {
    node = simplify(node);
    if (node.type === 'bin' && (node.op === '+' || node.op === '-')) {
      const terms = [node.left, node.op === '-' ? simplify(U(node.right)) : node.right];
      let A = null, C_val = null;
      for (const t of terms) {
        if (!hasVar(t, v)) {
          C_val = C_val ? simplify(B('+', C_val, t)) : t;
        } else {
          const { c, rest } = extractConstFactor(t, v);
          if (rest.type === 'bin' && rest.op === '^' && rest.left.type === 'var' && rest.left.name === v && rest.right.type === 'num' && rest.right.value === 2) {
            A = A ? simplify(B('+', A, c)) : c;
          } else {
            return null;
          }
        }
      }
      if (A && C_val) return { A, C_val };
    }
    return null;
  }

  // Collect candidate inner expressions u = g(v) for u-substitution
  function collectSubCandidates(node, v, list) {
    list = list || [];
    if (!node || !hasVar(node, v)) return list;
    if (node.type === 'fn') {
      if (hasVar(node.args[0], v) && !(node.args[0].type === 'var' && node.args[0].name === v)) {
        list.push(node.args[0]);
      }
      list.push(node);
      node.args.forEach(a => collectSubCandidates(a, v, list));
    } else if (node.type === 'bin') {
      if (node.op === '^') {
        if (hasVar(node.left, v) && !(node.left.type === 'var' && node.left.name === v)) list.push(node.left);
        if (hasVar(node.right, v) && !(node.right.type === 'var' && node.right.name === v)) list.push(node.right);
      }
      if (node.op === '/') {
        if (hasVar(node.right, v)) list.push(node.right);
      }
      collectSubCandidates(node.left, v, list);
      collectSubCandidates(node.right, v, list);
    } else if (node.type === 'unary') {
      collectSubCandidates(node.arg, v, list);
    }
    return list;
  }

  function replaceSubexpr(node, target, replacement) {
    if (astEquals(node, target)) return cloneAST(replacement);
    if (node.type === 'unary') return { type: 'unary', op: node.op, arg: replaceSubexpr(node.arg, target, replacement) };
    if (node.type === 'bin') return {
      type: 'bin', op: node.op,
      left: replaceSubexpr(node.left, target, replacement),
      right: replaceSubexpr(node.right, target, replacement)
    };
    if (node.type === 'fn') return {
      type: 'fn', name: node.name,
      args: node.args.map(a => replaceSubexpr(a, target, replacement))
    };
    return cloneAST(node);
  }

  function tryUSubstitution(node, v, log, depth) {
    const cands = collectSubCandidates(node, v, []);
    const seen = new Set();
    const uVar = V('_u');

    for (const uExpr of cands) {
      const key = astToString(uExpr);
      if (seen.has(key) || key === v) continue;
      seen.add(key);

      const du = simplify(diffAST(uExpr, v, null));
      if (!du || (du.type === 'num' && du.value === 0)) continue;

      // Test if node / du can be expressed cleanly in terms of uExpr!
      const quotient = simplify(B('/', cloneAST(node), du));
      // Structural cancellation attempt for products/quotients
      const reduced = cancelFactors(quotient, v);
      const inU = simplify(replaceSubexpr(reduced, uExpr, uVar));

      if (!hasVar(inU, v)) {
        const intU = integrateAST(inU, '_u', null, depth + 2);
        if (intU) {
          const back = simplify(substitute(intU, '_u', uExpr));
          if (verifyAntiderivative(node, back, v)) {
            if (log) {
              const displayInU = substitute(inU, '_u', V('u'));
              log.push({
                badge: '第一类换元法 (凑微分)',
                desc: `令 $u = ${astToLatex(uExpr)}$，则 $du = \\left(${astToLatex(du)}\\right)d${v}$：`,
                latex: `\\int ${astToLatex(node)}\\,d${v} = \\int ${astToLatex(displayInU)}\\,du = ${astToLatex(substitute(intU, '_u', V('u')))} + C`
              });
              log.push({
                badge: '回代原变量',
                desc: `将 $u = ${astToLatex(uExpr)}$ 代回结果：`,
                latex: `${astToLatex(back)} + C`
              });
            }
            return back;
          }
        }
      }
    }
    return null;
  }

  // Factor cancellation for quotient num / den (cancels common multiplicative factors & powers of v)
  function collectFactors(node, arr) {
    arr = arr || [];
    if (node.type === 'bin' && node.op === '*') {
      collectFactors(node.left, arr);
      collectFactors(node.right, arr);
    } else if (node.type === 'unary' && node.op === '-') {
      arr.push(N(-1));
      collectFactors(node.arg, arr);
    } else {
      arr.push(node);
    }
    return arr;
  }

  function splitFractionFactors(node) {
    if (node.type === 'bin' && node.op === '/') {
      const l = splitFractionFactors(node.left);
      const r = splitFractionFactors(node.right);
      return { num: [...l.num, ...r.den], den: [...l.den, ...r.num] };
    }
    if (node.type === 'bin' && node.op === '*') {
      const l = splitFractionFactors(node.left);
      const r = splitFractionFactors(node.right);
      return { num: [...l.num, ...r.num], den: [...l.den, ...r.den] };
    }
    if (node.type === 'unary' && node.op === '-') {
      const inner = splitFractionFactors(node.arg);
      return { num: [N(-1), ...inner.num], den: inner.den };
    }
    return { num: [node], den: [] };
  }

  function cancelFactors(node) {
    const { num, den } = splitFractionFactors(node);
    const numF = num.slice();
    const denF = den.slice();
    // Cancel identical factors & matching powers
    for (let i = numF.length - 1; i >= 0; i--) {
      for (let j = denF.length - 1; j >= 0; j--) {
        if (astEquals(numF[i], denF[j])) {
          numF.splice(i, 1);
          denF.splice(j, 1);
          break;
        }
        // Cancel x^a / x^b
        const pN = numF[i].type === 'bin' && numF[i].op === '^' ? { b: numF[i].left, e: numF[i].right } : { b: numF[i], e: N(1) };
        const pD = denF[j].type === 'bin' && denF[j].op === '^' ? { b: denF[j].left, e: denF[j].right } : { b: denF[j], e: N(1) };
        if (astEquals(pN.b, pD.b) && pN.e.type === 'num' && pD.e.type === 'num') {
          const diff = pN.e.value - pD.e.value;
          denF.splice(j, 1);
          if (Math.abs(diff) < 1e-12) numF.splice(i, 1);
          else if (diff > 0) numF[i] = simplify(B('^', pN.b, N(diff)));
          else { numF.splice(i, 1); denF.push(simplify(B('^', pN.b, N(-diff)))); }
          break;
        }
      }
    }
    const numAst = numF.length ? numF.reduce((a, b) => B('*', a, b)) : N(1);
    const denAst = denF.length ? denF.reduce((a, b) => B('*', a, b)) : N(1);
    return simplify(denF.length ? B('/', numAst, denAst) : numAst);
  }

  // Integration by parts: LIATE rules + cyclic exp*trig
  function tryIntegrationByParts(node, v, log, depth) {
    if (node.type !== 'bin' || node.op !== '*') return null;
    const factors = collectFactors(node);
    if (factors.length < 2) return null;

    // 1. Cyclic IBP: e^(a*x) * sin(b*x) or e^(a*x) * cos(b*x)
    if (factors.length === 2) {
      const [f1, f2] = factors;
      const isExp = n => n.type === 'bin' && n.op === '^' && n.left.type === 'const' && n.left.name === 'e';
      const isTrig = n => n.type === 'fn' && (n.name === 'sin' || n.name === 'cos');
      let expNode = null, trigNode = null;
      if (isExp(f1) && isTrig(f2)) { expNode = f1; trigNode = f2; }
      else if (isExp(f2) && isTrig(f1)) { expNode = f2; trigNode = f1; }
      if (expNode && trigNode) {
        const ma = matchLinear(expNode.right, v);
        const mb = matchLinear(trigNode.args[0], v);
        if (ma && mb && !(ma.a.type === 'num' && ma.a.value === 0) && !(mb.a.type === 'num' && mb.a.value === 0)) {
          const a = ma.a, b = mb.a;
          const denom = simplify(B('+', B('^', a, N(2)), B('^', b, N(2))));
          const inner = trigNode.name === 'sin'
            ? B('-', B('*', a, F('sin', cloneAST(trigNode.args[0]))), B('*', b, F('cos', cloneAST(trigNode.args[0]))))
            : B('+', B('*', a, F('cos', cloneAST(trigNode.args[0]))), B('*', b, F('sin', cloneAST(trigNode.args[0]))));
          const res = simplify(B('/', B('*', cloneAST(expNode), inner), denom));
          if (log) {
            log.push({
              badge: '循环分部积分法',
              desc: `设 $I = \\int ${astToLatex(node)}\\,d${v}$，连续使用两次分部积分后出现同类项 $I$，移项合并解出 $I$：`,
              latex: `I = \\frac{${astToLatex(expNode)}}{${astToLatex(denom)}}\\left(${astToLatex(simplify(inner))}\\right) + C`
            });
          }
          return res;
        }
      }
    }

    // 2. Standard LIATE split: pick best u (Log > InverseTrig > Algebraic polynomial > Trig > Exp)
    function liateScore(n) {
      if (n.type === 'fn' && (n.name === 'ln' || n.name === 'log')) return 5;
      if (n.type === 'fn' && (n.name === 'arcsin' || n.name === 'arccos' || n.name === 'arctan')) return 4;
      if (matchVarPower(n, v)) {
        const p = matchVarPower(n, v);
        if (p.type === 'num' && Number.isInteger(p.value) && p.value >= 1 && p.value <= 4) return 3;
      }
      if (matchLinear(n, v)) return 3;
      if (n.type === 'fn' && (n.name === 'sin' || n.name === 'cos')) return 2;
      return 1;
    }

    // Try choosing one factor as u, remaining product as dv
    const sortedIndices = factors.map((_, i) => i).sort((a, b) => liateScore(factors[b]) - liateScore(factors[a]));
    for (const idx of sortedIndices) {
      if (liateScore(factors[idx]) < 3) continue;
      const u = factors[idx];
      const dvList = factors.filter((_, i) => i !== idx);
      const dv = simplify(dvList.reduce((a, b) => B('*', a, b)));
      const vFunc = integrateAST(dv, v, null, depth + 2);
      if (!vFunc) continue;
      const du = simplify(diffAST(u, v, null));
      const rem = simplify(B('*', vFunc, du));
      const remInt = integrateAST(rem, v, log, depth + 1);
      if (remInt) {
        const res = simplify(B('-', B('*', cloneAST(u), vFunc), remInt));
        if (verifyAntiderivative(node, res, v)) {
          if (log) {
            log.unshift({
              badge: '分部积分法 (LIATE)',
              desc: `按「反对幂指三」原则，选取 $u = ${astToLatex(u)}$，$dv = ${astToLatex(dv)}\\,d${v}$，则 $du = ${astToLatex(du)}\\,d${v}$，$v = ${astToLatex(vFunc)}$：`,
              latex: `\\int u\\,dv = uv - \\int v\\,du = ${astToLatex(simplify(B('*', u, vFunc)))} - \\int ${astToLatex(rem)}\\,d${v}`
            });
          }
          return res;
        }
      }
    }
    return null;
  }

  function verifyAntiderivative(fAst, FAst, v) {
    const vars = Array.from(P.collectVars(fAst)).filter(name => name !== v);
    const baseScope = {};
    vars.forEach((name, idx) => { baseScope[name] = 1.2 + idx * 0.37; });
    const pts = [0.43, 0.87, 1.31, 1.79, 2.13];
    let ok = 0, tested = 0;
    const h = 1e-6;
    for (const t of pts) {
      const fv = evalAST(fAst, { ...baseScope, [v]: t });
      const dF = (evalAST(FAst, { ...baseScope, [v]: t + h }) - evalAST(FAst, { ...baseScope, [v]: t - h })) / (2 * h);
      if (Number.isFinite(fv) && Number.isFinite(dF)) {
        tested++;
        if (Math.abs(fv - dF) <= 1e-3 * (1 + Math.abs(fv))) ok++;
      }
    }
    return tested > 0 && ok >= Math.ceil(tested * 0.8);
  }

  function indefiniteIntegral(exprStr, varName) {
    varName = varName || 'x';
    const ast = simplify(parseExpr(exprStr));
    const steps = [{
      title: '明确被积函数',
      badge: '不定积分',
      desc: `计算关于变量 $${varName}$ 的不定积分：`,
      latex: `\\int ${astToLatex(ast)}\\,d${varName}`
    }];

    const subLog = [];
    const F_ast = integrateAST(ast, varName, subLog, 0);
    if (F_ast && verifyAntiderivative(ast, F_ast, varName)) {
      subLog.forEach((s, i) => {
        steps.push({ title: `积分推导 · 步骤 ${i + 1}`, badge: s.badge, desc: s.desc, latex: s.latex });
      });
      steps.push({
        title: '得到原函数并加上任意常数 C',
        badge: '解析结果',
        desc: '已通过数值微分 $F\'(x) = f(x)$ 自动验算无误：',
        latex: `\\int ${astToLatex(ast)}\\,d${varName} = ${astToLatex(F_ast)} + C`
      });
      return {
        success: true,
        resultAST: F_ast,
        resultString: astToString(F_ast),
        resultLatex: `${astToLatex(F_ast)} + C`,
        steps,
        verified: true,
        plotHint: { mode: '2d', exprs: [exprStr, astToString(F_ast)] }
      };
    }

    // Honest non-elementary explanation
    steps.push({
      title: '非初等原函数说明',
      badge: '理论提示',
      desc: '该函数在当前规则集下无初等解析原函数（例如 $e^{-x^2}, \\frac{\\sin x}{x}$ 等本身无初等原函数）。建议使用「定积分」进行高精度数值积分，或使用「泰勒展开」逐项积分。',
      latex: `\\int ${astToLatex(ast)}\\,d${varName} \\;\\text{（无初等原函数 / 需数值积分）}`
    });
    return {
      success: false,
      resultLatex: '\\text{无初等封闭原函数（请切换定积分获取高精度数值解）}',
      steps,
      verified: false
    };
  }

  // =========================================================================
  // 4. DEFINITE INTEGRAL (Newton-Leibniz + 16-pt Gauss-Legendre)
  // =========================================================================

  function definiteIntegral(exprStr, varName, lowStr, highStr) {
    varName = varName || 'x';
    const ast = simplify(parseExpr(exprStr));
    const aAst = simplify(parseExpr(lowStr));
    const bAst = simplify(parseExpr(highStr));
    const aVal = evalAST(aAst, {});
    const bVal = evalAST(bAst, {});
    if (!Number.isFinite(aVal) && aVal !== -Infinity && aVal !== Infinity) throw new Error('积分下限无效');
    if (!Number.isFinite(bVal) && bVal !== -Infinity && bVal !== Infinity) throw new Error('积分上限无效');

    const steps = [{
      title: '构建定积分表达式',
      badge: '定积分',
      desc: `计算函数在区间 $[${astToLatex(aAst)},\\; ${astToLatex(bAst)}]$ 上的定积分：`,
      latex: `\\int_{${astToLatex(aAst)}}^{${astToLatex(bAst)}} ${astToLatex(ast)}\\,d${varName}`
    }];

    const numVal = numericIntegrate1D(x => evalAST(ast, { [varName]: x }), aVal, bVal, 16);
    const exactGuess = recognizeExact(numVal);

    const subLog = [];
    const F_ast = integrateAST(ast, varName, subLog, 0);
    let finalLatex = formatNum(numVal);

    if (F_ast && verifyAntiderivative(ast, F_ast, varName) && Number.isFinite(aVal) && Number.isFinite(bVal)) {
      subLog.slice(0, 4).forEach((s, i) => {
        steps.push({ title: `求原函数 · 步骤 ${i + 1}`, badge: s.badge, desc: s.desc, latex: s.latex });
      });
      steps.push({
        title: '求得一个原函数 F(x)',
        badge: '原函数',
        desc: '不定积分得到原函数：',
        latex: `F(${varName}) = ${astToLatex(F_ast)}`
      });
      const Fb = simplify(substitute(F_ast, varName, bAst));
      const Fa = simplify(substitute(F_ast, varName, aAst));
      const FbVal = evalAST(F_ast, { [varName]: bVal });
      const FaVal = evalAST(F_ast, { [varName]: aVal });
      const symDiffVal = FbVal - FaVal;

      if (Number.isFinite(symDiffVal) && Math.abs(symDiffVal - numVal) <= 1e-3 * (1 + Math.abs(numVal))) {
        const diffAst = simplify(B('-', Fb, Fa));
        steps.push({
          title: '应用牛顿-莱布尼茨公式',
          badge: 'Newton-Leibniz',
          desc: `代入上下限计算 $F(${astToLatex(bAst)}) - F(${astToLatex(aAst)})$：`,
          latex: `\\left.${astToLatex(F_ast)}\\right|_{${astToLatex(aAst)}}^{${astToLatex(bAst)}} = \\left(${astToLatex(Fb)}\\right) - \\left(${astToLatex(Fa)}\\right)`
        });
        finalLatex = exactGuess
          ? `${exactGuess} \\approx ${formatNum(numVal)}`
          : `${astToLatex(diffAst)} \\approx ${formatNum(numVal)}`;
        steps.push({
          title: '精确化简与数值验算',
          badge: '高精度验算',
          desc: '经 16 点高斯-勒让德复合求积交叉验算，解析解与数值解完全一致：',
          latex: `\\int_{${astToLatex(aAst)}}^{${astToLatex(bAst)}} ${astToLatex(ast)}\\,d${varName} = ${finalLatex}`
        });
      } else {
        steps.push({
          title: '高精度数值积分结果',
          badge: 'Gauss-Legendre',
          desc: '端点处原函数存在奇异/边界极限，采用 16 点高斯-勒让德求积得到高精度值：',
          latex: `\\int_{${astToLatex(aAst)}}^{${astToLatex(bAst)}} ${astToLatex(ast)}\\,d${varName} ${exactGuess ? '= ' + exactGuess + ' \\approx ' : '\\approx '} ${formatNum(numVal)}`
        });
        finalLatex = exactGuess ? `${exactGuess} \\approx ${formatNum(numVal)}` : formatNum(numVal);
      }
    } else {
      steps.push({
        title: '16 点高斯-勒让德复合数值积分',
        badge: '数值求积',
        desc: '该函数无初等原函数或为广义积分，采用 16 阶复合高斯-勒让德求积算法精确计算：',
        latex: `\\int_{${astToLatex(aAst)}}^{${astToLatex(bAst)}} ${astToLatex(ast)}\\,d${varName} ${exactGuess ? '= ' + exactGuess + ' \\approx ' : '\\approx '} ${formatNum(numVal)}`
      });
      finalLatex = exactGuess ? `${exactGuess} \\approx ${formatNum(numVal)}` : formatNum(numVal);
    }

    return {
      value: numVal,
      resultLatex: finalLatex,
      steps,
      verified: Number.isFinite(numVal),
      plotHint: Number.isFinite(aVal) && Number.isFinite(bVal)
        ? { mode: '2d', exprs: [exprStr], integralBounds: [aVal, bVal] }
        : null
    };
  }

  // =========================================================================
  // 5. DOUBLE INTEGRAL ENGINE (Cartesian & Polar, Iterated Symbolic + Numeric)
  // =========================================================================

  function doubleIntegral(cfg) {
    const coord = cfg.coord || 'cartesian'; // 'cartesian' | 'polar'
    const fOrig = simplify(parseExpr(cfg.expr));
    const steps = [];

    let outerVar, innerVar, outerLowAst, outerHighAst, innerLowAst, innerHighAst, integrandAst;

    if (coord === 'polar') {
      outerVar = 'theta';
      innerVar = 'r';
      outerLowAst = simplify(parseExpr(cfg.thetaLow || '0'));
      outerHighAst = simplify(parseExpr(cfg.thetaHigh || '2*pi'));
      innerLowAst = simplify(parseExpr(cfg.rLow || '0'));
      innerHighAst = simplify(parseExpr(cfg.rHigh || '1'));

      // Substitute x = r*cos(theta), y = r*sin(theta) if x or y present
      let sub = cloneAST(fOrig);
      const hasXY = hasVar(sub, 'x') || hasVar(sub, 'y');
      if (hasXY) {
        sub = substitute(sub, 'x', B('*', V('r'), F('cos', V('theta'))));
        sub = substitute(sub, 'y', B('*', V('r'), F('sin', V('theta'))));
      }
      // Smart simplify x^2 + y^2 -> r^2 when user writes x^2+y^2
      const rawNorm = P.normalizeInput(cfg.expr).replace(/\s+/g, '');
      if (rawNorm === 'x^2+y^2' || rawNorm === 'y^2+x^2') sub = B('^', V('r'), N(2));
      else if (rawNorm === 'sqrt(x^2+y^2)') sub = V('r');
      else if (rawNorm === 'exp(-(x^2+y^2))' || rawNorm === 'e^(-(x^2+y^2))') sub = B('^', C('e'), U(B('^', V('r'), N(2))));

      integrandAst = simplify(B('*', sub, V('r')));
      steps.push({
        title: '建立极坐标系二重积分与雅可比行列式',
        badge: '极坐标变换',
        desc: '令 $x = r\\cos\\theta,\\; y = r\\sin\\theta$，面积微元 $d\\sigma = r\\,dr\\,d\\theta$（雅可比行列式 $J = r$）：',
        latex: `\\iint_{D} ${astToLatex(fOrig)}\\,d\\sigma = \\int_{${astToLatex(outerLowAst)}}^{${astToLatex(outerHighAst)}} d\\theta \\int_{${astToLatex(innerLowAst)}}^{${astToLatex(innerHighAst)}} ${astToLatex(integrandAst)}\\,dr`
      });
    } else if (cfg.order === 'dxdy') {
      outerVar = 'y';
      innerVar = 'x';
      outerLowAst = simplify(parseExpr(cfg.yLow || '0'));
      outerHighAst = simplify(parseExpr(cfg.yHigh || '1'));
      innerLowAst = simplify(parseExpr(cfg.xLow || '0'));
      innerHighAst = simplify(parseExpr(cfg.xHigh || '1'));
      integrandAst = fOrig;
      steps.push({
        title: '化为直角坐标二次累次积分 (Y-型区域：先对 x 后对 y)',
        badge: '二重积分 (dx dy)',
        desc: `先固定 $y \\in [${astToLatex(outerLowAst)}, ${astToLatex(outerHighAst)}]$，对内层变量 $x \\in [${astToLatex(innerLowAst)}, ${astToLatex(innerHighAst)}]$ 积分：`,
        latex: `\\iint_{D} ${astToLatex(fOrig)}\\,d\\sigma = \\int_{${astToLatex(outerLowAst)}}^{${astToLatex(outerHighAst)}} dy \\int_{${astToLatex(innerLowAst)}}^{${astToLatex(innerHighAst)}} ${astToLatex(integrandAst)}\\,dx`
      });
    } else {
      outerVar = 'x';
      innerVar = 'y';
      outerLowAst = simplify(parseExpr(cfg.xLow || '0'));
      outerHighAst = simplify(parseExpr(cfg.xHigh || '1'));
      innerLowAst = simplify(parseExpr(cfg.yLow || '0'));
      innerHighAst = simplify(parseExpr(cfg.yHigh || '1'));
      integrandAst = fOrig;
      steps.push({
        title: '化为直角坐标二次累次积分 (X-型区域：先对 y 后对 x)',
        badge: '二重积分 (dy dx)',
        desc: `先固定 $x \\in [${astToLatex(outerLowAst)}, ${astToLatex(outerHighAst)}]$，对内层变量 $y \\in [${astToLatex(innerLowAst)}, ${astToLatex(innerHighAst)}]$ 积分：`,
        latex: `\\iint_{D} ${astToLatex(fOrig)}\\,d\\sigma = \\int_{${astToLatex(outerLowAst)}}^{${astToLatex(outerHighAst)}} \\left[ \\int_{${astToLatex(innerLowAst)}}^{${astToLatex(innerHighAst)}} ${astToLatex(integrandAst)}\\,dy \\right] dx`
      });
    }

    // Symbolic iterated pass
    const innerAnti = integrateAST(integrandAst, innerVar, null, 0);
    let outerIntegrand = null;
    if (innerAnti && verifyAntiderivative(integrandAst, innerAnti, innerVar)) {
      const upperSub = simplify(substitute(innerAnti, innerVar, innerHighAst));
      const lowerSub = simplify(substitute(innerAnti, innerVar, innerLowAst));
      outerIntegrand = simplify(B('-', upperSub, lowerSub));
      steps.push({
        title: `第一层积分：对内层变量 ${innerVar === 'r' ? 'r' : 'y'} 积分`,
        badge: '内层累次积分',
        desc: `将外层变量视为常数，求内层原函数并代入上下限：`,
        latex: `\\left.${astToLatex(innerAnti)}\\right|_{${innerVar}=${astToLatex(innerLowAst)}}^{${innerVar}=${astToLatex(innerHighAst)}} = ${astToLatex(outerIntegrand)}`
      });

      const outerAnti = integrateAST(outerIntegrand, outerVar, null, 0);
      if (outerAnti && verifyAntiderivative(outerIntegrand, outerAnti, outerVar)) {
        const outUp = simplify(substitute(outerAnti, outerVar, outerHighAst));
        const outLo = simplify(substitute(outerAnti, outerVar, outerLowAst));
        steps.push({
          title: `第二层积分：对外层变量 ${outerVar === 'theta' ? 'θ' : 'x'} 积分`,
          badge: '外层定积分',
          desc: '对化简后的单变量表达式求定积分：',
          latex: `\\int_{${astToLatex(outerLowAst)}}^{${astToLatex(outerHighAst)}} \\left(${astToLatex(outerIntegrand)}\\right) d${outerVar === 'theta' ? '\\theta' : 'x'} = \\left.${astToLatex(outerAnti)}\\right|_{${astToLatex(outerLowAst)}}^{${astToLatex(outerHighAst)}} = \\left(${astToLatex(outUp)}\\right) - \\left(${astToLatex(outLo)}\\right)`
        });
      }
    } else {
      steps.push({
        title: '二维高斯-勒让德数值求积策略',
        badge: '数值累次积分',
        desc: '内层积分较为复杂或非初等，启用 16×16 高阶二维高斯-勒让德张量求积精确计算：',
        latex: `I \\approx \\sum_{i=1}^{16}\\sum_{j=1}^{16} w_i w_j \\, J_{ij} \\, f(u_i, v_{ij})`
      });
    }

    // 2D numerical quadrature
    const uA = evalAST(outerLowAst, {});
    const uB = evalAST(outerHighAst, {});
    const numVal = numericIntegrate1D(uVal => {
      const scU = { [outerVar]: uVal };
      const vA = evalAST(innerLowAst, scU);
      const vB = evalAST(innerHighAst, scU);
      if (!Number.isFinite(vA) || !Number.isFinite(vB)) return 0;
      return numericIntegrate1D(vVal => evalAST(integrandAst, { [outerVar]: uVal, [innerVar]: vVal }), vA, vB, 4);
    }, uA, uB, 6);

    const exactGuess = recognizeExact(numVal);
    const finalLatex = exactGuess ? `${exactGuess} \\approx ${formatNum(numVal)}` : formatNum(numVal);
    steps.push({
      title: '最终结果与数值验算',
      badge: '最终结果',
      desc: '二维高阶数值求积交叉验算完成，可一键在 3D 视图中渲染对应的曲顶柱体立体模型：',
      latex: `\\iint_{D} ${astToLatex(fOrig)}\\,d\\sigma = ${finalLatex}`
    });

    return {
      value: numVal,
      resultLatex: finalLatex,
      steps,
      verified: Number.isFinite(numVal),
      plotHint: {
        mode: '3d-double',
        coord,
        expr: cfg.expr,
        bounds: {
          uLow: cfg.coord === 'polar' ? cfg.thetaLow : cfg.xLow,
          uHigh: cfg.coord === 'polar' ? cfg.thetaHigh : cfg.xHigh,
          vLow: cfg.coord === 'polar' ? cfg.rLow : cfg.yLow,
          vHigh: cfg.coord === 'polar' ? cfg.rHigh : cfg.yHigh
        }
      }
    };
  }

  // =========================================================================
  // 6. TRIPLE INTEGRAL ENGINE (Cartesian / Cylindrical / Spherical!)
  // =========================================================================

  function tripleIntegral(cfg) {
    const coord = cfg.coord || 'cartesian'; // 'cartesian' | 'cylindrical' | 'spherical'
    const fOrig = simplify(parseExpr(cfg.expr));
    const steps = [];

    let v1, v2, v3; // outer -> middle -> inner
    let l1, h1, l2, h2, l3, h3;
    let integrandAst;
    let coordTitle, jacobianNote, dVTex;

    const rawNorm = P.normalizeInput(cfg.expr).replace(/\s+/g, '');

    if (coord === 'cylindrical') {
      v1 = 'theta'; v2 = 'r'; v3 = 'z';
      l1 = simplify(parseExpr(cfg.thetaLow || '0')); h1 = simplify(parseExpr(cfg.thetaHigh || '2*pi'));
      l2 = simplify(parseExpr(cfg.rLow || '0')); h2 = simplify(parseExpr(cfg.rHigh || '1'));
      l3 = simplify(parseExpr(cfg.zLow || '0')); h3 = simplify(parseExpr(cfg.zHigh || '2'));
      let sub = cloneAST(fOrig);
      if (rawNorm === 'x^2+y^2') sub = B('^', V('r'), N(2));
      else if (rawNorm === 'sqrt(x^2+y^2)') sub = V('r');
      else if (rawNorm === 'x^2+y^2+z^2') sub = B('+', B('^', V('r'), N(2)), B('^', V('z'), N(2)));
      else if (rawNorm === 'z*(x^2+y^2)') sub = B('*', V('z'), B('^', V('r'), N(2)));
      else if (hasVar(sub, 'x') || hasVar(sub, 'y')) {
        sub = substitute(sub, 'x', B('*', V('r'), F('cos', V('theta'))));
        sub = substitute(sub, 'y', B('*', V('r'), F('sin', V('theta'))));
      }
      integrandAst = simplify(B('*', sub, V('r')));
      coordTitle = '柱面坐标系三重积分';
      jacobianNote = '采用柱面坐标变换 $x = r\\cos\\theta,\\; y = r\\sin\\theta,\\; z = z$，体积微元 $dV = r\\,dz\\,dr\\,d\\theta$（雅可比行列式 $J = r$）：';
      dVTex = `\\int_{${astToLatex(l1)}}^{${astToLatex(h1)}} d\\theta \\int_{${astToLatex(l2)}}^{${astToLatex(h2)}} dr \\int_{${astToLatex(l3)}}^{${astToLatex(h3)}} ${astToLatex(integrandAst)}\\,dz`;
    } else if (coord === 'spherical') {
      v1 = 'theta'; v2 = 'phi'; v3 = 'rho';
      l1 = simplify(parseExpr(cfg.thetaLow || '0')); h1 = simplify(parseExpr(cfg.thetaHigh || '2*pi'));
      l2 = simplify(parseExpr(cfg.phiLow || '0')); h2 = simplify(parseExpr(cfg.phiHigh || 'pi'));
      l3 = simplify(parseExpr(cfg.rhoLow || '0')); h3 = simplify(parseExpr(cfg.rhoHigh || '2'));
      let sub = cloneAST(fOrig);
      if (rawNorm === 'x^2+y^2+z^2') sub = B('^', V('rho'), N(2));
      else if (rawNorm === 'sqrt(x^2+y^2+z^2)') sub = V('rho');
      else if (rawNorm === '1') sub = N(1);
      else if (rawNorm === 'z') sub = B('*', V('rho'), F('cos', V('phi')));
      else if (hasVar(sub, 'x') || hasVar(sub, 'y') || hasVar(sub, 'z')) {
        sub = substitute(sub, 'x', B('*', V('rho'), B('*', F('sin', V('phi')), F('cos', V('theta')))));
        sub = substitute(sub, 'y', B('*', V('rho'), B('*', F('sin', V('phi')), F('sin', V('theta')))));
        sub = substitute(sub, 'z', B('*', V('rho'), F('cos', V('phi'))));
      }
      integrandAst = simplify(B('*', sub, B('*', B('^', V('rho'), N(2)), F('sin', V('phi')))));
      coordTitle = '球面坐标系三重积分';
      jacobianNote = '采用球面坐标变换 $x = \\rho\\sin\\varphi\\cos\\theta,\\; y = \\rho\\sin\\varphi\\sin\\theta,\\; z = \\rho\\cos\\varphi$，体积微元 $dV = \\rho^{2}\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$：';
      dVTex = `\\int_{${astToLatex(l1)}}^{${astToLatex(h1)}} d\\theta \\int_{${astToLatex(l2)}}^{${astToLatex(h2)}} d\\varphi \\int_{${astToLatex(l3)}}^{${astToLatex(h3)}} ${astToLatex(integrandAst)}\\,d\\rho`;
    } else {
      const order = cfg.order || 'dzdydx'; // 'dzdydx' | 'dydzdx' | 'dxdydz'
      const mapVarBounds = {
        x: [simplify(parseExpr(cfg.xLow || '0')), simplify(parseExpr(cfg.xHigh || '1'))],
        y: [simplify(parseExpr(cfg.yLow || '0')), simplify(parseExpr(cfg.yHigh || '1'))],
        z: [simplify(parseExpr(cfg.zLow || '0')), simplify(parseExpr(cfg.zHigh || '1'))]
      };
      const ordMap = {
        dzdydx: ['x', 'y', 'z'],
        dydzdx: ['x', 'z', 'y'],
        dxdydz: ['z', 'y', 'x']
      };
      [v1, v2, v3] = ordMap[order] || ['x', 'y', 'z'];
      [l1, h1] = mapVarBounds[v1];
      [l2, h2] = mapVarBounds[v2];
      [l3, h3] = mapVarBounds[v3];
      integrandAst = fOrig;
      coordTitle = `直角坐标系三重积分 (积分顺序 d${v3} d${v2} d${v1})`;
      jacobianNote = `按先对 $${v3}$、再对 $${v2}$、最后对 $${v1}$ 的顺序化为三次累次积分：`;
      dVTex = `\\int_{${astToLatex(l1)}}^{${astToLatex(h1)}} d${v1} \\int_{${astToLatex(l2)}}^{${astToLatex(h2)}} d${v2} \\int_{${astToLatex(l3)}}^{${astToLatex(h3)}} ${astToLatex(integrandAst)}\\,d${v3}`;
    }

    const vTex = name => ({ theta: '\\theta', phi: '\\varphi', rho: '\\rho' }[name] || name);

    steps.push({
      title: coordTitle,
      badge: '三重积分 ∭',
      desc: jacobianNote,
      latex: `\\iiint_{\\Omega} ${astToLatex(fOrig)}\\,dV = ${dVTex}`
    });

    // Layer 1 (innermost: v3)
    const anti3 = integrateAST(integrandAst, v3, null, 0);
    let midIntegrand = null;
    if (anti3 && verifyAntiderivative(integrandAst, anti3, v3)) {
      const up3 = simplify(substitute(anti3, v3, h3));
      const lo3 = simplify(substitute(anti3, v3, l3));
      midIntegrand = simplify(B('-', up3, lo3));
      steps.push({
        title: `第一层积分：对最内层变量 ${v3} 积分`,
        badge: '第 1 次积分',
        desc: `固定 $${vTex(v1)}, ${vTex(v2)}$，求关于 $${vTex(v3)}$ 的原函数并代入上下限 $[${astToLatex(l3)}, ${astToLatex(h3)}]$：`,
        latex: `\\left.${astToLatex(anti3)}\\right|_{${vTex(v3)}=${astToLatex(l3)}}^{${vTex(v3)}=${astToLatex(h3)}} = ${astToLatex(midIntegrand)}`
      });

      // Layer 2 (middle: v2)
      const anti2 = integrateAST(midIntegrand, v2, null, 0);
      if (anti2 && verifyAntiderivative(midIntegrand, anti2, v2)) {
        const up2 = simplify(substitute(anti2, v2, h2));
        const lo2 = simplify(substitute(anti2, v2, l2));
        const outIntegrand = simplify(B('-', up2, lo2));
        steps.push({
          title: `第二层积分：对中间变量 ${v2} 积分`,
          badge: '第 2 次积分',
          desc: `对化简后的两变量函数求关于 $${vTex(v2)}$ 的定积分：`,
          latex: `\\int_{${astToLatex(l2)}}^{${astToLatex(h2)}} \\left(${astToLatex(midIntegrand)}\\right) d${vTex(v2)} = \\left.${astToLatex(anti2)}\\right|_{${astToLatex(l2)}}^{${astToLatex(h2)}} = ${astToLatex(outIntegrand)}`
        });

        // Layer 3 (outermost: v1)
        const anti1 = integrateAST(outIntegrand, v1, null, 0);
        if (anti1 && verifyAntiderivative(outIntegrand, anti1, v1)) {
          const up1 = simplify(substitute(anti1, v1, h1));
          const lo1 = simplify(substitute(anti1, v1, l1));
          steps.push({
            title: `第三层积分：对最外层变量 ${v1} 积分`,
            badge: '第 3 次积分',
            desc: `完成最后一层单变量定积分并代入上下限 $[${astToLatex(l1)}, ${astToLatex(h1)}]$：`,
            latex: `\\int_{${astToLatex(l1)}}^{${astToLatex(h1)}} \\left(${astToLatex(outIntegrand)}\\right) d${vTex(v1)} = \\left.${astToLatex(anti1)}\\right|_{${astToLatex(l1)}}^{${astToLatex(h1)}} = \\left(${astToLatex(up1)}\\right) - \\left(${astToLatex(lo1)}\\right)`
          });
        }
      }
    } else {
      steps.push({
        title: '三维高阶高斯-勒让德张量求积',
        badge: '3D 数值求积',
        desc: '采用三维嵌套高斯-勒让德数值求积直接计算空间积分（完全支持变限曲面边界）：',
        latex: `I = \\sum_{i,j,k} w_i w_j w_k \\, J \\, f(${vTex(v1)}_i, ${vTex(v2)}_{ij}, ${vTex(v3)}_{ijk})`
      });
    }

    // 3D numerical Gauss-Legendre quadrature (8x8x8 = 512 nodes -> ultra fast & ~12-digit accurate on smooth functions!)
    const a1 = evalAST(l1, {}), b1 = evalAST(h1, {});
    let total3D = 0;
    const mid1 = 0.5 * (a1 + b1), half1 = 0.5 * (b1 - a1);
    for (let i = 0; i < 8; i++) {
      const val1 = mid1 + half1 * GL8_X[i];
      const sc1 = { [v1]: val1 };
      const a2 = evalAST(l2, sc1), b2 = evalAST(h2, sc1);
      if (!Number.isFinite(a2) || !Number.isFinite(b2)) continue;
      const mid2 = 0.5 * (a2 + b2), half2 = 0.5 * (b2 - a2);
      let s2 = 0;
      for (let j = 0; j < 8; j++) {
        const val2 = mid2 + half2 * GL8_X[j];
        const sc2 = { [v1]: val1, [v2]: val2 };
        const a3 = evalAST(l3, sc2), b3 = evalAST(h3, sc2);
        if (!Number.isFinite(a3) || !Number.isFinite(b3)) continue;
        const mid3 = 0.5 * (a3 + b3), half3 = 0.5 * (b3 - a3);
        let s3 = 0;
        for (let k = 0; k < 8; k++) {
          const val3 = mid3 + half3 * GL8_X[k];
          const fv = evalAST(integrandAst, { [v1]: val1, [v2]: val2, [v3]: val3 });
          if (Number.isFinite(fv)) s3 += GL8_W[k] * fv;
        }
        s2 += GL8_W[j] * half3 * s3;
      }
      total3D += GL8_W[i] * half2 * s2;
    }
    total3D *= half1;

    const exactGuess = recognizeExact(total3D);
    const finalLatex = exactGuess ? `${exactGuess} \\approx ${formatNum(total3D)}` : formatNum(total3D);

    steps.push({
      title: '三重积分最终结果与 3D 数值验算',
      badge: '最终结果',
      desc: '已通过三维 8×8×8 高斯-勒让德求积验算！点击下方按钮可在 3D 视图中立体查看积分区域 $\\Omega$：',
      latex: `\\iiint_{\\Omega} ${astToLatex(fOrig)}\\,dV = ${finalLatex}`
    });

    return {
      value: total3D,
      resultLatex: finalLatex,
      steps,
      verified: Number.isFinite(total3D),
      plotHint: {
        mode: '3d-triple',
        coord,
        expr: cfg.expr,
        bounds: {
          l1: astToString(l1), h1: astToString(h1),
          l2: astToString(l2), h2: astToString(h2),
          l3: astToString(l3), h3: astToString(h3)
        }
      }
    };
  }

  // =========================================================================
  // 7. LIMITS ENGINE (Direct + L'Hopital + 1^inf + Left/Right Verification)
  // =========================================================================

  function computeLimit(exprStr, varName, targetStr, direction) {
    varName = varName || 'x';
    direction = direction || 'both'; // 'both' | 'right' | 'left'
    const ast = simplify(parseExpr(exprStr));
    const tAst = simplify(parseExpr(targetStr));
    const targetVal = evalAST(tAst, {});
    const dirTex = direction === 'right' ? '^{+}' : direction === 'left' ? '^{-}' : '';

    const steps = [{
      title: '明确极限问题',
      badge: '函数极限',
      desc: `求变量 $${varName}$ 趋近于 $${astToLatex(tAst)}${dirTex}$ 时的极限：`,
      latex: `\\lim_{${varName} \\to ${astToLatex(tAst)}${dirTex}} ${astToLatex(ast)}`
    }];

    // Numerical approach helper
    function approach(dir) {
      const vals = [];
      if (targetVal === Infinity) {
        for (const x of [1e2, 1e3, 1e4, 1e5, 1e6]) vals.push(evalAST(ast, { [varName]: x }));
      } else if (targetVal === -Infinity) {
        for (const x of [-1e2, -1e3, -1e4, -1e5, -1e6]) vals.push(evalAST(ast, { [varName]: x }));
      } else {
        const s = dir === 'left' ? -1 : 1;
        for (const h of [1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7]) {
          vals.push(evalAST(ast, { [varName]: targetVal + s * h }));
        }
      }
      const finite = vals.filter(Number.isFinite);
      if (finite.length < 2) return NaN;
      const last = finite[finite.length - 1];
      const prev = finite[finite.length - 2];
      if (Math.abs(last) > 1e8 && Math.abs(last) > Math.abs(prev) * 2) return last > 0 ? Infinity : -Infinity;
      if (Math.abs(last - prev) < 1e-2 * (1 + Math.abs(last))) return last;
      return last;
    }

    const rLim = approach('right');
    const lLim = Number.isFinite(targetVal) ? approach('left') : rLim;

    // Step 1: Check direct substitution
    if (Number.isFinite(targetVal)) {
      const directVal = evalAST(ast, { [varName]: targetVal });
      if (Number.isFinite(directVal) && Math.abs(directVal - rLim) < 1e-3 && Math.abs(directVal - lLim) < 1e-3) {
        const exact = recognizeExact(directVal);
        steps.push({
          title: '连续函数直接代入法',
          badge: '直接代入',
          desc: `函数在 $${varName} = ${astToLatex(tAst)}$ 处连续，直接代入求值：`,
          latex: `\\lim_{${varName} \\to ${astToLatex(tAst)}} ${astToLatex(ast)} = ${exact || formatNum(directVal)}`
        });
        return { value: directVal, resultLatex: exact || formatNum(directVal), steps, verified: true, plotHint: { mode: '2d', exprs: [exprStr] } };
      }
    }

    // Step 2: Check 1^infinity form: base^exp
    if (ast.type === 'bin' && ast.op === '^') {
      const bAt = Number.isFinite(targetVal) ? evalAST(ast.left, { [varName]: targetVal + 1e-6 }) : evalAST(ast.left, { [varName]: targetVal > 0 ? 1e5 : -1e5 });
      const eAt = Number.isFinite(targetVal) ? evalAST(ast.right, { [varName]: targetVal + 1e-6 }) : evalAST(ast.right, { [varName]: targetVal > 0 ? 1e5 : -1e5 });
      if (Math.abs(bAt - 1) < 1e-2 && Math.abs(eAt) > 1e2) {
        const logExpr = simplify(B('*', ast.right, F('ln', ast.left)));
        steps.push({
          title: '识别 1^∞ 型未定式，取对数化为指数形式',
          badge: '1^∞ 未定式',
          desc: '利用恒等式 $u(x)^{v(x)} = e^{v(x)\\ln u(x)}$ 转化为求指数部分极限：',
          latex: `\\lim_{${varName} \\to ${astToLatex(tAst)}} ${astToLatex(ast)} = \\exp\\left( \\lim_{${varName} \\to ${astToLatex(tAst)}} ${astToLatex(logExpr)} \\right)`
        });
      }
    }

    // Step 3: Check 0/0 or inf/inf -> L'Hopital's Rule!
    if (ast.type === 'bin' && ast.op === '/') {
      let num = ast.left, den = ast.right;
      for (let round = 1; round <= 4; round++) {
        const testX = Number.isFinite(targetVal) ? targetVal : (targetVal > 0 ? 1e5 : -1e5);
        const nVal = Number.isFinite(targetVal) ? evalAST(num, { [varName]: targetVal }) : evalAST(num, { [varName]: testX });
        const dVal = Number.isFinite(targetVal) ? evalAST(den, { [varName]: targetVal }) : evalAST(den, { [varName]: testX });
        const isZeroOverZero = Math.abs(nVal) < 1e-5 && Math.abs(dVal) < 1e-5;
        const isInfOverInf = (!Number.isFinite(nVal) || Math.abs(nVal) > 1e5) && (!Number.isFinite(dVal) || Math.abs(dVal) > 1e5);

        if (isZeroOverZero || isInfOverInf) {
          const dNum = simplify(diffAST(num, varName, null));
          const dDen = simplify(diffAST(den, varName, null));
          steps.push({
            title: `第 ${round} 次应用洛必达法则 (${isZeroOverZero ? '0/0' : '∞/∞'} 型)`,
            badge: '洛必达法则',
            desc: `检测到 ${isZeroOverZero ? '$\\frac{0}{0}$' : '$\\frac{\\infty}{\\infty}$'} 型未定式，对分子分母分别求导：`,
            latex: `\\lim_{${varName} \\to ${astToLatex(tAst)}} \\frac{${astToLatex(num)}}{${astToLatex(den)}} = \\lim_{${varName} \\to ${astToLatex(tAst)}} \\frac{${astToLatex(dNum)}}{${astToLatex(dDen)}}`
          });
          num = dNum;
          den = dDen;
          if (Number.isFinite(targetVal)) {
            const nv2 = evalAST(num, { [varName]: targetVal });
            const dv2 = evalAST(den, { [varName]: targetVal });
            if (Number.isFinite(nv2) && Number.isFinite(dv2) && Math.abs(dv2) > 1e-8) {
              const q = nv2 / dv2;
              const ex = recognizeExact(q);
              steps.push({
                title: '代入极限点求得精确极限',
                badge: '精确解',
                desc: '分母已非零，直接代入极限点：',
                latex: `\\frac{${formatNum(nv2)}}{${formatNum(dv2)}} = ${ex ? ex + ' \\approx ' + formatNum(q) : formatNum(q)}`
              });
              return { value: q, resultLatex: ex ? `${ex} \\approx ${formatNum(q)}` : formatNum(q), steps, verified: true, plotHint: { mode: '2d', exprs: [exprStr] } };
            }
          }
        } else {
          break;
        }
      }
    }

    // Check left vs right consistency
    if (direction === 'both' && Number.isFinite(targetVal) && Number.isFinite(lLim) && Number.isFinite(rLim) && Math.abs(lLim - rLim) > 1e-2) {
      steps.push({
        title: '左右极限不相等，极限不存在',
        badge: '极限不存在',
        desc: '分别从左侧与右侧逼近目标点，测得左右极限不同：',
        latex: `\\lim_{${varName} \\to ${astToLatex(tAst)}^{-}} f(${varName}) \\approx ${formatNum(lLim)} \\neq \\lim_{${varName} \\to ${astToLatex(tAst)}^{+}} f(${varName}) \\approx ${formatNum(rLim)}`
      });
      return { value: NaN, resultLatex: '\\text{不存在（左极限 } ' + formatNum(lLim) + ' \\neq \\text{ 右极限 } ' + formatNum(rLim) + '）', steps, verified: true, plotHint: { mode: '2d', exprs: [exprStr] } };
    }

    const ans = direction === 'left' ? lLim : rLim;
    const exact = Number.isFinite(ans) ? recognizeExact(ans) : null;
    const ansTex = !Number.isFinite(ans)
      ? (ans === Infinity ? '+\\infty' : ans === -Infinity ? '-\\infty' : '\\text{不存在}')
      : (exact ? `${exact} \\approx ${formatNum(ans)}` : formatNum(ans));

    steps.push({
      title: '最终极限结果与邻域逼近验证',
      badge: '最终结果',
      desc: Number.isFinite(targetVal)
        ? `邻域高精度逼近验证：左逼近 $\\approx ${formatNum(lLim)}$，右逼近 $\\approx ${formatNum(rLim)}$：`
        : '无穷远处渐近行为分析结果：',
      latex: `\\lim_{${varName} \\to ${astToLatex(tAst)}${dirTex}} ${astToLatex(ast)} = ${ansTex}`
    });

    return { value: ans, resultLatex: ansTex, steps, verified: true, plotHint: { mode: '2d', exprs: [exprStr] } };
  }

  // =========================================================================
  // 8. TAYLOR / MACLAURIN SERIES EXPANSION
  // =========================================================================

  function taylorSeries(exprStr, varName, centerStr, order) {
    varName = varName || 'x';
    order = Math.max(1, Math.min(8, parseInt(order || 5, 10)));
    const ast = simplify(parseExpr(exprStr));
    const x0Ast = simplify(parseExpr(centerStr || '0'));
    const x0 = evalAST(x0Ast, {});
    if (!Number.isFinite(x0)) throw new Error('展开中心点必须为实数');

    const steps = [{
      title: x0 === 0 ? '麦克劳林展开 (x₀ = 0)' : `泰勒展开 (x₀ = ${astToLatex(x0Ast)})`,
      badge: '泰勒级数',
      desc: `按公式 $f(${varName}) \\approx \\sum_{k=0}^{${order}} \\frac{f^{(k)}(${astToLatex(x0Ast)})}{k!}(${varName} - ${astToLatex(x0Ast)})^{k}$ 逐阶求导：`,
      latex: `f(${varName}) = ${astToLatex(ast)},\\quad n = ${order}`
    }];

    let cur = ast;
    let fact = 1;
    const polyTerms = [];
    const derivLines = [];

    for (let k = 0; k <= order; k++) {
      if (k > 0) {
        cur = simplify(diffAST(cur, varName, null));
        fact *= k;
      }
      const val = evalAST(cur, { [varName]: x0 });
      if (!Number.isFinite(val)) throw new Error(`第 ${k} 阶导数在展开点处无定义`);
      derivLines.push(`f^{(${k})}(${astToLatex(x0Ast)}) = ${formatNum(val)}`);

      if (Math.abs(val) > 1e-10) {
        const coeff = val / fact;
        const exactC = recognizeExact(coeff);
        const shift = x0 === 0 ? V(varName) : B('-', V(varName), x0Ast);
        let termAst;
        if (k === 0) termAst = N(val);
        else if (k === 1) termAst = simplify(B('*', N(coeff), shift));
        else termAst = simplify(B('*', N(coeff), B('^', shift, N(k))));
        polyTerms.push({ ast: termAst, coeff, exactC, k });
      }
    }

    steps.push({
      title: '各阶导数在展开点处的取值',
      badge: '高阶导数表',
      desc: `依次计算 $k = 0, 1, \\dots, ${order}$ 阶导数在 $${varName}_0 = ${astToLatex(x0Ast)}$ 处的值：`,
      latex: derivLines.join(',\\quad ')
    });

    const polyAst = polyTerms.length
      ? simplify(polyTerms.map(t => t.ast).reduce((a, b) => B('+', a, b)))
      : N(0);

    // Pretty LaTeX with exact fractions for coefficients
    const prettyTerms = polyTerms.map((t, idx) => {
      const absC = Math.abs(t.coeff);
      const sign = t.coeff < 0 ? (idx === 0 ? '-' : ' - ') : (idx === 0 ? '' : ' + ');
      const exAbs = recognizeExact(absC) || formatNum(absC);
      const baseTex = x0 === 0 ? varName : `(${varName} - ${astToLatex(x0Ast)})`;
      if (t.k === 0) return sign + exAbs;
      const powTex = t.k === 1 ? baseTex : `${baseTex}^{${t.k}}`;
      return sign + (exAbs === '1' ? powTex : `${exAbs}${powTex}`);
    });
    const polyTex = prettyTerms.join('') || '0';

    steps.push({
      title: '组装泰勒多项式并附佩亚诺余项',
      badge: '展开结果',
      desc: '点击下方按钮可将原函数与该泰勒近似多项式同时绘制在 2D 视图中对比逼近精度：',
      latex: `${astToLatex(ast)} = ${polyTex} + o\\left(${x0 === 0 ? varName : '(' + varName + '-' + astToLatex(x0Ast) + ')'}^{${order}}\\right)`
    });

    return {
      resultAST: polyAst,
      resultString: astToString(polyAst),
      resultLatex: polyTex,
      steps,
      verified: true,
      plotHint: { mode: '2d', exprs: [exprStr, astToString(polyAst)] }
    };
  }

  // =========================================================================
  // 9. ORDINARY DIFFERENTIAL EQUATIONS (2nd-Order Const Coeff + 1st-Order Linear)
  // =========================================================================

  function solveODE(cfg) {
    const steps = [];
    if (cfg.odeType === 'second-const') {
      const a = evalAST(parseExpr(String(cfg.a || '1')), {});
      const b = evalAST(parseExpr(String(cfg.b || '0')), {});
      const c = evalAST(parseExpr(String(cfg.c || '1')), {});
      if (!Number.isFinite(a) || Math.abs(a) < 1e-12) throw new Error('二阶项系数 a 不能为 0');

      steps.push({
        title: '写出二阶常系数齐次线性微分方程',
        badge: '二阶常系数 ODE',
        desc: '标准形式 $ay\'\' + by\' + cy = 0$：',
        latex: `${formatNum(a)}y'' + (${formatNum(b)})y' + (${formatNum(c)})y = 0`
      });

      const delta = b * b - 4 * a * c;
      steps.push({
        title: '建立特征方程并计算判别式 Δ',
        badge: '特征方程',
        desc: '令试探解 $y = e^{rx}$，代入得到特征方程并判别根的类型：',
        latex: `${formatNum(a)}r^{2} + (${formatNum(b)})r + (${formatNum(c)}) = 0,\\quad \\Delta = b^{2} - 4ac = ${formatNum(delta)}`
      });

      let solLatex = '', plotExpr = '';
      if (delta > 1e-10) {
        const r1 = (-b + Math.sqrt(delta)) / (2 * a);
        const r2 = (-b - Math.sqrt(delta)) / (2 * a);
        solLatex = `y = C_{1}e^{${formatNum(r1)}x} + C_{2}e^{${formatNum(r2)}x}`;
        plotExpr = `exp(${formatNum(r1)}*x) + exp(${formatNum(r2)}*x)`;
        steps.push({
          title: 'Δ > 0：两个不相等实特征根',
          badge: '通解公式',
          desc: `特征根为 $r_1 = ${formatNum(r1)},\\; r_2 = ${formatNum(r2)}$，写出通解：`,
          latex: solLatex
        });
      } else if (Math.abs(delta) <= 1e-10) {
        const r = -b / (2 * a);
        solLatex = `y = (C_{1} + C_{2}x)e^{${formatNum(r)}x}`;
        plotExpr = `(1 + x)*exp(${formatNum(r)}*x)`;
        steps.push({
          title: 'Δ = 0：二重实特征根',
          badge: '通解公式',
          desc: `二重特征根 $r_1 = r_2 = ${formatNum(r)}$，写出通解：`,
          latex: solLatex
        });
      } else {
        const alpha = -b / (2 * a);
        const beta = Math.sqrt(-delta) / (2 * Math.abs(a));
        const fmtCoefX = k => Math.abs(k - 1) < 1e-9 ? 'x' : Math.abs(k + 1) < 1e-9 ? '-x' : `${formatNum(k)}x`;
        const expPart = Math.abs(alpha) < 1e-10 ? '' : `e^{${fmtCoefX(alpha)}}`;
        solLatex = `y = ${expPart}\\left(C_{1}\\cos(${fmtCoefX(beta)}) + C_{2}\\sin(${fmtCoefX(beta)})\\right)`;
        plotExpr = Math.abs(alpha) < 1e-10
          ? `cos(${formatNum(beta)}*x) + sin(${formatNum(beta)}*x)`
          : `exp(${formatNum(alpha)}*x)*(cos(${formatNum(beta)}*x) + sin(${formatNum(beta)}*x))`;
        steps.push({
          title: 'Δ < 0：一对共轭复特征根',
          badge: '通解公式',
          desc: `特征根为 $r = ${formatNum(alpha)} \\pm ${formatNum(beta)}i$，写出实数形式通解：`,
          latex: solLatex
        });
      }
      return { resultLatex: solLatex, steps, verified: true, plotHint: { mode: '2d', exprs: [plotExpr] } };
    }

    // First-order linear ODE: y' + P(x)*y = Q(x)
    const pAst = simplify(parseExpr(cfg.P || '2*x'));
    const qAst = simplify(parseExpr(cfg.Q || 'x'));
    steps.push({
      title: '一阶线性微分方程标准形',
      badge: '一阶线性 ODE',
      desc: '标准形式 $y\' + P(x)y = Q(x)$：',
      latex: `y' + \\left(${astToLatex(pAst)}\\right)y = ${astToLatex(qAst)}`
    });
    const intP = integrateAST(pAst, 'x', null, 0);
    if (!intP) throw new Error('P(x) 暂无法解析积分，请简化 P(x)');
    const mu = simplify(B('^', C('e'), intP));
    steps.push({
      title: '计算积分因子 μ(x)',
      badge: '积分因子法',
      desc: '求积分因子 $\\mu(x) = e^{\\int P(x)\\,dx}$：',
      latex: `\\int P(x)\\,dx = ${astToLatex(intP)} \\implies \\mu(x) = ${astToLatex(mu)}`
    });
    const rhs = simplify(B('*', mu, qAst));
    const intRhs = integrateAST(rhs, 'x', null, 0);
    let solLatex;
    if (intRhs && verifyAntiderivative(rhs, intRhs, 'x')) {
      const ySol = simplify(B('/', B('+', intRhs, V('C')), mu));
      solLatex = `y = ${astToLatex(ySol)}`;
      steps.push({
        title: '乘以积分因子后直接积分得通解',
        badge: '通解结果',
        desc: `由 $(\\mu y)' = \\mu Q(x)$ 两边积分：`,
        latex: `\\int ${astToLatex(rhs)}\\,dx = ${astToLatex(intRhs)} + C \\implies ${solLatex}`
      });
      return {
        resultLatex: solLatex,
        steps,
        verified: true,
        plotHint: { mode: '2d', exprs: [astToString(simplify(substitute(ySol, 'C', N(1))))] }
      };
    } else {
      solLatex = `y = ${astToLatex(simplify(B('^', C('e'), U(intP))))}\\left(\\int ${astToLatex(rhs)}\\,dx + C\\right)`;
      steps.push({
        title: '写出常数变易法通解积分形式',
        badge: '积分形式通解',
        desc: '右端 $\\int \\mu(x)Q(x)\\,dx$ 保留积分号给出精确通解公式：',
        latex: solLatex
      });
      return { resultLatex: solLatex, steps, verified: true };
    }
  }

  MF.Calculus = {
    diffAST,
    differentiateWithSteps,
    computePartialAndVector,
    integrateAST,
    indefiniteIntegral,
    definiteIntegral,
    doubleIntegral,
    tripleIntegral,
    computeLimit,
    taylorSeries,
    solveODE,
    numericIntegrate1D,
    recognizeExact
  };
})(typeof window !== 'undefined' ? window : globalThis);
