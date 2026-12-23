/**
 * MathForge Core v2.0 — Math Expression Parser, AST Simplifier & Offline LaTeX Typesetter
 * Supports natural math symbols (√, ∛, π, °, !, ×, ÷, ², ³), Chinese aliases,
 * arbitrary roots root(n,x), log(a,x), C(n,k)/A(n,k)/gcd/lcm, piecewise ternary,
 * and zero-CDN textbook LaTeX rendering.
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});

  // Shared global calculator settings (Calculator uses angleMode/complexMode;
  // Calculus & 2D/3D Plotting always explicitly pass/default to RAD).
  MF.Settings = MF.Settings || {
    angleMode: 'DEG',    // 'DEG' | 'RAD'
    complexMode: false,  // false (real root (-8)^(1/3)=-2) | true (complex principal)
    displayMode: 'exact' // 'exact' | 'decimal'
  };

  class MathSyntaxError extends Error {
    constructor(msg) {
      super(msg);
      this.name = 'MathSyntaxError';
      this.isSyntaxError = true;
    }
  }
  class MathDomainError extends Error {
    constructor(msg) {
      super(msg);
      this.name = 'MathDomainError';
      this.isDomainError = true;
    }
  }
  MF.MathSyntaxError = MathSyntaxError;
  MF.MathDomainError = MathDomainError;

  // Shared BigInt Exact Rational Fraction class (reused by Calculator, LinAlg & FreeExpr)
  function bigAbs(a) { return a < 0n ? -a : a; }
  function bigGcd(a, b) {
    a = bigAbs(a); b = bigAbs(b);
    while (b !== 0n) { const t = b; b = a % b; a = t; }
    return a === 0n ? 1n : a;
  }

  class Frac {
    constructor(n, d) {
      n = BigInt(n);
      d = d === undefined ? 1n : BigInt(d);
      if (d === 0n) throw new MathDomainError('除数或分母不能为 0');
      if (d < 0n) { n = -n; d = -d; }
      const g = bigGcd(n, d);
      this.n = n / g;
      this.d = d / g;
    }
    static from(x) {
      if (x instanceof Frac) return x;
      if (typeof x === 'number') {
        if (!Number.isFinite(x)) throw new MathDomainError('无效数值');
        if (Number.isInteger(x)) return new Frac(BigInt(x), 1n);
        const s = x.toFixed(10).replace(/\.?0+$/, '');
        return Frac.parse(s);
      }
      return Frac.parse(String(x));
    }
    static parse(str) {
      const s = String(str).trim().replace(/[−–—]/g, '-');
      if (!s) return new Frac(0n, 1n);
      if (s.includes('/')) {
        const parts = s.split('/');
        if (parts.length !== 2) throw new MathSyntaxError('无效分数: ' + str);
        return Frac.parse(parts[0]).div(Frac.parse(parts[1]));
      }
      if (/[eE]/.test(s)) {
        const num = Number(s);
        if (!Number.isFinite(num)) throw new MathSyntaxError('无效数字: ' + str);
        return Frac.from(num);
      }
      if (s.includes('.')) {
        const neg = s.startsWith('-');
        const clean = neg ? s.slice(1) : s.replace(/^\+/, '');
        const [intPart, decPart] = clean.split('.');
        if (!/^\d*$/.test(intPart) || !/^\d*$/.test(decPart || '')) {
          throw new MathSyntaxError('无效小数: ' + str);
        }
        const scale = 10n ** BigInt((decPart || '').length);
        const num = BigInt(intPart || '0') * scale + BigInt(decPart || '0');
        return new Frac(neg ? -num : num, scale);
      }
      if (!/^[+-]?\d+$/.test(s)) throw new MathSyntaxError('数值必须为整数、小数或分数: ' + str);
      return new Frac(BigInt(s), 1n);
    }
    isZero() { return this.n === 0n; }
    isOne() { return this.n === 1n && this.d === 1n; }
    isNeg() { return this.n < 0n; }
    isInt() { return this.d === 1n; }
    neg() { return new Frac(-this.n, this.d); }
    abs() { return new Frac(bigAbs(this.n), this.d); }
    add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
    div(o) {
      if (o.isZero()) throw new MathDomainError('除数不能为 0');
      return new Frac(this.n * o.d, this.d * o.n);
    }
    powInt(k) {
      k = Math.round(k);
      if (k === 0) return new Frac(1n, 1n);
      if (k < 0) return this.inv().powInt(-k);
      const bk = BigInt(k);
      return new Frac(this.n ** bk, this.d ** bk);
    }
    inv() { return new Frac(this.d, this.n); }
    eq(o) { return this.n === o.n && this.d === o.d; }
    toFloat() {
      const s = this.n.toString(), ds = this.d.toString();
      if (s.length > 200 || ds.length > 200) {
        const shift = BigInt(Math.max(0, Math.max(s.length, ds.length) - 18));
        const div = 10n ** shift;
        return Number(this.n / div) / Number(this.d / div);
      }
      return Number(this.n) / Number(this.d);
    }
    toString() { return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`; }
    toLatex() {
      if (this.d === 1n) return this.n.toString();
      if (this.n < 0n) return `-\\frac{${(-this.n).toString()}}{${this.d.toString()}}`;
      return `\\frac{${this.n.toString()}}{${this.d.toString()}}`;
    }
  }
  MF.Frac = Frac;

  const KNOWN_FUNCS = new Set([
    'arcsin', 'arccos', 'arctan', 'asinh', 'acosh', 'atanh',
    'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinc',
    'log10', 'log2', 'log', 'lg', 'ln', 'exp',
    'sqrt', 'cbrt', 'root', 'abs', 'sign', 'sgn', 'floor', 'ceil', 'round',
    'max', 'min', 'pow', 'fact', 'nCr', 'nPr', 'gcd', 'lcm', 'deg', 'rad', 'mod', 'if'
  ]);

  const KNOWN_CONSTS = new Set(['pi', 'e', 'inf', 'oo']);
  const GREEK_VARS = new Set([
    'theta', 'phi', 'varphi', 'rho', 'lambda', 'alpha', 'beta', 'gamma',
    'delta', 'epsilon', 'omega', 'sigma', 'tau', 'mu', 'nu', 'xi', 'eta', 'zeta'
  ]);

  const MULTI_CHAR_IDENTS = Array.from(
    new Set([...KNOWN_FUNCS, ...KNOWN_CONSTS, ...GREEK_VARS, 'mod'])
  ).sort((a, b) => b.length - a.length);

  // Normalize natural human math input, Unicode symbols, Chinese aliases & LaTeX snippets
  function normalizeInput(raw) {
    if (typeof raw !== 'string') return '';
    let s = raw.trim();
    const replacements = [
      [/×/g, '*'],
      [/·/g, '*'],
      [/÷/g, '/'],
      [/[−–—]/g, '-'],
      [/（/g, '('],
      [/）/g, ')'],
      [/【/g, '('],
      [/】/g, ')'],
      [/，/g, ','],
      [/：/g, ':'],
      [/？/g, '?'],
      [/≤/g, '<='],
      [/≥/g, '>='],
      [/≠/g, '!='],
      // Chinese natural aliases
      [/立方根/g, 'cbrt'],
      [/三次根号/g, 'cbrt'],
      [/平方根/g, 'sqrt'],
      [/根号/g, 'sqrt'],
      [/绝对值/g, 'abs'],
      [/圆周率/g, 'pi'],
      [/正无穷/g, 'inf'],
      [/负无穷/g, '-inf'],
      [/无穷大/g, 'inf'],
      [/无穷/g, 'inf'],
      [/自然对数/g, 'ln'],
      [/对数/g, 'log'],
      // Natural Unicode math symbols
      [/π/g, 'pi'],
      [/θ/g, 'theta'],
      [/[φϕ]/g, 'phi'],
      [/ρ/g, 'rho'],
      [/λ/g, 'lambda'],
      [/α/g, 'alpha'],
      [/β/g, 'beta'],
      [/γ/g, 'gamma'],
      [/ω/g, 'omega'],
      [/∞/g, 'inf'],
      [/⁰/g, '^0'],
      [/¹/g, '^1'],
      [/²/g, '^2'],
      [/³/g, '^3'],
      [/⁴/g, '^4'],
      [/⁵/g, '^5'],
      [/⁶/g, '^6'],
      [/⁷/g, '^7'],
      [/⁸/g, '^8'],
      [/⁹/g, '^9'],
      [/∛\s*\(/g, 'cbrt('],
      [/∛([a-zA-Z0-9_.]+)/g, 'cbrt($1)'],
      [/∜\s*\(/g, 'root(4,'],
      [/√\s*\(/g, 'sqrt('],
      [/√([a-zA-Z0-9_.]+)/g, 'sqrt($1)'],
      // Chinese modulo & percent aliases
      [/取余/g, ' mod '],
      [/％/g, '%'],
      [/\\bmod\b/g, ' mod '],
      [/\\lg\b/g, 'lg'],
      // Combinatorics shorthand C(n,k), A(n,k) -> nCr(n,k), nPr(n,k)
      [/\bC\s*\(/g, 'nCr('],
      [/\bA\s*\(/g, 'nPr('],
      // LaTeX snippets
      [/\\cdot/g, '*'],
      [/\\times/g, '*'],
      [/\\div/g, '/'],
      [/\\pi/g, 'pi'],
      [/\\theta/g, 'theta'],
      [/\\varphi/g, 'phi'],
      [/\\phi/g, 'phi'],
      [/\\rho/g, 'rho'],
      [/\\lambda/g, 'lambda'],
      [/\\infty/g, 'inf'],
      [/\\sin/g, 'sin'],
      [/\\cos/g, 'cos'],
      [/\\tan/g, 'tan'],
      [/\\cot/g, 'cot'],
      [/\\sec/g, 'sec'],
      [/\\csc/g, 'csc'],
      [/\\arcsin/g, 'arcsin'],
      [/\\arccos/g, 'arccos'],
      [/\\arctan/g, 'arctan'],
      [/\\sinh/g, 'sinh'],
      [/\\cosh/g, 'cosh'],
      [/\\tanh/g, 'tanh'],
      [/\\ln/g, 'ln'],
      [/\\log/g, 'log'],
      [/\\exp/g, 'exp'],
      [/\\sqrt/g, 'sqrt'],
      [/\\left/g, ''],
      [/\\right/g, ''],
      [/\*\*/g, '^']
    ];
    for (const [re, rep] of replacements) {
      s = s.replace(re, rep);
    }
    s = convertLatexFracs(s);
    s = s.replace(/\{/g, '(').replace(/\}/g, ')');
    return s;
  }

  function convertLatexFracs(str) {
    let s = str;
    let safety = 0;
    while (s.includes('\\frac') && safety++ < 25) {
      const idx = s.indexOf('\\frac');
      let i = idx + 5;
      while (i < s.length && s[i] === ' ') i++;
      if (s[i] !== '{') break;
      const g1 = readBracedGroup(s, i);
      if (!g1) break;
      i = g1.end;
      while (i < s.length && s[i] === ' ') i++;
      if (s[i] !== '{') break;
      const g2 = readBracedGroup(s, i);
      if (!g2) break;
      s = s.slice(0, idx) + '((' + g1.content + ')/(' + g2.content + '))' + s.slice(g2.end);
    }
    return s;
  }

  function readBracedGroup(str, startIdx) {
    if (str[startIdx] !== '{') return null;
    let depth = 0;
    for (let i = startIdx; i < str.length; i++) {
      if (str[i] === '{') depth++;
      else if (str[i] === '}') {
        depth--;
        if (depth === 0) return { content: str.slice(startIdx + 1, i), end: i + 1 };
      }
    }
    return null;
  }

  function splitIdentWord(word) {
    const out = [];
    let i = 0;
    while (i < word.length) {
      const subMatch = word.slice(i).match(/^([a-zA-Z]_[a-zA-Z0-9]+)/);
      if (subMatch) {
        out.push(subMatch[1]);
        i += subMatch[1].length;
        continue;
      }
      let matched = null;
      const rest = word.slice(i);
      for (const kw of MULTI_CHAR_IDENTS) {
        if (rest.startsWith(kw)) {
          matched = kw;
          break;
        }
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

  function classifyWord(w) {
    if (w === 'mod' || w === 'MOD') return { type: 'op', value: 'mod' };
    if (w === 'and' || w === 'AND') return { type: 'logic', value: '&&' };
    if (w === 'or' || w === 'OR') return { type: 'logic', value: '||' };
    if (w === 'NaN' || w === 'undef') return { type: 'const', value: 'undef' };
    if (KNOWN_FUNCS.has(w)) return { type: 'fn', value: w };
    if (w === 'oo' || w === 'inf') return { type: 'const', value: 'inf' };
    if (w === 'pi' || w === 'e') return { type: 'const', value: w };
    if (w === 'varphi') return { type: 'var', value: 'phi' };
    return { type: 'var', value: w };
  }

  // Scientific notation scanner:
  // - Uppercase E (1E-5, 2E+1, 1E5): ALWAYS scientific notation.
  // - Unsigned lowercase e (1e5, 2e3, 1.5e2): ALWAYS scientific notation (nobody writes 1e5 for 1*e*5).
  // - Decimal mantissa with lowercase e (1.5e-2, 1.5e+2, 3.2e-1): ALWAYS scientific notation.
  // - Negative exponent >= 2 (1e-2, 2e-3, 1e-5): ALWAYS scientific notation.
  // - Positive exponent >= 2 with mantissa '1' or exp >= 3 (1e+2, 2e+6): scientific notation.
  // - Ambiguous algebraic forms like 2e+1 / 2e-1 (or spaced 2e + 1 / 2e - 3): Euler's constant e!
  function scanSciExpEnd(s, numStart, eIdx) {
    if (eIdx >= s.length) return eIdx;
    const ch = s[eIdx];
    if (ch !== 'e' && ch !== 'E') return eIdx;
    if (eIdx + 1 >= s.length) return eIdx;
    const next = s[eIdx + 1];
    const hasSign = next === '+' || next === '-';
    const dStart = hasSign ? eIdx + 2 : eIdx + 1;
    if (dStart >= s.length || !/[0-9]/.test(s[dStart])) return eIdx;
    let dEnd = dStart;
    while (dEnd < s.length && /[0-9]/.test(s[dEnd])) dEnd++;
    if (ch === 'E') return dEnd;
    if (!hasSign) return dEnd;
    const mantissa = s.slice(numStart, eIdx);
    const expVal = parseInt(s.slice(dStart, dEnd), 10);
    if (mantissa.includes('.')) return dEnd;
    if (next === '-' && expVal >= 2) return dEnd;
    if (next === '+' && (expVal >= 3 || (mantissa === '1' && expVal >= 2))) return dEnd;
    return eIdx;
  }

  function tokenize(input) {
    const s = normalizeInput(input);
    const rawTokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let j = i;
        let hasDot = false;
        while (j < s.length && (/[0-9]/.test(s[j]) || (s[j] === '.' && !hasDot))) {
          if (s[j] === '.') hasDot = true;
          j++;
        }
        j = scanSciExpEnd(s, i, j);
        const numStr = s.slice(i, j);
        const val = parseFloat(numStr);
        if (isNaN(val)) throw new MathSyntaxError('无效数字: ' + numStr);
        rawTokens.push({ type: 'num', value: val, raw: numStr });
        i = j;
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let j = i;
        while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++;
        const word = s.slice(i, j);
        // Check if 'mod(' is used as function vs infix 'mod'
        let k = j;
        while (k < s.length && s[k] === ' ') k++;
        if ((word === 'mod' || word === 'MOD') && s[k] === '(') {
          rawTokens.push({ type: 'fn', value: 'mod' });
        } else if (word === 'mod' || word === 'MOD') {
          rawTokens.push({ type: 'op', value: 'mod' });
        } else if (word === 'and' || word === 'AND' || word === 'or' || word === 'OR' || word === 'NaN' || word === 'undef' || KNOWN_FUNCS.has(word) || KNOWN_CONSTS.has(word) || GREEK_VARS.has(word) || /^[a-zA-Z]_[a-zA-Z0-9]+$/.test(word)) {
          rawTokens.push(classifyWord(word));
        } else {
          const parts = splitIdentWord(word);
          for (const p of parts) {
            if (/^[0-9]+$/.test(p)) rawTokens.push({ type: 'num', value: Number(p), raw: p });
            else rawTokens.push(classifyWord(p));
          }
        }
        i = j;
        continue;
      }
      // Two-char comparison & logical operators for piecewise functions and chained inequalities
      const two = s.slice(i, i + 2);
      if (two === '&&' || two === '||') {
        rawTokens.push({ type: 'logic', value: two });
        i += 2;
        continue;
      }
      if (two === '<=' || two === '>=' || two === '==' || two === '!=') {
        rawTokens.push({ type: 'cmp', value: two });
        i += 2;
        continue;
      }
      if (ch === '<' || ch === '>') {
        rawTokens.push({ type: 'cmp', value: ch });
        i++;
        continue;
      }
      if ('+-*/^(),|!?:%°'.includes(ch)) {
        rawTokens.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      throw new MathSyntaxError('无法识别的符号: "' + ch + '"，请检查输入格式');
    }

    // Insert implicit multiplication tokens (never between fn^exp and its argument like sin^2(x) or sin²x!)
    const tokens = [];
    let fnPowState = 0; // 0=none, 1=saw fn^, 2=inside fn^(...)
    let fnPowDepth = 0;
    for (let k = 0; k < rawTokens.length; k++) {
      const cur = rawTokens[k];
      let suppressMul = false;
      if (fnPowState === 3) {
        suppressMul = true;
        fnPowState = 0;
      }
      if (tokens.length > 0 && !suppressMul) {
        const prev = tokens[tokens.length - 1];
        const prevEndsValue =
          prev.type === 'num' ||
          prev.type === 'var' ||
          prev.type === 'const' ||
          (prev.type === 'op' && (prev.value === ')' || prev.value === '!' || prev.value === '%' || prev.value === '°'));
        const curStartsValue =
          cur.type === 'num' ||
          cur.type === 'var' ||
          cur.type === 'const' ||
          cur.type === 'fn' ||
          (cur.type === 'op' && cur.value === '(');
        if (prevEndsValue && curStartsValue) {
          tokens.push({ type: 'op', value: '*' });
        }
      }
      // Track fn ^ <exp> state so we don't split sin^2(x) into sin^2*(x)
      if (fnPowState === 0 && cur.type === 'op' && cur.value === '^' && tokens.length > 0 && tokens[tokens.length - 1].type === 'fn') {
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

  function canonicalFn(name) {
    if (name === 'asin') return 'arcsin';
    if (name === 'acos') return 'arccos';
    if (name === 'atan') return 'arctan';
    if (name === 'sgn') return 'sign';
    if (name === 'lg') return 'log10';
    return name;
  }

  function parseExpr(input) {
    const tokens = tokenize(input);
    if (tokens.length === 0) throw new MathSyntaxError('表达式为空');
    let pos = 0;

    function peek() { return tokens[pos]; }
    function consume() { return tokens[pos++]; }

    // Ternary piecewise: cond ? expr1 : expr2
    function parseTernary() {
      let node = parseLogicOr();
      if (peek() && peek().type === 'op' && peek().value === '?') {
        consume();
        const tBranch = parseTernary();
        if (!peek() || peek().value !== ':') throw new MathSyntaxError('分段表达式缺少冒号 :');
        consume();
        const fBranch = parseTernary();
        return { type: 'ternary', cond: node, thenExpr: tBranch, elseExpr: fBranch };
      }
      return node;
    }

    function parseLogicOr() {
      let node = parseLogicAnd();
      while (peek() && peek().type === 'logic' && peek().value === '||') {
        consume();
        const right = parseLogicAnd();
        node = { type: 'logic', op: '||', left: node, right };
      }
      return node;
    }

    function parseLogicAnd() {
      let node = parseComparison();
      while (peek() && peek().type === 'logic' && peek().value === '&&') {
        consume();
        const right = parseComparison();
        node = { type: 'logic', op: '&&', left: node, right };
      }
      return node;
    }

    function parseComparison() {
      const first = parseAddSub();
      if (!(peek() && peek().type === 'cmp')) return first;
      const items = [first];
      const ops = [];
      while (peek() && peek().type === 'cmp') {
        ops.push(consume().value);
        items.push(parseAddSub());
      }
      if (ops.length === 1) return { type: 'cmp', op: ops[0], left: items[0], right: items[1] };
      // Chained comparison a op1 b op2 c -> (a op1 b) && (b op2 c)
      let acc = { type: 'cmp', op: ops[0], left: items[0], right: items[1] };
      for (let k = 1; k < ops.length; k++) {
        acc = { type: 'logic', op: '&&', left: acc, right: { type: 'cmp', op: ops[k], left: cloneAST(items[k]), right: items[k + 1] } };
      }
      return acc;
    }

    function parseAddSub() {
      let node = parseMulDiv();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseMulDiv() {
      let node = parseUnary();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === 'mod')) {
        const op = consume().value;
        const right = parseUnary();
        node = { type: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const arg = parseUnary();
        return op === '+' ? arg : { type: 'unary', op: '-', arg };
      }
      return parsePower();
    }

    function parsePower() {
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
        if (op === '!') node = { type: 'fn', name: 'fact', args: [node] };
        else if (op === '%') node = { type: 'percent', arg: node };
        else if (op === '°') node = { type: 'deg', arg: node };
      }
      return node;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new MathSyntaxError('表达式不完整，请补全数字或右括号');
      if (tok.type === 'num') { consume(); return { type: 'num', value: tok.value, raw: tok.raw }; }
      if (tok.type === 'const') { consume(); return { type: 'const', name: tok.value }; }
      if (tok.type === 'var') { consume(); return { type: 'var', name: tok.value }; }
      if (tok.type === 'fn') {
        const name = consume().value;
        let fnPower = null;
        if (peek() && peek().type === 'op' && peek().value === '^') {
          consume();
          fnPower = parsePrimary();
        }
        let args = [];
        if (peek() && peek().type === 'op' && peek().value === '(') {
          consume();
          if (!(peek() && peek().type === 'op' && peek().value === ')')) {
            args.push(parseTernary());
            while (peek() && peek().type === 'op' && peek().value === ',') {
              consume();
              args.push(parseTernary());
            }
          }
          if (!peek() || peek().value !== ')') throw new MathSyntaxError('函数 ' + name + ' 缺少右括号 )');
          consume();
        } else {
          args.push(parsePower());
        }
        const fnNode = { type: 'fn', name: canonicalFn(name), args };
        if (fnPower) return { type: 'bin', op: '^', left: fnNode, right: fnPower };
        return fnNode;
      }
      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const inner = parseTernary();
        if (!peek() || peek().value !== ')') throw new MathSyntaxError('缺少右括号 )');
        consume();
        return inner;
      }
      if (tok.type === 'op' && tok.value === '|') {
        consume();
        const inner = parseAddSub();
        if (!peek() || peek().value !== '|') throw new MathSyntaxError('绝对值符号 | 未闭合');
        consume();
        return { type: 'fn', name: 'abs', args: [inner] };
      }
      throw new MathSyntaxError('意外的符号: ' + (tok.value || tok.type));
    }

    const ast = parseTernary();
    if (pos < tokens.length) {
      throw new MathSyntaxError('表达式末尾有多余符号: ' + (tokens[pos].value || tokens[pos].raw));
    }
    return ast;
  }

  function cloneAST(n) {
    if (!n) return n;
    if (n.type === 'num') return { type: 'num', value: n.value, raw: n.raw };
    if (n.type === 'const') return { type: 'const', name: n.name };
    if (n.type === 'var') return { type: 'var', name: n.name };
    if (n.type === 'unary') return { type: 'unary', op: n.op, arg: cloneAST(n.arg) };
    if (n.type === 'percent' || n.type === 'deg') return { type: n.type, arg: cloneAST(n.arg) };
    if (n.type === 'bin' || n.type === 'cmp' || n.type === 'logic') return { type: n.type, op: n.op, left: cloneAST(n.left), right: cloneAST(n.right) };
    if (n.type === 'ternary') return { type: 'ternary', cond: cloneAST(n.cond), thenExpr: cloneAST(n.thenExpr), elseExpr: cloneAST(n.elseExpr) };
    if (n.type === 'fn') return { type: 'fn', name: n.name, args: n.args.map(cloneAST) };
    return n;
  }

  function astEquals(a, b) {
    if (!a || !b || a.type !== b.type) return false;
    switch (a.type) {
      case 'num': return Math.abs(a.value - b.value) < 1e-12;
      case 'const': return a.name === b.name;
      case 'var': return a.name === b.name;
      case 'unary': return a.op === b.op && astEquals(a.arg, b.arg);
      case 'percent':
      case 'deg': return astEquals(a.arg, b.arg);
      case 'cmp':
      case 'logic':
        return a.op === b.op && astEquals(a.left, b.left) && astEquals(a.right, b.right);
      case 'ternary':
        return astEquals(a.cond, b.cond) && astEquals(a.thenExpr, b.thenExpr) && astEquals(a.elseExpr, b.elseExpr);
      case 'bin':
        if (a.op !== b.op) return false;
        if (astEquals(a.left, b.left) && astEquals(a.right, b.right)) return true;
        if ((a.op === '+' || a.op === '*') && astEquals(a.left, b.right) && astEquals(a.right, b.left)) return true;
        return false;
      case 'fn':
        return a.name === b.name && a.args.length === b.args.length && a.args.every((arg, i) => astEquals(arg, b.args[i]));
      default: return false;
    }
  }

  function hasVar(node, varName) {
    if (!node) return false;
    if (node.type === 'var') return varName ? node.name === varName : true;
    if (node.type === 'unary' || node.type === 'percent' || node.type === 'deg') return hasVar(node.arg, varName);
    if (node.type === 'bin' || node.type === 'cmp' || node.type === 'logic') return hasVar(node.left, varName) || hasVar(node.right, varName);
    if (node.type === 'ternary') return hasVar(node.cond, varName) || hasVar(node.thenExpr, varName) || hasVar(node.elseExpr, varName);
    if (node.type === 'fn') return node.args.some(a => hasVar(a, varName));
    return false;
  }

  function collectVars(node, set) {
    set = set || new Set();
    if (!node) return set;
    if (node.type === 'var') set.add(node.name);
    else if (node.type === 'unary' || node.type === 'percent' || node.type === 'deg') collectVars(node.arg, set);
    else if (node.type === 'bin' || node.type === 'cmp' || node.type === 'logic') { collectVars(node.left, set); collectVars(node.right, set); }
    else if (node.type === 'ternary') { collectVars(node.cond, set); collectVars(node.thenExpr, set); collectVars(node.elseExpr, set); }
    else if (node.type === 'fn') node.args.forEach(a => collectVars(a, set));
    return set;
  }

  function substitute(node, varName, replacement) {
    if (!node) return node;
    if (node.type === 'var' && node.name === varName) return cloneAST(replacement);
    if (node.type === 'unary') return { type: 'unary', op: node.op, arg: substitute(node.arg, varName, replacement) };
    if (node.type === 'percent' || node.type === 'deg') return { type: node.type, arg: substitute(node.arg, varName, replacement) };
    if (node.type === 'bin' || node.type === 'cmp' || node.type === 'logic') return {
      type: node.type, op: node.op,
      left: substitute(node.left, varName, replacement),
      right: substitute(node.right, varName, replacement)
    };
    if (node.type === 'ternary') return {
      type: 'ternary',
      cond: substitute(node.cond, varName, replacement),
      thenExpr: substitute(node.thenExpr, varName, replacement),
      elseExpr: substitute(node.elseExpr, varName, replacement)
    };
    if (node.type === 'fn') return {
      type: 'fn', name: node.name,
      args: node.args.map(a => substitute(a, varName, replacement))
    };
    return cloneAST(node);
  }

  function factorial(n) {
    if (!Number.isFinite(n) || n < 0 || n > 170) return NaN;
    if (!Number.isInteger(n)) return gammaLanczos(n + 1);
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  function gammaLanczos(z) {
    const p = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaLanczos(1 - z));
    z -= 1;
    let x = 0.99999999999980993;
    for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
    const t = z + p.length - 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
  }

  function gcdNum(a, b) {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b !== 0) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  // Real odd-denominator power helper: (-8)^(1/3) = -2, (-8)^(2/3) = 4
  function realPower(l, r) {
    if (l < 0 && !Number.isInteger(r)) {
      for (let q = 3; q <= 99; q += 2) {
        const p = Math.round(r * q);
        if (Math.abs(r - p / q) < 1e-10 && gcdNum(p, q) === 1) {
          const mag = Math.pow(-l, r);
          return Math.abs(p) % 2 === 1 ? -mag : mag;
        }
      }
    }
    return Math.pow(l, r);
  }

  function mathMod(a, b) {
    if (b === 0) return NaN;
    const r = a - b * Math.floor(a / b);
    return Math.abs(r) < 1e-12 || Math.abs(r - Math.abs(b)) < 1e-12 ? 0 : r;
  }

  function cleanZero(v) {
    return Number.isFinite(v) && Math.abs(v) < 1e-14 ? 0 : v;
  }

  function evalAST(node, scope, opts) {
    scope = scope || {};
    const angleMode = (opts && opts.angleMode) || 'RAD';
    const isDeg = angleMode === 'DEG';
    const toRad = x => (isDeg ? x * Math.PI / 180 : x);
    const fromRad = x => (isDeg ? x * 180 / Math.PI : x);

    switch (node.type) {
      case 'num': return node.value;
      case 'const':
        if (node.name === 'pi') return Math.PI;
        if (node.name === 'e') return Math.E;
        if (node.name === 'inf') return Infinity;
        return NaN;
      case 'var':
        return Object.prototype.hasOwnProperty.call(scope, node.name) ? scope[node.name] : NaN;
      case 'unary': {
        const v = evalAST(node.arg, scope, opts);
        return node.op === '-' ? -v : v;
      }
      case 'percent': {
        return evalAST(node.arg, scope, opts) / 100;
      }
      case 'deg': {
        const v = evalAST(node.arg, scope, opts);
        return isDeg ? v : v * Math.PI / 180;
      }
      case 'cmp': {
        const l = evalAST(node.left, scope, opts), r = evalAST(node.right, scope, opts);
        if (node.op === '<') return l < r ? 1 : 0;
        if (node.op === '<=') return l <= r ? 1 : 0;
        if (node.op === '>') return l > r ? 1 : 0;
        if (node.op === '>=') return l >= r ? 1 : 0;
        if (node.op === '==') return Math.abs(l - r) < 1e-10 ? 1 : 0;
        if (node.op === '!=') return Math.abs(l - r) >= 1e-10 ? 1 : 0;
        return 0;
      }
      case 'logic': {
        const l = evalAST(node.left, scope, opts);
        if (node.op === '&&') return l ? (evalAST(node.right, scope, opts) ? 1 : 0) : 0;
        if (node.op === '||') return l ? 1 : (evalAST(node.right, scope, opts) ? 1 : 0);
        return 0;
      }
      case 'ternary': {
        const c = evalAST(node.cond, scope, opts);
        return c ? evalAST(node.thenExpr, scope, opts) : evalAST(node.elseExpr, scope, opts);
      }
      case 'bin': {
        const l = evalAST(node.left, scope, opts);
        // Calculator-style contextual percent: 100 + 15% = 115, 100 - 15% = 85
        // While 50% + 25% = 0.75 (both operands are percent)
        if ((node.op === '+' || node.op === '-') && node.right.type === 'percent' && node.left.type !== 'percent') {
          const pct = evalAST(node.right.arg, scope, opts) / 100;
          return node.op === '+' ? l * (1 + pct) : l * (1 - pct);
        }
        const r = evalAST(node.right, scope, opts);
        switch (node.op) {
          case '+': return l + r;
          case '-': return l - r;
          case '*': return l * r;
          case '/': return l / r;
          case 'mod': return mathMod(l, r);
          case '^': return realPower(l, r);
        }
        return NaN;
      }
      case 'fn': {
        if (!node.args || node.args.length === 0) throw new MathSyntaxError('函数 ' + node.name + ' 缺少参数，请填入方框内容');
        const a = node.args.map(arg => evalAST(arg, scope, opts));
        const x = a[0];
        switch (node.name) {
          case 'sin': return cleanZero(Math.sin(toRad(x)));
          case 'cos': return cleanZero(Math.cos(toRad(x)));
          case 'tan': {
            const rad = toRad(x);
            if (Math.abs(Math.cos(rad)) < 1e-14) return NaN;
            return cleanZero(Math.tan(rad));
          }
          case 'cot': {
            const rad = toRad(x);
            if (Math.abs(Math.sin(rad)) < 1e-14) return NaN;
            return cleanZero(Math.cos(rad) / Math.sin(rad));
          }
          case 'sec': {
            const c = Math.cos(toRad(x));
            return Math.abs(c) < 1e-14 ? NaN : 1 / c;
          }
          case 'csc': {
            const s = Math.sin(toRad(x));
            return Math.abs(s) < 1e-14 ? NaN : 1 / s;
          }
          case 'sinc': return Math.abs(x) < 1e-10 ? 1 : Math.sin(x) / x;
          case 'arcsin': return cleanZero(fromRad(Math.asin(x)));
          case 'arccos': return cleanZero(fromRad(Math.acos(x)));
          case 'arctan': return cleanZero(fromRad(Math.atan(x)));
          case 'sinh': return Math.sinh(x);
          case 'cosh': return Math.cosh(x);
          case 'tanh': return Math.tanh(x);
          case 'asinh': return Math.asinh(x);
          case 'acosh': return Math.acosh(x);
          case 'atanh': return Math.atanh(x);
          case 'ln': return Math.log(x);
          case 'log': return a.length === 2 ? Math.log(a[1]) / Math.log(a[0]) : Math.log10(x);
          case 'lg':
          case 'log10': return Math.log10(x);
          case 'log2': return Math.log2(x);
          case 'exp': return Math.exp(x);
          case 'sqrt': return Math.sqrt(x);
          case 'cbrt': return Math.cbrt(x);
          case 'root': {
            const n = a[0], val = a[1];
            if (val < 0 && Number.isInteger(n) && Math.abs(n % 2) === 1) return -Math.pow(-val, 1 / n);
            return Math.pow(val, 1 / n);
          }
          case 'abs': return Math.abs(x);
          case 'sign': return Math.sign(x);
          case 'floor': return Math.floor(x);
          case 'ceil': return Math.ceil(x);
          case 'round': return Math.round(x);
          case 'max': return Math.max(...a);
          case 'min': return Math.min(...a);
          case 'pow': return realPower(a[0], a[1]);
          case 'fact': return factorial(x);
          case 'nCr': return Math.round(factorial(a[0]) / (factorial(a[1]) * factorial(a[0] - a[1])));
          case 'nPr': return Math.round(factorial(a[0]) / factorial(a[0] - a[1]));
          case 'gcd': return gcdNum(a[0], a[1]);
          case 'lcm': return Math.abs(Math.round(a[0] * a[1])) / gcdNum(a[0], a[1]);
          case 'mod': return mathMod(a[0], a[1]);
          case 'deg': return x * 180 / Math.PI;
          case 'rad': return x * Math.PI / 180;
          case 'if': return a[0] ? a[1] : a[2];
          default: return NaN;
        }
      }
      default: return NaN;
    }
  }

  // Exact BigInt rational evaluator for pure rational arithmetic (1/7 + 1/13 + 1/17 = 431/1547!)
  function evalExactRational(node, scope, opts) {
    const angleMode = (opts && opts.angleMode) || 'RAD';
    const isDeg = angleMode === 'DEG';
    let hasDecimal = false;

    function bigFact(n) {
      let r = 1n;
      for (let i = 2n; i <= n; i++) r *= i;
      return r;
    }

    function exactTrigDeg(fnName, degFrac) {
      if (degFrac.d !== 1n) return null;
      let d = Number(((degFrac.n % 360n) + 360n) % 360n);
      if (fnName === 'sin') {
        if (d === 0 || d === 180) return new Frac(0n, 1n);
        if (d === 30 || d === 150) return new Frac(1n, 2n);
        if (d === 90) return new Frac(1n, 1n);
        if (d === 210 || d === 330) return new Frac(-1n, 2n);
        if (d === 270) return new Frac(-1n, 1n);
      } else if (fnName === 'cos') {
        if (d === 0) return new Frac(1n, 1n);
        if (d === 60 || d === 300) return new Frac(1n, 2n);
        if (d === 90 || d === 270) return new Frac(0n, 1n);
        if (d === 120 || d === 240) return new Frac(-1n, 2n);
        if (d === 180) return new Frac(-1n, 1n);
      } else if (fnName === 'tan') {
        if (d === 0 || d === 180) return new Frac(0n, 1n);
        if (d === 45 || d === 225) return new Frac(1n, 1n);
        if (d === 135 || d === 315) return new Frac(-1n, 1n);
      }
      return null;
    }

    function walk(n) {
      if (!n) return null;
      if (n.type === 'num') {
        const raw = n.raw !== undefined ? String(n.raw) : String(n.value);
        if (raw.includes('.') || /[eE]/.test(raw)) hasDecimal = true;
        return Frac.parse(raw);
      }
      if (n.type === 'const') return null;
      if (n.type === 'var') {
        if (scope && Object.prototype.hasOwnProperty.call(scope, n.name)) {
          const v = scope[n.name];
          if (v instanceof Frac) return v;
          if (typeof v === 'number' && Number.isInteger(v)) return new Frac(BigInt(v), 1n);
        }
        return null;
      }
      if (n.type === 'unary') {
        const a = walk(n.arg);
        if (!a) return null;
        return n.op === '-' ? a.neg() : a;
      }
      if (n.type === 'percent') {
        const a = walk(n.arg);
        if (!a) return null;
        return a.div(new Frac(100n, 1n));
      }
      if (n.type === 'deg') {
        if (!isDeg) return null;
        return walk(n.arg);
      }
      if (n.type === 'bin') {
        const l = walk(n.left);
        if (!l) return null;
        if ((n.op === '+' || n.op === '-') && n.right.type === 'percent' && n.left.type !== 'percent') {
          const p = walk(n.right.arg);
          if (!p) return null;
          const factor = new Frac(1n, 1n)[n.op === '+' ? 'add' : 'sub'](p.div(new Frac(100n, 1n)));
          return l.mul(factor);
        }
        const r = walk(n.right);
        if (!r) return null;
        if (n.op === '+') return l.add(r);
        if (n.op === '-') return l.sub(r);
        if (n.op === '*') return l.mul(r);
        if (n.op === '/') {
          if (r.isZero()) throw new MathDomainError('除数不能为 0');
          return l.div(r);
        }
        if (n.op === 'mod') {
          if (r.isZero()) throw new MathDomainError('取余的除数不能为 0');
          if (l.isInt() && r.isInt()) {
            const b = r.n;
            const ab = b < 0n ? -b : b;
            let rem = l.n % ab;
            if (rem < 0n) rem += ab;
            return new Frac(rem, 1n);
          }
          return null;
        }
        if (n.op === '^') {
          if (r.isInt()) {
            const k = Number(r.n);
            if (Math.abs(k) <= 40) {
              if (k < 0 && l.isZero()) throw new MathDomainError('0 的负次幂无定义');
              return l.powInt(k);
            }
          }
          return null;
        }
        return null;
      }
      if (n.type === 'fn') {
        // Special exact trig for explicit ° (even in RAD mode!) or DEG mode
        if ((n.name === 'sin' || n.name === 'cos' || n.name === 'tan') && n.args.length === 1) {
          if (n.args[0].type === 'deg') {
            const df = walk(n.args[0].arg);
            if (df) return exactTrigDeg(n.name, df);
          } else if (isDeg) {
            const df = walk(n.args[0]);
            if (df) return exactTrigDeg(n.name, df);
          }
          return null;
        }
        if ((n.name === 'arcsin' || n.name === 'arccos' || n.name === 'arctan') && isDeg && n.args.length === 1) {
          const a = walk(n.args[0]);
          if (!a) return null;
          if (n.name === 'arcsin') {
            if (a.isZero()) return new Frac(0n, 1n);
            if (a.eq(new Frac(1n, 2n))) return new Frac(30n, 1n);
            if (a.eq(new Frac(-1n, 2n))) return new Frac(-30n, 1n);
            if (a.isOne()) return new Frac(90n, 1n);
            if (a.eq(new Frac(-1n, 1n))) return new Frac(-90n, 1n);
          } else if (n.name === 'arccos') {
            if (a.isOne()) return new Frac(0n, 1n);
            if (a.eq(new Frac(1n, 2n))) return new Frac(60n, 1n);
            if (a.isZero()) return new Frac(90n, 1n);
            if (a.eq(new Frac(-1n, 2n))) return new Frac(120n, 1n);
            if (a.eq(new Frac(-1n, 1n))) return new Frac(180n, 1n);
          } else if (n.name === 'arctan') {
            if (a.isZero()) return new Frac(0n, 1n);
            if (a.isOne()) return new Frac(45n, 1n);
            if (a.eq(new Frac(-1n, 1n))) return new Frac(-45n, 1n);
          }
          return null;
        }
        const args = n.args.map(walk);
        if (args.some(a => !a)) return null;
        if (n.name === 'abs') return args[0].abs();
        if (n.name === 'fact' && args[0].isInt() && args[0].n >= 0n && args[0].n <= 40n) {
          return new Frac(bigFact(args[0].n), 1n);
        }
        if ((n.name === 'nCr' || n.name === 'nPr') && args.length === 2 && args[0].isInt() && args[1].isInt()) {
          const nn = args[0].n, kk = args[1].n;
          if (nn >= 0n && nn <= 40n && kk >= 0n && kk <= nn) {
            const p = bigFact(nn) / bigFact(nn - kk);
            return new Frac(n.name === 'nCr' ? p / bigFact(kk) : p, 1n);
          }
        }
        if (n.name === 'gcd' && args.length === 2 && args[0].isInt() && args[1].isInt()) {
          return new Frac(bigGcd(args[0].n, args[1].n), 1n);
        }
        if (n.name === 'lcm' && args.length === 2 && args[0].isInt() && args[1].isInt()) {
          const g = bigGcd(args[0].n, args[1].n);
          return new Frac(bigAbs(args[0].n * args[1].n) / g, 1n);
        }
        if (n.name === 'mod' && args.length === 2 && args[0].isInt() && args[1].isInt() && !args[1].isZero()) {
          const ab = bigAbs(args[1].n);
          let rem = args[0].n % ab;
          if (rem < 0n) rem += ab;
          return new Frac(rem, 1n);
        }
        if ((n.name === 'log10' || n.name === 'lg' || n.name === 'log2' || n.name === 'log') && args.length >= 1) {
          const base = n.name === 'log2' ? 2 : (n.name === 'log' && args.length === 2 ? args[0].toFloat() : 10);
          const val = (n.name === 'log' && args.length === 2 ? args[1] : args[0]).toFloat();
          if (base > 0 && base !== 1 && val > 0) {
            const lgv = Math.log(val) / Math.log(base);
            const r = Math.round(lgv);
            if (Math.abs(lgv - r) < 1e-11 && Math.abs(r) <= 15) {
              const bf = n.name === 'log2' ? new Frac(2n, 1n) : (n.name === 'log' && args.length === 2 ? args[0] : new Frac(10n, 1n));
              const vf = n.name === 'log' && args.length === 2 ? args[1] : args[0];
              if (bf.powInt(r).eq(vf)) return new Frac(BigInt(r), 1n);
            }
          }
          return null;
        }
        if (n.name === 'sqrt' && !args[0].isNeg()) {
          const rn = Math.round(Math.sqrt(Number(args[0].n)));
          const rd = Math.round(Math.sqrt(Number(args[0].d)));
          if (BigInt(rn) * BigInt(rn) === args[0].n && BigInt(rd) * BigInt(rd) === args[0].d) {
            return new Frac(BigInt(rn), BigInt(rd));
          }
          return null;
        }
        return null;
      }
      return null;
    }

    const res = walk(node);
    if (!res) return null;
    return { frac: res, hasDecimal };
  }

  function compileAST(ast) {
    return function (scope) { return evalAST(ast, scope); };
  }

  const N = v => ({ type: 'num', value: v });
  const V = name => ({ type: 'var', name });
  const C = name => ({ type: 'const', name });
  const B = (op, left, right) => ({ type: 'bin', op, left, right });
  const U = arg => ({ type: 'unary', op: '-', arg });
  const F = (name, ...args) => ({ type: 'fn', name, args });

  function isInt(node) { return node && node.type === 'num' && Number.isInteger(node.value); }
  function isNum(node, val) {
    if (!node || node.type !== 'num') return false;
    return val === undefined ? true : Math.abs(node.value - val) < 1e-12;
  }

  function simplify(ast) {
    let cur = cloneAST(ast);
    for (let pass = 0; pass < 8; pass++) {
      const next = simplifyOnce(cur);
      if (astEquals(cur, next)) return next;
      cur = next;
    }
    return cur;
  }

  function splitCoeff(node) {
    if (node.type === 'num') return { coeff: node.value, base: null };
    if (node.type === 'unary' && node.op === '-') {
      const inner = splitCoeff(node.arg);
      return { coeff: -inner.coeff, base: inner.base };
    }
    if (node.type === 'bin' && node.op === '*') {
      if (node.left.type === 'num') return { coeff: node.left.value, base: node.right };
      if (node.right.type === 'num') return { coeff: node.right.value, base: node.left };
    }
    return { coeff: 1, base: node };
  }

  function simplifyOnce(node) {
    if (!node) return node;
    if (node.type === 'num') {
      if (Object.is(node.value, -0)) return N(0);
      if (node.value < 0) return U(N(-node.value));
      return node;
    }
    if (node.type === 'const' || node.type === 'var' || node.type === 'cmp' || node.type === 'logic') return node;
    if (node.type === 'ternary') {
      return {
        type: 'ternary',
        cond: node.cond,
        thenExpr: simplifyOnce(node.thenExpr),
        elseExpr: simplifyOnce(node.elseExpr)
      };
    }
    if (node.type === 'percent' || node.type === 'deg') return { type: node.type, arg: simplifyOnce(node.arg) };

    if (node.type === 'unary') {
      const a = simplifyOnce(node.arg);
      if (node.op === '+') return a;
      if (isNum(a, 0)) return N(0);
      if (a.type === 'unary' && a.op === '-') return a.arg;
      if (a.type === 'bin' && a.op === '-') return B('-', a.right, a.left);
      return U(a);
    }

    if (node.type === 'fn') {
      const args = node.args.map(simplifyOnce);
      const a0 = args[0];
      if (node.name === 'exp') {
        if (isNum(a0, 0)) return N(1);
        if (isNum(a0, 1)) return C('e');
        if (a0.type === 'fn' && a0.name === 'ln') return a0.args[0];
        return B('^', C('e'), a0);
      }
      if (node.name === 'ln') {
        if (isNum(a0, 1)) return N(0);
        if (a0.type === 'const' && a0.name === 'e') return N(1);
        if (a0.type === 'bin' && a0.op === '^' && a0.left.type === 'const' && a0.left.name === 'e') return a0.right;
      }
      if (node.name === 'sqrt') {
        if (isNum(a0, 0)) return N(0);
        if (isNum(a0, 1)) return N(1);
        if (isInt(a0) && a0.value > 0) {
          const r = Math.round(Math.sqrt(a0.value));
          if (r * r === a0.value) return N(r);
          // Simplify integer square root: sqrt(8) -> 2*sqrt(2)
          let out = 1, inside = a0.value;
          for (let k = 2; k * k <= inside && k <= 1000; k++) {
            while (inside % (k * k) === 0) { out *= k; inside /= k * k; }
          }
          if (out > 1) return B('*', N(out), F('sqrt', N(inside)));
        }
      }
      if (node.name === 'sin') {
        if (isNum(a0, 0)) return N(0);
        if (a0.type === 'const' && a0.name === 'pi') return N(0);
        if (a0.type === 'unary' && a0.op === '-') return U(F('sin', a0.arg));
      }
      if (node.name === 'cos') {
        if (isNum(a0, 0)) return N(1);
        if (a0.type === 'const' && a0.name === 'pi') return U(N(1));
        if (a0.type === 'unary' && a0.op === '-') return F('cos', a0.arg);
      }
      if (node.name === 'tan') {
        if (isNum(a0, 0)) return N(0);
        if (a0.type === 'unary' && a0.op === '-') return U(F('tan', a0.arg));
      }
      if (node.name === 'abs') {
        if (a0.type === 'num') return N(Math.abs(a0.value));
        if (a0.type === 'unary' && a0.op === '-') return F('abs', a0.arg);
      }
      return { type: 'fn', name: node.name, args };
    }

    if (node.type === 'bin') {
      let l = simplifyOnce(node.left);
      let r = simplifyOnce(node.right);
      const op = node.op;

      if (op === '+') {
        if (isNum(l, 0)) return r;
        if (isNum(r, 0)) return l;
        if (l.type === 'num' && r.type === 'num') return simplifyOnce(N(l.value + r.value));
        if (r.type === 'unary' && r.op === '-') return simplifyOnce(B('-', l, r.arg));
        if (l.type === 'unary' && l.op === '-') return simplifyOnce(B('-', r, l.arg));
        const s1 = splitCoeff(l), s2 = splitCoeff(r);
        if (s1.base && s2.base && astEquals(s1.base, s2.base)) {
          const sum = s1.coeff + s2.coeff;
          if (Math.abs(sum) < 1e-12) return N(0);
          return simplifyOnce(B('*', N(sum), s1.base));
        }
        return B('+', l, r);
      }

      if (op === '-') {
        if (isNum(r, 0)) return l;
        if (isNum(l, 0)) return simplifyOnce(U(r));
        if (astEquals(l, r)) return N(0);
        if (l.type === 'num' && r.type === 'num') return simplifyOnce(N(l.value - r.value));
        if (r.type === 'unary' && r.op === '-') return simplifyOnce(B('+', l, r.arg));
        const s1 = splitCoeff(l), s2 = splitCoeff(r);
        if (s1.base && s2.base && astEquals(s1.base, s2.base)) {
          const diff = s1.coeff - s2.coeff;
          if (Math.abs(diff) < 1e-12) return N(0);
          return simplifyOnce(B('*', N(diff), s1.base));
        }
        return B('-', l, r);
      }

      if (op === '*') {
        if (isNum(l, 0) || isNum(r, 0)) return N(0);
        if (isNum(l, 1)) return r;
        if (isNum(r, 1)) return l;
        if (l.type === 'unary' && l.op === '-' && r.type === 'unary' && r.op === '-') return simplifyOnce(B('*', l.arg, r.arg));
        if (l.type === 'unary' && l.op === '-') return simplifyOnce(U(B('*', l.arg, r)));
        if (r.type === 'unary' && r.op === '-') return simplifyOnce(U(B('*', l, r.arg)));
        if (l.type === 'num' && r.type === 'num') return simplifyOnce(N(l.value * r.value));
        if (r.type === 'num' && l.type !== 'num') return simplifyOnce(B('*', r, l));
        if (l.type !== 'num' && r.type === 'bin' && r.op === '*' && r.left.type === 'num') {
          return simplifyOnce(B('*', r.left, B('*', l, r.right)));
        }
        if (l.type === 'num' && r.type === 'bin' && r.op === '*' && r.left.type === 'num') {
          return simplifyOnce(B('*', N(l.value * r.left.value), r.right));
        }
        if (l.type === 'bin' && l.op === '*' && l.left.type === 'num' && r.type === 'bin' && r.op === '*' && r.left.type === 'num') {
          return simplifyOnce(B('*', N(l.left.value * r.left.value), B('*', l.right, r.right)));
        }
        if (l.type === 'bin' && l.op === '/' && isNum(l.left, 1)) return simplifyOnce(B('/', r, l.right));
        if (r.type === 'bin' && r.op === '/' && isNum(r.left, 1)) return simplifyOnce(B('/', l, r.right));
        if (l.type === 'bin' && l.op === '/' && isInt(l.left) && isInt(l.right) && isInt(r)) {
          return simplifyOnce(B('/', N(l.left.value * r.value), l.right));
        }
        if (r.type === 'bin' && r.op === '/' && isInt(r.left) && isInt(r.right) && isInt(l)) {
          return simplifyOnce(B('/', N(l.value * r.left.value), r.right));
        }
        const baseExp = n => (n.type === 'bin' && n.op === '^') ? { b: n.left, e: n.right } : { b: n, e: N(1) };
        const p1 = baseExp(l), p2 = baseExp(r);
        if (astEquals(p1.b, p2.b) && p1.b.type !== 'num') {
          return simplifyOnce(B('^', p1.b, B('+', p1.e, p2.e)));
        }
        if (r.type === 'bin' && r.op === '*') {
          const prl = baseExp(r.left);
          if (astEquals(p1.b, prl.b) && p1.b.type !== 'num') {
            return simplifyOnce(B('*', B('^', p1.b, B('+', p1.e, prl.e)), r.right));
          }
        }
        if (l.type === 'bin' && l.op === '/' && astEquals(l.right, r)) return l.left;
        if (r.type === 'bin' && r.op === '/' && astEquals(r.right, l)) return r.left;
        return B('*', l, r);
      }

      if (op === '/') {
        if (isNum(l, 0)) return N(0);
        if (isNum(r, 1)) return l;
        if (astEquals(l, r)) return N(1);
        if (l.type === 'unary' && l.op === '-' && r.type === 'unary' && r.op === '-') return simplifyOnce(B('/', l.arg, r.arg));
        if (l.type === 'unary' && l.op === '-') return simplifyOnce(U(B('/', l.arg, r)));
        if (r.type === 'unary' && r.op === '-') return simplifyOnce(U(B('/', l, r.arg)));
        if (isInt(l) && isInt(r) && r.value !== 0) {
          if (l.value % r.value === 0) return N(l.value / r.value);
          const g = gcdNum(l.value, r.value);
          if (g > 1) return B('/', N(l.value / g), N(r.value / g));
          return B('/', l, r);
        }
        if (l.type === 'num' && r.type === 'num' && r.value !== 0) {
          const q = l.value / r.value;
          if (Number.isInteger(q)) return N(q);
          return B('/', l, r);
        }
        if (l.type === 'bin' && l.op === '*' && isInt(l.left) && isInt(r) && r.value !== 0) {
          const g = gcdNum(l.left.value, r.value);
          if (g > 1) return simplifyOnce(B('/', B('*', N(l.left.value / g), l.right), N(r.value / g)));
        }
        if (l.type === 'bin' && l.op === '/') return simplifyOnce(B('/', l.left, B('*', l.right, r)));
        if (r.type === 'bin' && r.op === '/') return simplifyOnce(B('/', B('*', l, r.right), r.left));
        return B('/', l, r);
      }

      if (op === '^') {
        if (isNum(r, 0)) return N(1);
        if (isNum(r, 1)) return l;
        if (isNum(l, 1)) return N(1);
        if (isNum(l, 0) && r.type === 'num' && r.value > 0) return N(0);
        if (isInt(l) && isInt(r) && r.value >= 0 && r.value <= 12) {
          const val = Math.pow(l.value, r.value);
          if (Math.abs(val) < 1e9) return N(val);
        }
        if (l.type === 'bin' && l.op === '^') return simplifyOnce(B('^', l.left, B('*', l.right, r)));
        if (r.type === 'unary' && r.op === '-' && isInt(r.arg)) return simplifyOnce(B('/', N(1), B('^', l, r.arg)));
        return B('^', l, r);
      }
      if (op === 'mod') {
        if (isInt(l) && isInt(r) && r.value !== 0) return N(mathMod(l.value, r.value));
        return B('mod', l, r);
      }
    }
    return node;
  }

  function formatNum(v) {
    if (!Number.isFinite(v)) return v > 0 ? '\\infty' : '-\\infty';
    if (Math.abs(v) < 1e-12) return '0';
    if (Number.isInteger(v)) return String(v);
    return String(Number(v.toPrecision(6)));
  }

  function astToString(node, parentPrec) {
    parentPrec = parentPrec || 0;
    if (!node) return '';
    switch (node.type) {
      case 'num': return formatNum(node.value);
      case 'const': return node.name === 'undef' ? 'NaN' : node.name;
      case 'var': return node.name;
      case 'unary': {
        const inner = astToString(node.arg, 3);
        const s = '-' + (node.arg.type === 'bin' && (node.arg.op === '+' || node.arg.op === '-') ? '(' + inner + ')' : inner);
        return parentPrec > 3 ? '(' + s + ')' : s;
      }
      case 'percent': return astToString(node.arg, 4) + '%';
      case 'deg': return astToString(node.arg, 4) + '°';
      case 'cmp': return astToString(node.left, 0) + ' ' + node.op + ' ' + astToString(node.right, 0);
      case 'logic': return '(' + astToString(node.left, 0) + ') ' + node.op + ' (' + astToString(node.right, 0) + ')';
      case 'ternary': return '(' + astToString(node.cond, 0) + ' ? ' + astToString(node.thenExpr, 0) + ' : ' + astToString(node.elseExpr, 0) + ')';
      case 'fn':
        return node.name + '(' + node.args.map(a => astToString(a, 0)).join(', ') + ')';
      case 'bin': {
        const prec = { '+': 1, '-': 1, '*': 2, '/': 2, 'mod': 2, '^': 4 }[node.op] || 0;
        const l = astToString(node.left, prec);
        const r = astToString(node.right, node.op === '^' ? prec : prec + (node.op === '-' || node.op === '/' || node.op === 'mod' ? 1 : 0));
        const sep = (node.op === '+' || node.op === '-' || node.op === 'mod') ? ' ' + node.op + ' ' : node.op;
        const res = l + sep + r;
        return prec < parentPrec ? '(' + res + ')' : res;
      }
      default: return '';
    }
  }

  const VAR_LATEX = {
    theta: '\\theta', phi: '\\varphi', varphi: '\\varphi', rho: '\\rho',
    lambda: '\\lambda', alpha: '\\alpha', beta: '\\beta', gamma: '\\gamma',
    delta: '\\delta', epsilon: '\\epsilon', omega: '\\omega', sigma: '\\sigma',
    tau: '\\tau', mu: '\\mu', nu: '\\nu', xi: '\\xi', eta: '\\eta', zeta: '\\zeta'
  };

  function astToLatex(node, parentPrec) {
    parentPrec = parentPrec || 0;
    if (!node) return '';
    switch (node.type) {
      case 'num': return formatNum(node.value);
      case 'const':
        if (node.name === 'pi') return '\\pi';
        if (node.name === 'inf') return '\\infty';
        if (node.name === 'undef') return '\\text{无定义}';
        return node.name;
      case 'var':
        if (VAR_LATEX[node.name]) return VAR_LATEX[node.name];
        if (node.name.includes('_')) {
          const [a, b] = node.name.split('_');
          return a + '_{' + b + '}';
        }
        return node.name;
      case 'unary': {
        const needsParen = node.arg.type === 'bin' && (node.arg.op === '+' || node.arg.op === '-');
        const inner = astToLatex(node.arg, 3);
        const s = '-' + (needsParen ? '\\left(' + inner + '\\right)' : inner);
        return parentPrec > 3 ? '\\left(' + s + '\\right)' : s;
      }
      case 'percent': {
        const inner = astToLatex(node.arg, 4);
        return (node.arg.type === 'bin' ? '\\left(' + inner + '\\right)' : inner) + '\\%';
      }
      case 'deg': {
        const inner = astToLatex(node.arg, 4);
        return (node.arg.type === 'bin' ? '\\left(' + inner + '\\right)' : inner) + '^{\\circ}';
      }
      case 'cmp': {
        const opMap = { '<=': '\\le', '>=': '\\ge', '!=': '\\ne', '==': '=' };
        return astToLatex(node.left, 0) + ' ' + (opMap[node.op] || node.op) + ' ' + astToLatex(node.right, 0);
      }
      case 'logic': {
        const opMap = { '<=': '\\le', '>=': '\\ge', '!=': '\\ne', '==': '=' };
        const chain = [];
        function grab(n) {
          if (n && n.type === 'logic' && n.op === '&&') return grab(n.left) && grab(n.right);
          if (n && n.type === 'cmp') { chain.push(n); return true; }
          return false;
        }
        if (node.op === '&&' && grab(node) && chain.length >= 2) {
          let ok = true;
          for (let k = 1; k < chain.length; k++) {
            if (!astEquals(chain[k - 1].right, chain[k].left)) { ok = false; break; }
          }
          if (ok) {
            let s = astToLatex(chain[0].left, 0);
            for (const c of chain) s += ' ' + (opMap[c.op] || c.op) + ' ' + astToLatex(c.right, 0);
            return s;
          }
        }
        const sep = node.op === '&&' ? ' \\land ' : ' \\lor ';
        return astToLatex(node.left, 0) + sep + astToLatex(node.right, 0);
      }
      case 'ternary': {
        const rows = [];
        let cur = node;
        while (cur && cur.type === 'ternary') {
          rows.push(`${astToLatex(cur.thenExpr, 0)}, & ${astToLatex(cur.cond, 0)}`);
          cur = cur.elseExpr;
        }
        if (cur && !(cur.type === 'const' && cur.name === 'undef')) {
          rows.push(`${astToLatex(cur, 0)}, & \\text{其他}`);
        }
        return `\\begin{cases} ${rows.join(' \\\\ ')} \\end{cases}`;
      }
      case 'fn': {
        const a0 = node.args[0];
        if (node.name === 'sqrt') return '\\sqrt{' + astToLatex(a0, 0) + '}';
        if (node.name === 'cbrt') return '\\sqrt[3]{' + astToLatex(a0, 0) + '}';
        if (node.name === 'root' && node.args.length === 2) return '\\sqrt[' + astToLatex(a0, 0) + ']{' + astToLatex(node.args[1], 0) + '}';
        if (node.name === 'abs') return '\\left|' + astToLatex(a0, 0) + '\\right|';
        if (node.name === 'exp') return 'e^{' + astToLatex(a0, 0) + '}';
        if (node.name === 'fact') return astToLatex(a0, 4) + '!';
        if (node.name === 'log' && node.args.length === 2) return '\\log_{' + astToLatex(a0, 0) + '}\\left(' + astToLatex(node.args[1], 0) + '\\right)';
        if (node.name === 'nCr' && node.args.length === 2) return 'C_{' + astToLatex(a0, 0) + '}^{' + astToLatex(node.args[1], 0) + '}';
        if (node.name === 'nPr' && node.args.length === 2) return 'A_{' + astToLatex(a0, 0) + '}^{' + astToLatex(node.args[1], 0) + '}';
        const fnTex = {
          sin: '\\sin', cos: '\\cos', tan: '\\tan', cot: '\\cot', sec: '\\sec', csc: '\\csc',
          arcsin: '\\arcsin', arccos: '\\arccos', arctan: '\\arctan',
          sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh',
          ln: '\\ln', log: '\\lg', log10: '\\lg', log2: '\\log_2',
          sinc: '\\operatorname{sinc}', sign: '\\operatorname{sgn}',
          gcd: '\\gcd', lcm: '\\operatorname{lcm}'
        }[node.name] || ('\\operatorname{' + node.name + '}');
        const argStr = node.args.map(a => astToLatex(a, 0)).join(', ');
        return fnTex + '\\left(' + argStr + '\\right)';
      }
      case 'bin': {
        if (node.op === '/') return '\\frac{' + astToLatex(node.left, 0) + '}{' + astToLatex(node.right, 0) + '}';
        if (node.op === '^') {
          const baseNeedsParen = node.left.type === 'bin' || node.left.type === 'unary';
          const baseStr = baseNeedsParen ? '\\left(' + astToLatex(node.left, 0) + '\\right)' : astToLatex(node.left, 4);
          return baseStr + '^{' + astToLatex(node.right, 0) + '}';
        }
        if (node.op === '*') {
          const l = astToLatex(node.left, 2);
          const r = astToLatex(node.right, 2);
          const needDot =
            (node.left.type === 'num' && (node.right.type === 'num' || (node.right.type === 'bin' && node.right.op === '^' && node.right.left.type === 'num'))) ||
            (node.left.type === 'bin' && node.left.op === '/') ||
            (node.right.type === 'bin' && node.right.op === '/');
          const res = needDot ? (l + ' \\cdot ' + r) : (l + ' ' + r);
          return parentPrec > 2 ? '\\left(' + res + '\\right)' : res;
        }
        if (node.op === 'mod') {
          const l = astToLatex(node.left, 2);
          const r = astToLatex(node.right, 3);
          const res = l + ' \\bmod ' + r;
          return parentPrec > 2 ? '\\left(' + res + '\\right)' : res;
        }
        if (node.op === '+' || node.op === '-') {
          const l = astToLatex(node.left, 1);
          const r = astToLatex(node.right, node.op === '-' ? 2 : 1);
          const res = l + ' ' + node.op + ' ' + r;
          return parentPrec > 1 ? '\\left(' + res + '\\right)' : res;
        }
      }
      default: return '';
    }
  }

  // =========================================================================
  // OFFLINE TEXTBOOK-GRADE LATEX TYPESETTER
  // =========================================================================

  const LATEX_SYMBOLS = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
    zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
    lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', varpi: 'ϖ',
    rho: 'ρ', varrho: 'ϱ', sigma: 'σ', varsigma: 'ς', tau: 'τ', upsilon: 'υ',
    phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
    Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    partial: '∂', nabla: '∇', infty: '∞', cdot: '·', times: '×', div: '÷',
    pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠',
    ll: '≪', gg: '≫',
    approx: '≈', equiv: '≡', sim: '∼', simeq: '≃', cong: '≅', propto: '∝',
    to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔', longrightarrow: '⟶', longleftarrow: '⟵',
    Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', Longrightarrow: '⟹', Longleftarrow: '⟸', Longleftrightarrow: '⟺', iff: '⟺', implies: '⟹', mapsto: '↦',
    in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇',
    nsubset: '⊄', nsubseteq: '⊈', cup: '∪', cap: '∩',
    emptyset: '∅', varnothing: '∅', forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨',
    perp: '⊥', parallel: '∥', angle: '∠', triangle: '△', degree: '°', prime: '′',
    cdots: '⋯', ldots: '…', dots: '…', vdots: '⋮', ddots: '⋱',
    star: '★', circ: '∘', bullet: '•', odot: '⊙', oplus: '⊕', otimes: '⊗',
    mid: '∣', complement: '∁', Box: '□', square: '□', bmod: ' mod ',
    ',': '\u2009', ';': '\u2005', ':': '\u2005', '!': '', quad: '\u2001', qquad: '\u2001\u2001', ' ': '\u00a0',
    '{': '{', '}': '}', '|': '‖', '%': '%', '_': '_', '&': '&amp;'
  };

  const MATHBB_MAP = { R: 'ℝ', C: 'ℂ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', E: '𝔼', P: 'ℙ' };

  const OPERATOR_WORDS = new Set([
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan',
    'sinh', 'cosh', 'tanh', 'ln', 'lg', 'log', 'exp', 'det', 'dim', 'ker', 'max', 'min',
    'sup', 'inf', 'arg', 'deg', 'gcd', 'rank', 'tr', 'grad', 'div', 'rot', 'curl'
  ]);

  const INTEGRAL_CMDS = {
    int: { count: 1, loop: false },
    iint: { count: 2, loop: false },
    iiint: { count: 3, loop: false },
    oint: { count: 1, loop: true },
    oiint: { count: 2, loop: true }
  };

  function integralSVG(count, loop) {
    const w = count === 1 ? 15 : count === 2 ? 24 : 33;
    let paths = '';
    for (let k = 0; k < count; k++) {
      const dx = k * 9;
      paths += `<path d="M ${11.5 + dx} 3.2 C ${8.5 + dx} 2.2, ${7.4 + dx} 5.2, ${7.0 + dx} 11 L ${5.2 + dx} 29 C ${4.8 + dx} 34.8, ${3.6 + dx} 37.8, ${1.2 + dx} 36.8" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/>` +
        `<circle cx="${11.8 + dx}" cy="3.5" r="1.35" fill="currentColor"/>` +
        `<circle cx="${1.4 + dx}" cy="36.5" r="1.35" fill="currentColor"/>`;
    }
    if (loop) {
      const cx = w / 2, rx = count === 1 ? 4.8 : 8.8;
      paths += `<ellipse cx="${cx}" cy="20" rx="${rx}" ry="4.4" fill="none" stroke="currentColor" stroke-width="1.35"/>`;
    }
    return `<svg class="mf-int-svg" viewBox="0 0 ${w} 40" width="${w}" height="34" aria-hidden="true">${paths}</svg>`;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderLatex(tex, displayMode) {
    if (tex === null || tex === undefined) return '';
    const src = String(tex);
    let pos = 0;

    function skipSpaces() { while (pos < src.length && /\s/.test(src[pos])) pos++; }
    function readCmdName() {
      pos++;
      if (pos >= src.length) return '';
      if (!/[a-zA-Z]/.test(src[pos])) return src[pos++];
      let start = pos;
      while (pos < src.length && /[a-zA-Z]/.test(src[pos])) pos++;
      return src.slice(start, pos);
    }
    function readGroupOrAtom() {
      skipSpaces();
      if (pos >= src.length) return '';
      if (src[pos] === '{') {
        pos++;
        const inner = parseSequence('}');
        if (src[pos] === '}') pos++;
        return inner;
      }
      return parseSingleAtom();
    }
    function readRawGroup() {
      skipSpaces();
      if (src[pos] !== '{') return '';
      pos++;
      let depth = 1, out = '';
      while (pos < src.length && depth > 0) {
        if (src[pos] === '{') depth++;
        else if (src[pos] === '}') { depth--; if (depth === 0) { pos++; break; } }
        out += src[pos++];
      }
      return out;
    }
    function readOptionalBracket() {
      skipSpaces();
      if (src[pos] !== '[') return null;
      pos++;
      let depth = 1, out = '';
      while (pos < src.length && depth > 0) {
        if (src[pos] === '[') depth++;
        else if (src[pos] === ']') { depth--; if (depth === 0) { pos++; break; } }
        out += src[pos++];
      }
      return renderLatex(out, false);
    }
    function readScripts() {
      let sub = null, sup = null;
      for (let k = 0; k < 2; k++) {
        skipSpaces();
        if (src[pos] === '_' && sub === null) { pos++; sub = readGroupOrAtom(); }
        else if (src[pos] === '^' && sup === null) { pos++; sup = readGroupOrAtom(); }
      }
      return { sub, sup };
    }
    function splitLatexDelimiter(text, delim) {
      const parts = [];
      let depth = 0, start = 0;
      for (let i = 0; i < text.length; i++) {
        if (text[i] === '{') depth++;
        else if (text[i] === '}') depth = Math.max(0, depth - 1);
        else if (depth === 0 && text.startsWith(delim, i)) {
          parts.push(text.slice(start, i));
          i += delim.length - 1;
          start = i + 1;
        }
      }
      parts.push(text.slice(start));
      return parts;
    }
    function parseMatrix(env) {
      let colSpec = '';
      if (env === 'array') colSpec = readRawGroup();
      const endTag = '\\end{' + env + '}';
      const endIdx = src.indexOf(endTag, pos);
      const body = endIdx >= 0 ? src.slice(pos, endIdx) : src.slice(pos);
      pos = endIdx >= 0 ? endIdx + endTag.length : src.length;
      const rows = splitLatexDelimiter(body, '\\\\');
      const divCols = new Set();
      if (colSpec) {
        let cIdx = 0;
        for (const ch of colSpec) {
          if (ch === '|') divCols.add(cIdx);
          else if ('lcr'.includes(ch)) cIdx++;
        }
      }
      let tableHtml = '<span class="mf-matrix-grid">';
      for (const r of rows) {
        if (!r.trim()) continue;
        const cells = splitLatexDelimiter(r, '&');
        tableHtml += '<span class="mf-matrix-row">';
        cells.forEach((cell, idx) => {
          const divCls = divCols.has(idx) ? ' mf-aug-div' : '';
          tableHtml += `<span class="mf-matrix-cell${divCls}">${renderLatex(cell.trim(), false)}</span>`;
        });
        tableHtml += '</span>';
      }
      tableHtml += '</span>';
      const delimMap = {
        bmatrix: ['mf-delim-lbracket', 'mf-delim-rbracket'],
        pmatrix: ['mf-delim-lparen', 'mf-delim-rparen'],
        vmatrix: ['mf-delim-bar', 'mf-delim-bar'],
        Vmatrix: ['mf-delim-dbar', 'mf-delim-dbar'],
        Bmatrix: ['mf-delim-lbrace', 'mf-delim-rbrace'],
        cases: ['mf-delim-lbrace', ''],
        matrix: ['', ''],
        array: ['', '']
      };
      const [dl, dr] = delimMap[env] || ['', ''];
      return `<span class="mf-matrix-wrap">${dl ? `<span class="mf-delim ${dl}"></span>` : ''}${tableHtml}${dr ? `<span class="mf-delim ${dr}"></span>` : ''}</span>`;
    }
    function formatFence(d) {
      if (d === '.' || d === '') return '';
      if (d === '\\{') return '{';
      if (d === '\\}') return '}';
      if (d === '\\|') return '‖';
      if (d === '\\langle') return '⟨';
      if (d === '\\rangle') return '⟩';
      return escapeHtml(d);
    }
    function renderScriptsHtml(sub, sup) {
      if (sub !== null && sup !== null) return `<span class="mf-subsup"><span class="mf-sup">${sup}</span><span class="mf-sub">${sub}</span></span>`;
      if (sup !== null) return `<sup class="mf-sup-only">${sup}</sup>`;
      if (sub !== null) return `<sub class="mf-sub-only">${sub}</sub>`;
      return '';
    }
    function parseSingleAtom() {
      skipSpaces();
      if (pos >= src.length) return '';
      const ch = src[pos];
      if (ch === '{') {
        pos++;
        const inner = parseSequence('}');
        if (src[pos] === '}') pos++;
        return inner;
      }
      if (ch === '\\') {
        const cmd = readCmdName();
        if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
          const num = readGroupOrAtom(), den = readGroupOrAtom();
          return `<span class="mf-frac"><span class="mf-frac-num">${num}</span><span class="mf-frac-den">${den}</span></span>`;
        }
        if (cmd === 'sqrt') {
          const root = readOptionalBracket(), body = readGroupOrAtom();
          const radSvg = '<svg class="mf-sqrt-svg" viewBox="0 0 14 36" preserveAspectRatio="none" aria-hidden="true"><path d="M1 21 L4.5 21 L7.6 34 L13 0.9 L14 0.9" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
          return `<span class="mf-sqrt">${root ? `<span class="mf-sqrt-idx">${root}</span>` : ''}${radSvg}<span class="mf-sqrt-body">${body}</span></span>`;
        }
        if (INTEGRAL_CMDS[cmd]) {
          const { count, loop } = INTEGRAL_CMDS[cmd];
          const { sub, sup } = readScripts();
          const limHtml = (sub || sup) ? `<span class="mf-int-lims"><span class="mf-int-sup">${sup || ''}</span><span class="mf-int-sub">${sub || ''}</span></span>` : '';
          return `<span class="mf-bigop mf-int-wrap">${integralSVG(count, loop)}${limHtml}</span>`;
        }
        if (cmd === 'sum' || cmd === 'prod') {
          const sym = cmd === 'sum' ? '∑' : '∏';
          const { sub, sup } = readScripts();
          return `<span class="mf-bigop mf-stackop"><span class="mf-op-sup">${sup || ''}</span><span class="mf-op-sym">${sym}</span><span class="mf-op-sub">${sub || ''}</span></span>`;
        }
        if (cmd === 'lim') {
          const { sub } = readScripts();
          return `<span class="mf-bigop mf-limop"><span class="mf-op-word">lim</span>${sub ? `<span class="mf-op-sub">${sub}</span>` : ''}</span>`;
        }
        if (cmd === 'begin') return parseMatrix(readRawGroup());
        if (cmd === 'left') {
          skipSpaces();
          let d = src[pos] || '';
          if (d === '\\') d = '\\' + readCmdName(); else pos++;
          const inner = parseSequence('\\right');
          if (src.startsWith('\\right', pos)) {
            pos += 6; skipSpaces();
            let rd = src[pos] || '';
            if (rd === '\\') rd = '\\' + readCmdName(); else pos++;
            const lc = formatFence(d), rc = formatFence(rd);
            const { sub, sup } = readScripts();
            const fenceHtml = `<span class="mf-fence">${lc ? `<span class="mf-fence-d">${lc}</span>` : ''}<span class="mf-fence-inner">${inner}</span>${rc ? `<span class="mf-fence-d">${rc}</span>` : ''}</span>`;
            if (sub !== null || sup !== null) {
              return `<span class="mf-atom">${fenceHtml}${renderScriptsHtml(sub, sup)}</span>`;
            }
            return fenceHtml;
          }
          return inner;
        }
        if (cmd === 'text' || cmd === 'mathrm' || cmd === 'operatorname') return `<span class="mf-rm">${escapeHtml(readRawGroup())}</span>`;
        if (cmd === 'mathbf' || cmd === 'boldsymbol') return `<span class="mf-bf">${readGroupOrAtom()}</span>`;
        if (cmd === 'mathbb') { const t = readRawGroup().trim(); return `<span class="mf-bb">${escapeHtml(MATHBB_MAP[t] || t)}</span>`; }
        if (cmd === 'vec') return `<span class="mf-vec">${readGroupOrAtom()}</span>`;
        if (cmd === 'overline' || cmd === 'bar') return `<span class="mf-overline">${readGroupOrAtom()}</span>`;
        if (cmd === 'hat') return `<span class="mf-hat">${readGroupOrAtom()}</span>`;
        if (cmd === 'not') {
          skipSpaces();
          if (src[pos] === '\\') {
            const nextCmd = readCmdName();
            const NOT_MAP = {
              subset: '⊄', subseteq: '⊈', supset: '⊅', supseteq: '⊉',
              in: '∉', equiv: '≢', approx: '≉', sim: '≁', cong: '≇',
              simeq: '≄', parallel: '∦', le: '≰', leq: '≰', ge: '≱', geq: '≱'
            };
            if (NOT_MAP[nextCmd]) return `<span class="mf-rel">${NOT_MAP[nextCmd]}</span>`;
            const base = Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, nextCmd) ? LATEX_SYMBOLS[nextCmd] : escapeHtml(nextCmd);
            return `<span class="mf-rel">${base}\u0338</span>`;
          }
          if (src[pos] === '=') { pos++; return '<span class="mf-rel">≠</span>'; }
          if (src[pos] === '<') { pos++; return '<span class="mf-rel">≮</span>'; }
          if (src[pos] === '>') { pos++; return '<span class="mf-rel">≯</span>'; }
          return '<span class="mf-sym">¬</span>';
        }
        if (cmd === 'xrightarrow' || cmd === 'xleftarrow') {
          const below = readOptionalBracket();
          const above = readGroupOrAtom();
          const isLeft = cmd === 'xleftarrow';
          const barHtml = isLeft
            ? '<span class="mf-xarrow-bar mf-xarrow-left"><span class="mf-xarrow-head">←</span><span class="mf-xarrow-line"></span></span>'
            : '<span class="mf-xarrow-bar"><span class="mf-xarrow-line"></span><span class="mf-xarrow-head">→</span></span>';
          return `<span class="mf-rel mf-xarrow"><span class="mf-xarrow-top">${above || ''}</span>${barHtml}${below ? `<span class="mf-xarrow-bot">${below}</span>` : ''}</span>`;
        }
        if (cmd === 'boxed') return `<span class="mf-boxed">${readGroupOrAtom()}</span>`;
        if (OPERATOR_WORDS.has(cmd)) return `<span class="mf-fn">${cmd}</span>`;
        if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
          const sym = LATEX_SYMBOLS[cmd];
          const isRel = ['=', '≤', '≥', '≠', '≪', '≫', '≈', '≡', '∼', '≃', '≅', '∝', '→', '←', '↔', '⇒', '⟹', '⟸', '⟶', '⟵', '⇔', '⟺', '↦', '∈', '∉', '⊂', '⊆', '⊄', '⊈', '⊃', '⊇', '∪', '∩', '∥', '⊥', '∦'].includes(sym);
          const isBin = ['·', '×', '÷', '±', '∓'].includes(sym);
          if (isRel) return `<span class="mf-rel">${sym}</span>`;
          if (isBin) return `<span class="mf-bin">${sym}</span>`;
          return `<span class="mf-sym">${sym}</span>`;
        }
        return `<span class="mf-rm">${escapeHtml(cmd)}</span>`;
      }
      pos++;
      if (/[a-zA-Z]/.test(ch)) return `<span class="mf-var">${ch}</span>`;
      if (/[0-9.]/.test(ch)) return `<span class="mf-num">${ch}</span>`;
      if (ch === '+' || ch === '-') return `<span class="mf-bin">${ch === '-' ? '−' : '+'}</span>`;
      if (ch === '=' || ch === '<' || ch === '>') return `<span class="mf-rel">${escapeHtml(ch)}</span>`;
      if (ch === ',') {
        // Tight thousands comma directly between digit and exact 3-digit group (e.g. 1,234,567)
        if (pos >= 2 && /[0-9]/.test(src[pos - 2]) && /^\d{3}(?!\d)/.test(src.slice(pos))) {
          return '<span class="mf-num mf-thou">,</span>';
        }
        return '<span class="mf-punct">,</span>';
      }
      if (ch === ';' || ch === '，' || ch === '；') return `<span class="mf-punct">${ch}</span>`;
      if (ch === '\'') return '<span class="mf-prime">′</span>';
      return `<span class="mf-sym">${escapeHtml(ch)}</span>`;
    }
    function peekCmdName(atPos) {
      if (src[atPos] !== '\\') return null;
      const next = atPos + 1;
      if (next >= src.length) return { name: '', end: next };
      if (!/[a-zA-Z]/.test(src[next])) return { name: src[next], end: next + 1 };
      let end = next;
      while (end < src.length && /[a-zA-Z]/.test(src[end])) end++;
      return { name: src.slice(next, end), end };
    }
    function hasUnescapedPipeAhead(fromPos) {
      for (let i = fromPos; i < src.length; i++) {
        if (src[i] === '\\') { i++; continue; }
        if (src[i] === '|') return true;
      }
      return false;
    }
    function skipClauseTrailingSpaceCmds() {
      while (pos < src.length) {
        skipSpaces();
        if (src[pos] !== '\\') break;
        const pk = peekCmdName(pos);
        if (pk && (pk.name === ',' || pk.name === ';' || pk.name === ':' || pk.name === ' ' || pk.name === 'quad' || pk.name === 'qquad')) {
          pos = pk.end;
        } else {
          break;
        }
      }
    }
    function parseSequence(stopToken) {
      if (stopToken !== null) {
        let out = '';
        while (pos < src.length) {
          if (stopToken === '}' && src[pos] === '}') break;
          if (stopToken === '\\right' && src.startsWith('\\right', pos)) break;
          if (/\s/.test(src[pos])) { pos++; continue; }
          const atom = parseSingleAtom();
          const { sub, sup } = readScripts();
          out += (sub !== null || sup !== null)
            ? `<span class="mf-atom">${atom}${renderScriptsHtml(sub, sup)}</span>`
            : atom;
        }
        return out;
      }

      // Top-level semantic clause grouping: keeps every base+script (.mf-atom) and every
      // independent sub-formula (.mf-clause) intact; breaks only at safe semantic boundaries.
      const clauses = [];
      let curHtml = '';
      let curUnits = 0;
      let curCjk = 0;
      let curHasContent = false;
      let parenDepth = 0;
      let pipeOpen = false;
      const LONG_ARROWS = new Set(['implies', 'iff', 'Longrightarrow', 'Longleftrightarrow', 'xrightarrow', 'xleftarrow']);

      function flushClause() {
        if (!curHasContent) return;
        clauses.push({ html: curHtml, cjkCount: curCjk, isBreak: false });
        curHtml = '';
        curUnits = 0;
        curCjk = 0;
        curHasContent = false;
      }

      while (pos < src.length) {
        if (/\s/.test(src[pos])) { pos++; continue; }
        const nested = parenDepth > 0 || pipeOpen;
        const ch = src[pos];

        // 1. Explicit line break \\
        if (ch === '\\' && src[pos + 1] === '\\') {
          pos += 2;
          skipSpaces();
          if (src[pos] === '[') {
            const closeB = src.indexOf(']', pos);
            if (closeB > pos && closeB - pos <= 14) pos = closeB + 1;
          }
          flushClause();
          clauses.push({ html: '', cjkCount: 0, isBreak: true });
          continue;
        }

        // 2. Top-level \quad / \qquad, long derivation arrows, and escaped braces \{ / \}
        if (ch === '\\') {
          const pk = peekCmdName(pos);
          if (pk) {
            if (!nested && (pk.name === 'quad' || pk.name === 'qquad')) {
              pos = pk.end;
              flushClause();
              skipClauseTrailingSpaceCmds();
              continue;
            }
            if (!nested && LONG_ARROWS.has(pk.name) && curHasContent && curUnits >= 10) {
              flushClause();
            }
            if (pk.name === '{') parenDepth++;
            else if (pk.name === '}') parenDepth = Math.max(0, parenDepth - 1);
          }
        }

        // 3. Top-level clause-ending punctuation (kept at end of preceding clause; never splits thousands commas)
        const isThousandsComma = ch === ',' && pos > 0 && /[0-9]/.test(src[pos - 1]) && /^\d{3}(?!\d)/.test(src.slice(pos + 1));
        const isClausePunct = !nested && ((ch === ',' && !isThousandsComma) || ch === ';' || ch === '，' || ch === '；');
        if (isClausePunct) {
          const punctAtom = parseSingleAtom();
          curHtml += punctAtom;
          curHasContent = true;
          flushClause();
          skipClauseTrailingSpaceCmds();
          continue;
        }

        // 4. Track paren/bracket/pipe depth so (a, b > 0), [a, b), |x, y| are never split internally
        if (ch === '(' || ch === '[' || ch === '（') {
          parenDepth++;
        } else if (ch === ')' || ch === ']' || ch === '）') {
          parenDepth = Math.max(0, parenDepth - 1);
        } else if (ch === '|') {
          if (pipeOpen) pipeOpen = false;
          else if (hasUnescapedPipeAhead(pos + 1)) pipeOpen = true;
        }

        const atomStart = pos;
        const atom = parseSingleAtom();
        const { sub, sup } = readScripts();
        const piece = (sub !== null || sup !== null)
          ? `<span class="mf-atom">${atom}${renderScriptsHtml(sub, sup)}</span>`
          : atom;

        if (piece) {
          curHtml += piece;
          curHasContent = true;
          const rawSlice = src.slice(atomStart, pos);
          const cjkMatches = rawSlice.match(/[\u4e00-\u9fff]/g);
          const cjk = cjkMatches ? cjkMatches.length : 0;
          curCjk += cjk;
          const isWideStruct = /^\\(frac|dfrac|tfrac|sqrt|int|iint|iiint|oint|oiint|sum|prod|lim|begin|xrightarrow|xleftarrow)\b/.test(rawSlice);
          if (isWideStruct) {
            curUnits += 4 + cjk * 2;
          } else if (cjk > 0) {
            curUnits += cjk * 2 + 1;
          } else {
            curUnits += (sub !== null || sup !== null) ? 1.5 : 1;
          }
        }
      }
      flushClause();
      return clauses;
    }
    const clauses = parseSequence(null);
    const bodyHtml = clauses.map(cl => {
      if (cl.isBreak) return '<span class="mf-break"></span>';
      const cls = cl.cjkCount > 10 ? 'mf-clause is-text-clause' : 'mf-clause';
      return `<span class="${cls}">${cl.html}</span>`;
    }).join('');
    const nonBreakCount = clauses.filter(cl => !cl.isBreak).length;
    const extraCls = (!displayMode && (nonBreakCount > 1 || clauses.some(cl => cl.isBreak))) ? ' mf-multi-clause' : '';
    return `<span class="mf-math ${displayMode ? 'mf-math-display' : 'mf-math-inline'}${extraCls}">${bodyHtml}</span>`;
  }

  MF.Parser = {
    normalizeInput, tokenize, scanSciExpEnd, parseExpr, cloneAST, astEquals,
    hasVar, collectVars, substitute, evalAST, evalExactRational, compileAST, simplify,
    realPower, mathMod, astToString, astToLatex, renderLatex, formatNum, escapeHtml,
    N, V, C, B, U, F
  };
})(typeof window !== 'undefined' ? window : globalThis);
