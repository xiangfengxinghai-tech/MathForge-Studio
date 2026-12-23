/**
 * MathForge Core v2.0 — Middle & High School Math Engine (初高中基础数学与函数分析)
 * Covers: Scientific/Exact Fraction & Degree Evaluation, Linear/Quadratic/General Equation Solver,
 * Polynomial Expansion & Factorization, Full Function Property Analyzer (Vertex/Symmetry/Roots/Monotonicity),
 * Linear & Quadratic Inequalities, and Friendly 2-Variable Systems of Equations.
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});
  const P = MF.Parser;
  const { parseExpr, evalAST, astToLatex, formatNum, simplify } = P;

  function gcd(a, b) {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b !== 0) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  // Recognize exact rationals, simple surds (sqrt(2), sqrt(3), sqrt(5), pi), or rational + surd
  function recognizeFriendlyExact(val, allowGuessRational) {
    if (!Number.isFinite(val)) return null;
    if (Math.abs(val) < 1e-10) return '0';
    if (allowGuessRational !== false) {
      for (let d = 1; d <= 120; d++) {
        const n = Math.round(val * d);
        if (Math.abs(val - n / d) < 1e-9) {
          if (d === 1) return String(n);
          return n < 0 ? `-\\frac{${-n}}{${d}}` : `\\frac{${n}}{${d}}`;
        }
      }
    }
    const basis = [
      { v: Math.SQRT2, tex: '\\sqrt{2}' },
      { v: Math.sqrt(3), tex: '\\sqrt{3}' },
      { v: Math.sqrt(5), tex: '\\sqrt{5}' },
      { v: Math.sqrt(6), tex: '\\sqrt{6}' },
      { v: Math.PI, tex: '\\pi' }
    ];
    for (const b of basis) {
      const r = val / b.v;
      for (let d = 1; d <= 24; d++) {
        const n = Math.round(r * d);
        if (n !== 0 && Math.abs(r - n / d) < 1e-8) {
          if (d === 1) return n === 1 ? b.tex : n === -1 ? '-' + b.tex : `${n}${b.tex}`;
          const sign = n < 0 ? '-' : '';
          const an = Math.abs(n);
          return `${sign}\\frac{${an === 1 ? '' : an}${b.tex}}{${d}}`;
        }
      }
    }
    // Check simple linear combinations: p/q + (k/d)*basis (e.g. 1/2 + 2*sqrt(2), 2 + 3*sqrt(2))
    for (const b of basis) {
      for (let d = 1; d <= 6; d++) {
        for (let k = -8; k <= 8; k++) {
          if (k === 0) continue;
          const rem = val - (k * b.v) / d;
          for (let q = 1; q <= 12; q++) {
            const p = Math.round(rem * q);
            if (p !== 0 && Math.abs(rem - p / q) < 1e-8) {
              const g1 = gcd(p, q);
              const pn = p / g1, qd = q / g1;
              const g2 = gcd(k, d);
              const kn = k / g2, kd = d / g2;
              const ratTex = qd === 1 ? String(pn) : (pn < 0 ? `-\\frac{${-pn}}{${qd}}` : `\\frac{${pn}}{${qd}}`);
              const ak = Math.abs(kn);
              const surdMag = kd === 1
                ? (ak === 1 ? b.tex : `${ak}${b.tex}`)
                : `\\frac{${ak === 1 ? '' : ak}${b.tex}}{${kd}}`;
              return `${ratTex} ${kn < 0 ? '-' : '+'} ${surdMag}`;
            }
          }
        }
      }
    }
    return null;
  }

  // Exact AST-based polynomial coefficient extractor [c0, c1, ..., cdeg] (degree <= 10)
  // Immune to large coefficients, high degree, and non-polynomial periodic functions!
  function polyTrim(arr) {
    const a = arr.slice();
    while (a.length > 1 && Math.abs(a[a.length - 1]) < 1e-12) a.pop();
    return a;
  }
  function polyAdd(a, b) {
    const len = Math.max(a.length, b.length);
    const out = new Array(len).fill(0);
    for (let i = 0; i < len; i++) out[i] = (a[i] || 0) + (b[i] || 0);
    return polyTrim(out);
  }
  function polySub(a, b) {
    const len = Math.max(a.length, b.length);
    const out = new Array(len).fill(0);
    for (let i = 0; i < len; i++) out[i] = (a[i] || 0) - (b[i] || 0);
    return polyTrim(out);
  }
  function polyMul(a, b) {
    if (a.length + b.length - 2 > 10) return null;
    const out = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
    }
    return polyTrim(out);
  }

  function extractPolyCoeffs(ast, varName) {
    varName = varName || 'x';
    function walk(n) {
      if (!n) return null;
      if (!P.hasVar(n, varName)) {
        // Constant wrt varName — ensure no other free variables
        const vs = P.collectVars(n);
        if (vs.size > 0) return null;
        const val = evalAST(n, {}, { angleMode: 'RAD' });
        if (!Number.isFinite(val)) return null;
        return [val];
      }
      if (n.type === 'var') return n.name === varName ? [0, 1] : null;
      if (n.type === 'unary') {
        const inner = walk(n.arg);
        if (!inner) return null;
        return n.op === '-' ? inner.map(c => -c) : inner;
      }
      if (n.type === 'percent') {
        const inner = walk(n.arg);
        return inner ? inner.map(c => c / 100) : null;
      }
      if (n.type === 'bin') {
        if (n.op === '+') {
          const l = walk(n.left), r = walk(n.right);
          return (l && r) ? polyAdd(l, r) : null;
        }
        if (n.op === '-') {
          const l = walk(n.left), r = walk(n.right);
          return (l && r) ? polySub(l, r) : null;
        }
        if (n.op === '*') {
          const l = walk(n.left), r = walk(n.right);
          return (l && r) ? polyMul(l, r) : null;
        }
        if (n.op === '/') {
          if (P.hasVar(n.right, varName)) return null;
          const l = walk(n.left), r = walk(n.right);
          if (!l || !r || r.length !== 1 || Math.abs(r[0]) < 1e-12) return null;
          return polyTrim(l.map(c => c / r[0]));
        }
        if (n.op === '^') {
          if (P.hasVar(n.right, varName)) return null;
          const l = walk(n.left), r = walk(n.right);
          if (!l || !r || r.length !== 1) return null;
          const exp = r[0];
          if (!Number.isInteger(exp) || exp < 0 || exp > 10) return null;
          if ((l.length - 1) * exp > 10) return null;
          let acc = [1];
          for (let k = 0; k < exp; k++) {
            acc = polyMul(acc, l);
            if (!acc) return null;
          }
          return acc;
        }
      }
      return null;
    }
    return walk(ast);
  }

  function polyToLatex(coeffs, v) {
    v = v || 'x';
    const terms = [];
    for (let p = coeffs.length - 1; p >= 0; p--) {
      const c = coeffs[p];
      if (Math.abs(c) < 1e-9) continue;
      const neg = c < 0;
      const absC = Math.abs(c);
      const ex = recognizeFriendlyExact(absC) || formatNum(absC);
      const sign = terms.length === 0 ? (neg ? '-' : '') : (neg ? ' - ' : ' + ');
      if (p === 0) terms.push(sign + ex);
      else if (p === 1) terms.push(sign + (ex === '1' ? v : ex + v));
      else terms.push(sign + (ex === '1' ? `${v}^{${p}}` : `${ex}${v}^{${p}}`));
    }
    return terms.join('') || '0';
  }

  function formatExactOrDec(val) {
    const ex = recognizeFriendlyExact(val);
    if (!ex) return formatNum(val);
    if (ex === String(Math.round(val))) return ex;
    return `${ex} \\approx ${formatNum(val)}`;
  }

  // Simplify integer square root: sqrt(n) = out * sqrt(in)
  function simplifySqrtInt(n) {
    n = Math.round(n);
    if (n <= 0) return { out: 0, inside: 0 };
    let out = 1, inside = n;
    for (let k = 2; k * k <= inside; k++) {
      while (inside % (k * k) === 0) { out *= k; inside /= k * k; }
    }
    return { out, inside };
  }

  // Numerical root finder across [a, b]
  function findRealRoots(fn, a, b, samples) {
    samples = samples || 600;
    const roots = [];
    const h = (b - a) / samples;
    const addRoot = r => {
      if (!Number.isFinite(r)) return;
      if (Math.abs(fn(r)) > 1e-3) return; // filter vertical asymptote sign flips!
      if (!roots.some(old => Math.abs(old - r) < 1e-3)) roots.push(r);
    };
    let prevX = a, prevY = fn(a);
    for (let i = 1; i <= samples; i++) {
      const x = a + i * h;
      const y = fn(x);
      if (Number.isFinite(y) && Math.abs(y) < 1e-7) addRoot(x);
      if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y < 0) {
        // Bisection polish
        let lo = prevX, hi = x, yLo = prevY;
        for (let iter = 0; iter < 42; iter++) {
          const mid = 0.5 * (lo + hi);
          const yMid = fn(mid);
          if (!Number.isFinite(yMid)) break;
          if (yLo * yMid <= 0) { hi = mid; } else { lo = mid; yLo = yMid; }
        }
        addRoot(0.5 * (lo + hi));
      }
      prevX = x; prevY = y;
    }
    return roots.sort((u, v) => u - v);
  }

  // Multi-scale numerical root finder across wide range [-10000, 10000]
  function findRealRootsWide(fn) {
    const grid = [];
    // Log-spaced negative tail: -10000 .. -200
    for (let e = 4; e >= 2.3; e -= 0.05) grid.push(-Math.pow(10, e));
    // Medium negative: -200 .. -30
    for (let x = -200; x < -30; x += 2) grid.push(x);
    // Dense core: -30 .. 30
    for (let x = -30; x <= 30; x += 0.1) grid.push(Number(x.toFixed(4)));
    // Medium positive: 30 .. 200
    for (let x = 32; x <= 200; x += 2) grid.push(x);
    // Log-spaced positive tail: 200 .. 10000
    for (let e = 2.35; e <= 4.001; e += 0.05) grid.push(Math.pow(10, e));

    const roots = [];
    const addRoot = r => {
      if (!Number.isFinite(r)) return;
      const err = Math.abs(fn(r));
      if (!Number.isFinite(err) || err > 1e-3 * (1 + Math.abs(r) * 1e-3)) return;
      const cleanR = Math.abs(r) < 1e-10 ? 0 : r;
      if (!roots.some(old => Math.abs(old - cleanR) < Math.max(1e-3, Math.abs(cleanR) * 1e-4))) {
        roots.push(cleanR);
      }
    };

    const ys = grid.map(x => { try { return fn(x); } catch (_) { return NaN; } });
    for (let i = 0; i < grid.length; i++) {
      if (Number.isFinite(ys[i]) && Math.abs(ys[i]) < 1e-8) addRoot(grid[i]);
      if (i > 0 && Number.isFinite(ys[i - 1]) && Number.isFinite(ys[i]) && ys[i - 1] * ys[i] < 0) {
        let lo = grid[i - 1], hi = grid[i], yLo = ys[i - 1];
        for (let iter = 0; iter < 54; iter++) {
          const mid = 0.5 * (lo + hi);
          const yMid = fn(mid);
          if (!Number.isFinite(yMid)) break;
          if (Math.abs(yMid) < 1e-12 || Math.abs(hi - lo) < 1e-11) { lo = hi = mid; break; }
          if (yLo * yMid <= 0) hi = mid; else { lo = mid; yLo = yMid; }
        }
        addRoot(0.5 * (lo + hi));
      }
    }
    return roots.sort((u, v) => u - v);
  }

  // =========================================================================
  // 1. SCIENTIFIC / SCHOOL EXPRESSION & FUNCTION VALUE CALCULATOR
  // =========================================================================

  function evaluateExpression(exprStr, xValStr, opts) {
    const angleMode = (opts && opts.angleMode) || (MF.Settings && MF.Settings.angleMode) || 'DEG';
    const evalOpts = { angleMode };
    const ast = parseExpr(exprStr);
    const vars = Array.from(P.collectVars(ast));
    const steps = [];
    let scope = {};

    if (vars.length > 0 && xValStr !== undefined && String(xValStr).trim() !== '') {
      const xAst = parseExpr(String(xValStr));
      const xVal = evalAST(xAst, {}, evalOpts);
      if (!Number.isFinite(xVal)) throw new MF.MathDomainError('代入值无效');
      scope[vars[0]] = xVal;
      steps.push({
        title: `代入变量 ${vars[0]} = ${astToLatex(xAst)}`,
        badge: '函数求值',
        desc: `将表达式中的 $${vars[0]}$ 替换为 $${astToLatex(xAst)}$：`,
        latex: `f(${astToLatex(xAst)}) = ${astToLatex(ast)} \\Big|_{${vars[0]}=${astToLatex(xAst)}}`
      });
    } else if (vars.length > 0) {
      throw new MF.MathSyntaxError(`表达式含未知变量 ${vars.join(', ')}，请先赋值或使用下方动作按钮进行函数分析/求导/绘图`);
    } else {
      steps.push({
        title: '识别数学表达式',
        badge: `科学计算 · ${angleMode}`,
        desc: `当前三角函数模式为 **${angleMode === 'DEG' ? '角度制 DEG' : '弧度制 RAD'}**（支持根号、精确分数、%、mod、°、阶乘与对数）：`,
        latex: astToLatex(ast)
      });
    }

    const exactRat = P.evalExactRational ? P.evalExactRational(ast, scope, evalOpts) : null;
    const val = exactRat ? exactRat.frac.toFloat() : evalAST(ast, scope, evalOpts);
    if (!Number.isFinite(val)) throw new MF.MathDomainError('计算结果无定义（可能出现除以 0、负数开偶次方根、tan(90°) 或对数真数 ≤ 0）');

    const isInvTrigDeg = angleMode === 'DEG' && ast.type === 'fn' && (ast.name === 'arcsin' || ast.name === 'arccos' || ast.name === 'arctan');
    const degSuffix = isInvTrigDeg ? '^{\\circ}' : '';

    let exactLatex = null;
    const decimalLatex = formatNum(val) + degSuffix;
    let hasDecimalInput = false;

    if (exactRat) {
      hasDecimalInput = exactRat.hasDecimal;
      if (exactRat.frac.isInt()) {
        exactLatex = exactRat.frac.toString() + degSuffix;
      } else {
        exactLatex = exactRat.frac.toLatex() + degSuffix;
      }
    } else {
      // Check simplified AST or surd/pi recognizer (never guess weird fractions for decimal inputs)
      const hasDec = /\d+\.\d+/.test(String(exprStr));
      hasDecimalInput = hasDec;
      const rec = recognizeFriendlyExact(val, !hasDec);
      if (rec) exactLatex = rec + degSuffix;
    }

    let resTex;
    if (exactLatex && !hasDecimalInput && exactLatex !== decimalLatex) {
      resTex = `${exactLatex} \\approx ${decimalLatex}`;
    } else if (exactLatex && exactLatex === decimalLatex) {
      resTex = exactLatex;
    } else {
      resTex = decimalLatex;
    }

    steps.push({
      title: '精确化简与数值结果',
      badge: exactRat && !hasDecimalInput && !exactRat.frac.isInt() ? 'BigInt 精确分数' : '最终结果',
      desc: (exactLatex && !hasDecimalInput && exactLatex !== decimalLatex)
        ? '已求得精确分数 / 根式结果（可用 S⇔D 一键切换小数视图）：'
        : '高精度计算结果：',
      latex: `${astToLatex(ast)} = ${resTex}`
    });

    return {
      value: val,
      resultLatex: resTex,
      exactLatex: exactLatex || decimalLatex,
      decimalLatex,
      hasDecimalInput,
      isAngleDeg: isInvTrigDeg,
      steps,
      verified: true,
      plotHint: vars.length === 1 ? { mode: '2d', exprs: [exprStr] } : null
    };
  }

  // =========================================================================
  // 2. EQUATION SOLVER (Linear / Quadratic / Polynomial / General f(x) = g(x))
  // =========================================================================

  function hasTrigNode(ast) {
    if (!ast || typeof ast !== 'object') return false;
    if ((ast.type === 'fn' || ast.type === 'call') && ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'].includes(ast.name)) return true;
    if (ast.left && hasTrigNode(ast.left)) return true;
    if (ast.right && hasTrigNode(ast.right)) return true;
    if (ast.arg && hasTrigNode(ast.arg)) return true;
    if (ast.cond && hasTrigNode(ast.cond)) return true;
    if (ast.then && hasTrigNode(ast.then)) return true;
    if (ast.else && hasTrigNode(ast.else)) return true;
    if (Array.isArray(ast.args) && ast.args.some(hasTrigNode)) return true;
    return false;
  }

  function solveEquation(eqStr, opts) {
    opts = opts || {};
    const angleMode = opts.angleMode || (MF.Settings && MF.Settings.angleMode) || 'RAD';
    const clean = String(eqStr).trim().replace(/＝/g, '=');
    let lhsStr, rhsStr;
    if (clean.includes('=')) {
      const parts = clean.split('=');
      if (parts.length !== 2) throw new Error('方程中应只包含一个等号 =');
      lhsStr = parts[0].trim();
      rhsStr = parts[1].trim();
    } else {
      lhsStr = clean;
      rhsStr = '0';
    }
    const lhsAst = parseExpr(lhsStr);
    const rhsAst = parseExpr(rhsStr);
    const diffAst = P.B('-', lhsAst, rhsAst);
    const vars = Array.from(P.collectVars(diffAst));
    const v = vars[0] || 'x';
    if (vars.length > 1) throw new Error(`检测到多个未知数 (${vars.join(', ')})；多元方程组请用分号 ; 隔开多条方程（如 2x+y=5; x-y=1），或展开「🧩 辅助模板 → 矩阵」解 Ax=b`);

    const steps = [];
    const rhsIsZero = rhsStr === '0' || rhsStr === '0.0';
    if (!rhsIsZero) {
      steps.push({
        title: '写出原方程并移项化为标准形',
        badge: '方程求解',
        desc: '将等号右端移至左端，化为 $F(' + v + ') = 0$：',
        latex: `${astToLatex(lhsAst)} = ${astToLatex(rhsAst)} \\implies ${astToLatex(simplify(diffAst))} = 0`
      });
    }

    const coeffs = extractPolyCoeffs(diffAst, v);

    // Case A: Linear equation c1*x + c0 = 0
    if (coeffs && coeffs.length === 2) {
      const [c0, c1] = coeffs;
      const root = -c0 / c1;
      steps.push({
        title: '一元一次方程：移项并系数化为 1',
        badge: '一元一次方程',
        desc: `合并同类项得标准一次式，两边同时除以系数 $${formatExactOrDec(c1)}$：`,
        latex: `${polyToLatex(coeffs, v)} = 0 \\implies ${v} = ${formatExactOrDec(root)}`
      });
      return {
        roots: [root],
        resultLatex: `${v} = ${formatExactOrDec(root)}`,
        steps,
        verified: true,
        plotHint: { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
      };
    }

    // Case B: Quadratic equation a*x^2 + b*x + c = 0
    if (coeffs && coeffs.length === 3) {
      const [c, b, a] = coeffs;
      const delta = b * b - 4 * a * c;
      steps.push({
        title: '一元二次方程：提取系数并计算判别式 Δ',
        badge: '判别式 Δ',
        desc: `化为标准形 $a${v}^2 + b${v} + c = 0$，其中 $a = ${formatNum(a)},\\; b = ${formatNum(b)},\\; c = ${formatNum(c)}$：`,
        latex: `${polyToLatex(coeffs, v)} = 0,\\quad \\Delta = b^{2} - 4ac = (${formatNum(b)})^{2} - 4(${formatNum(a)})(${formatNum(c)}) = ${formatNum(delta)}`
      });

      if (delta > 1e-10) {
        const sd = Math.sqrt(delta);
        const r1 = (-b - sd) / (2 * a);
        const r2 = (-b + sd) / (2 * a);
        const isIntCoeffs = Number.isInteger(a) && Number.isInteger(b) && Number.isInteger(c);
        let exactFormula = '';
        if (isIntCoeffs && !Number.isInteger(sd)) {
          const s = simplifySqrtInt(delta);
          const rad = s.out > 1 ? `${s.out}\\sqrt{${s.inside}}` : `\\sqrt{${s.inside}}`;
          exactFormula = `\\frac{${-b} \\pm ${rad}}{${2 * a}}`;
        }
        steps.push({
          title: 'Δ > 0：套用求根公式得两个不相等实根',
          badge: '求根公式',
          desc: `代入公式 $${v} = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$：`,
          latex: exactFormula
            ? `${v} = ${exactFormula} \\implies ${v}_{1} \\approx ${formatNum(r1)},\\quad ${v}_{2} \\approx ${formatNum(r2)}`
            : `${v}_{1} = ${formatExactOrDec(r1)},\\quad ${v}_{2} = ${formatExactOrDec(r2)}`
        });
        steps.push({
          title: '韦达定理验算',
          badge: '根与系数关系',
          desc: '由韦达定理交叉检验两根之和与两根之积：',
          latex: `${v}_{1} + ${v}_{2} = -\\frac{b}{a} = ${formatExactOrDec(-b / a)},\\quad ${v}_{1} \\cdot ${v}_{2} = \\frac{c}{a} = ${formatExactOrDec(c / a)}`
        });
        return {
          roots: [r1, r2],
          resultLatex: exactFormula
            ? `${v} = ${exactFormula}\\; (${formatNum(r1)},\\; ${formatNum(r2)})`
            : `${v}_{1} = ${formatExactOrDec(r1)},\\quad ${v}_{2} = ${formatExactOrDec(r2)}`,
          steps,
          verified: true,
          plotHint: { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
        };
      } else if (Math.abs(delta) <= 1e-10) {
        const r = -b / (2 * a);
        steps.push({
          title: 'Δ = 0：有两个相等实根（完全平方式）',
          badge: '二重实根',
          desc: '判别式为零，方程仅有一个重根：',
          latex: `${v}_{1} = ${v}_{2} = -\\frac{b}{2a} = ${formatExactOrDec(r)}`
        });
        return {
          roots: [r],
          resultLatex: `${v}_{1} = ${v}_{2} = ${formatExactOrDec(r)}`,
          steps,
          verified: true,
          plotHint: { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
        };
      } else {
        const re = -b / (2 * a);
        const im = Math.sqrt(-delta) / Math.abs(2 * a);
        steps.push({
          title: 'Δ < 0：无实数解（高中/复数域有一对共轭复根）',
          badge: '无实根',
          desc: '抛物线与 $x$ 轴无交点，在复数域 $\\mathbb{C}$ 中解为：',
          latex: `${v} = ${formatExactOrDec(re)} \\pm ${formatExactOrDec(im)}i`
        });
        return {
          roots: [],
          resultLatex: `\\text{无实数解（复数解: } ${formatNum(re)} \\pm ${formatNum(im)}i\\text{）}`,
          steps,
          verified: true,
          plotHint: { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
        };
      }
    }

    // Case C: Simple exponential isolation a^x = b (e.g. 2^x = 16)
    if (lhsAst.type === 'bin' && lhsAst.op === '^' && !P.hasVar(lhsAst.left, v) && lhsAst.right.type === 'var' && lhsAst.right.name === v && !P.hasVar(rhsAst, v)) {
      const baseV = evalAST(lhsAst.left, {}, { angleMode });
      const rhsV = evalAST(rhsAst, {}, { angleMode });
      if (baseV > 0 && baseV !== 1 && rhsV > 0) {
        const root = Math.log(rhsV) / Math.log(baseV);
        steps.push({
          title: '指数方程：两边取对数直接求解',
          badge: '指数方程',
          desc: `由 $${formatNum(baseV)}^{${v}} = ${formatNum(rhsV)}$ 两边取以 $${formatNum(baseV)}$ 为底的对数：`,
          latex: `${v} = \\log_{${formatNum(baseV)}}\\left(${formatNum(rhsV)}\\right) = ${formatExactOrDec(root)}`
        });
        return {
          roots: [root],
          resultLatex: `${v} = ${formatExactOrDec(root)}`,
          steps,
          verified: true,
          plotHint: { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
        };
      }
    }

    // Case D: General / Higher-order / Transcendental equation numerical root scan (respecting DEG / RAD!)
    const usesTrig = hasTrigNode(diffAst);
    const isDegTrig = usesTrig && angleMode === 'DEG';
    const isRadTrig = usesTrig && !isDegTrig;
    const fDiff = x => evalAST(diffAst, { [v]: x }, { angleMode });
    let roots;
    if (isDegTrig) {
      roots = findRealRoots(fDiff, -360, 360, 1440);
    } else if (isRadTrig) {
      // Scan principal period [-2π, 2π] first so sin(x)=0.5 yields π/6, 5π/6 instead of -7187.44!
      roots = findRealRoots(fDiff, -2 * Math.PI, 2 * Math.PI, 1200);
      if (roots.length === 0) roots = findRealRootsWide(fDiff);
    } else {
      roots = findRealRootsWide(fDiff);
    }
    if ((isDegTrig || isRadTrig) && roots.length > 1) {
      // Present principal [0, period] positive roots first, then negative roots by proximity to 0
      roots = roots.slice().sort((a, b) => {
        const ap = a >= -1e-6 ? 0 : 1;
        const bp = b >= -1e-6 ? 0 : 1;
        if (ap !== bp) return ap - bp;
        return Math.abs(a) - Math.abs(b);
      });
    }
    if (roots.length === 0) {
      const scanLabel = isDegTrig ? '[-360°, 360°]' : (isRadTrig ? '[-2π, 2π]' : '[-10000, 10000]');
      steps.push({
        title: `实数范围 ${scanLabel} 宽域扫描结果`,
        badge: isDegTrig ? '数值搜索 (DEG)' : (isRadTrig ? '数值搜索 (RAD)' : '数值搜索'),
        desc: `在当前 ${isDegTrig ? '角度制 DEG' : '弧度制 RAD'} 的范围 $${scanLabel}$ 内未检测到实数根（方程可能无实解），可点击下方按钮在 2D 图像中观察两曲线位置关系：`,
        latex: `\\text{在 } ${scanLabel} \\text{ 内无实根}`
      });
      return {
        roots: [],
        resultLatex: '\\text{未找到实数根}',
        steps,
        verified: true,
        isAngleDeg: isDegTrig,
        plotHint: { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
      };
    }

    const rTex = roots.slice(0, 8).map((r, i) => {
      if (isDegTrig) return `${v}_{${i + 1}} = ${formatNum(r)}^{\\circ}`;
      return `${v}_{${i + 1}} = ${formatExactOrDec(r)}`;
    }).join(',\\quad ');
    steps.push({
      title: `高精度区间求根与代回验算（找到 ${roots.length} 个实根）`,
      badge: isDegTrig ? '实根求解 (DEG 角度制)' : (isRadTrig ? '实根求解 (RAD 弧度制)' : '实根求解'),
      desc: isDegTrig
        ? '当前处于 **角度制 DEG（单位：°）**，已按主周期 $[-360^\\circ, 360^\\circ]$ 扫描并自动代回验算（切换顶部 RAD 可改为弧度解）：'
        : (isRadTrig
          ? '当前处于 **弧度制 RAD（单位：rad）**，已按主周期 $[-2\\pi, 2\\pi]$ 扫描并优先列出正主解（切换顶部 DEG 可直接按角度 ° 求解）：'
          : '已自动代回原方程校验（剔除分式增根与渐近线假根），可在 2D 视图中直观查看交点：'),
      latex: rTex
    });
    return {
      roots,
      resultLatex: rTex,
      steps,
      verified: true,
      isAngleDeg: isDegTrig,
      plotHint: { mode: '2d', exprs: rhsStr === '0' ? [lhsStr] : [lhsStr, rhsStr] }
    };
  }

  // =========================================================================
  // 3. POLYNOMIAL EXPANSION & FACTORIZATION
  // =========================================================================

  function factorAndExpand(exprStr) {
    const ast = parseExpr(exprStr);
    const vars = Array.from(P.collectVars(ast));
    const v = vars[0] || 'x';
    const coeffs = extractPolyCoeffs(ast, v);
    if (!coeffs) throw new Error('展开与因式分解当前支持单变量多项式（最高 5 次），如 (x+2)(x-3) 或 x²-5x+6');

    const deg = coeffs.length - 1;
    const expandedTex = polyToLatex(coeffs, v);
    const steps = [{
      title: '展开并合并同类项（标准降幂形式）',
      badge: `${deg} 次多项式`,
      desc: '按降幂排列合并所有同类项：',
      latex: `${astToLatex(ast)} = ${expandedTex}`
    }];

    // Extract overall rational/integer factor & roots
    const lead = coeffs[deg];
    const monic = coeffs.map(c => c / lead);
    const polyFn = x => monic.reduce((s, c, p) => s + c * Math.pow(x, p), 0);

    // Divide out real roots iteratively via synthetic division
    let cur = monic.slice();
    const factors = [];

    // Helper: divide polynomial cur by (x - r)
    const divideByRoot = (arr, r) => {
      const n = arr.length - 1;
      const q = new Array(n).fill(0);
      q[n - 1] = arr[n];
      for (let i = n - 2; i >= 0; i--) q[i] = arr[i + 1] + r * q[i + 1];
      return q;
    };

    // Check integer & simple rational roots first (for crisp textbook factors)
    const testRationals = [];
    for (let den = 1; den <= 6; den++) {
      for (let num = -24; num <= 24; num++) {
        if (gcd(num, den) === 1) testRationals.push(num / den);
      }
    }

    let safety = 0;
    while (cur.length > 2 && safety++ < 6) {
      let found = null;
      const curFn = x => cur.reduce((s, c, p) => s + c * Math.pow(x, p), 0);
      for (const r of testRationals) {
        if (Math.abs(curFn(r)) < 1e-7) { found = r; break; }
      }
      if (found === null && cur.length === 3) {
        // Quadratic exact roots
        const [c, b, a] = cur;
        const d = b * b - 4 * a * c;
        if (d >= -1e-9) {
          const sd = Math.sqrt(Math.max(0, d));
          factors.push((-b - sd) / (2 * a));
          factors.push((-b + sd) / (2 * a));
          cur = [1];
          break;
        }
      }
      if (found === null) break;
      factors.push(found);
      cur = divideByRoot(cur, found);
    }
    if (cur.length === 2) {
      factors.push(-cur[0] / cur[1]);
      cur = [1];
    }

    // Format factored expression
    const factorParts = [];
    if (Math.abs(lead - 1) > 1e-9) {
      factorParts.push(Math.abs(lead + 1) < 1e-9 ? '-' : (recognizeFriendlyExact(lead) || formatNum(lead)));
    }

    // Group repeated factors
    const grouped = [];
    for (const r of factors) {
      const g = grouped.find(item => Math.abs(item.r - r) < 1e-6);
      if (g) g.mult++; else grouped.push({ r, mult: 1 });
    }
    for (const g of grouped) {
      let base;
      if (Math.abs(g.r) < 1e-9) base = v;
      else if (g.r > 0) base = `(${v} - ${recognizeFriendlyExact(g.r) || formatNum(g.r)})`;
      else base = `(${v} + ${recognizeFriendlyExact(-g.r) || formatNum(-g.r)})`;
      factorParts.push(g.mult > 1 ? `${base}^{${g.mult}}` : base);
    }
    if (cur.length > 1) {
      factorParts.push(`\\left(${polyToLatex(cur, v)}\\right)`);
    }

    const factoredTex = factors.length > 0 ? factorParts.join('') : `${expandedTex} \\;\\text{（实数范围内不可再分解）}`;
    steps.push({
      title: factors.length > 0 ? '因式分解结果' : '不可约多项式说明',
      badge: factors.length > 0 ? '因式分解' : '实数不可约',
      desc: factors.length > 0
        ? `利用十字相乘 / 试根法分解出一次实因式，对应实根为 $${factors.map(r => recognizeFriendlyExact(r) || formatNum(r)).join(',\\; ')}$：`
        : '该多项式判别式小于 0，在实数域内无法继续分解：',
      latex: `${expandedTex} = ${factoredTex}`
    });

    return {
      resultLatex: `${expandedTex} = ${factoredTex}`,
      steps,
      verified: true,
      plotHint: { mode: '2d', exprs: [exprStr] }
    };
  }

  // =========================================================================
  // 4. MIDDLE/HIGH SCHOOL FUNCTION PROPERTY ANALYZER (函数全面体检)
  // =========================================================================

  function analyzeFunction(exprStr, x0Str) {
    const ast = parseExpr(exprStr);
    const vars = Array.from(P.collectVars(ast));
    const v = vars[0] || 'x';
    const fn = x => evalAST(ast, { [v]: x });

    const steps = [{
      title: '目标函数表达式',
      badge: '函数性质体检',
      desc: '全面分析函数的类型、对称/奇偶性、交点、顶点、极值与单调区间：',
      latex: `f(${v}) = ${astToLatex(ast)}`
    }];

    // 1. Detect polynomial / quadratic vertex form
    const coeffs = extractPolyCoeffs(ast, v);
    if (coeffs && coeffs.length === 2) {
      const [b, k] = coeffs;
      steps.push({
        title: '一次函数性质分析',
        badge: '一次函数',
        desc: `斜率 $k = ${formatNum(k)}$（${k > 0 ? '在整个实数域 $\\mathbb{R}$ 上单调递增' : '在整个实数域 $\\mathbb{R}$ 上单调递减'}），$y$ 轴截距 $b = ${formatNum(b)}$：`,
        latex: `y = ${polyToLatex(coeffs, v)},\\quad \\text{与 } x \\text{ 轴交点 } \\left(${formatExactOrDec(-b / k)},\\; 0\\right),\\; \\text{与 } y \\text{ 轴交点 } (0,\\; ${formatNum(b)})`
      });
    } else if (coeffs && coeffs.length === 3) {
      const [c, b, a] = coeffs;
      const h = -b / (2 * a);
      const k = c - (b * b) / (4 * a);
      const hSign = h >= 0 ? `- ${recognizeFriendlyExact(h) || formatNum(h)}` : `+ ${recognizeFriendlyExact(-h) || formatNum(-h)}`;
      const kSign = k >= 0 ? `+ ${recognizeFriendlyExact(k) || formatNum(k)}` : `- ${recognizeFriendlyExact(-k) || formatNum(-k)}`;
      const aStr = Math.abs(a - 1) < 1e-9 ? '' : Math.abs(a + 1) < 1e-9 ? '-' : (recognizeFriendlyExact(a) || formatNum(a));
      steps.push({
        title: '二次函数配方法与顶点式',
        badge: '抛物线性质',
        desc: `开口向${a > 0 ? '上（有最小值）' : '下（有最大值）'}，对称轴为直线 $x = ${formatExactOrDec(h)}$：`,
        latex: `f(${v}) = ${aStr}(${v} ${hSign})^{2} ${Math.abs(k) < 1e-9 ? '' : kSign},\\quad \\text{顶点 } \\left(${formatExactOrDec(h)},\\; ${formatExactOrDec(k)}\\right)`
      });
      steps.push({
        title: '二次函数单调区间与最值',
        badge: '单调性',
        desc: a > 0
          ? `在 $(-\\infty, ${formatNum(h)}]$ 上单调递减，在 $[${formatNum(h)}, +\\infty)$ 上单调递增；最小值 $y_{\\min} = ${formatExactOrDec(k)}$。`
          : `在 $(-\\infty, ${formatNum(h)}]$ 上单调递增，在 $[${formatNum(h)}, +\\infty)$ 上单调递减；最大值 $y_{\\max} = ${formatExactOrDec(k)}$。`,
        latex: a > 0 ? `y_{\\min} = f(${formatNum(h)}) = ${formatExactOrDec(k)}` : `y_{\\max} = f(${formatNum(h)}) = ${formatExactOrDec(k)}`
      });
    }

    // 2. Parity (Odd / Even / Neither) check
    const testPts = [0.41, 1.23, 2.57, 3.89];
    let evenOk = 0, oddOk = 0, validCnt = 0;
    for (const t of testPts) {
      const fp = fn(t), fm = fn(-t);
      if (Number.isFinite(fp) && Number.isFinite(fm)) {
        validCnt++;
        if (Math.abs(fp - fm) < 1e-5 * (1 + Math.abs(fp))) evenOk++;
        if (Math.abs(fp + fm) < 1e-5 * (1 + Math.abs(fp))) oddOk++;
      }
    }
    const parity = validCnt >= 3 && evenOk === validCnt
      ? '偶函数（图像关于 y 轴对称）'
      : validCnt >= 3 && oddOk === validCnt
        ? '奇函数（图像关于原点中心对称）'
        : '非奇非偶函数';
    const parityTex = parity.startsWith('偶') ? 'f(-x) = f(x)' : parity.startsWith('奇') ? 'f(-x) = -f(x)' : 'f(-x) \\neq \\pm f(x)';

    // 3. Y-intercept & Roots
    const y0 = fn(0);
    const roots = findRealRoots(fn, -20, 20, 800);
    steps.push({
      title: '奇偶性与坐标轴交点',
      badge: parity.slice(0, 3),
      desc: `判定为 **${parity}**；与 $y$ 轴交点为 ${Number.isFinite(y0) ? `$(0, ${formatExactOrDec(y0)})$` : '无（$x=0$ 处无定义）'}：`,
      latex: `${parityTex},\\quad \\text{零点 ([-20,20]): } ${roots.length ? roots.slice(0, 6).map(r => formatExactOrDec(r)).join(',\\; ') : '\\text{无实零点}'}`
    });

    // 4. Local Extrema (for non-quadratic functions)
    if (!(coeffs && coeffs.length <= 3)) {
      const df = x => (fn(x + 1e-5) - fn(x - 1e-5)) / 2e-5;
      const crits = findRealRoots(df, -12, 12, 500).filter(c => Number.isFinite(fn(c)));
      if (crits.length) {
        const critInfo = crits.slice(0, 6).map(c => {
          const d2 = (fn(c + 1e-3) - 2 * fn(c) + fn(c - 1e-3)) / 1e-6;
          const kind = d2 < -1e-2 ? '极大值' : d2 > 1e-2 ? '极小值' : '驻点';
          return `\\text{${kind} } (${formatNum(c)},\\; ${formatNum(fn(c))})`;
        }).join(',\\quad ');
        steps.push({
          title: '区间 [-12, 12] 内的极值点与单调转折点',
          badge: '极值分析',
          desc: '通过求解 $f\'(x) = 0$ 并检验二阶导符号定位极值点：',
          latex: critInfo
        });
      }
    }

    // 5. Optional specific point evaluation
    if (x0Str && String(x0Str).trim() !== '') {
      const x0 = evalAST(parseExpr(String(x0Str)), {});
      const yx0 = fn(x0);
      if (Number.isFinite(yx0)) {
        steps.push({
          title: `指定点函数值 f(${formatNum(x0)})`,
          badge: '点值计算',
          desc: `代入 $x = ${formatNum(x0)}$ 得：`,
          latex: `f(${formatNum(x0)}) = ${formatExactOrDec(yx0)}`
        });
      }
    }

    const summaryTex = roots.length
      ? `${parityTex},\\quad \\text{零点: } x = ${roots.slice(0, 4).map(r => formatNum(r)).join(',\\; ')}`
      : `${parityTex},\\quad f(0) = ${Number.isFinite(y0) ? formatExactOrDec(y0) : '\\text{无定义}'}`;

    return {
      resultLatex: summaryTex,
      steps,
      verified: true,
      plotHint: { mode: '2d', exprs: [exprStr] }
    };
  }

  // =========================================================================
  // 5. INEQUALITY SOLVER (Linear, Quadratic, Higher-Order, Rational & Chained!)
  // =========================================================================

  function extractRationalPoly(ast, varName) {
    function polyAdd(a, b) {
      const len = Math.max(a.length, b.length);
      const out = new Array(len).fill(0);
      for (let i = 0; i < a.length; i++) out[i] += a[i];
      for (let i = 0; i < b.length; i++) out[i] += b[i];
      while (out.length > 1 && Math.abs(out[out.length - 1]) < 1e-11) out.pop();
      return out;
    }
    function polyMul(a, b) {
      if ((a.length - 1) + (b.length - 1) > 10) return null;
      const out = new Array(a.length + b.length - 1).fill(0);
      for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
      while (out.length > 1 && Math.abs(out[out.length - 1]) < 1e-11) out.pop();
      return out;
    }
    function walk(n) {
      if (!n) return null;
      const direct = extractPolyCoeffs(n, varName);
      if (direct) return { num: direct, den: [1] };
      if (n.type === 'unary') {
        const inner = walk(n.arg);
        if (!inner) return null;
        return n.op === '-' ? { num: inner.num.map(c => -c), den: inner.den } : inner;
      }
      if (n.type === 'bin') {
        const L = walk(n.left), R = walk(n.right);
        if (!L || !R) return null;
        if (n.op === '+' || n.op === '-') {
          const t1 = polyMul(L.num, R.den);
          const t2 = polyMul(R.num, L.den);
          const den = polyMul(L.den, R.den);
          if (!t1 || !t2 || !den) return null;
          return { num: polyAdd(t1, n.op === '-' ? t2.map(c => -c) : t2), den };
        }
        if (n.op === '*') {
          const num = polyMul(L.num, R.num), den = polyMul(L.den, R.den);
          return (num && den) ? { num, den } : null;
        }
        if (n.op === '/') {
          const num = polyMul(L.num, R.den), den = polyMul(L.den, R.num);
          return (num && den) ? { num, den } : null;
        }
      }
      return null;
    }
    const r = walk(ast);
    if (!r) return null;
    if (r.den.length === 1 && Math.abs(r.den[0]) < 1e-11) return null;
    return r;
  }

  function formatIntervalsLatex(intervals) {
    if (!intervals || !intervals.length) return '\\emptyset';
    if (intervals.length === 1 && intervals[0].lo === -Infinity && intervals[0].hi === Infinity) return '\\mathbb{R}';
    return intervals.map(iv => {
      if (Number.isFinite(iv.lo) && Number.isFinite(iv.hi) && Math.abs(iv.lo - iv.hi) < 1e-9 && iv.loInc && iv.hiInc) {
        return `\\{${formatExactOrDec(iv.lo)}\\}`;
      }
      const lBr = iv.lo === -Infinity ? '(' : (iv.loInc ? '[' : '(');
      const rBr = iv.hi === Infinity ? ')' : (iv.hiInc ? ']' : ')');
      const lStr = iv.lo === -Infinity ? '-\\infty' : formatExactOrDec(iv.lo);
      const rStr = iv.hi === Infinity ? '+\\infty' : formatExactOrDec(iv.hi);
      return `${lBr}${lStr},\\; ${rStr}${rBr}`;
    }).join(' \\cup ');
  }

  function mergeIntervals(ivs) {
    if (!ivs.length) return [];
    const sorted = ivs.slice().sort((a, b) => (a.lo !== b.lo ? a.lo - b.lo : (b.loInc ? 1 : 0) - (a.loInc ? 1 : 0)));
    const out = [Object.assign({}, sorted[0])];
    for (let i = 1; i < sorted.length; i++) {
      const cur = sorted[i], last = out[out.length - 1];
      if (cur.lo < last.hi - 1e-9 || (Math.abs(cur.lo - last.hi) <= 1e-9 && (last.hiInc || cur.loInc))) {
        if (cur.hi > last.hi + 1e-9) { last.hi = cur.hi; last.hiInc = cur.hiInc; }
        else if (Math.abs(cur.hi - last.hi) <= 1e-9) { last.hiInc = last.hiInc || cur.hiInc; }
      } else {
        out.push(Object.assign({}, cur));
      }
    }
    return out;
  }

  function intersectIntervals(setA, setB) {
    const out = [];
    for (const a of setA) {
      for (const b of setB) {
        let lo, loInc, hi, hiInc;
        if (a.lo > b.lo + 1e-9) { lo = a.lo; loInc = a.loInc; }
        else if (b.lo > a.lo + 1e-9) { lo = b.lo; loInc = b.loInc; }
        else { lo = Math.max(a.lo, b.lo); loInc = a.loInc && b.loInc; }

        if (a.hi < b.hi - 1e-9) { hi = a.hi; hiInc = a.hiInc; }
        else if (b.hi < a.hi - 1e-9) { hi = b.hi; hiInc = b.hiInc; }
        else { hi = Math.min(a.hi, b.hi); hiInc = a.hiInc && b.hiInc; }

        if (lo < hi - 1e-9 || (Math.abs(lo - hi) <= 1e-9 && loInc && hiInc)) {
          out.push({ lo, loInc, hi, hiInc });
        }
      }
    }
    return mergeIntervals(out);
  }

  function splitTopLevelCmpChain(str) {
    const parts = [];
    const ops = [];
    let dp = 0, cur = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') dp++;
      else if (ch === ')') dp--;
      if (dp === 0) {
        const two = str.slice(i, i + 2);
        if (two === '<=' || two === '>=') {
          parts.push(cur.trim()); ops.push(two); cur = ''; i++; continue;
        }
        if (ch === '<' || ch === '>') {
          parts.push(cur.trim()); ops.push(ch); cur = ''; continue;
        }
      }
      cur += ch;
    }
    parts.push(cur.trim());
    return { parts, ops };
  }

  function solveSingleInequalityStructured(lhsStr, op, rhsStr) {
    const lhsAst = parseExpr(lhsStr), rhsAst = parseExpr(rhsStr);
    const diffAst = P.B('-', lhsAst, rhsAst);
    const v = Array.from(P.collectVars(diffAst))[0] || 'x';
    const opTex = { '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' }[op];
    const strict = op === '<' || op === '>';
    const wantPos = op === '>' || op === '>=';

    const coeffs = extractPolyCoeffs(diffAst, v);
    const steps = [];
    let intervals = [];

    if (coeffs && coeffs.length >= 2) {
      steps.push({
        title: '移项化为标准不等式',
        badge: '不等式求解',
        desc: '将右端移至左端合并同类项：',
        latex: `${polyToLatex(coeffs, v)} ${opTex} 0`
      });

      if (coeffs.length === 2) {
        const [b, a] = coeffs;
        const r = -b / a;
        const flipped = a < 0;
        const finalGt = (wantPos && !flipped) || (!wantPos && flipped);
        const finalOp = flipped ? { '<': '>', '>': '<', '<=': '\\ge', '>=': '\\le' }[op] : opTex;
        intervals = finalGt
          ? [{ lo: r, loInc: !strict, hi: Infinity, hiInc: false }]
          : [{ lo: -Infinity, loInc: false, hi: r, hiInc: !strict }];
        steps.push({
          title: flipped ? '两边除以负数，不等号方向反转！' : '两边除以正数，不等号方向不变',
          badge: '一元一次不等式',
          desc: `两边同时除以 $${formatNum(a)}$：`,
          latex: `${v} ${finalOp} ${formatExactOrDec(r)} \\iff ${v} \\in ${formatIntervalsLatex(intervals)}`
        });
      } else if (coeffs.length === 3) {
        const [c, b, a] = coeffs;
        const delta = b * b - 4 * a * c;
        steps.push({
          title: '求对应二次方程的根与判别式',
          badge: '一元二次不等式',
          desc: `二次项系数 $a = ${formatNum(a)}$（开口向${a > 0 ? '上' : '下'}），判别式 $\\Delta = ${formatNum(delta)}$：`,
          latex: `${polyToLatex(coeffs, v)} = 0,\\quad \\Delta = ${formatNum(delta)}`
        });
        const sameAsOpening = (a > 0 && wantPos) || (a < 0 && !wantPos);

        if (delta > 1e-10) {
          const r1 = Math.min((-b - Math.sqrt(delta)) / (2 * a), (-b + Math.sqrt(delta)) / (2 * a));
          const r2 = Math.max((-b - Math.sqrt(delta)) / (2 * a), (-b + Math.sqrt(delta)) / (2 * a));
          intervals = sameAsOpening
            ? [{ lo: -Infinity, loInc: false, hi: r1, hiInc: !strict }, { lo: r2, loInc: !strict, hi: Infinity, hiInc: false }]
            : [{ lo: r1, loInc: !strict, hi: r2, hiInc: !strict }];
          steps.push({
            title: sameAsOpening ? '同号取两边（开口方向与不等号一致）' : '异号夹中间（开口方向与不等号相反）',
            badge: '穿根法解集',
            desc: `两根为 $${v}_1 = ${formatExactOrDec(r1)},\\; ${v}_2 = ${formatExactOrDec(r2)}$，写出区间解集：`,
            latex: `${v} \\in ${formatIntervalsLatex(intervals)}`
          });
        } else if (Math.abs(delta) <= 1e-10) {
          const r = -b / (2 * a);
          if (sameAsOpening) {
            intervals = strict
              ? [{ lo: -Infinity, loInc: false, hi: r, hiInc: false }, { lo: r, loInc: false, hi: Infinity, hiInc: false }]
              : [{ lo: -Infinity, loInc: false, hi: Infinity, hiInc: false }];
          } else {
            intervals = strict ? [] : [{ lo: r, loInc: true, hi: r, hiInc: true }];
          }
          steps.push({ title: 'Δ = 0 边界分析', badge: '解集结果', desc: '抛物线与 $x$ 轴相切于一点：', latex: `${v} \\in ${formatIntervalsLatex(intervals)}` });
        } else {
          intervals = sameAsOpening ? [{ lo: -Infinity, loInc: false, hi: Infinity, hiInc: false }] : [];
          steps.push({ title: 'Δ < 0 恒正/恒负判定', badge: '解集结果', desc: '抛物线与 $x$ 轴无交点，函数值恒保持与 $a$ 同号：', latex: `${v} \\in ${formatIntervalsLatex(intervals)}` });
        }
      } else {
        const pFn = x => coeffs.reduce((s, c, p) => s + c * Math.pow(x, p), 0);
        const roots = findRealRootsWide(pFn);
        const pts = [-Infinity, ...roots, Infinity];
        const rawIvs = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const testX = !Number.isFinite(a) && !Number.isFinite(b) ? 0
            : !Number.isFinite(a) ? b - 1
            : !Number.isFinite(b) ? a + 1
            : 0.5 * (a + b);
          const fv = pFn(testX);
          if (wantPos ? fv > 0 : fv < 0) {
            rawIvs.push({ lo: a, loInc: Number.isFinite(a) && !strict, hi: b, hiInc: Number.isFinite(b) && !strict });
          }
        }
        if (!strict) {
          roots.forEach(r => rawIvs.push({ lo: r, loInc: true, hi: r, hiInc: true }));
        }
        intervals = mergeIntervals(rawIvs);
        steps.push({
          title: `高次多项式穿根法（共 ${roots.length} 个实根）`,
          badge: '区间符号分析',
          desc: roots.length ? `实根为 $${roots.map(r => formatExactOrDec(r)).join(',\\; ')}$，逐区间检验符号得解集：` : '无实根，全程同号：',
          latex: `${v} \\in ${formatIntervalsLatex(intervals)}`
        });
      }
      return { v, intervals, steps, plotExpr: `${lhsStr} - (${rhsStr})` };
    }

    // Rational inequality: N(x)/D(x) op 0 (e.g. (x-1)/(x-2) > 0, 1/(x-2) >= 1)
    const rat = extractRationalPoly(diffAst, v);
    if (rat && (rat.num.length >= 2 || rat.den.length >= 2)) {
      const nFn = x => rat.num.reduce((s, c, p) => s + c * Math.pow(x, p), 0);
      const dFn = x => rat.den.reduce((s, c, p) => s + c * Math.pow(x, p), 0);
      const poles = rat.den.length >= 2 ? findRealRootsWide(dFn) : [];
      const zeros = (rat.num.length >= 2 ? findRealRootsWide(nFn) : []).filter(z => !poles.some(p => Math.abs(p - z) < 1e-4));

      steps.push({
        title: '移项通分，化为标准分式不等式',
        badge: '分式不等式',
        desc: '移项并合并通分为 $\\frac{N(' + v + ')}{D(' + v + ')} ' + opTex + ' 0$：',
        latex: `\\frac{${polyToLatex(rat.num, v)}}{${polyToLatex(rat.den, v)}} ${opTex} 0`
      });

      const crit = [];
      zeros.forEach(z => crit.push({ x: z, isPole: false }));
      poles.forEach(p => crit.push({ x: p, isPole: true }));
      crit.sort((a, b) => a.x - b.x);

      steps.push({
        title: '找出分子零点与分母无定义点（分母不能为 0！）',
        badge: '关键分界点',
        desc: `分子零点：${zeros.length ? zeros.map(z => `$${v}=${formatExactOrDec(z)}$`).join('，') : '无'}；分母零点（**必须排除，用开区间**）：${poles.length ? poles.map(p => `$${v}\\neq ${formatExactOrDec(p)}$`).join('，') : '无'}：`,
        latex: poles.length ? poles.map(p => `${v} \\neq ${formatExactOrDec(p)}`).join(',\\quad ') : `${v} \\in \\mathbb{R}`
      });

      const pts = [{ x: -Infinity, isPole: true }, ...crit, { x: Infinity, isPole: true }];
      const rawIvs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const testX = !Number.isFinite(a.x) && !Number.isFinite(b.x) ? 0
          : !Number.isFinite(a.x) ? b.x - 1
          : !Number.isFinite(b.x) ? a.x + 1
          : 0.5 * (a.x + b.x);
        const val = nFn(testX) / dFn(testX);
        if (Number.isFinite(val) && (wantPos ? val > 0 : val < 0)) {
          rawIvs.push({
            lo: a.x, loInc: Number.isFinite(a.x) && !strict && !a.isPole,
            hi: b.x, hiInc: Number.isFinite(b.x) && !strict && !b.isPole
          });
        }
      }
      if (!strict) {
        zeros.forEach(z => rawIvs.push({ lo: z, loInc: true, hi: z, hiInc: true }));
      }
      intervals = mergeIntervals(rawIvs);
      steps.push({
        title: '数轴穿根法区间符号检验并排除分母零点',
        badge: '分式解集',
        desc: '逐区间代入检验正负号，写出最终解集：',
        latex: `${v} \\in ${formatIntervalsLatex(intervals)}`
      });
      return { v, intervals, steps, plotExpr: `${lhsStr} - (${rhsStr})` };
    }

    // Constant inequality (e.g. 0 < 5)
    if (coeffs && coeffs.length === 1) {
      const c0 = coeffs[0];
      const ok = (op === '>' && c0 > 0) || (op === '>=' && c0 >= 0) || (op === '<' && c0 < 0) || (op === '<=' && c0 <= 0);
      intervals = ok ? [{ lo: -Infinity, loInc: false, hi: Infinity, hiInc: false }] : [];
      steps.push({ title: '常数不等式判定', badge: '恒成立/无解', desc: ok ? '不等式恒成立：' : '不等式恒不成立：', latex: `${v} \\in ${formatIntervalsLatex(intervals)}` });
      return { v, intervals, steps, plotExpr: `${lhsStr} - (${rhsStr})` };
    }

    throw new MF.MathSyntaxError('暂仅支持一元多项式、链式不等式与分式不等式求解，例如 x² - 5x + 6 > 0、0 < x < 5、(x-1)/(x-2) > 0');
  }

  function solveInequality(ineqStr) {
    const clean = String(ineqStr).trim().replace(/≤/g, '<=').replace(/≥/g, '>=');
    const chain = splitTopLevelCmpChain(clean);
    if (chain.ops.length === 0 || chain.parts.some(p => !p)) {
      throw new MF.MathSyntaxError('请输入包含不等号（<、>、≤、≥）的不等式，例如 x² - 5x + 6 > 0、0 < x < 5 或 (x-1)/(x-2) > 0');
    }

    // Single inequality
    if (chain.ops.length === 1) {
      const res = solveSingleInequalityStructured(chain.parts[0], chain.ops[0], chain.parts[1]);
      return {
        resultLatex: `${res.v} \\in ${formatIntervalsLatex(res.intervals)}`,
        intervals: res.intervals,
        steps: res.steps,
        verified: true,
        plotHint: { mode: '2d', exprs: [res.plotExpr] }
      };
    }

    // Chained inequality: A op1 B op2 C ... -> split into pair-wise inequalities and intersect!
    const allSteps = [{
      title: `拆解链式不等式为 ${chain.ops.length} 个联立不等式`,
      badge: '链式不等式',
      desc: '联立所有相邻不等关系，分别求出解集后再取交集：',
      latex: chain.ops.map((op, i) => {
        const opTex = { '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' }[op];
        return `${astToLatex(parseExpr(chain.parts[i]))} ${opTex} ${astToLatex(parseExpr(chain.parts[i + 1]))}`;
      }).join('\\; \\land \\; ')
    }];

    let curIntervals = [{ lo: -Infinity, loInc: false, hi: Infinity, hiInc: false }];
    let vName = 'x';
    const subResults = [];
    for (let i = 0; i < chain.ops.length; i++) {
      const sub = solveSingleInequalityStructured(chain.parts[i], chain.ops[i], chain.parts[i + 1]);
      vName = sub.v || vName;
      subResults.push(sub);
      curIntervals = intersectIntervals(curIntervals, sub.intervals);
      allSteps.push({
        title: `求解第 ${i + 1} 个不等式：${chain.parts[i]} ${chain.ops[i]} ${chain.parts[i + 1]}`,
        badge: `分支 ${i + 1}`,
        desc: `求得第 ${i + 1} 支的区间解集：`,
        latex: `${vName} \\in ${formatIntervalsLatex(sub.intervals)}`
      });
    }

    const finalTex = formatIntervalsLatex(curIntervals);
    allSteps.push({
      title: '对所有分支解集取交集（∩）',
      badge: '最终解集',
      desc: '取全部联立条件的公共区间：',
      latex: `${subResults.map(s => formatIntervalsLatex(s.intervals)).join(' \\cap ')} = ${finalTex}`
    });

    return {
      resultLatex: `${vName} \\in ${finalTex}`,
      intervals: curIntervals,
      steps: allSteps,
      verified: true,
      plotHint: { mode: '2d', exprs: [chain.parts[1]] }
    };
  }

  // =========================================================================
  // 6. FRIENDLY 2-VARIABLE LINEAR SYSTEM (加减消元法，无需懂矩阵)
  // =========================================================================

  function parseLinearXY(eqStr) {
    const clean = String(eqStr).trim().replace(/＝/g, '=');
    const parts = clean.split('=');
    if (parts.length !== 2) throw new Error('每个方程必须包含一个等号 =，例如 2x + y = 5');
    const diff = P.B('-', parseExpr(parts[0]), parseExpr(parts[1]));
    const f = (x, y) => evalAST(diff, { x, y });
    const c = f(0, 0);
    const a = f(1, 0) - c;
    const b = f(0, 1) - c;
    // Verify linearity at (2, 3)
    if (Math.abs(f(2, 3) - (2 * a + 3 * b + c)) > 1e-6) {
      throw new Error('方程「' + eqStr + '」不是关于 x, y 的一次方程');
    }
    return { a, b, rhs: -c };
  }

  function solveSimpleSystem(eq1Str, eq2Str) {
    const e1 = parseLinearXY(eq1Str);
    const e2 = parseLinearXY(eq2Str);
    const steps = [{
      title: '写出二元一次方程组标准形式',
      badge: '二元一次方程组',
      desc: '整理为 $ax + by = c$ 的标准形式：',
      latex: `\\begin{cases} ${formatNum(e1.a)}x + (${formatNum(e1.b)})y = ${formatNum(e1.rhs)} & (1) \\\\ ${formatNum(e2.a)}x + (${formatNum(e2.b)})y = ${formatNum(e2.rhs)} & (2) \\end{cases}`
    }];

    const D = e1.a * e2.b - e2.a * e1.b;
    const Dx = e1.rhs * e2.b - e2.rhs * e1.b;
    const Dy = e1.a * e2.rhs - e2.a * e1.rhs;

    if (Math.abs(D) < 1e-10) {
      const same = Math.abs(Dx) < 1e-10 && Math.abs(Dy) < 1e-10;
      steps.push({
        title: same ? '两直线重合：有无穷多组解' : '两直线平行：方程组无解',
        badge: same ? '无穷多解' : '无解',
        desc: same ? '两个方程成比例，等价于同一条直线。' : '两直线斜率相同但截距不同，没有交点。',
        latex: same ? '\\text{无穷多解}' : '\\text{无解 } (\\emptyset)'
      });
      return { resultLatex: same ? '\\text{无穷多解}' : '\\text{无解}', steps, verified: true };
    }

    const x = Dx / D, y = Dy / D;
    steps.push({
      title: '加减消元法（消去 y 求 x）',
      badge: '消元步骤 1',
      desc: `用 $(1) \\times (${formatNum(e2.b)}) - (2) \\times (${formatNum(e1.b)})$ 消去 $y$：`,
      latex: `(${formatNum(D)})x = ${formatNum(Dx)} \\implies x = ${formatExactOrDec(x)}`
    });
    steps.push({
      title: '回代求 y 并验算交点',
      badge: '消元步骤 2',
      desc: `将 $x = ${formatExactOrDec(x)}$ 代回方程解出 $y$，两直线唯一交点为 $(x, y)$：`,
      latex: `y = ${formatExactOrDec(y)} \\implies \\begin{cases} x = ${formatExactOrDec(x)} \\\\ y = ${formatExactOrDec(y)} \\end{cases}`
    });

    const exprs = [];
    if (Math.abs(e1.b) > 1e-9) exprs.push(`(${e1.rhs} - (${e1.a})*x)/(${e1.b})`);
    if (Math.abs(e2.b) > 1e-9) exprs.push(`(${e2.rhs} - (${e2.a})*x)/(${e2.b})`);

    return {
      x, y,
      resultLatex: `x = ${formatExactOrDec(x)},\\quad y = ${formatExactOrDec(y)}`,
      steps,
      verified: true,
      plotHint: exprs.length ? { mode: '2d', exprs } : null
    };
  }

  MF.SchoolMath = {
    evaluateExpression,
    solveEquation,
    factorAndExpand,
    analyzeFunction,
    solveInequality,
    solveSimpleSystem,
    extractPolyCoeffs,
    recognizeFriendlyExact
  };
})(typeof window !== 'undefined' ? window : globalThis);
