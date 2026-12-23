/**
 * MathForge Core — Exact Rational Linear Algebra Step-by-Step Engine
 * Uses BigInt exact fractions for clean textbook steps (RREF, Det, Inverse, Ax=b,
 * Eigenvalues/Eigenvectors, Matrix Operations, Adjugate, Gram-Schmidt).
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});

  // Reuse unified BigInt Frac from core/math-parser.js
  const Frac = MF.Frac;

  const ZERO = new Frac(0n, 1n);
  const ONE = new Frac(1n, 1n);

  function parseMatrix(raw2D) {
    return raw2D.map(row => row.map(cell => Frac.from(cell)));
  }

  function cloneMatrix(M) {
    return M.map(r => r.slice());
  }

  function identityMatrix(n) {
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? ONE : ZERO))
    );
  }

  function matrixToLatex(M, env) {
    env = env || 'bmatrix';
    const body = M.map(row => row.map(c => c.toLatex()).join(' & ')).join(' \\\\ ');
    return `\\begin{${env}} ${body} \\end{${env}}`;
  }

  function augMatrixToLatex(leftM, rightM) {
    const cL = leftM[0].length;
    const cR = rightM[0].length;
    const spec = 'c'.repeat(cL) + '|' + 'c'.repeat(cR);
    const rows = leftM.map((r, i) => [...r, ...rightM[i]].map(c => c.toLatex()).join(' & '));
    return `\\left[\\begin{array}{${spec}} ${rows.join(' \\\\ ')} \\end{array}\\right]`;
  }

  function floatToLatex(v) {
    if (Math.abs(v) < 1e-10) return '0';
    if (Math.abs(v - Math.round(v)) < 1e-8) return String(Math.round(v));
    for (let d = 2; d <= 24; d++) {
      const n = Math.round(v * d);
      if (Math.abs(v - n / d) < 1e-7) return n < 0 ? `-\\frac{${-n}}{${d}}` : `\\frac{${n}}{${d}}`;
    }
    return Number(v.toPrecision(5)).toString();
  }

  function fmtScalarOp(c) {
    if (c.isOne()) return '';
    if (c.eq(ONE.neg())) return '-';
    return c.toLatex();
  }

  // =========================================================================
  // 1. GAUSS-JORDAN RREF & RANK
  // =========================================================================

  function rrefCore(M, rightM) {
    const rows = M.length;
    const cols = M[0].length;
    const A = cloneMatrix(M);
    const B = rightM ? cloneMatrix(rightM) : null;
    const ops = [];
    const pivots = [];
    let r = 0;

    for (let c = 0; c < cols && r < rows; c++) {
      // Find first non-zero pivot in column c at or below row r
      let piv = -1;
      for (let i = r; i < rows; i++) {
        if (!A[i][c].isZero()) { piv = i; break; }
      }
      if (piv === -1) continue;

      if (piv !== r) {
        [A[r], A[piv]] = [A[piv], A[r]];
        if (B) [B[r], B[piv]] = [B[piv], B[r]];
        ops.push({
          opTex: `R_{${r + 1}} \\leftrightarrow R_{${piv + 1}}`,
          desc: `交换第 ${r + 1} 行与第 ${piv + 1} 行，使主元非零：`,
          latex: B ? augMatrixToLatex(A, B) : matrixToLatex(A)
        });
      }

      const pivVal = A[r][c];
      if (!pivVal.isOne()) {
        const invP = pivVal.inv();
        for (let j = 0; j < cols; j++) A[r][j] = A[r][j].mul(invP);
        if (B) for (let j = 0; j < B[0].length; j++) B[r][j] = B[r][j].mul(invP);
        ops.push({
          opTex: `R_{${r + 1}} \\leftarrow ${invP.toLatex()} R_{${r + 1}}`,
          desc: `将第 ${r + 1} 行乘以 $${invP.toLatex()}$，将主元化为 1：`,
          latex: B ? augMatrixToLatex(A, B) : matrixToLatex(A)
        });
      }

      // Eliminate all other entries in column c
      const elimDesc = [];
      let changed = false;
      for (let i = 0; i < rows; i++) {
        if (i === r || A[i][c].isZero()) continue;
        const factor = A[i][c];
        for (let j = 0; j < cols; j++) A[i][j] = A[i][j].sub(factor.mul(A[r][j]));
        if (B) for (let j = 0; j < B[0].length; j++) B[i][j] = B[i][j].sub(factor.mul(B[r][j]));
        const sign = factor.isNeg() ? '+' : '-';
        const absF = factor.abs();
        elimDesc.push(`R_{${i + 1}} \\leftarrow R_{${i + 1}} ${sign} ${absF.isOne() ? '' : absF.toLatex()}R_{${r + 1}}`);
        changed = true;
      }
      if (changed) {
        ops.push({
          opTex: elimDesc.join(',\\; '),
          desc: `用第 ${r + 1} 行消去第 ${c + 1} 列其余非零元素：`,
          latex: B ? augMatrixToLatex(A, B) : matrixToLatex(A)
        });
      }

      pivots.push({ row: r, col: c });
      r++;
    }

    return { A, B, ops, pivots, rank: pivots.length };
  }

  function rrefWithSteps(rawM) {
    const M = parseMatrix(rawM);
    const steps = [{
      title: '初始矩阵',
      badge: '行最简形 RREF',
      desc: `给定 $${M.length} \\times ${M[0].length}$ 矩阵 $A$，通过初等行变换化为行最简形：`,
      latex: `A = ${matrixToLatex(M)}`
    }];

    const res = rrefCore(M, null);
    res.ops.forEach((o, idx) => {
      steps.push({
        title: `初等行变换 · 步骤 ${idx + 1}`,
        badge: '行变换',
        desc: o.desc,
        latex: `${o.opTex} \\implies ${o.latex}`
      });
    });

    const pivCols = res.pivots.map(p => p.col + 1).join(', ');
    steps.push({
      title: '行最简形结果与矩阵的秩',
      badge: '最终结果',
      desc: `非零行数为 ${res.rank}，主元列为第 ${pivCols || '无'} 列，零空间维数 $\\dim(\\ker A) = ${M[0].length - res.rank}$：`,
      latex: `\\operatorname{RREF}(A) = ${matrixToLatex(res.A)},\\quad \\operatorname{rank}(A) = ${res.rank}`
    });

    return {
      rref: res.A,
      rank: res.rank,
      resultLatex: `\\operatorname{rank}(A) = ${res.rank},\\quad ${matrixToLatex(res.A)}`,
      steps
    };
  }

  // =========================================================================
  // 2. DETERMINANT WITH STEPS
  // =========================================================================

  function determinantWithSteps(rawM) {
    const M = parseMatrix(rawM);
    const n = M.length;
    if (n !== M[0].length) throw new Error('只有方阵才能计算行列式');

    const steps = [{
      title: '构建行列式',
      badge: `${n} 阶行列式`,
      desc: `计算 ${n} 阶方阵 $A$ 的行列式 $\\det(A)$：`,
      latex: `\\det(A) = ${matrixToLatex(M, 'vmatrix')}`
    }];

    // Direct textbook shortcut for 2x2 and 3x3
    if (n === 2) {
      const det = M[0][0].mul(M[1][1]).sub(M[0][1].mul(M[1][0]));
      steps.push({
        title: '二阶行列式对角线法则',
        badge: '主对角 - 副对角',
        desc: '按 $\\det(A) = a_{11}a_{22} - a_{12}a_{21}$ 直接展开：',
        latex: `\\det(A) = (${M[0][0].toLatex()})(${M[1][1].toLatex()}) - (${M[0][1].toLatex()})(${M[1][0].toLatex()}) = ${det.toLatex()}`
      });
      return { det, resultLatex: `\\det(A) = ${det.toLatex()}`, steps };
    }

    if (n === 3) {
      const p1 = M[0][0].mul(M[1][1]).mul(M[2][2]);
      const p2 = M[0][1].mul(M[1][2]).mul(M[2][0]);
      const p3 = M[0][2].mul(M[1][0]).mul(M[2][1]);
      const m1 = M[0][2].mul(M[1][1]).mul(M[2][0]);
      const m2 = M[0][1].mul(M[1][0]).mul(M[2][2]);
      const m3 = M[0][0].mul(M[1][2]).mul(M[2][1]);
      const posSum = p1.add(p2).add(p3);
      const negSum = m1.add(m2).add(m3);
      const detDirect = posSum.sub(negSum);
      steps.push({
        title: '三阶行列式沙路法则 (对角线展开)',
        badge: '沙路法则',
        desc: '三条主对角线乘积之和减去三条副对角线乘积之和：',
        latex: `\\det(A) = \\left(${p1.toLatex()} + ${p2.toLatex()} + ${p3.toLatex()}\\right) - \\left(${m1.toLatex()} + ${m2.toLatex()} + ${m3.toLatex()}\\right) = ${posSum.toLatex()} - (${negSum.toLatex()}) = ${detDirect.toLatex()}`
      });
    }

    // Upper triangular elimination (works for all n)
    const A = cloneMatrix(M);
    let sign = ONE;
    let singular = false;

    for (let c = 0; c < n; c++) {
      let piv = -1;
      for (let i = c; i < n; i++) {
        if (!A[i][c].isZero()) { piv = i; break; }
      }
      if (piv === -1) {
        singular = true;
        steps.push({
          title: `第 ${c + 1} 列主元全为零`,
          badge: '奇异矩阵',
          desc: '出现全零主元列，行列式必为 0（矩阵不可逆）：',
          latex: `\\det(A) = 0`
        });
        return { det: ZERO, resultLatex: '\\det(A) = 0', steps };
      }
      if (piv !== c) {
        [A[c], A[piv]] = [A[piv], A[c]];
        sign = sign.neg();
        steps.push({
          title: `换行变号 (R${c + 1} ↔ R${piv + 1})`,
          badge: '行变换化上三角',
          desc: `交换两行，行列式整体变号（当前符号因子为 $${sign.toLatex()}$）：`,
          latex: `\\det(A) = ${sign.isNeg() ? '-' : ''}${matrixToLatex(A, 'vmatrix')}`
        });
      }
      const elimOps = [];
      for (let i = c + 1; i < n; i++) {
        if (A[i][c].isZero()) continue;
        const f = A[i][c].div(A[c][c]);
        for (let j = c; j < n; j++) A[i][j] = A[i][j].sub(f.mul(A[c][j]));
        const opSign = f.isNeg() ? '+' : '-';
        elimOps.push(`R_{${i + 1}} \\leftarrow R_{${i + 1}} ${opSign} ${f.abs().isOne() ? '' : f.abs().toLatex()}R_{${c + 1}}`);
      }
      if (elimOps.length) {
        steps.push({
          title: `消去第 ${c + 1} 列主元下方元素`,
          badge: '倍加不改变行列式',
          desc: '某行倍数加到另一行不改变行列式的值：',
          latex: `${elimOps.join(',\\; ')} \\implies ${sign.isNeg() ? '-' : ''}${matrixToLatex(A, 'vmatrix')}`
        });
      }
    }

    let det = sign;
    const diagTerms = [];
    for (let i = 0; i < n; i++) {
      det = det.mul(A[i][i]);
      diagTerms.push(`(${A[i][i].toLatex()})`);
    }

    steps.push({
      title: '上三角行列式主对角线连乘',
      badge: '最终结果',
      desc: '已化为上三角行列式，将符号因子与主对角线元素相乘：',
      latex: `\\det(A) = ${sign.isNeg() ? '-' : ''}${diagTerms.join(' \\cdot ')} = ${det.toLatex()}`
    });

    return { det, resultLatex: `\\det(A) = ${det.toLatex()}`, steps };
  }

  // =========================================================================
  // 3. MATRIX INVERSE VIA GAUSS-JORDAN [A | E] -> [E | A^-1]
  // =========================================================================

  function inverseWithSteps(rawM) {
    const M = parseMatrix(rawM);
    const n = M.length;
    if (n !== M[0].length) throw new Error('只有方阵才存在逆矩阵');
    const E = identityMatrix(n);

    const steps = [{
      title: '构造增广矩阵 [A | E]',
      badge: '初等行变换求逆',
      desc: `将 ${n} 阶矩阵 $A$ 与单位矩阵 $E$ 并排，同步施加初等行变换，将左半化为单位阵：`,
      latex: `\\left[A \\mid E\\right] = ${augMatrixToLatex(M, E)}`
    }];

    const res = rrefCore(M, E);
    res.ops.forEach((o, i) => {
      steps.push({
        title: `同步初等行变换 · 步骤 ${i + 1}`,
        badge: '行变换',
        desc: o.desc,
        latex: `${o.opTex} \\implies ${o.latex}`
      });
    });

    if (res.rank < n) {
      steps.push({
        title: '矩阵不可逆 (奇异矩阵)',
        badge: '无逆矩阵',
        desc: `左半矩阵的秩 $\\operatorname{rank}(A) = ${res.rank} < ${n}$，故 $\\det(A) = 0$，逆矩阵 $A^{-1}$ 不存在！`,
        latex: `\\operatorname{rank}(A) = ${res.rank} < ${n} \\implies A^{-1} \\text{ 不存在}`
      });
      return { invertible: false, resultLatex: '\\text{矩阵奇异（}\\det A = 0\\text{），逆矩阵不存在}', steps };
    }

    const inv = res.B;
    const prod = matMulRaw(M, inv);
    steps.push({
      title: '读取逆矩阵并自动验算 A · A⁻¹ = E',
      badge: '验算通过',
      desc: '左半已化为单位矩阵 $E$，右半即为所求逆矩阵 $A^{-1}$，经矩阵乘法验算 $AA^{-1} = E$：',
      latex: `A^{-1} = ${matrixToLatex(inv)},\\quad A A^{-1} = ${matrixToLatex(prod)}`
    });

    return { invertible: true, inverse: inv, resultLatex: `A^{-1} = ${matrixToLatex(inv)}`, steps };
  }

  // =========================================================================
  // 4. LINEAR SYSTEM SOLVER Ax = b (Unique / Infinite Parametric / Inconsistent)
  // =========================================================================

  function solveLinearSystem(rawA, rawB) {
    const A = parseMatrix(rawA);
    const b = rawB.map(v => [Frac.from(v)]);
    const m = A.length, n = A[0].length;
    if (b.length !== m) throw new Error('常数列向量 b 的行数必须与矩阵 A 相同');

    const steps = [{
      title: '写出增广矩阵 [A | b]',
      badge: '线性方程组',
      desc: `求解 ${m} 个方程、${n} 个未知数的线性方程组 $A\\mathbf{x} = \\mathbf{b}$：`,
      latex: `\\overline{A} = \\left[A \\mid \\mathbf{b}\\right] = ${augMatrixToLatex(A, b)}`
    }];

    const res = rrefCore(A, b);
    res.ops.forEach((o, idx) => {
      steps.push({
        title: `高斯-若尔当消元 · 步骤 ${idx + 1}`,
        badge: '行变换',
        desc: o.desc,
        latex: `${o.opTex} \\implies ${o.latex}`
      });
    });

    const rA = res.rank;
    let inconsistentRow = -1;
    for (let i = rA; i < m; i++) {
      if (!res.B[i][0].isZero()) { inconsistentRow = i; break; }
    }

    if (inconsistentRow !== -1) {
      steps.push({
        title: '秩判别定理：方程组无解',
        badge: '无解',
        desc: `第 ${inconsistentRow + 1} 行化为矛盾方程 $0 = ${res.B[inconsistentRow][0].toLatex()} \\neq 0$，系数矩阵秩 $R(A) = ${rA} < R(\\overline{A}) = ${rA + 1}$：`,
        latex: `\\operatorname{rank}(A) = ${rA} < \\operatorname{rank}(A\\mid \\mathbf{b}) \\implies \\text{方程组无解}`
      });
      return { status: 'none', resultLatex: '\\text{无解（矛盾方程）}', steps };
    }

    const pivotCols = new Set(res.pivots.map(p => p.col));
    const freeCols = [];
    for (let j = 0; j < n; j++) if (!pivotCols.has(j)) freeCols.push(j);

    if (freeCols.length === 0) {
      const solVec = Array.from({ length: n }, (_, j) => {
        const p = res.pivots.find(pt => pt.col === j);
        return [p ? res.B[p.row][0] : ZERO];
      });
      const eqList = solVec.map((v, j) => `x_{${j + 1}} = ${v[0].toLatex()}`).join(',\\; ');
      steps.push({
        title: '秩判别：R(A) = R(A|b) = n，存在唯一解',
        badge: '唯一解',
        desc: '由行最简形直接回代读出唯一解向量：',
        latex: `\\mathbf{x} = ${matrixToLatex(solVec)},\\quad \\text{即 } ${eqList}`
      });
      return { status: 'unique', solution: solVec, resultLatex: `\\mathbf{x} = ${matrixToLatex(solVec)}`, steps };
    }

    // Infinite solutions: particular solution + fundamental basis vectors
    const xp = Array.from({ length: n }, () => ZERO);
    for (const p of res.pivots) xp[p.col] = res.B[p.row][0];

    const basis = freeCols.map(fc => {
      const vec = Array.from({ length: n }, () => ZERO);
      vec[fc] = ONE;
      for (const p of res.pivots) {
        vec[p.col] = res.A[p.row][fc].neg();
      }
      return vec;
    });

    const freeNames = freeCols.map(c => `x_{${c + 1}}`).join(', ');
    const xpMat = matrixToLatex(xp.map(v => [v]));
    const isHomogeneous = xp.every(v => v.isZero());
    const basisTerms = basis.map((vec, idx) => `k_{${idx + 1}} ${matrixToLatex(vec.map(v => [v]))}`);
    const genTex = isHomogeneous
      ? `\\mathbf{x} = ${basisTerms.join(' + ')}`
      : `\\mathbf{x} = ${xpMat} + ${basisTerms.join(' + ')}`;

    steps.push({
      title: `秩判别：R(A) = R(A|b) = ${rA} < ${n}，有无穷多解`,
      badge: '基础解系与通解',
      desc: `选取自由变量 $${freeNames}$（共 ${freeCols.length} 个自由度），分别令自由变量取单位向量得到齐次基础解系：`,
      latex: `${genTex},\\quad (k_i \\in \\mathbb{R})`
    });

    return { status: 'infinite', particular: xp, basis, resultLatex: genTex, steps };
  }

  // =========================================================================
  // 5. EIGENVALUES & EIGENVECTORS (2x2 & 3x3 Step-by-Step + Diagonalization)
  // =========================================================================

  function solveCubicRoots(c1, c2, c3) {
    // Solve lambda^3 - c1*lambda^2 + c2*lambda - c3 = 0
    const roots = [];
    // 1. Check integer roots in [-30, 30]
    let foundReal = null;
    for (let k = -30; k <= 30; k++) {
      const val = k * k * k - c1 * k * k + c2 * k - c3;
      if (Math.abs(val) < 1e-9) { foundReal = k; break; }
    }
    // 2. Fallback Newton-Raphson for at least one real root
    if (foundReal === null) {
      let x = c1 / 3;
      for (let iter = 0; iter < 80; iter++) {
        const f = x * x * x - c1 * x * x + c2 * x - c3;
        const df = 3 * x * x - 2 * c1 * x + c2;
        if (Math.abs(f) < 1e-12) break;
        if (Math.abs(df) < 1e-12) x += 0.37;
        else x -= f / df;
      }
      foundReal = x;
    }
    roots.push({ re: foundReal, im: 0 });
    // Deflate to quadratic: lambda^2 + bq*lambda + cq = 0
    const bq = foundReal - c1;
    const cq = c2 + foundReal * bq;
    const disc = bq * bq - 4 * cq;
    if (disc >= -1e-9) {
      const sd = Math.sqrt(Math.max(0, disc));
      roots.push({ re: (-bq + sd) / 2, im: 0 });
      roots.push({ re: (-bq - sd) / 2, im: 0 });
    } else {
      const sd = Math.sqrt(-disc);
      roots.push({ re: -bq / 2, im: sd / 2 });
      roots.push({ re: -bq / 2, im: -sd / 2 });
    }
    return roots;
  }

  function eigenWithSteps(rawM) {
    const M = parseMatrix(rawM);
    const n = M.length;
    if (n !== M[0].length) throw new Error('只有方阵才有特征值与特征向量');
    if (n !== 2 && n !== 3) throw new Error('特征值解析当前支持 2×2 和 3×3 方阵');

    const steps = [{
      title: '建立特征方程 |λE - A| = 0',
      badge: '特征值问题',
      desc: `求解 ${n} 阶矩阵 $A$ 的特征值与特征向量：`,
      latex: `A = ${matrixToLatex(M)}`
    }];

    let roots = [];
    if (n === 2) {
      const tr = M[0][0].add(M[1][1]);
      const det = M[0][0].mul(M[1][1]).sub(M[0][1].mul(M[1][0]));
      steps.push({
        title: '展开二阶特征多项式',
        badge: '特征多项式',
        desc: `利用 $\\operatorname{tr}(A) = ${tr.toLatex()},\\; \\det(A) = ${det.toLatex()}$ 得到特征方程：`,
        latex: `\\det(\\lambda E - A) = \\lambda^{2} - (${tr.toLatex()})\\lambda + (${det.toLatex()}) = 0`
      });
      const trF = tr.toFloat(), detF = det.toFloat();
      const disc = trF * trF - 4 * detF;
      if (disc >= -1e-9) {
        const sd = Math.sqrt(Math.max(0, disc));
        roots = [{ re: (trF + sd) / 2, im: 0 }, { re: (trF - sd) / 2, im: 0 }];
      } else {
        const sd = Math.sqrt(-disc);
        roots = [{ re: trF / 2, im: sd / 2 }, { re: trF / 2, im: -sd / 2 }];
      }
    } else {
      const tr = M[0][0].add(M[1][1]).add(M[2][2]);
      const m11 = M[1][1].mul(M[2][2]).sub(M[1][2].mul(M[2][1]));
      const m22 = M[0][0].mul(M[2][2]).sub(M[0][2].mul(M[2][0]));
      const m33 = M[0][0].mul(M[1][1]).sub(M[0][1].mul(M[1][0]));
      const c2 = m11.add(m22).add(m33);
      const det = determinantWithSteps(rawM).det;
      steps.push({
        title: '展开三阶特征多项式',
        badge: '特征多项式',
        desc: `计算主对角线迹 $\\operatorname{tr}(A) = ${tr.toLatex()}$、二阶主子式之和 $c_2 = ${c2.toLatex()}$ 及 $\\det(A) = ${det.toLatex()}$：`,
        latex: `\\det(\\lambda E - A) = \\lambda^{3} - (${tr.toLatex()})\\lambda^{2} + (${c2.toLatex()})\\lambda - (${det.toLatex()}) = 0`
      });
      roots = solveCubicRoots(tr.toFloat(), c2.toFloat(), det.toFloat());
    }

    const rootTexList = roots.map((r, idx) =>
      Math.abs(r.im) < 1e-8
        ? `\\lambda_{${idx + 1}} = ${floatToLatex(r.re)}`
        : `\\lambda_{${idx + 1}} = ${floatToLatex(r.re)} ${r.im >= 0 ? '+' : '-'} ${floatToLatex(Math.abs(r.im))}i`
    );

    steps.push({
      title: '求得全部特征值',
      badge: '特征值 λ',
      desc: '解特征方程得到特征值：',
      latex: rootTexList.join(',\\quad ')
    });

    // Group distinct real eigenvalues and compute eigenvectors
    const distinctReal = [];
    for (const r of roots) {
      if (Math.abs(r.im) > 1e-7) continue;
      const existing = distinctReal.find(d => Math.abs(d.val - r.re) < 1e-6);
      if (existing) existing.mult++;
      else distinctReal.push({ val: r.re, mult: 1 });
    }

    const allEigenVecs = [];
    for (const item of distinctReal) {
      const lam = Frac.from(Number(item.val.toFixed(6)));
      // Build (lam*E - A)
      const shiftM = M.map((row, i) => row.map((v, j) => (i === j ? lam.sub(v) : v.neg())));
      // Numeric nullspace fallback if irrational eigenvalue makes rational matrix slightly full-rank
      let basis = [];
      const rrefRes = rrefCore(shiftM, null);
      if (rrefRes.rank < n) {
        const pivCols = new Set(rrefRes.pivots.map(p => p.col));
        for (let fc = 0; fc < n; fc++) {
          if (pivCols.has(fc)) continue;
          const vec = Array.from({ length: n }, () => ZERO);
          vec[fc] = ONE;
          for (const p of rrefRes.pivots) vec[p.col] = rrefRes.A[p.row][fc].neg();
          basis.push(vec.map(f => f.toFloat()));
        }
      } else {
        // Float nullspace for irrational eigenvalue
        basis = numericNullspace(M.map((row, i) => row.map((v, j) => (i === j ? item.val - v.toFloat() : -v.toFloat()))));
      }

      basis.forEach(v => allEigenVecs.push({ lambda: item.val, vec: v }));
      const vecTex = basis.map(v => `\\begin{bmatrix} ${v.map(floatToLatex).join(' \\\\ ')} \\end{bmatrix}`).join(',\\; ');
      steps.push({
        title: `求解 λ = ${floatToLatex(item.val)} 的特征向量`,
        badge: `代数重数 ${item.mult}`,
        desc: `解齐次线性方程组 $(\\lambda E - A)\\mathbf{x} = \\mathbf{0}$ 的基础解系：`,
        latex: `(${floatToLatex(item.val)}E - A)\\mathbf{x} = \\mathbf{0} \\implies \\mathbf{v} \\in \\operatorname{span}\\left\\{ ${vecTex || '\\mathbf{0}'} \\right\\}`
      });
    }

    const diagonalizable = allEigenVecs.length === n;
    steps.push({
      title: diagonalizable ? '相似对角化结论：可对角化' : '相似对角化结论：实数域不可对角化',
      badge: diagonalizable ? 'P⁻¹AP = Λ' : '不可实对角化',
      desc: diagonalizable
        ? `共有 ${n} 个线性无关实特征向量，可由特征向量拼成可逆矩阵 $P$ 实现 $P^{-1}AP = \\Lambda$！`
        : '实特征向量个数不足 $n$（存在复特征值或几何重数小于代数重数），在实数域内不能相似对角化。',
      latex: diagonalizable
        ? `\\Lambda = \\begin{bmatrix} ${allEigenVecs.map((e, i) => Array.from({ length: n }, (_, j) => i === j ? floatToLatex(e.lambda) : '0').join(' & ')).join(' \\\\ ')} \\end{bmatrix}`
        : `\\text{实特征向量数 } = ${allEigenVecs.length} < ${n}`
    });

    return {
      roots,
      eigenVecs: allEigenVecs,
      diagonalizable,
      resultLatex: rootTexList.join(',\\; '),
      steps,
      plotHint: {
        mode: n === 2 ? '2d-transform' : '3d-transform',
        matrix: M.map(r => r.map(c => c.toFloat())),
        eigenVecs: allEigenVecs
      }
    };
  }

  function numericNullspace(A) {
    const n = A.length;
    const M = A.map(r => r.slice());
    const pivCols = [];
    let r = 0;
    for (let c = 0; c < n && r < n; c++) {
      let best = r;
      for (let i = r + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[best][c])) best = i;
      if (Math.abs(M[best][c]) < 1e-6) continue;
      [M[r], M[best]] = [M[best], M[r]];
      const pv = M[r][c];
      for (let j = c; j < n; j++) M[r][j] /= pv;
      for (let i = 0; i < n; i++) {
        if (i === r) continue;
        const f = M[i][c];
        for (let j = c; j < n; j++) M[i][j] -= f * M[r][j];
      }
      pivCols.push({ row: r, col: c });
      r++;
    }
    const pivSet = new Set(pivCols.map(p => p.col));
    const res = [];
    for (let fc = 0; fc < n; fc++) {
      if (pivSet.has(fc)) continue;
      const v = Array(n).fill(0);
      v[fc] = 1;
      for (const p of pivCols) v[p.col] = -M[p.row][fc];
      res.push(v);
    }
    return res;
  }

  // =========================================================================
  // 6. MATRIX ARITHMETIC, TRANSPOSE, ADJUGATE & GRAM-SCHMIDT
  // =========================================================================

  function matMulRaw(A, B) {
    const m = A.length, k = A[0].length, n = B[0].length;
    const C = Array.from({ length: m }, () => Array(n).fill(ZERO));
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        let s = ZERO;
        for (let p = 0; p < k; p++) s = s.add(A[i][p].mul(B[p][j]));
        C[i][j] = s;
      }
    }
    return C;
  }

  function matrixBinaryOp(op, rawA, rawB) {
    const A = parseMatrix(rawA), B = parseMatrix(rawB);
    const steps = [];
    if (op === 'add' || op === 'sub') {
      if (A.length !== B.length || A[0].length !== B[0].length) {
        throw new Error('矩阵加减要求 A 与 B 维数完全一致');
      }
      const C = A.map((r, i) => r.map((v, j) => op === 'add' ? v.add(B[i][j]) : v.sub(B[i][j])));
      const sym = op === 'add' ? '+' : '-';
      steps.push({
        title: op === 'add' ? '矩阵逐元素相加' : '矩阵逐元素相减',
        badge: '矩阵线性运算',
        desc: '对应位置元素相加/相减：',
        latex: `${matrixToLatex(A)} ${sym} ${matrixToLatex(B)} = ${matrixToLatex(C)}`
      });
      return { matrix: C, resultLatex: matrixToLatex(C), steps };
    }
    if (op === 'mul') {
      if (A[0].length !== B.length) {
        throw new Error(`矩阵乘法要求 A 的列数 (${A[0].length}) 等于 B 的行数 (${B.length})`);
      }
      const C = matMulRaw(A, B);
      const sampleDots = [];
      for (let i = 0; i < Math.min(2, C.length); i++) {
        for (let j = 0; j < Math.min(2, C[0].length); j++) {
          const terms = A[i].map((v, p) => `(${v.toLatex()})(${B[p][j].toLatex()})`).join(' + ');
          sampleDots.push(`c_{${i + 1}${j + 1}} = ${terms} = ${C[i][j].toLatex()}`);
        }
      }
      steps.push({
        title: '矩阵乘法行列点积展开示例',
        badge: '行 × 列 点积',
        desc: `结果矩阵维数为 $${A.length} \\times ${B[0].length}$，元素 $c_{ij} = \\sum_k a_{ik} b_{kj}$：`,
        latex: sampleDots.join(',\\quad ')
      });
      steps.push({
        title: '矩阵乘积结果 AB',
        badge: '最终结果',
        desc: '汇总全部元素得到乘积矩阵：',
        latex: `AB = ${matrixToLatex(A)} ${matrixToLatex(B)} = ${matrixToLatex(C)}`
      });
      return { matrix: C, resultLatex: `AB = ${matrixToLatex(C)}`, steps };
    }
    throw new Error('未知矩阵运算: ' + op);
  }

  function transposeAndAdjugate(rawM) {
    const M = parseMatrix(rawM);
    const m = M.length, n = M[0].length;
    const T = Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => M[j][i]));
    const steps = [{
      title: '矩阵转置 Aᵀ',
      badge: '行列互换',
      desc: '将矩阵的行与列互换得到转置矩阵：',
      latex: `A^{T} = ${matrixToLatex(T)}`
    }];

    if (m === n) {
      let tr = ZERO;
      for (let i = 0; i < n; i++) tr = tr.add(M[i][i]);
      // Adjugate matrix A* = transpose of cofactor matrix
      const adj = Array.from({ length: n }, () => Array(n).fill(ZERO));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const minor = [];
          for (let r = 0; r < n; r++) {
            if (r === i) continue;
            const row = [];
            for (let c = 0; c < n; c++) if (c !== j) row.push(M[r][c]);
            minor.push(row);
          }
          const mDet = n === 1 ? ONE : exactDet(minor);
          const cofactor = ((i + j) % 2 === 0) ? mDet : mDet.neg();
          adj[j][i] = cofactor; // transposed position!
        }
      }
      steps.push({
        title: '方阵的迹 tr(A) 与伴随矩阵 A*',
        badge: '代数余子式转置',
        desc: `主对角线元素之和 $\\operatorname{tr}(A) = ${tr.toLatex()}$，各元素代数余子式 $A_{ij} = (-1)^{i+j}M_{ij}$ 组成伴随矩阵 $A^* = (A_{ij})^T$：`,
        latex: `\\operatorname{tr}(A) = ${tr.toLatex()},\\quad A^{*} = ${matrixToLatex(adj)}`
      });
      return { transpose: T, adjugate: adj, trace: tr, resultLatex: `A^{T} = ${matrixToLatex(T)},\\quad A^{*} = ${matrixToLatex(adj)}`, steps };
    }
    return { transpose: T, resultLatex: `A^{T} = ${matrixToLatex(T)}`, steps };
  }

  function exactDet(M) {
    const n = M.length;
    if (n === 1) return M[0][0];
    if (n === 2) return M[0][0].mul(M[1][1]).sub(M[0][1].mul(M[1][0]));
    const A = cloneMatrix(M);
    let sign = ONE;
    for (let c = 0; c < n; c++) {
      let piv = -1;
      for (let i = c; i < n; i++) if (!A[i][c].isZero()) { piv = i; break; }
      if (piv === -1) return ZERO;
      if (piv !== c) { [A[c], A[piv]] = [A[piv], A[c]]; sign = sign.neg(); }
      for (let i = c + 1; i < n; i++) {
        if (A[i][c].isZero()) continue;
        const f = A[i][c].div(A[c][c]);
        for (let j = c; j < n; j++) A[i][j] = A[i][j].sub(f.mul(A[c][j]));
      }
    }
    let d = sign;
    for (let i = 0; i < n; i++) d = d.mul(A[i][i]);
    return d;
  }

  function dotVec(u, v) {
    return u.reduce((acc, val, i) => acc.add(val.mul(v[i])), ZERO);
  }

  function gramSchmidtWithSteps(rawM) {
    const M = parseMatrix(rawM);
    const rows = M.length, cols = M[0].length;
    // Columns are input vectors alpha_1 ... alpha_cols
    const alphas = Array.from({ length: cols }, (_, j) => Array.from({ length: rows }, (_, i) => M[i][j]));
    const steps = [{
      title: '提取矩阵列向量组',
      badge: '施密特正交化',
      desc: `对 ${cols} 个 ${rows} 维列向量实施 Gram-Schmidt 正交化与单位化：`,
      latex: alphas.map((v, i) => `\\boldsymbol{\\alpha}_{${i + 1}} = ${matrixToLatex(v.map(x => [x]))}`).join(',\\; ')
    }];

    const betas = [];
    for (let k = 0; k < cols; k++) {
      let bk = alphas[k].slice();
      const projTerms = [];
      for (let j = 0; j < betas.length; j++) {
        const denom = dotVec(betas[j], betas[j]);
        if (denom.isZero()) continue;
        const coeff = dotVec(alphas[k], betas[j]).div(denom);
        bk = bk.map((val, idx) => val.sub(coeff.mul(betas[j][idx])));
        projTerms.push(`- (${coeff.toLatex()})\\boldsymbol{\\beta}_{${j + 1}}`);
      }
      betas.push(bk);
      steps.push({
        title: `计算正交向量 β${k + 1}`,
        badge: `第 ${k + 1} 步正交化`,
        desc: k === 0 ? '取第一个向量作为基准正交向量：' : '减去在已有正交基上的投影分量：',
        latex: `\\boldsymbol{\\beta}_{${k + 1}} = \\boldsymbol{\\alpha}_{${k + 1}} ${projTerms.join(' ')} = ${matrixToLatex(bk.map(x => [x]))}`
      });
    }

    const normTex = betas.map((b, i) => {
      const n2 = dotVec(b, b);
      if (n2.isZero()) return `\\mathbf{e}_{${i + 1}} = \\mathbf{0}\\text{（线性相关）}`;
      return `\\mathbf{e}_{${i + 1}} = \\frac{1}{\\sqrt{${n2.toLatex()}}} ${matrixToLatex(b.map(x => [x]))}`;
    });

    steps.push({
      title: '向量单位化得到标准正交基',
      badge: '单位化',
      desc: '每个正交向量除以其欧氏范数 $\\|\\boldsymbol{\\beta}_k\\|$：',
      latex: normTex.join(',\\quad ')
    });

    return { betas, resultLatex: normTex.join(',\\; '), steps };
  }

  MF.LinAlg = {
    Frac,
    parseMatrix,
    matrixToLatex,
    exactDet,
    rrefCore,
    rrefWithSteps,
    determinantWithSteps,
    inverseWithSteps,
    solveLinearSystem,
    eigenWithSteps,
    matrixBinaryOp,
    transposeAndAdjugate,
    gramSchmidtWithSteps
  };
})(typeof window !== 'undefined' ? window : globalThis);
