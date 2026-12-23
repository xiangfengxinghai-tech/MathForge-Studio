/**
 * MathForge Studio — Unified 2D WYSIWYG Structured Equation Editor & Scientific Calculator Keypad
 * Features:
 * - True 2D slot-tree formula canvas with arbitrary nesting & clickable slots
 * - Standard ergonomic 5x4 calculator numpad (NO horizontal scroll on mobile!) + scientific/calculus/matrix ribbon
 * - Smart '/' wrapping (wraps tokens, parens, roots, powers, functions) & zero orphan sup_only/sub_only ghosts
 * - Dynamic +Row/-Row/+Col/-Col resizing for matrices, determinants, vectors, systems & piecewise cases
 * - Multi-slot visual templates for log_a(x), C_n^k, A_n^k, gcd/lcm, arclen, volx, dot, cross
 * - Calculator-intuitive Enter semantics (single-line Enter = compute, Shift+Enter = new draft line)
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});

  let _uid = 1;
  function nextId() { return 's' + (_uid++); }

  function mkSlot(items) {
    return { kind: 'slot', id: nextId(), items: items || [] };
  }
  function mkTok(text, cls) {
    return { kind: 'tok', text: String(text), cls: cls || classifyTok(text) };
  }
  function classifyTok(t) {
    if (['+', '-', '−', '×', '÷', '*', '/', '·', 'mod'].includes(t)) return 'op';
    if (['%', '°', '!'].includes(t)) return 'post';
    if (['=', '<', '>', '≤', '≥', '≠', ';'].includes(t)) return 'rel';
    if (/^[a-zA-Z]$/.test(t) || ['π', 'θ', 'φ', 'ρ', 'λ', 'α', 'β', 'γ', 'ω', '∞'].includes(t)) return 'var';
    if (['sin', 'cos', 'tan', 'ln', 'lg', 'log', 'exp', 'ans'].includes(t)) return 'fn';
    return 'num';
  }
  function textToSlot(str) {
    const s = mkSlot();
    const raw = String(str || '');
    for (const ch of raw) {
      if (ch === ' ') continue;
      if (ch === '*') s.items.push(mkTok('×', 'op'));
      else s.items.push(mkTok(ch));
    }
    return s;
  }

  // =========================================================================
  // 1. TEMPLATE FACTORIES (STRUCTURED MATH NODES)
  // =========================================================================

  function createTemplate(type) {
    switch (type) {
      case 'frac': return { node: { kind: 'frac', num: mkSlot(), den: mkSlot() }, focusKey: 'num' };
      case 'sup': return { node: { kind: 'sup', base: mkSlot(), exp: mkSlot() }, focusKey: 'base', smartBase: 'sup' };
      case 'sq': return { node: { kind: 'sup', base: mkSlot(), exp: textToSlot('2') }, focusKey: 'base', smartBase: 'sq' };
      case 'sub': return { node: { kind: 'sub', base: mkSlot(), sub: mkSlot() }, focusKey: 'base', smartBase: 'sub' };
      case 'sqrt': return { node: { kind: 'sqrt', body: mkSlot() }, focusKey: 'body' };
      case 'root': return { node: { kind: 'root', idx: textToSlot('3'), body: mkSlot() }, focusKey: 'body' };
      case 'paren': return { node: { kind: 'paren', body: mkSlot() }, focusKey: 'body' };
      case 'abs': return { node: { kind: 'abs', body: mkSlot() }, focusKey: 'body' };
      case 'exp_e': return { node: { kind: 'sup', base: textToSlot('e'), exp: mkSlot() }, focusKey: 'exp' };
      case 'log_base': return { node: { kind: 'log_base', base: textToSlot('2'), body: mkSlot() }, focusKey: 'body' };
      case 'comb': return { node: { kind: 'comb', n: mkSlot(), k: mkSlot() }, focusKey: 'n' };
      case 'perm': return { node: { kind: 'perm', n: mkSlot(), k: mkSlot() }, focusKey: 'n' };
      case 'int_def':
        return {
          node: { kind: 'int_def', low: textToSlot('0'), high: textToSlot('π'), body: mkSlot(), v: textToSlot('x') },
          focusKey: 'body'
        };
      case 'int_indef':
        return {
          node: { kind: 'int_indef', body: mkSlot(), v: textToSlot('x') },
          focusKey: 'body'
        };
      case 'iint':
        return {
          node: {
            kind: 'iint', coord: 'cart',
            xlow: textToSlot('0'), xhigh: textToSlot('1'),
            ylow: textToSlot('0'), yhigh: textToSlot('x'),
            body: mkSlot(), vy: textToSlot('y'), vx: textToSlot('x')
          },
          focusKey: 'body'
        };
      case 'iint_polar':
        return {
          node: {
            kind: 'iint', coord: 'polar',
            xlow: textToSlot('0'), xhigh: textToSlot('π'),
            ylow: textToSlot('0'), yhigh: textToSlot('2'),
            body: mkSlot(), vy: textToSlot('r'), vx: textToSlot('θ')
          },
          focusKey: 'body'
        };
      case 'iiint':
        return {
          node: {
            kind: 'iiint', coord: 'cart',
            xlow: textToSlot('0'), xhigh: textToSlot('1'),
            ylow: textToSlot('0'), yhigh: textToSlot('1'),
            zlow: textToSlot('0'), zhigh: textToSlot('1'),
            body: mkSlot(), vz: textToSlot('z'), vy: textToSlot('y'), vx: textToSlot('x')
          },
          focusKey: 'body'
        };
      case 'diff':
        return {
          node: { kind: 'diff', ord: textToSlot('1'), v: textToSlot('x'), body: mkSlot() },
          focusKey: 'body'
        };
      case 'diff_at':
        return {
          node: { kind: 'diff_at', v: textToSlot('x'), body: mkSlot(), at: textToSlot('1') },
          focusKey: 'body'
        };
      case 'pdiff':
        return {
          node: { kind: 'pdiff', v: textToSlot('x'), body: mkSlot() },
          focusKey: 'body'
        };
      case 'lim':
        return {
          node: { kind: 'lim', v: textToSlot('x'), to: textToSlot('0'), body: mkSlot() },
          focusKey: 'body'
        };
      case 'sum':
        return {
          node: { kind: 'sum', v: textToSlot('k'), low: textToSlot('1'), high: textToSlot('∞'), body: mkSlot() },
          focusKey: 'body'
        };
      case 'prod':
        return {
          node: { kind: 'prod', v: textToSlot('k'), low: textToSlot('1'), high: textToSlot('5'), body: mkSlot() },
          focusKey: 'body'
        };
      case 'arclen':
        return {
          node: { kind: 'arclen', low: textToSlot('0'), high: textToSlot('1'), body: mkSlot(), v: textToSlot('x') },
          focusKey: 'body'
        };
      case 'volx':
        return {
          node: { kind: 'volx', low: textToSlot('0'), high: textToSlot('1'), body: mkSlot(), v: textToSlot('x') },
          focusKey: 'body'
        };
      case 'vec_dot': {
        const u0 = mkSlot(), u1 = mkSlot(), u2 = mkSlot();
        const v0 = mkSlot(), v1 = mkSlot(), v2 = mkSlot();
        return {
          node: {
            kind: 'vec_dot',
            u: mkSlot([{ kind: 'vec', items: [u0, u1, u2] }]),
            v: mkSlot([{ kind: 'vec', items: [v0, v1, v2] }])
          },
          focusSlot: u0
        };
      }
      case 'vec_cross': {
        const u0 = mkSlot(), u1 = mkSlot(), u2 = mkSlot();
        const v0 = mkSlot(), v1 = mkSlot(), v2 = mkSlot();
        return {
          node: {
            kind: 'vec_cross',
            u: mkSlot([{ kind: 'vec', items: [u0, u1, u2] }]),
            v: mkSlot([{ kind: 'vec', items: [v0, v1, v2] }])
          },
          focusSlot: u0
        };
      }
      case 'mat2': {
        const a00 = mkSlot();
        return {
          node: { kind: 'matrix', rows: [[a00, mkSlot()], [mkSlot(), mkSlot()]] },
          focusSlot: a00
        };
      }
      case 'mat3': {
        const a00 = mkSlot();
        return {
          node: { kind: 'matrix', rows: [[a00, mkSlot(), mkSlot()], [mkSlot(), mkSlot(), mkSlot()], [mkSlot(), mkSlot(), mkSlot()]] },
          focusSlot: a00
        };
      }
      case 'det2': {
        const a00 = mkSlot();
        return {
          node: { kind: 'det', rows: [[a00, mkSlot()], [mkSlot(), mkSlot()]] },
          focusSlot: a00
        };
      }
      case 'vec3': {
        const v0 = mkSlot();
        return {
          node: { kind: 'vec', items: [v0, mkSlot(), mkSlot()] },
          focusSlot: v0
        };
      }
      case 'cases': {
        const e0 = mkSlot();
        return {
          node: { kind: 'cases', rows: [{ expr: e0, cond: mkSlot() }, { expr: mkSlot(), cond: textToSlot('其他') }] },
          focusSlot: e0
        };
      }
      case 'sys2': {
        const r0 = mkSlot();
        return {
          node: { kind: 'sys', rows: [r0, mkSlot()] },
          focusSlot: r0
        };
      }
      default:
        if (type.startsWith('fn2:')) {
          const a = mkSlot();
          return { node: { kind: 'fn2', name: type.slice(4), a, b: mkSlot() }, focusSlot: a };
        }
        if (type.startsWith('fn:')) {
          return { node: { kind: 'fn_call', name: type.slice(3), body: mkSlot() }, focusKey: 'body' };
        }
        return null;
    }
  }

  function getChildSlots(node) {
    if (!node) return [];
    switch (node.kind) {
      case 'frac': return [node.num, node.den];
      case 'sup': return [node.base, node.exp];
      case 'sup_only': return [node.exp];
      case 'sub': return [node.base, node.sub];
      case 'sub_only': return [node.sub];
      case 'sqrt': return [node.body];
      case 'root': return [node.idx, node.body];
      case 'paren': case 'abs': case 'fn_call': return [node.body];
      case 'log_base': return [node.base, node.body];
      case 'comb': case 'perm': return [node.n, node.k];
      case 'fn2': return [node.a, node.b];
      case 'vec_dot': case 'vec_cross': return [node.u, node.v];
      case 'arclen': case 'volx': return [node.low, node.high, node.body, node.v];
      case 'int_def': return [node.low, node.high, node.body, node.v];
      case 'int_indef': return [node.body, node.v];
      case 'iint': return [node.xlow, node.xhigh, node.ylow, node.yhigh, node.body, node.vy, node.vx];
      case 'iiint': return [node.xlow, node.xhigh, node.ylow, node.yhigh, node.zlow, node.zhigh, node.body, node.vz, node.vy, node.vx];
      case 'diff': return [node.ord, node.v, node.body];
      case 'diff_at': return [node.v, node.body, node.at];
      case 'pdiff': return [node.v, node.body];
      case 'lim': return [node.v, node.to, node.body];
      case 'sum': case 'prod': return [node.v, node.low, node.high, node.body];
      case 'matrix': case 'det': return node.rows.flat();
      case 'vec': return node.items;
      case 'cases': return node.rows.flatMap(r => [r.expr, r.cond]);
      case 'sys': return node.rows;
      default: return [];
    }
  }

  // =========================================================================
  // 2. TREE SERIALIZATION: SLOT TREE -> COMPUTABLE EXPR & LATEX
  // =========================================================================

  function tokToExpr(t) {
    if (t === '×' || t === '·') return '*';
    if (t === '÷') return '/';
    if (t === '−') return '-';
    if (t === 'mod') return ' mod ';
    if (t === 'π') return 'pi';
    if (t === '∞') return 'inf';
    if (t === 'θ') return 'theta';
    if (t === 'φ') return 'phi';
    if (t === 'ρ') return 'rho';
    if (t === 'λ') return 'lambda';
    if (t === 'α') return 'alpha';
    if (t === 'β') return 'beta';
    if (t === 'γ') return 'gamma';
    if (t === 'ω') return 'omega';
    if (t === '≤') return '<=';
    if (t === '≥') return '>=';
    if (t === '≠') return '!=';
    return t;
  }

  function tokToLatex(t) {
    const map = {
      '×': '\\cdot ', '·': '\\cdot ', '÷': '\\div ', '−': '-',
      'mod': '\\bmod ', '%': '\\%', '°': '^{\\circ}',
      'π': '\\pi ', '∞': '\\infty ',
      'θ': '\\theta ', 'φ': '\\varphi ', 'ρ': '\\rho ', 'λ': '\\lambda ',
      'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ', 'ω': '\\omega ',
      '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne '
    };
    if (map[t]) return map[t];
    if (['sin', 'cos', 'tan', 'ln', 'lg', 'log', 'exp'].includes(t)) return '\\' + t + ' ';
    if (t === 'ans') return '\\operatorname{Ans}';
    return t;
  }

  function slotToExpr(slot) {
    if (!slot || !slot.items) return '';
    let out = '';
    for (let i = 0; i < slot.items.length; i++) {
      const it = slot.items[i];
      if (it.kind === 'tok') {
        out += tokToExpr(it.text);
      } else if (it.kind === 'sup_only') {
        if (out.trim()) out += `^(${slotToExpr(it.exp) || '2'})`;
      } else if (it.kind === 'sub_only') {
        if (out.trim()) out += `_${slotToExpr(it.sub) || '1'}`;
      } else {
        out += nodeToExpr(it);
      }
    }
    return out.trim();
  }

  function normalizeCondSlotExpr(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    // Allow users to write single "=" inside piecewise conditions (e.g. x = 0 -> x == 0)
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '=') {
        const prev = s[i - 1], next = s[i + 1];
        if (prev !== '<' && prev !== '>' && prev !== '!' && prev !== '=' && next !== '=') {
          out += '==';
          continue;
        }
      }
      out += ch;
    }
    return out;
  }

  function isFallbackCondText(c) {
    const t = String(c || '').trim().toLowerCase();
    return !t || t === '其他' || t === '其它' || t === 'else' || t === 'otherwise';
  }

  function nodeToExpr(n) {
    const s = sl => slotToExpr(sl);
    switch (n.kind) {
      case 'frac': {
        const num = s(n.num), den = s(n.den);
        if (!num && !den) return '';
        return `((${num})/(${den}))`;
      }
      case 'sup': {
        const b = s(n.base), e = s(n.exp);
        if (!b) return '';
        return `((${b})^(${e}))`;
      }
      case 'sub': {
        const b = s(n.base), sb = s(n.sub);
        if (!b) return '';
        return `${b}_${sb}`;
      }
      case 'sqrt': return `sqrt(${s(n.body)})`;
      case 'root': return `root(${s(n.idx)}, ${s(n.body)})`;
      case 'paren': return `(${s(n.body)})`;
      case 'abs': return `abs(${s(n.body)})`;
      case 'fn_call': return `${n.name}(${s(n.body)})`;
      case 'fn2': return `${n.name}(${s(n.a)}, ${s(n.b)})`;
      case 'log_base': return `log(${s(n.base)}, ${s(n.body)})`;
      case 'comb': return `nCr(${s(n.n)}, ${s(n.k)})`;
      case 'perm': return `nPr(${s(n.n)}, ${s(n.k)})`;
      case 'vec_dot': return `dot(${s(n.u)}, ${s(n.v)})`;
      case 'vec_cross': return `cross(${s(n.u)}, ${s(n.v)})`;
      case 'arclen': return `arclen(${s(n.body)}, ${s(n.v) || 'x'}, ${s(n.low)}, ${s(n.high)})`;
      case 'volx': return `volx(${s(n.body)}, ${s(n.v) || 'x'}, ${s(n.low)}, ${s(n.high)})`;
      case 'int_def': return `int(${s(n.body)}, ${s(n.v) || 'x'}, ${s(n.low)}, ${s(n.high)})`;
      case 'int_indef': return `int(${s(n.body)}, ${s(n.v) || 'x'})`;
      case 'iint': {
        const fn = n.coord === 'polar' ? 'iint_polar' : 'iint';
        return `${fn}(${s(n.body)}, ${s(n.vx) || 'x'}, ${s(n.xlow)}, ${s(n.xhigh)}, ${s(n.vy) || 'y'}, ${s(n.ylow)}, ${s(n.yhigh)})`;
      }
      case 'iiint': {
        const fn = n.coord === 'cyl' ? 'iiint_cyl' : n.coord === 'sph' ? 'iiint_sph' : 'iiint';
        return `${fn}(${s(n.body)}, ${s(n.vx) || 'x'}, ${s(n.xlow)}, ${s(n.xhigh)}, ${s(n.vy) || 'y'}, ${s(n.ylow)}, ${s(n.yhigh)}, ${s(n.vz) || 'z'}, ${s(n.zlow)}, ${s(n.zhigh)})`;
      }
      case 'diff': {
        const ord = s(n.ord) || '1';
        return `diff(${s(n.body)}, ${s(n.v) || 'x'}, ${ord})`;
      }
      case 'diff_at':
        return `diff(${s(n.body)}, ${s(n.v) || 'x'}, 1, ${s(n.at)})`;
      case 'pdiff':
        return `pd(${s(n.body)}, ${s(n.v) || 'x'})`;
      case 'lim':
        return `lim(${s(n.body)}, ${s(n.v) || 'x'}, ${s(n.to)})`;
      case 'sum':
        return `sum(${s(n.body)}, ${s(n.v) || 'k'}, ${s(n.low)}, ${s(n.high)})`;
      case 'prod':
        return `prod(${s(n.body)}, ${s(n.v) || 'k'}, ${s(n.low)}, ${s(n.high)})`;
      case 'matrix':
        return '[' + n.rows.map(r => '[' + r.map(c => s(c) || '0').join(', ') + ']').join(', ') + ']';
      case 'det':
        return 'det([' + n.rows.map(r => '[' + r.map(c => s(c) || '0').join(', ') + ']').join(', ') + '])';
      case 'vec':
        return '[' + n.items.map(c => s(c) || '0').join(', ') + ']';
      case 'cases': {
        if (!n.rows.length) return '';
        // If NO branch expression is filled yet (freshly inserted empty template), emit empty -> incomplete!
        const exprs = n.rows.map(r => s(r.expr));
        if (exprs.every(e => !e)) return '';
        const lastRow = n.rows[n.rows.length - 1];
        const lastExpr = exprs[n.rows.length - 1];
        const lastCondRaw = s(lastRow.cond);
        let acc;
        if (isFallbackCondText(lastCondRaw)) {
          acc = lastExpr;
        } else {
          acc = `((${normalizeCondSlotExpr(lastCondRaw)}) ? (${lastExpr}) : (NaN))`;
        }
        for (let i = n.rows.length - 2; i >= 0; i--) {
          const ci = normalizeCondSlotExpr(s(n.rows[i].cond));
          const ei = exprs[i];
          acc = `((${ci}) ? (${ei}) : (${acc}))`;
        }
        return acc;
      }
      case 'sys':
        return n.rows.map(r => s(r)).filter(Boolean).join('; ');
      default:
        return '';
    }
  }

  function slotToLatex(slot) {
    if (!slot || !slot.items) return '';
    let out = '';
    for (const it of slot.items) {
      if (it.kind === 'tok') out += tokToLatex(it.text);
      else if (it.kind === 'sup_only') out += `^{${slotToLatex(it.exp) || '\\square'}}`;
      else if (it.kind === 'sub_only') out += `_{${slotToLatex(it.sub) || '\\square'}}`;
      else out += nodeToLatex(it);
    }
    return out.trim();
  }

  function nodeToLatex(n) {
    const s = sl => slotToLatex(sl) || '\\square';
    switch (n.kind) {
      case 'frac': return `\\frac{${s(n.num)}}{${s(n.den)}}`;
      case 'sup': return `{${s(n.base)}}^{${s(n.exp)}}`;
      case 'sub': return `{${s(n.base)}}_{${s(n.sub)}}`;
      case 'sqrt': return `\\sqrt{${s(n.body)}}`;
      case 'root': return `\\sqrt[${s(n.idx)}]{${s(n.body)}}`;
      case 'paren': return `\\left(${s(n.body)}\\right)`;
      case 'abs': return `\\left|${s(n.body)}\\right|`;
      case 'fn_call': {
        const std = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'ln', 'lg', 'log', 'exp', 'det'];
        const fn = std.includes(n.name) ? '\\' + n.name : `\\operatorname{${n.name}}`;
        return `${fn}\\left(${s(n.body)}\\right)`;
      }
      case 'fn2': return `\\operatorname{${n.name}}\\left(${s(n.a)},\\,${s(n.b)}\\right)`;
      case 'log_base': return `\\log_{${s(n.base)}}\\left(${s(n.body)}\\right)`;
      case 'comb': return `C_{${s(n.n)}}^{${s(n.k)}}`;
      case 'perm': return `A_{${s(n.n)}}^{${s(n.k)}}`;
      case 'vec_dot': return `${s(n.u)} \\cdot ${s(n.v)}`;
      case 'vec_cross': return `${s(n.u)} \\times ${s(n.v)}`;
      case 'arclen': return `\\int_{${s(n.low)}}^{${s(n.high)}}\\sqrt{1+\\left[\\frac{d}{d${s(n.v)}}(${s(n.body)})\\right]^2}\\,d${s(n.v)}`;
      case 'volx': return `\\pi\\int_{${s(n.low)}}^{${s(n.high)}}\\left(${s(n.body)}\\right)^2\\,d${s(n.v)}`;
      case 'int_def': return `\\int_{${s(n.low)}}^{${s(n.high)}} ${s(n.body)}\\,d${s(n.v)}`;
      case 'int_indef': return `\\int ${s(n.body)}\\,d${s(n.v)}`;
      case 'iint': {
        const jac = n.coord === 'polar' ? 'r\\,' : '';
        return `\\int_{${s(n.xlow)}}^{${s(n.xhigh)}}\\!\\!\\int_{${s(n.ylow)}}^{${s(n.yhigh)}} ${s(n.body)}\\,${jac}d${s(n.vy)}\\,d${s(n.vx)}`;
      }
      case 'iiint': {
        const jac = n.coord === 'cyl' ? 'r\\,' : n.coord === 'sph' ? '\\rho^2\\sin\\varphi\\,' : '';
        return `\\int_{${s(n.xlow)}}^{${s(n.xhigh)}}\\!\\!\\int_{${s(n.ylow)}}^{${s(n.yhigh)}}\\!\\!\\int_{${s(n.zlow)}}^{${s(n.zhigh)}} ${s(n.body)}\\,${jac}d${s(n.vz)}\\,d${s(n.vy)}\\,d${s(n.vx)}`;
      }
      case 'diff': {
        const ord = slotToExpr(n.ord);
        const sup = ord && ord !== '1' ? `^{${s(n.ord)}}` : '';
        return `\\frac{d${sup}}{d${s(n.v)}${sup}}\\left(${s(n.body)}\\right)`;
      }
      case 'diff_at': return `\\left.\\frac{d}{d${s(n.v)}}\\left(${s(n.body)}\\right)\\right|_{${s(n.v)}=${s(n.at)}}`;
      case 'pdiff': return `\\frac{\\partial}{\\partial ${s(n.v)}}\\left(${s(n.body)}\\right)`;
      case 'lim': return `\\lim_{${s(n.v)} \\to ${s(n.to)}} ${s(n.body)}`;
      case 'sum': return `\\sum_{${s(n.v)}=${s(n.low)}}^{${s(n.high)}} ${s(n.body)}`;
      case 'prod': return `\\prod_{${s(n.v)}=${s(n.low)}}^{${s(n.high)}} ${s(n.body)}`;
      case 'matrix': return `\\begin{bmatrix}${n.rows.map(r => r.map(s).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;
      case 'det': return `\\begin{vmatrix}${n.rows.map(r => r.map(s).join(' & ')).join(' \\\\ ')}\\end{vmatrix}`;
      case 'vec': return `\\left[${n.items.map(s).join(',\\; ')}\\right]`;
      case 'cases': return `\\begin{cases}${n.rows.map(r => `${s(r.expr)}, & ${s(r.cond)}`).join(' \\\\ ')}\\end{cases}`;
      case 'sys': return `\\begin{cases}${n.rows.map(s).join(' \\\\ ')}\\end{cases}`;
      default: return '';
    }
  }

  // =========================================================================
  // 3. REVERSE PARSER: FREE EXPR TEXT -> EDITABLE WPS 2D SLOT TREE
  // =========================================================================

  function astToSlot(ast) {
    const slot = mkSlot();
    appendAstToSlot(ast, slot, null);
    return slot;
  }

  function appendAstToSlot(ast, slot, parentOp) {
    if (!ast) return;
    if (ast.type === 'num') {
      for (const ch of String(ast.value)) slot.items.push(mkTok(ch, 'num'));
      return;
    }
    if (ast.type === 'ident') {
      const symMap = { pi: 'π', inf: '∞', oo: '∞', theta: 'θ', phi: 'φ', rho: 'ρ', lambda: 'λ', alpha: 'α', beta: 'β', gamma: 'γ', omega: 'ω' };
      if (symMap[ast.name]) { slot.items.push(mkTok(symMap[ast.name], 'var')); return; }
      if (ast.name === 'ans') { slot.items.push(mkTok('ans', 'fn')); return; }
      for (const ch of ast.name) slot.items.push(mkTok(ch, 'var'));
      return;
    }
    if (ast.type === 'percent') {
      if (ast.arg.type === 'bin' && (ast.arg.op === '+' || ast.arg.op === '-')) {
        slot.items.push({ kind: 'paren', body: astToSlot(ast.arg) });
      } else {
        appendAstToSlot(ast.arg, slot, 'post');
      }
      slot.items.push(mkTok('%', 'post'));
      return;
    }
    if (ast.type === 'deg') {
      if (ast.arg.type === 'bin' && (ast.arg.op === '+' || ast.arg.op === '-')) {
        slot.items.push({ kind: 'paren', body: astToSlot(ast.arg) });
      } else {
        appendAstToSlot(ast.arg, slot, 'post');
      }
      slot.items.push(mkTok('°', 'post'));
      return;
    }
    if (ast.type === 'unary') {
      slot.items.push(mkTok('-', 'op'));
      if (ast.arg.type === 'bin' && (ast.arg.op === '+' || ast.arg.op === '-')) {
        slot.items.push({ kind: 'paren', body: astToSlot(ast.arg) });
      } else {
        appendAstToSlot(ast.arg, slot, 'unary');
      }
      return;
    }
    if (ast.type === 'cmp') {
      const m = { '<=': '≤', '>=': '≥', '!=': '≠', '==': '=', '<': '<', '>': '>' };
      appendAstToSlot(ast.left, slot, 'cmp');
      slot.items.push(mkTok(m[ast.op] || ast.op, 'rel'));
      appendAstToSlot(ast.right, slot, 'cmp');
      return;
    }
    if (ast.type === 'logic') {
      // Pretty-reconstruct chained comparisons (e.g. (0 <= x) && (x <= 2) -> 0 ≤ x ≤ 2)
      const cmpChain = [];
      function collectChain(n) {
        if (n && n.type === 'logic' && n.op === '&&') return collectChain(n.left) && collectChain(n.right);
        if (n && n.type === 'cmp') { cmpChain.push(n); return true; }
        return false;
      }
      if (ast.op === '&&' && collectChain(ast) && cmpChain.length >= 2) {
        let chained = true;
        for (let k = 1; k < cmpChain.length; k++) {
          if (JSON.stringify(cmpChain[k - 1].right) !== JSON.stringify(cmpChain[k].left)) { chained = false; break; }
        }
        if (chained) {
          const m = { '<=': '≤', '>=': '≥', '!=': '≠', '==': '=', '<': '<', '>': '>' };
          appendAstToSlot(cmpChain[0].left, slot, 'cmp');
          for (const c of cmpChain) {
            slot.items.push(mkTok(m[c.op] || c.op, 'rel'));
            appendAstToSlot(c.right, slot, 'cmp');
          }
          return;
        }
      }
      appendAstToSlot(ast.left, slot, 'logic');
      slot.items.push(mkTok(ast.op, 'rel'));
      appendAstToSlot(ast.right, slot, 'logic');
      return;
    }
    if (ast.type === 'ternary') {
      // Flatten right-nested ternary chain into clean multi-row piecewise cases (NO nested braces!)
      const rows = [];
      let cur = ast;
      while (cur && cur.type === 'ternary') {
        rows.push({ expr: astToSlot(cur.thenExpr), cond: astToSlot(cur.cond) });
        cur = cur.elseExpr;
      }
      const isUndef = cur && (
        (cur.type === 'ident' && (cur.name === 'NaN' || cur.name === 'undef')) ||
        (cur.type === 'const' && cur.name === 'undef') ||
        (cur.type === 'num' && Number.isNaN(cur.value))
      );
      if (cur && !isUndef) {
        rows.push({ expr: astToSlot(cur), cond: textToSlot('其他') });
      }
      if (rows.length < 2) rows.push({ expr: mkSlot(), cond: textToSlot('其他') });
      slot.items.push({ kind: 'cases', rows });
      return;
    }
    if (ast.type === 'list') {
      if (ast.items.length > 0 && ast.items.every(it => it.type === 'list')) {
        slot.items.push({ kind: 'matrix', rows: ast.items.map(r => r.items.map(astToSlot)) });
      } else {
        slot.items.push({ kind: 'vec', items: ast.items.map(astToSlot) });
      }
      return;
    }
    if (ast.type === 'bin') {
      if (ast.op === '/') {
        slot.items.push({ kind: 'frac', num: astToSlot(ast.left), den: astToSlot(ast.right) });
        return;
      }
      if (ast.op === '^') {
        const innerBase = astToSlot(ast.left);
        const needWrap = ast.left.type === 'unary' || (ast.left.type === 'bin' && ['+', '-', '*', '/', 'mod'].includes(ast.left.op));
        const baseSlot = needWrap ? mkSlot([{ kind: 'paren', body: innerBase }]) : innerBase;
        slot.items.push({ kind: 'sup', base: baseSlot, exp: astToSlot(ast.right) });
        return;
      }
      const needP = (parentOp === '*' || parentOp === 'mod') && (ast.op === '+' || ast.op === '-');
      const target = needP ? mkSlot() : slot;
      appendAstToSlot(ast.left, target, ast.op);
      if (ast.op === '+') target.items.push(mkTok('+', 'op'));
      else if (ast.op === '-') target.items.push(mkTok('-', 'op'));
      else if (ast.op === 'mod') target.items.push(mkTok('mod', 'op'));
      else if (ast.op === '*') {
        const implicitOk = ast.left.type === 'num' && (ast.right.type === 'ident' || ast.right.type === 'call' || (ast.right.type === 'bin' && ast.right.op === '^'));
        if (!implicitOk) target.items.push(mkTok('×', 'op'));
      }
      appendAstToSlot(ast.right, target, ast.op);
      if (needP) slot.items.push({ kind: 'paren', body: target });
      return;
    }
    if (ast.type === 'call') {
      const { name, args } = ast;
      const g = i => (args[i] ? astToSlot(args[i]) : mkSlot());
      if (name === 'sqrt' && args.length === 1) { slot.items.push({ kind: 'sqrt', body: g(0) }); return; }
      if (name === 'cbrt' && args.length === 1) { slot.items.push({ kind: 'root', idx: textToSlot('3'), body: g(0) }); return; }
      if (name === 'root' && args.length === 2) { slot.items.push({ kind: 'root', idx: g(0), body: g(1) }); return; }
      if (name === 'abs' && args.length === 1) { slot.items.push({ kind: 'abs', body: g(0) }); return; }
      if (name === 'fact' && args.length === 1) { appendAstToSlot(args[0], slot, 'fact'); slot.items.push(mkTok('!', 'post')); return; }
      if (name === 'exp' && args.length === 1) { slot.items.push({ kind: 'sup', base: textToSlot('e'), exp: g(0) }); return; }
      if (name === 'log' && args.length === 2) { slot.items.push({ kind: 'log_base', base: g(0), body: g(1) }); return; }
      if (name === 'nCr' && args.length === 2) { slot.items.push({ kind: 'comb', n: g(0), k: g(1) }); return; }
      if (name === 'nPr' && args.length === 2) { slot.items.push({ kind: 'perm', n: g(0), k: g(1) }); return; }
      if ((name === 'gcd' || name === 'lcm') && args.length === 2) { slot.items.push({ kind: 'fn2', name, a: g(0), b: g(1) }); return; }
      if (name === 'dot' && args.length === 2) { slot.items.push({ kind: 'vec_dot', u: g(0), v: g(1) }); return; }
      if (name === 'cross' && args.length === 2) { slot.items.push({ kind: 'vec_cross', u: g(0), v: g(1) }); return; }
      if (name === 'arclen' && args.length >= 4) { slot.items.push({ kind: 'arclen', body: g(0), v: g(1), low: g(2), high: g(3) }); return; }
      if (name === 'volx' && args.length >= 4) { slot.items.push({ kind: 'volx', body: g(0), v: g(1), low: g(2), high: g(3) }); return; }
      if (name === 'int' && args.length >= 4) { slot.items.push({ kind: 'int_def', body: g(0), v: g(1), low: g(2), high: g(3) }); return; }
      if (name === 'int' && args.length === 2) { slot.items.push({ kind: 'int_indef', body: g(0), v: g(1) }); return; }
      if ((name === 'iint' || name === 'iint_polar') && args.length >= 7) {
        slot.items.push({
          kind: 'iint', coord: name === 'iint_polar' ? 'polar' : 'cart',
          body: g(0), vx: g(1), xlow: g(2), xhigh: g(3), vy: g(4), ylow: g(5), yhigh: g(6)
        });
        return;
      }
      if ((name === 'iiint' || name === 'iiint_cyl' || name === 'iiint_sph') && args.length >= 10) {
        slot.items.push({
          kind: 'iiint', coord: name === 'iiint_cyl' ? 'cyl' : name === 'iiint_sph' ? 'sph' : 'cart',
          body: g(0), vx: g(1), xlow: g(2), xhigh: g(3), vy: g(4), ylow: g(5), yhigh: g(6), vz: g(7), zlow: g(8), zhigh: g(9)
        });
        return;
      }
      if (name === 'diff' && args.length >= 4) {
        slot.items.push({ kind: 'diff_at', body: g(0), v: g(1), at: g(3) }); return;
      }
      if (name === 'diff' && args.length >= 2) {
        slot.items.push({ kind: 'diff', body: g(0), v: g(1), ord: args[2] ? g(2) : textToSlot('1') }); return;
      }
      if (name === 'pd' && args.length >= 2) {
        slot.items.push({ kind: 'pdiff', body: g(0), v: g(1) }); return;
      }
      if (name === 'lim' && args.length >= 3) {
        slot.items.push({ kind: 'lim', body: g(0), v: g(1), to: g(2) }); return;
      }
      if (name === 'sum' && args.length >= 4) {
        slot.items.push({ kind: 'sum', body: g(0), v: g(1), low: g(2), high: g(3) }); return;
      }
      if (name === 'prod' && args.length >= 4) {
        slot.items.push({ kind: 'prod', body: g(0), v: g(1), low: g(2), high: g(3) }); return;
      }
      if (name === 'det' && args.length === 1 && args[0].type === 'list' && args[0].items.every(r => r.type === 'list')) {
        slot.items.push({ kind: 'det', rows: args[0].items.map(r => r.items.map(astToSlot)) }); return;
      }
      const body = mkSlot();
      args.forEach((a, idx) => {
        if (idx > 0) body.items.push(mkTok(',', 'op'));
        appendAstToSlot(a, body, null);
      });
      slot.items.push({ kind: 'fn_call', name: name === 'log10' ? 'lg' : name, body });
    }
  }

  function codeToLineSlots(text) {
    const FE = MF.FreeExpr;
    const rawLines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('//'));
    if (!rawLines.length) return [mkSlot()];
    const known = new Set();
    return rawLines.map(line => {
      try {
        const norm = FE.normalizeFreeInput(line);
        const semi = splitTopLevel(norm, ';');
        if (semi.length > 1) {
          const rows = semi.map(part => singleExprOrEqToSlot(part, known));
          return mkSlot([{ kind: 'sys', rows }]);
        }
        return singleExprOrEqToSlot(norm, known);
      } catch (_) {
        return textToSlot(line);
      }
    });
  }

  function splitTopLevel(str, sep) {
    const res = [];
    let dp = 0, db = 0, cur = '';
    for (const ch of str) {
      if (ch === '(') dp++; else if (ch === ')') dp--;
      else if (ch === '[') db++; else if (ch === ']') db--;
      if (ch === sep && dp === 0 && db === 0) { res.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) res.push(cur.trim());
    return res;
  }

  function singleExprOrEqToSlot(norm, known) {
    const FE = MF.FreeExpr;
    let dp = 0, db = 0, eqIdx = -1;
    for (let i = 0; i < norm.length; i++) {
      const ch = norm[i];
      if (ch === '(') dp++; else if (ch === ')') dp--;
      else if (ch === '[') db++; else if (ch === ']') db--;
      if (ch === '=' && dp === 0 && db === 0 && norm[i - 1] !== '<' && norm[i - 1] !== '>' && norm[i - 1] !== '!' && norm[i - 1] !== '=' && norm[i + 1] !== '=') {
        eqIdx = i; break;
      }
    }
    if (eqIdx > 0) {
      const ls = norm.slice(0, eqIdx).trim(), rs = norm.slice(eqIdx + 1).trim();
      const fnM = ls.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*\(([^)]+)\)$/);
      if (fnM) known.add(fnM[1]);
      else if (/^[a-zA-Z][a-zA-Z0-9_]*$/.test(ls)) known.add(ls);
      const sl = mkSlot();
      appendAstToSlot(FE.parseFreeExpr(ls, known), sl, null);
      sl.items.push(mkTok('=', 'rel'));
      if (rs) appendAstToSlot(FE.parseFreeExpr(rs, known), sl, null);
      return sl;
    }
    return astToSlot(FE.parseFreeExpr(norm, known));
  }

  // =========================================================================
  // 4. RIBBON CATEGORIES (DEFAULT = 📐 常用科学!)
  // =========================================================================

  const RIBBON_CATS = [
    {
      id: 'basic', label: '📐 常用',
      items: [
        { id: 'fn:sin', glyph: 'sin', lbl: '正弦', alt: { id: 'fn:arcsin', glyph: 'arcsin', lbl: '反正弦' } },
        { id: 'fn:cos', glyph: 'cos', lbl: '余弦', alt: { id: 'fn:arccos', glyph: 'arccos', lbl: '反余弦' } },
        { id: 'fn:tan', glyph: 'tan', lbl: '正切', alt: { id: 'fn:arctan', glyph: 'arctan', lbl: '反正切' } },
        { id: 'fn:ln', glyph: 'ln', lbl: '自然对数', alt: { id: 'exp_e', glyph: 'e^□', lbl: 'e指数' } },
        { id: 'fn:lg', glyph: 'lg', lbl: '常用对数', alt: { id: 'log_base', glyph: 'logₐ□', lbl: '任意底' } },
        { id: 'sup', glyph: '□ⁿ', lbl: '次方', alt: { id: 'root', glyph: 'ⁿ√□', lbl: 'n次根' } },
        { id: 'abs', glyph: '|□|', lbl: '绝对值', alt: { id: 'cases', glyph: '{分段', lbl: '分段函数' } },
        { id: 'ch:π', glyph: 'π', lbl: '圆周率', alt: { id: 'ch:e', glyph: 'e', lbl: '底数 e' } },
        { id: 'ch:°', glyph: '°', lbl: '角度', alt: { id: 'ch:i', glyph: 'i', lbl: '虚数 i' } },
        { id: 'ch:!', glyph: 'n!', lbl: '阶乘', alt: { id: 'ch:mod', glyph: 'mod', lbl: '取余' } },
        { id: 'ch:<', glyph: '<', lbl: '小于', alt: { id: 'ch:≤', glyph: '≤', lbl: '小于等于' } },
        { id: 'ch:>', glyph: '>', lbl: '大于', alt: { id: 'ch:≥', glyph: '≥', lbl: '大于等于' } }
      ]
    },
    {
      id: 'adv', label: '𝑓(x) 进阶',
      items: [
        { id: 'sys2', glyph: '{方程组', lbl: '联立方程', alt: { id: 'cases', glyph: '{分段', lbl: '分段函数' } },
        { id: 'comb', glyph: 'Cₙᵏ', lbl: '组合数', alt: { id: 'perm', glyph: 'Aₙᵏ', lbl: '排列数' } },
        { id: 'fn2:gcd', glyph: 'gcd', lbl: '最大公约', alt: { id: 'fn2:lcm', glyph: 'lcm', lbl: '最小公倍' } },
        { id: 'ch:≠', glyph: '≠', lbl: '不等于', alt: { id: 'ch:;', glyph: ';', lbl: '分号联立' } },
        { id: 'ch:∞', glyph: '∞', lbl: '无穷大', alt: { id: 'sub', glyph: 'xₙ', lbl: '下标' } },
        { id: 'ch:r', glyph: 'r', lbl: '极径 r', alt: { id: 'ch:ρ', glyph: 'ρ', lbl: '球径 ρ' } },
        { id: 'ch:z', glyph: 'z', lbl: '变量 z', alt: { id: 'ch:n', glyph: 'n', lbl: '整数 n' } },
        { id: 'ch:t', glyph: 't', lbl: '参数 t', alt: { id: 'ch:u', glyph: 'u', lbl: '变量 u' } },
        { id: 'ch:θ', glyph: 'θ', lbl: '角 θ', alt: { id: 'ch:φ', glyph: 'φ', lbl: '角 φ' } },
        { id: 'ch:k', glyph: 'k', lbl: '索引 k', alt: { id: 'ch:m', glyph: 'm', lbl: '参数 m' } },
        { id: 'ch:a', glyph: 'a', lbl: '参数 a', alt: { id: 'ch:b', glyph: 'b', lbl: '参数 b' } },
        { id: 'ch:,', glyph: ',', lbl: '逗号', alt: { id: 'ch:c', glyph: 'c', lbl: '常数 c' } }
      ]
    },
    {
      id: 'calc', label: '∭ 微积分',
      items: [
        { id: 'int_def', glyph: '∫ₐᵇ', lbl: '定积分' },
        { id: 'int_indef', glyph: '∫', lbl: '不定积分' },
        { id: 'iint', glyph: '∬', lbl: '二重积分' },
        { id: 'iiint', glyph: '∭', lbl: '三重积分' },
        { id: 'diff', glyph: 'd/dx', lbl: '求导' },
        { id: 'diff_at', glyph: "f'(x₀)", lbl: '某点导数' },
        { id: 'pdiff', glyph: '∂/∂x', lbl: '偏导数' },
        { id: 'lim', glyph: 'lim', lbl: '极限' },
        { id: 'sum', glyph: '∑', lbl: '求和/级数' },
        { id: 'prod', glyph: '∏', lbl: '连乘' },
        { id: 'arclen', glyph: '弧长', lbl: '曲线弧长' },
        { id: 'volx', glyph: '旋转体', lbl: '旋转体积' }
      ]
    },
    {
      id: 'mat', label: '🧮 矩阵',
      items: [
        { id: 'mat2', glyph: '[2×2]', lbl: '2×2 矩阵' },
        { id: 'mat3', glyph: '[3×3]', lbl: '3×3 矩阵' },
        { id: 'det2', glyph: '|A|', lbl: '行列式' },
        { id: 'vec3', glyph: '[u]', lbl: '三维向量' },
        { id: 'fn:inv', glyph: 'A⁻¹', lbl: '逆矩阵' },
        { id: 'fn:rref', glyph: 'RREF', lbl: '行最简形' },
        { id: 'fn:trans', glyph: 'Aᵀ', lbl: '转置' },
        { id: 'fn:rank', glyph: 'rank', lbl: '矩阵秩' },
        { id: 'fn:eigen', glyph: 'λ', lbl: '特征值' },
        { id: 'vec_dot', glyph: 'u·v', lbl: '向量点积' },
        { id: 'vec_cross', glyph: 'u×v', lbl: '向量叉积' },
        { id: 'fn:norm', glyph: '‖v‖', lbl: '向量模长' }
      ]
    }
  ];

  // =========================================================================
  // 5. INTERACTIVE VISUAL EDITOR INSTANCE
  // =========================================================================

  function createEditor(container, opts) {
    opts = opts || {};
    const isMobile = !!opts.mobile;
    const onChange = opts.onChange || function () {};
    const onRun = opts.onRun || function () {};
    const onPlot = opts.onPlot || null;
    const onRibbonToggle = opts.onRibbonToggle || null;
    const canUseAns = opts.canUseAns || (() => true);

    let lines = [mkSlot()];
    let activeLineIdx = 0;
    let activeSlotId = lines[0].id;
    let caretIdx = 0;
    let activeCat = 'basic';
    let shift2nd = false;
    let ribbonCollapsed = false;
    try { ribbonCollapsed = localStorage.getItem('mf_ribbon_collapsed') === '1'; } catch (_) {}
    let undoStack = [];
    let slotMap = new Map();
    let slotOrder = [];
    let parentMap = new Map(); // slotId -> { parentSlot, itemIdx, node, lineIdx }
    let isComposing = false;
    let justEvaluated = false;

    container.innerHTML = `
      <div class="wps-wrap ${isMobile ? 'wps-mobile' : ''}${ribbonCollapsed ? ' is-ribbon-collapsed' : ''}">
        <div class="wps-canvas-card">
          <div class="wps-canvas-bar">
            <div class="wps-canvas-left">
              <span class="mfs-title">公式输入</span>
              <span class="wps-enter-hint" data-wps-enterhint>Enter 计算 · Shift+Enter 换行</span>
            </div>
            <div class="wps-canvas-tools">
              <span class="wps-struct-bar" data-wps-structbar style="display:none;"></span>
              ${onPlot ? '<button type="button" class="mfs-mini-btn primary" data-wps-plot title="将当前公式一键发送到 2D/3D 图像">画图像</button>' : ''}
              ${isMobile ? '<button type="button" class="mfs-mini-btn" data-wps-srcbtn title="打开纯文本公式编辑与粘贴">文本</button>' : ''}
              <button type="button" class="mfs-mini-btn" data-wps-addline title="添加新一行多行草稿 (Shift+Enter)">＋ 新行</button>
              <button type="button" class="mfs-mini-btn" data-wps-undo title="撤销 (Ctrl+Z)">↶ 撤销</button>
            </div>
          </div>

          <div class="wps-lines" data-wps-lines></div>
          <div class="wps-live-slot" data-wps-live></div>
          <input type="text" class="wps-kbd-sink" data-wps-sink autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
        </div>

        <div class="wps-deck">
          <div class="wps-ribbon${ribbonCollapsed ? ' is-collapsed' : ''}" data-wps-ribbon>
            <div class="wps-ribbon-head">
              <div class="wps-cat-tabs" data-wps-cats>
                <button type="button" class="wps-cat-tab wps-2nd-btn" data-wps-2nd title="切换反三角/互逆函数 (sin⇔arcsin, ln⇔e^□, lg⇔logₐ, □²⇔□ⁿ, √⇔ⁿ√)">2nd</button>
                ${RIBBON_CATS.map(c => {
                  const mobLblMap = { basic: '常用', adv: '进阶', calc: '微积分', mat: '矩阵' };
                  const shortLbl = isMobile ? (mobLblMap[c.id] || c.label) : c.label;
                  return `<button type="button" class="wps-cat-tab ${c.id === activeCat ? 'active' : ''}" data-cat="${c.id}" title="${c.label}">${shortLbl}</button>`;
                }).join('')}
              </div>
              <button type="button" class="wps-cat-tab wps-ribbon-toggle${ribbonCollapsed ? ' is-collapsed' : ''}" data-wps-ribbon-toggle title="收起或展开科学函数键盘">${ribbonCollapsed ? '▾ 函数' : '▴ 收起'}</button>
            </div>
            <div class="wps-palette" data-wps-palette${ribbonCollapsed ? ' style="display:none;"' : ''}></div>
          </div>

          <div class="wps-calc-pad">
            <div class="wps-nav-strip ${isMobile ? 'has-syskb' : ''}">
              <button type="button" class="wps-key nav" data-nav="left" title="光标左移">◀</button>
              <button type="button" class="wps-key nav" data-nav="right" title="光标右移">▶</button>
              <button type="button" class="wps-key nav" data-nav="next" title="跳到下一填格 (Tab)">${isMobile ? '下格' : '⇥ 下格'}</button>
              <button type="button" class="wps-key nav" data-nav="out" title="跳出外层括号/结构">${isMobile ? '跳出' : '⤴ 跳出'}</button>
              <button type="button" class="wps-key rel-eq" data-ch="=" title="插入方程等号 =">${isMobile ? '＝' : '＝ 方程'}</button>
              ${isMobile ? '<button type="button" class="wps-key nav" data-nav="syskb" title="呼出系统键盘">⌨</button>' : ''}
            </div>

            <div class="wps-quick-alg">
              <button type="button" class="wps-key alg" data-ch="x">x</button>
              <button type="button" class="wps-key alg" data-ch="y">y</button>
              <button type="button" class="wps-key alg" data-tpl="paren">(□)</button>
              <button type="button" class="wps-key alg" data-tpl="frac">a/b</button>
              <button type="button" class="wps-key alg" data-tpl="sqrt" data-alt-tpl="root" data-base-lbl="√□" data-alt-lbl="ⁿ√□">√□</button>
              <button type="button" class="wps-key alg" data-tpl="sq" data-alt-tpl="sup" data-base-lbl="□²" data-alt-lbl="□ⁿ">□²</button>
            </div>

            <div class="wps-numpad">
              <button type="button" class="wps-nkey danger" data-nav="clear" title="全部清空">AC</button>
              <button type="button" class="wps-nkey danger" data-nav="bksp" title="退格删除">⌫</button>
              <button type="button" class="wps-nkey op" data-ch="%" title="百分号（如 100*15% 或 100+15%）">%</button>
              <button type="button" class="wps-nkey op" data-ch="÷">÷</button>

              <button type="button" class="wps-nkey digit" data-ch="7">7</button>
              <button type="button" class="wps-nkey digit" data-ch="8">8</button>
              <button type="button" class="wps-nkey digit" data-ch="9">9</button>
              <button type="button" class="wps-nkey op" data-ch="×">×</button>

              <button type="button" class="wps-nkey digit" data-ch="4">4</button>
              <button type="button" class="wps-nkey digit" data-ch="5">5</button>
              <button type="button" class="wps-nkey digit" data-ch="6">6</button>
              <button type="button" class="wps-nkey op" data-ch="−">−</button>

              <button type="button" class="wps-nkey digit" data-ch="1">1</button>
              <button type="button" class="wps-nkey digit" data-ch="2">2</button>
              <button type="button" class="wps-nkey digit" data-ch="3">3</button>
              <button type="button" class="wps-nkey op" data-ch="+">+</button>

              <button type="button" class="wps-nkey fn" data-ch="ans" title="引用上一次计算结果">Ans</button>
              <button type="button" class="wps-nkey digit" data-ch="0">0</button>
              <button type="button" class="wps-nkey digit" data-ch=".">.</button>
              <button type="button" class="wps-nkey run" data-nav="run" title="执行计算 (Enter)">=</button>
            </div>
          </div>
        </div>

        <div class="wps-src-backdrop" data-wps-src-backdrop style="display:none;"></div>
        <details class="wps-source-fold">
          <summary>纯文本公式编辑 / 粘贴（双向同步，支持直接粘贴整段表达式）</summary>
          <div class="wps-src-sheet-head">
            <div class="wps-src-handle" aria-hidden="true"></div>
            <div class="wps-src-head-row">
              <span class="mfs-title">📋 纯文本公式编辑 / 粘贴</span>
              <button type="button" class="mfs-mini-btn" data-wps-srcclose aria-label="关闭">✕</button>
            </div>
          </div>
          <textarea class="wps-source-ta" data-wps-source spellcheck="false" placeholder="例如：125*8 + 15%、2x^2 - 5x - 3 = 0、x^2 - 5x + 6 > 0、int(sin(x),x,0,pi)"></textarea>
          <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:6px;">
            <button type="button" class="mfs-mini-btn" data-wps-applysrc>同步到画布</button>
            <button type="button" class="mfs-mini-btn primary" data-wps-applyrun>同步并计算</button>
          </div>
        </details>
      </div>
    `;

    const ribbonEl = container.querySelector('[data-wps-ribbon]');
    const ribbonToggleBtn = container.querySelector('[data-wps-ribbon-toggle]');
    const catsEl = container.querySelector('[data-wps-cats]');
    const palEl = container.querySelector('[data-wps-palette]');
    const linesEl = container.querySelector('[data-wps-lines]');
    const liveSlotEl = container.querySelector('[data-wps-live]');
    const structBarEl = container.querySelector('[data-wps-structbar]');
    const enterHintEl = container.querySelector('[data-wps-enterhint]');
    const sinkEl = container.querySelector('[data-wps-sink]');
    const sysKbBtn = container.querySelector('[data-nav="syskb"]');
    const srcFoldEl = container.querySelector('.wps-source-fold');
    const srcBackdropEl = container.querySelector('[data-wps-src-backdrop]');
    const srcOpenBtn = container.querySelector('[data-wps-srcbtn]');
    const srcCloseBtn = container.querySelector('[data-wps-srcclose]');
    const srcTa = container.querySelector('[data-wps-source]');

    if (isMobile && sinkEl) {
      sinkEl.readOnly = true;
      sinkEl.setAttribute('inputmode', 'none');
    }

    function dismissSystemKeyboard() {
      if (!isMobile || !sinkEl) return;
      if (document.activeElement === sinkEl) {
        try { sinkEl.blur(); } catch (_) {}
      }
      sinkEl.setAttribute('inputmode', 'none');
      sinkEl.readOnly = true;
      if (sysKbBtn) sysKbBtn.classList.remove('active');
    }

    function openSourceSheet() {
      if (!srcFoldEl) return;
      srcTa.value = getCode();
      srcFoldEl.open = true;
      srcFoldEl.classList.add('is-sheet-open');
      if (srcBackdropEl) srcBackdropEl.style.display = 'block';
    }

    function closeSourceSheet() {
      if (!srcFoldEl || (!srcFoldEl.open && !srcFoldEl.classList.contains('is-sheet-open'))) return false;
      srcFoldEl.open = false;
      srcFoldEl.classList.remove('is-sheet-open');
      if (srcBackdropEl) srcBackdropEl.style.display = 'none';
      return true;
    }

    function triggerFeedback(kind) {
      if (MF.Feedback && typeof MF.Feedback.tap === 'function') {
        MF.Feedback.tap(kind || 'key');
      }
    }

    let fastPointerActive = false;
    let lastFastUpTs = 0;
    let lastFastDownTs = 0;
    let lastFastX = 0;
    let lastFastY = 0;
    let lastPaletteRebuildTs = 0;

    if (isMobile) {
      window.addEventListener('pointerdown', e => {
        if (!container.isConnected) return;
        fastPointerActive = false;
        lastFastUpTs = 0;
        lastFastDownTs = 0;
        const t = e.target;
        if (t !== sinkEl && !(t && t.closest && t.closest('[data-nav="syskb"]'))) {
          dismissSystemKeyboard();
        }
      }, true);
      const markFastUp = () => {
        if (!container.isConnected) return;
        if (fastPointerActive) {
          fastPointerActive = false;
          lastFastUpTs = performance.now();
        }
      };
      window.addEventListener('pointerup', markFastUp, true);
      window.addEventListener('pointercancel', markFastUp, true);
      document.addEventListener('click', e => {
        if (!container.isConnected || !e.isTrusted) return;
        if (e.detail === 0 && !e.clientX && !e.clientY) return;
        const now = performance.now();
        const recent = fastPointerActive || (now - lastFastUpTs) < 420 || (now - lastFastDownTs) < 480;
        if (!recent) return;
        const dx = Math.abs((e.clientX || 0) - lastFastX);
        const dy = Math.abs((e.clientY || 0) - lastFastY);
        if (dx < 24 && dy < 24) {
          e.preventDefault();
          e.stopImmediatePropagation();
          lastFastUpTs = 0;
          lastFastDownTs = 0;
        }
      }, true);
    }

    function bindFastKey(btn, fn, fbKind) {
      if (!btn) return;
      if (isMobile) {
        btn.addEventListener('pointerdown', e => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault();
          fastPointerActive = true;
          lastFastDownTs = performance.now();
          lastFastX = e.clientX || 0;
          lastFastY = e.clientY || 0;
          btn._wpsFastTs = lastFastDownTs;
          btn.classList.add('is-pressed');
          setTimeout(() => btn.classList.remove('is-pressed'), 110);
          triggerFeedback(fbKind);
          fn();
        });
      }
      btn.addEventListener('click', e => {
        const now = performance.now();
        if (isMobile && (
          (btn._wpsFastTs && (now - btn._wpsFastTs) < 500) ||
          (e.isTrusted && (now - lastFastUpTs) < 420 && (now - lastPaletteRebuildTs) < 480)
        )) return;
        triggerFeedback(fbKind);
        fn();
      });
    }

    function syncRibbonCollapse(notify) {
      const wrap = container.querySelector('.wps-wrap');
      if (wrap) wrap.classList.toggle('is-ribbon-collapsed', ribbonCollapsed);
      if (ribbonEl) ribbonEl.classList.toggle('is-collapsed', ribbonCollapsed);
      if (palEl) palEl.style.display = ribbonCollapsed ? 'none' : '';
      if (ribbonToggleBtn) {
        ribbonToggleBtn.textContent = ribbonCollapsed ? '▾ 函数' : '▴ 收起';
        ribbonToggleBtn.classList.toggle('is-collapsed', ribbonCollapsed);
      }
      try { localStorage.setItem('mf_ribbon_collapsed', ribbonCollapsed ? '1' : '0'); } catch (_) {}
      if (notify && onRibbonToggle) onRibbonToggle(ribbonCollapsed);
    }

    if (srcFoldEl) {
      srcFoldEl.addEventListener('toggle', () => {
        if (srcFoldEl.open) {
          srcTa.value = getCode();
          if (isMobile) {
            srcFoldEl.classList.add('is-sheet-open');
            if (srcBackdropEl) srcBackdropEl.style.display = 'block';
          }
        } else if (isMobile) {
          srcFoldEl.classList.remove('is-sheet-open');
          if (srcBackdropEl) srcBackdropEl.style.display = 'none';
        }
      });
    }
    if (srcOpenBtn) srcOpenBtn.addEventListener('click', () => { triggerFeedback('key'); openSourceSheet(); });
    if (srcCloseBtn) srcCloseBtn.addEventListener('click', closeSourceSheet);
    if (srcBackdropEl) srcBackdropEl.addEventListener('click', closeSourceSheet);

    function snapshot() {
      undoStack.push(JSON.stringify({ lines, activeLineIdx, activeSlotId, caretIdx }));
      if (undoStack.length > 40) undoStack.shift();
    }

    function rebuildIndex() {
      slotMap = new Map();
      slotOrder = [];
      parentMap = new Map();
      function walkSlot(sl, lineIdx, parentInfo) {
        slotMap.set(sl.id, { slot: sl, lineIdx });
        slotOrder.push(sl.id);
        if (parentInfo) parentMap.set(sl.id, parentInfo);
        sl.items.forEach((it, idx) => {
          if (it.kind !== 'tok') {
            getChildSlots(it).forEach(ch => walkSlot(ch, lineIdx, { parentSlot: sl, itemIdx: idx, node: it, lineIdx }));
          }
        });
      }
      lines.forEach((ln, idx) => walkSlot(ln, idx, null));
      if (!slotMap.has(activeSlotId)) {
        activeLineIdx = Math.min(activeLineIdx, lines.length - 1);
        activeSlotId = lines[activeLineIdx].id;
        caretIdx = lines[activeLineIdx].items.length;
      }
    }

    function findEnclosingResizableNode() {
      let sid = activeSlotId;
      while (sid && parentMap.has(sid)) {
        const info = parentMap.get(sid);
        if (info.node && ['matrix', 'det', 'vec', 'sys', 'cases'].includes(info.node.kind)) {
          return info.node;
        }
        sid = info.parentSlot.id;
      }
      return null;
    }

    function updateStructBar() {
      const node = findEnclosingResizableNode();
      if (!node) {
        structBarEl.style.display = 'none';
        structBarEl.innerHTML = '';
        return;
      }
      structBarEl.style.display = 'inline-flex';
      if (node.kind === 'matrix') {
        const r = node.rows.length, c = node.rows[0].length;
        structBarEl.innerHTML = `
          <span class="wps-sb-lbl">矩阵 ${r}×${c}</span>
          <button type="button" class="mfs-mini-btn" data-resize="addRow" ${r >= 6 ? 'disabled' : ''}>+行</button>
          <button type="button" class="mfs-mini-btn" data-resize="delRow" ${r <= 1 ? 'disabled' : ''}>-行</button>
          <button type="button" class="mfs-mini-btn" data-resize="addCol" ${c >= 6 ? 'disabled' : ''}>+列</button>
          <button type="button" class="mfs-mini-btn" data-resize="delCol" ${c <= 1 ? 'disabled' : ''}>-列</button>
        `;
      } else if (node.kind === 'det') {
        const n = node.rows.length;
        structBarEl.innerHTML = `
          <span class="wps-sb-lbl">行列式 ${n}阶</span>
          <button type="button" class="mfs-mini-btn" data-resize="addDim" ${n >= 5 ? 'disabled' : ''}>+阶</button>
          <button type="button" class="mfs-mini-btn" data-resize="delDim" ${n <= 2 ? 'disabled' : ''}>-阶</button>
        `;
      } else if (node.kind === 'vec') {
        const n = node.items.length;
        structBarEl.innerHTML = `
          <span class="wps-sb-lbl">向量 ${n}维</span>
          <button type="button" class="mfs-mini-btn" data-resize="addDim" ${n >= 6 ? 'disabled' : ''}>+维</button>
          <button type="button" class="mfs-mini-btn" data-resize="delDim" ${n <= 2 ? 'disabled' : ''}>-维</button>
        `;
      } else if (node.kind === 'sys') {
        const n = node.rows.length;
        structBarEl.innerHTML = `
          <span class="wps-sb-lbl">方程组 ${n}行</span>
          <button type="button" class="mfs-mini-btn" data-resize="addRow" ${n >= 5 ? 'disabled' : ''}>+方程</button>
          <button type="button" class="mfs-mini-btn" data-resize="delRow" ${n <= 2 ? 'disabled' : ''}>-方程</button>
        `;
      } else if (node.kind === 'cases') {
        const n = node.rows.length;
        structBarEl.innerHTML = `
          <span class="wps-sb-lbl">分段 ${n}段</span>
          <button type="button" class="mfs-mini-btn" data-resize="addRow" ${n >= 5 ? 'disabled' : ''}>+分支</button>
          <button type="button" class="mfs-mini-btn" data-resize="delRow" ${n <= 2 ? 'disabled' : ''}>-分支</button>
        `;
      }
      structBarEl.querySelectorAll('[data-resize]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          resizeActiveStructure(btn.dataset.resize);
        });
      });
    }

    function resizeActiveStructure(action) {
      rebuildIndex();
      const node = findEnclosingResizableNode();
      if (!node) return false;
      snapshot();
      if (node.kind === 'matrix') {
        const cols = node.rows[0].length;
        if (action === 'addRow' && node.rows.length < 6) {
          node.rows.push(Array.from({ length: cols }, () => mkSlot()));
        } else if (action === 'delRow' && node.rows.length > 1) {
          node.rows.pop();
        } else if (action === 'addCol' && cols < 6) {
          node.rows.forEach(r => r.push(mkSlot()));
        } else if (action === 'delCol' && cols > 1) {
          node.rows.forEach(r => r.pop());
        }
      } else if (node.kind === 'det') {
        const n = node.rows.length;
        if ((action === 'addDim' || action === 'addRow') && n < 5) {
          node.rows.forEach(r => r.push(mkSlot()));
          node.rows.push(Array.from({ length: n + 1 }, () => mkSlot()));
        } else if ((action === 'delDim' || action === 'delRow') && n > 2) {
          node.rows.pop();
          node.rows.forEach(r => r.pop());
        }
      } else if (node.kind === 'vec') {
        if ((action === 'addDim' || action === 'addCol') && node.items.length < 6) {
          node.items.push(mkSlot());
        } else if ((action === 'delDim' || action === 'delCol') && node.items.length > 2) {
          node.items.pop();
        }
      } else if (node.kind === 'sys') {
        if (action === 'addRow' && node.rows.length < 5) {
          const ns = mkSlot();
          node.rows.push(ns);
          activeSlotId = ns.id;
          caretIdx = 0;
        } else if (action === 'delRow' && node.rows.length > 2) {
          node.rows.pop();
        }
      } else if (node.kind === 'cases') {
        if (action === 'addRow' && node.rows.length < 5) {
          const ne = mkSlot();
          node.rows.splice(node.rows.length - 1, 0, { expr: ne, cond: mkSlot() });
          activeSlotId = ne.id;
          caretIdx = 0;
        } else if (action === 'delRow' && node.rows.length > 2) {
          node.rows.splice(node.rows.length - 2, 1);
        }
      }
      render();
      return true;
    }

    function syncQuickAlg2nd() {
      const btn2nd = container.querySelector('[data-wps-2nd]');
      if (btn2nd) btn2nd.classList.toggle('active', shift2nd);
      container.querySelectorAll('[data-alt-tpl]').forEach(btn => {
        btn.textContent = shift2nd ? btn.dataset.altLbl : btn.dataset.baseLbl;
        btn.classList.toggle('is-2nd-alt', shift2nd);
      });
    }

    function renderPalette() {
      lastPaletteRebuildTs = performance.now();
      const cat = RIBBON_CATS.find(c => c.id === activeCat) || RIBBON_CATS[0];
      syncQuickAlg2nd();
      palEl.innerHTML = cat.items.map(it => {
        const useAlt = shift2nd && it.alt;
        const cur = useAlt ? it.alt : it;
        const hasHint = !useAlt && !!it.alt;
        const subHint = hasHint ? `<span class="wps-tpl-alt-hint">${esc(it.alt.glyph)}</span>` : '';
        return `<button type="button" class="wps-tpl-btn${hasHint ? ' has-alt' : ''}${useAlt ? ' is-2nd-alt' : ''}" data-item="${cur.id}">${subHint}<span class="wps-tpl-glyph">${esc(cur.glyph)}</span><span class="wps-tpl-lbl">${esc(cur.lbl)}</span></button>`;
      }).join('');
      palEl.querySelectorAll('[data-item]').forEach(btn => {
        bindFastKey(btn, () => {
          const id = btn.dataset.item;
          if (id.startsWith('ch:')) insertChar(id.slice(3));
          else insertTemplate(id);
        }, 'key');
      });
    }

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function isAtomicChunkTok(it) {
      return !!(it && it.kind === 'tok' && it.cls !== 'op' && it.cls !== 'rel' && it.text !== ',' && it.text !== ';');
    }

    function renderSlotHtml(slot, isRoot) {
      const isActive = slot.id === activeSlotId;
      const isEmpty = slot.items.length === 0;
      const cls = `wps-slot${isRoot ? ' is-root' : ' is-subslot'}${isEmpty ? ' is-empty' : ''}${isActive ? ' is-active' : ''}`;
      let inner = '';
      if (isEmpty) {
        if (isRoot && lines.length === 1) {
          inner = (isActive ? '<span class="wps-caret"></span>' : '') + '<span class="wps-empty-hint">输入算式、方程、不等式、积分或矩阵…</span>';
        } else {
          inner = isActive ? '<span class="wps-caret"></span>' : '<span class="wps-placeholder"></span>';
        }
      } else {
        let caretEmitted = false;
        let i = 0;
        while (i < slot.items.length) {
          const it = slot.items[i];
          if (isRoot && isAtomicChunkTok(it)) {
            // Keep contiguous number/decimal/postfix or identifier tokens inside an unbreakable .wps-chunk
            // so a number like 5325 NEVER splits across two wrapped lines (caret stays glued inside too)!
            let chunkHtml = '';
            while (i < slot.items.length && isAtomicChunkTok(slot.items[i])) {
              if (isActive && !caretEmitted && caretIdx === i) {
                chunkHtml += '<span class="wps-caret"></span>';
                caretEmitted = true;
              }
              const cur = slot.items[i];
              const disp = cur.text === 'ans' ? 'Ans' : cur.text;
              chunkHtml += `<span class="wps-tok ${cur.cls}" data-sid="${slot.id}" data-idx="${i}">${esc(disp)}</span>`;
              i++;
            }
            if (isActive && !caretEmitted && caretIdx === i) {
              chunkHtml += '<span class="wps-caret"></span>';
              caretEmitted = true;
            }
            inner += `<span class="wps-chunk">${chunkHtml}</span>`;
          } else {
            if (isActive && !caretEmitted && caretIdx === i) {
              inner += '<span class="wps-caret"></span>';
              caretEmitted = true;
            }
            if (it.kind === 'tok') {
              const disp = it.text === 'ans' ? 'Ans' : it.text;
              inner += `<span class="wps-tok ${it.cls}" data-sid="${slot.id}" data-idx="${i}">${esc(disp)}</span>`;
            } else {
              inner += `<span class="wps-node-wrap" data-sid="${slot.id}" data-idx="${i}">${renderNodeHtml(it)}</span>`;
            }
            i++;
          }
        }
        if (isActive && !caretEmitted && caretIdx === slot.items.length) {
          inner += '<span class="wps-caret"></span>';
        }
      }
      return `<span class="${cls}" data-slot="${slot.id}">${inner}</span>`;
    }

    function renderNodeHtml(n) {
      const r = sl => renderSlotHtml(sl, false);
      switch (n.kind) {
        case 'frac':
          return `<span class="wps-frac"><span class="wps-frac-num">${r(n.num)}</span><span class="wps-frac-den">${r(n.den)}</span></span>`;
        case 'sup':
          return `<span class="wps-sup-wrap">${r(n.base)}<span class="wps-sup-exp">${r(n.exp)}</span></span>`;
        case 'sup_only':
          return `<span class="wps-sup-wrap"><span class="wps-sup-exp">${r(n.exp)}</span></span>`;
        case 'sub':
          return `<span class="wps-sub-wrap">${r(n.base)}<span class="wps-sub-idx">${r(n.sub)}</span></span>`;
        case 'sub_only':
          return `<span class="wps-sub-wrap"><span class="wps-sub-idx">${r(n.sub)}</span></span>`;
        case 'sqrt':
          return `<span class="wps-sqrt"><span class="wps-sqrt-rad">√</span><span class="wps-sqrt-body">${r(n.body)}</span></span>`;
        case 'root':
          return `<span class="wps-sqrt"><span class="wps-root-idx">${r(n.idx)}</span><span class="wps-sqrt-rad">√</span><span class="wps-sqrt-body">${r(n.body)}</span></span>`;
        case 'paren':
          return `<span class="wps-fence"><span class="wps-fence-d">(</span>${r(n.body)}<span class="wps-fence-d">)</span></span>`;
        case 'abs':
          return `<span class="wps-fence"><span class="wps-fence-d">|</span>${r(n.body)}<span class="wps-fence-d">|</span></span>`;
        case 'fn_call':
          return `<span class="wps-fence"><span class="wps-tok fn">${esc(n.name)}</span><span class="wps-fence-d">(</span>${r(n.body)}<span class="wps-fence-d">)</span></span>`;
        case 'fn2':
          return `<span class="wps-fence"><span class="wps-tok fn">${esc(n.name)}</span><span class="wps-fence-d">(</span>${r(n.a)}<span class="wps-tok op">,</span>${r(n.b)}<span class="wps-fence-d">)</span></span>`;
        case 'log_base':
          return `<span class="wps-fence"><span class="wps-sub-wrap"><span class="wps-tok fn">log</span><span class="wps-sub-idx">${r(n.base)}</span></span><span class="wps-fence-d">(</span>${r(n.body)}<span class="wps-fence-d">)</span></span>`;
        case 'comb':
          return `<span class="wps-comb-wrap"><span class="wps-tok fn">C</span><span class="wps-comb-scripts"><span class="wps-comb-k">${r(n.k)}</span><span class="wps-comb-n">${r(n.n)}</span></span></span>`;
        case 'perm':
          return `<span class="wps-comb-wrap"><span class="wps-tok fn">A</span><span class="wps-comb-scripts"><span class="wps-comb-k">${r(n.k)}</span><span class="wps-comb-n">${r(n.n)}</span></span></span>`;
        case 'vec_dot':
          return `<span class="wps-bigop">${r(n.u)}<span class="wps-tok op">·</span>${r(n.v)}</span>`;
        case 'vec_cross':
          return `<span class="wps-bigop">${r(n.u)}<span class="wps-tok op">×</span>${r(n.v)}</span>`;
        case 'arclen':
          return `<span class="wps-bigop"><span class="wps-coord-pill">弧长</span><span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.high)}${r(n.low)}</span></span><span class="wps-fence"><span class="wps-fence-d">(</span>${r(n.body)}<span class="wps-fence-d">)</span></span><span class="wps-diff-tail">d${r(n.v)}</span></span>`;
        case 'volx':
          return `<span class="wps-bigop"><span class="wps-coord-pill">旋转体</span><span class="wps-tok var">π</span><span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.high)}${r(n.low)}</span></span><span class="wps-fence"><span class="wps-fence-d">[</span>${r(n.body)}<span class="wps-fence-d">]²</span></span><span class="wps-diff-tail">d${r(n.v)}</span></span>`;
        case 'int_def':
          return `<span class="wps-bigop"><span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.high)}${r(n.low)}</span></span>${r(n.body)}<span class="wps-diff-tail">d${r(n.v)}</span></span>`;
        case 'int_indef':
          return `<span class="wps-bigop"><span class="wps-int-sym">∫</span>${r(n.body)}<span class="wps-diff-tail">d${r(n.v)}</span></span>`;
        case 'iint': {
          const tag = n.coord === 'polar' ? `<span class="wps-coord-pill" data-toggle-coord="${n.xlow.id}" title="点此切换直角/极坐标">极</span>` : `<span class="wps-coord-pill" data-toggle-coord="${n.xlow.id}" title="点此切换直角/极坐标">直</span>`;
          const jac = n.coord === 'polar' ? '<span style="font-style:italic;font-size:0.85em;margin-left:3px;color:#38bdf8;">r</span>' : '';
          return `<span class="wps-bigop">${tag}<span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.xhigh)}${r(n.xlow)}</span></span><span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.yhigh)}${r(n.ylow)}</span></span>${r(n.body)}${jac}<span class="wps-diff-tail">d${r(n.vy)}d${r(n.vx)}</span></span>`;
        }
        case 'iiint': {
          const lbl = n.coord === 'cyl' ? '柱' : n.coord === 'sph' ? '球' : '直';
          const jac = n.coord === 'cyl' ? '<span style="font-style:italic;font-size:0.8em;margin-left:2px;color:#38bdf8;">r</span>' : n.coord === 'sph' ? '<span style="font-style:italic;font-size:0.78em;margin-left:2px;color:#38bdf8;">ρ²sinφ</span>' : '';
          return `<span class="wps-bigop"><span class="wps-coord-pill" data-toggle-coord3="${n.xlow.id}" title="点此循环切换直角/柱/球坐标">${lbl}</span><span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.xhigh)}${r(n.xlow)}</span></span><span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.yhigh)}${r(n.ylow)}</span></span><span class="wps-int-pair"><span class="wps-int-sym">∫</span><span class="wps-int-lims">${r(n.zhigh)}${r(n.zlow)}</span></span>${r(n.body)}${jac}<span class="wps-diff-tail">d${r(n.vz)}d${r(n.vy)}d${r(n.vx)}</span></span>`;
        }
        case 'diff':
          return `<span class="wps-bigop"><span class="wps-frac"><span class="wps-frac-num">d<span class="wps-sup-exp">${r(n.ord)}</span></span><span class="wps-frac-den">d${r(n.v)}</span></span><span class="wps-fence"><span class="wps-fence-d">(</span>${r(n.body)}<span class="wps-fence-d">)</span></span></span>`;
        case 'diff_at':
          return `<span class="wps-bigop"><span class="wps-frac"><span class="wps-frac-num">d</span><span class="wps-frac-den">d${r(n.v)}</span></span><span class="wps-fence"><span class="wps-fence-d">(</span>${r(n.body)}<span class="wps-fence-d">)</span></span><span class="wps-eval-bar">${esc(slotToExpr(n.v) || 'x')}=${r(n.at)}</span></span>`;
        case 'pdiff':
          return `<span class="wps-bigop"><span class="wps-frac"><span class="wps-frac-num">∂</span><span class="wps-frac-den">∂${r(n.v)}</span></span><span class="wps-fence"><span class="wps-fence-d">(</span>${r(n.body)}<span class="wps-fence-d">)</span></span></span>`;
        case 'lim':
          return `<span class="wps-bigop"><span class="wps-stackop"><span class="wps-lim-word">lim</span><span class="wps-stack-row">${r(n.v)}→${r(n.to)}</span></span>${r(n.body)}</span>`;
        case 'sum':
        case 'prod':
          return `<span class="wps-bigop"><span class="wps-stackop">${r(n.high)}<span class="wps-stack-sym">${n.kind === 'sum' ? '∑' : '∏'}</span><span class="wps-stack-row">${r(n.v)}=${r(n.low)}</span></span>${r(n.body)}</span>`;
        case 'matrix':
          return `<span class="wps-mat-wrap"><span class="wps-mat-br l"></span><span class="wps-mat-grid">${n.rows.map(row => `<span class="wps-mat-row">${row.map(r).join('')}</span>`).join('')}</span><span class="wps-mat-br r"></span></span>`;
        case 'det':
          return `<span class="wps-mat-wrap"><span class="wps-mat-br bar"></span><span class="wps-mat-grid">${n.rows.map(row => `<span class="wps-mat-row">${row.map(r).join('')}</span>`).join('')}</span><span class="wps-mat-br bar"></span></span>`;
        case 'vec':
          return `<span class="wps-fence"><span class="wps-fence-d">[</span>${n.items.map(r).join('<span class="wps-tok op">,</span>')}<span class="wps-fence-d">]</span></span>`;
        case 'cases':
          return `<span class="wps-mat-wrap"><span class="wps-mat-br brace">{</span><span class="wps-mat-grid">${n.rows.map(row => `<span class="wps-mat-row">${r(row.expr)}<span class="wps-tok op">,</span>${r(row.cond)}</span>`).join('')}</span></span>`;
        case 'sys':
          return `<span class="wps-mat-wrap"><span class="wps-mat-br brace">{</span><span class="wps-mat-grid">${n.rows.map(row => `<span class="wps-mat-row">${r(row)}</span>`).join('')}</span></span>`;
        default:
          return '';
      }
    }

    function ensureCaretVisible() {
      const sc = linesEl.querySelector(`[data-linescroll="${activeLineIdx}"]`);
      if (!sc) return;
      const target = sc.querySelector('.wps-caret') || sc.querySelector('.wps-slot.is-active');
      if (!target) return;
      const scRect = sc.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      if (scRect.width) {
        const pad = 28;
        if (tRect.right > scRect.right - pad) {
          sc.scrollLeft += (tRect.right - (scRect.right - pad));
        } else if (tRect.left < scRect.left + pad) {
          sc.scrollLeft = Math.max(0, sc.scrollLeft - ((scRect.left + pad) - tRect.left));
        }
      }
      // Keep active line / caret vertically visible inside bounded mobile .wps-lines scroll box
      const lRect = linesEl.getBoundingClientRect();
      if (lRect.height && linesEl.scrollHeight > linesEl.clientHeight + 2) {
        const vPad = 14;
        if (tRect.bottom > lRect.bottom - vPad) {
          linesEl.scrollTop += (tRect.bottom - (lRect.bottom - vPad));
        } else if (tRect.top < lRect.top + vPad) {
          linesEl.scrollTop = Math.max(0, linesEl.scrollTop - ((lRect.top + vPad) - tRect.top));
        }
      }
    }

    function render() {
      rebuildIndex();
      // Preserve both horizontal line scroll AND vertical lines scroll across DOM rebuilds!
      const prevLinesScrollTop = linesEl.scrollTop;
      const prevScrollLefts = [];
      linesEl.querySelectorAll('.wps-line-scroll').forEach((el, i) => {
        prevScrollLefts[i] = el.scrollLeft;
      });

      if (enterHintEl) {
        enterHintEl.textContent = lines.length > 1 ? 'Ctrl+Enter 全部计算 · Enter 换行' : 'Enter 计算 · Shift+Enter 换行';
      }
      linesEl.innerHTML = lines.map((ln, idx) => `
        <div class="wps-line-row ${idx === activeLineIdx ? 'active-line' : ''}" data-line="${idx}">
          ${lines.length > 1 ? `
          <div class="wps-line-num">
            <span class="wps-ln-tag">L${idx + 1}</span>
            <button type="button" class="wps-ln-del" data-delline="${idx}" title="删除此行">✕</button>
          </div>` : ''}
          <div class="wps-line-scroll" data-linescroll="${idx}">
            ${renderSlotHtml(ln, true)}
          </div>
        </div>
      `).join('');

      linesEl.querySelectorAll('.wps-line-scroll').forEach((el, i) => {
        if (prevScrollLefts[i]) el.scrollLeft = prevScrollLefts[i];
      });
      if (prevLinesScrollTop) linesEl.scrollTop = prevLinesScrollTop;
      ensureCaretVisible();

      updateStructBar();
      const code = getCode();
      // Skip writing raw source textarea on every keystroke while folded closed
      if (srcFoldEl && srcFoldEl.open) {
        srcTa.value = code;
      }
      onChange(code, getLatexLines());

      linesEl.querySelectorAll('[data-delline]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          snapshot();
          const i = Number(btn.dataset.delline);
          lines.splice(i, 1);
          if (!lines.length) lines = [mkSlot()];
          activeLineIdx = Math.min(activeLineIdx, lines.length - 1);
          activeSlotId = lines[activeLineIdx].id;
          caretIdx = lines[activeLineIdx].items.length;
          render();
        });
      });

      linesEl.querySelectorAll('[data-toggle-coord]').forEach(el => {
        el.addEventListener('click', e => {
          e.stopPropagation();
          toggleIntegralCoord(el.dataset.toggleCoord, 2);
        });
      });
      linesEl.querySelectorAll('[data-toggle-coord3]').forEach(el => {
        el.addEventListener('click', e => {
          e.stopPropagation();
          toggleIntegralCoord(el.dataset.toggleCoord3, 3);
        });
      });
    }

    function toggleIntegralCoord(xlowId, dim) {
      function walk(sl) {
        for (const it of sl.items) {
          if (dim === 2 && it.kind === 'iint' && it.xlow.id === xlowId) {
            snapshot();
            it.coord = it.coord === 'polar' ? 'cart' : 'polar';
            if (it.coord === 'polar') {
              it.vx = textToSlot('θ'); it.vy = textToSlot('r');
              it.xlow = textToSlot('0'); it.xhigh = textToSlot('π');
              it.ylow = textToSlot('0'); it.yhigh = textToSlot('2');
            } else {
              it.vx = textToSlot('x'); it.vy = textToSlot('y');
            }
            return true;
          }
          if (dim === 3 && it.kind === 'iiint' && it.xlow.id === xlowId) {
            snapshot();
            const next = it.coord === 'cart' ? 'cyl' : it.coord === 'cyl' ? 'sph' : 'cart';
            it.coord = next;
            if (next === 'cyl') {
              it.vx = textToSlot('θ'); it.vy = textToSlot('r'); it.vz = textToSlot('z');
              it.xhigh = textToSlot('2π');
            } else if (next === 'sph') {
              it.vx = textToSlot('θ'); it.vy = textToSlot('φ'); it.vz = textToSlot('ρ');
              it.xhigh = textToSlot('2π'); it.yhigh = textToSlot('π');
            } else {
              it.vx = textToSlot('x'); it.vy = textToSlot('y'); it.vz = textToSlot('z');
            }
            return true;
          }
          for (const ch of getChildSlots(it)) if (walk(ch)) return true;
        }
        return false;
      }
      for (const ln of lines) if (walk(ln)) break;
      render();
    }

    function getActiveSlot() {
      rebuildIndex();
      const entry = slotMap.get(activeSlotId);
      if (entry) return entry.slot;
      activeLineIdx = 0;
      activeSlotId = lines[0].id;
      caretIdx = lines[0].items.length;
      return lines[0];
    }

    function isWrappableNumeratorItem(it) {
      if (!it) return false;
      if (it.kind === 'tok') {
        if (it.cls === 'post') return true;
        if (it.cls === 'op' || it.cls === 'rel') return false;
        if (it.text === ',' || it.text === ';') return false;
        return true;
      }
      return !['cases', 'sys'].includes(it.kind);
    }

    function extractPrecedingBase(sl) {
      if (caretIdx <= 0) return null;
      const prev = sl.items[caretIdx - 1];
      if (!prev) return null;
      if (prev.kind !== 'tok') {
        if (['cases', 'sys'].includes(prev.kind)) return null;
        sl.items.splice(caretIdx - 1, 1);
        caretIdx--;
        return mkSlot([prev]);
      }
      if (prev.cls === 'op' || prev.cls === 'rel' || prev.text === ',' || prev.text === ';') return null;
      // Multi-digit numeric literal (e.g. 12 -> 12^□)
      if (/^[0-9.]$/.test(prev.text)) {
        let start = caretIdx - 1;
        while (start > 0 && sl.items[start - 1].kind === 'tok' && /^[0-9.]$/.test(sl.items[start - 1].text)) start--;
        const items = sl.items.splice(start, caretIdx - start);
        caretIdx = start;
        return mkSlot(items);
      }
      // Single variable/constant/fn token (e.g. 2x + □² -> 2 * x²)
      sl.items.splice(caretIdx - 1, 1);
      caretIdx--;
      return mkSlot([prev]);
    }

    function wrapPrecedingIntoFraction(sl) {
      const numSlot = mkSlot();
      if (caretIdx > 0 && isWrappableNumeratorItem(sl.items[caretIdx - 1])) {
        let start = caretIdx - 1;
        while (start > 0 && isWrappableNumeratorItem(sl.items[start - 1])) start--;
        const grabbed = sl.items.splice(start, caretIdx - start);
        if (grabbed.length === 1 && grabbed[0].kind === 'paren') {
          numSlot.items = grabbed[0].body.items;
        } else {
          numSlot.items = grabbed;
        }
        caretIdx = start;
      }
      const frac = { kind: 'frac', num: numSlot, den: mkSlot() };
      sl.items.splice(caretIdx, 0, frac);
      activeSlotId = numSlot.items.length ? frac.den.id : frac.num.id;
      caretIdx = 0;
      render();
    }

    function resetAfterEval(withAns) {
      justEvaluated = false;
      snapshot();
      lines = [withAns ? mkSlot([mkTok('ans', 'var')]) : mkSlot()];
      activeLineIdx = 0;
      activeSlotId = lines[0].id;
      caretIdx = lines[0].items.length;
      rebuildIndex();
    }

    function insertChar(ch) {
      if (ch === ' ' || ch === '\t') return;
      let didSnap = false;
      if (justEvaluated) {
        const isContOp = ['+', '-', '−', '*', '×', '/', '÷', '^', '%', '!'].includes(ch);
        if (isContOp && canUseAns()) {
          resetAfterEval(true);
          didSnap = true;
        } else if (ch !== '=' && ch !== ')') {
          resetAfterEval(false);
          didSnap = true;
        } else {
          justEvaluated = false;
        }
      }
      if (ch === '^') {
        insertTemplate('sup', didSnap);
        return;
      }
      if (!didSnap) snapshot();
      const sl = getActiveSlot();

      // Ergonomic physical keyboard ')': jump out of active paren/fn_call/abs slot when at end
      if (ch === ')') {
        const p = parentMap.get(activeSlotId);
        if (p && p.node && ['paren', 'fn_call', 'abs', 'log_base'].includes(p.node.kind) && caretIdx === sl.items.length) {
          activeSlotId = p.parentSlot.id;
          activeLineIdx = p.lineIdx;
          caretIdx = p.itemIdx + 1;
          render();
          return;
        }
      }

      // Auto-combine <=, >=, != on physical keyboard!
      if (ch === '=' && caretIdx > 0 && sl.items[caretIdx - 1].kind === 'tok') {
        const prevText = sl.items[caretIdx - 1].text;
        if (prevText === '<' || prevText === '>' || prevText === '!') {
          sl.items[caretIdx - 1] = mkTok(prevText === '<' ? '≤' : prevText === '>' ? '≥' : '≠', 'rel');
          render();
          return;
        }
      }

      // Smart '/' fraction conversion: wraps preceding tokens, parens, roots, powers, functions!
      if (ch === '/') {
        wrapPrecedingIntoFraction(sl);
        return;
      }

      if (ch === '*') ch = '×';
      if (ch === '−') ch = '-';
      if (ch === '÷') {
        sl.items.splice(caretIdx, 0, mkTok('÷', 'op'));
        caretIdx++;
        render();
        return;
      }
      sl.items.splice(caretIdx, 0, mkTok(ch));
      caretIdx++;
      render();
    }

    function insertTemplate(type, skipSnapshot) {
      let didSnap = !!skipSnapshot;
      if (justEvaluated) {
        const isContTpl = ['frac', 'sq', 'sup', 'sub'].includes(type);
        resetAfterEval(isContTpl && canUseAns());
        didSnap = true;
      }
      if (type === 'frac') {
        if (!didSnap) snapshot();
        wrapPrecedingIntoFraction(getActiveSlot());
        return;
      }
      const built = createTemplate(type);
      if (!built) return;
      if (!didSnap) snapshot();
      const sl = getActiveSlot();

      // Smart base attachment for sq / sup / sub — NEVER generates orphan sup_only/sub_only!
      if (built.smartBase) {
        const baseSlot = extractPrecedingBase(sl);
        if (baseSlot) {
          built.node.base = baseSlot;
          sl.items.splice(caretIdx, 0, built.node);
          caretIdx++;
          if (built.smartBase === 'sq') {
            // Keep caret right after x² so user can immediately continue typing "+ 3x"
          } else if (built.smartBase === 'sup') {
            activeSlotId = built.node.exp.id;
            caretIdx = 0;
          } else if (built.smartBase === 'sub') {
            activeSlotId = built.node.sub.id;
            caretIdx = 0;
          }
          render();
          return;
        }
        // No preceding base atom: insert complete two-slot {base}^{exp} and focus base first!
        sl.items.splice(caretIdx, 0, built.node);
        caretIdx++;
        activeSlotId = built.node.base.id;
        caretIdx = 0;
        render();
        return;
      }

      sl.items.splice(caretIdx, 0, built.node);
      caretIdx++;
      if (built.focusSlot) {
        activeSlotId = built.focusSlot.id;
        caretIdx = built.focusSlot.items.length;
      } else if (built.focusKey && built.node[built.focusKey]) {
        activeSlotId = built.node[built.focusKey].id;
        caretIdx = built.node[built.focusKey].items.length;
      } else {
        const ch = getChildSlots(built.node);
        if (ch.length && built.focusKey !== null) {
          activeSlotId = ch[0].id;
          caretIdx = 0;
        }
      }
      render();
    }

    function backspace() {
      justEvaluated = false;
      const sl = getActiveSlot();
      if (caretIdx > 0) {
        snapshot();
        sl.items.splice(caretIdx - 1, 1);
        caretIdx--;
        render();
        return;
      }
      const p = parentMap.get(activeSlotId);
      if (p) {
        const children = p.node ? getChildSlots(p.node) : [];
        const sIdx = children.findIndex(c => c.id === sl.id);
        const isDefaultEmptySlot = c => {
          if (c.items.length === 0) return true;
          if (p.node && p.node.kind === 'cases') {
            const lastRow = p.node.rows[p.node.rows.length - 1];
            if (lastRow && lastRow.cond === c && c.items.every(it => it.kind === 'tok')) {
              const txt = c.items.map(it => it.text).join('').trim();
              if (txt === '其他' || txt.toLowerCase() === 'else' || txt.toLowerCase() === 'otherwise') return true;
            }
          }
          return false;
        };
        const allEmpty = children.length > 0 && children.every(isDefaultEmptySlot);

        // 1) Completely empty template (e.g. √[□], (□), |□|, sin(□), □/□, empty matrix) or deleted sup/sub base -> cleanly remove node!
        if (allEmpty || (p.node && (p.node.kind === 'sup' || p.node.kind === 'sub') && p.node.base === sl && sl.items.length === 0)) {
          snapshot();
          p.parentSlot.items.splice(p.itemIdx, 1);
          activeSlotId = p.parentSlot.id;
          activeLineIdx = p.lineIdx;
          caretIdx = p.itemIdx;
          render();
          return;
        }
        // 2) Single-slot wrapper with content (e.g. caret at start of √(x+1) or (x+1)) -> unwrap content smoothly!
        if (p.node && ['paren', 'abs', 'sqrt', 'fn_call'].includes(p.node.kind) && sl.items.length > 0) {
          snapshot();
          const unwrapped = sl.items.slice();
          p.parentSlot.items.splice(p.itemIdx, 1, ...unwrapped);
          activeSlotId = p.parentSlot.id;
          activeLineIdx = p.lineIdx;
          caretIdx = p.itemIdx;
          render();
          return;
        }
        // 3) Multi-slot template: step smoothly into previous sibling subslot instead of ejecting out!
        if (sIdx > 0) {
          const prevSib = children[sIdx - 1];
          activeSlotId = prevSib.id;
          activeLineIdx = p.lineIdx;
          caretIdx = prevSib.items.length;
          render();
          return;
        }
        // 4) Fraction with empty numerator & non-empty denominator -> unwrap denominator
        if (p.node && p.node.kind === 'frac' && p.node.num === sl && sl.items.length === 0) {
          snapshot();
          const denItems = p.node.den.items.slice();
          p.parentSlot.items.splice(p.itemIdx, 1, ...denItems);
          activeSlotId = p.parentSlot.id;
          activeLineIdx = p.lineIdx;
          caretIdx = p.itemIdx;
          render();
          return;
        }
        // 5) At start of first slot of a populated multi-slot template -> exit right BEFORE the node
        activeSlotId = p.parentSlot.id;
        activeLineIdx = p.lineIdx;
        caretIdx = p.itemIdx;
        render();
      }
    }

    function deleteForward() {
      justEvaluated = false;
      const sl = getActiveSlot();
      if (caretIdx < sl.items.length) {
        snapshot();
        sl.items.splice(caretIdx, 1);
        render();
        return;
      }
      const p = parentMap.get(activeSlotId);
      if (p) {
        activeSlotId = p.parentSlot.id;
        activeLineIdx = p.lineIdx;
        caretIdx = p.itemIdx + 1;
        render();
      }
    }

    function moveCaretVertical(dir) {
      justEvaluated = false;
      rebuildIndex();
      const p = parentMap.get(activeSlotId);
      if (p && p.node) {
        const n = p.node;
        const focusTarget = targetSlot => {
          if (!targetSlot) return false;
          activeSlotId = targetSlot.id;
          activeLineIdx = p.lineIdx;
          caretIdx = targetSlot.items.length;
          render();
          return true;
        };
        if (n.kind === 'frac') {
          if (dir === 'down' && activeSlotId === n.num.id) return focusTarget(n.den);
          if (dir === 'up' && activeSlotId === n.den.id) return focusTarget(n.num);
        }
        if (n.kind === 'matrix' || n.kind === 'det') {
          for (let r = 0; r < n.rows.length; r++) {
            for (let c = 0; c < n.rows[r].length; c++) {
              if (n.rows[r][c].id === activeSlotId) {
                const nr = dir === 'down' ? r + 1 : r - 1;
                if (nr >= 0 && nr < n.rows.length) return focusTarget(n.rows[nr][c]);
              }
            }
          }
        }
        if (n.kind === 'cases') {
          for (let r = 0; r < n.rows.length; r++) {
            if (n.rows[r].expr.id === activeSlotId) {
              const nr = dir === 'down' ? r + 1 : r - 1;
              if (nr >= 0 && nr < n.rows.length) return focusTarget(n.rows[nr].expr);
            }
            if (n.rows[r].cond.id === activeSlotId) {
              const nr = dir === 'down' ? r + 1 : r - 1;
              if (nr >= 0 && nr < n.rows.length) return focusTarget(n.rows[nr].cond);
            }
          }
        }
        if (n.kind === 'sys') {
          const idx = n.rows.findIndex(r => r.id === activeSlotId);
          const nr = dir === 'down' ? idx + 1 : idx - 1;
          if (idx >= 0 && nr >= 0 && nr < n.rows.length) return focusTarget(n.rows[nr]);
        }
        if (n.kind === 'int_def' || n.kind === 'sum' || n.kind === 'prod' || n.kind === 'arclen' || n.kind === 'volx') {
          if (dir === 'up' && activeSlotId === n.low.id) return focusTarget(n.high);
          if (dir === 'down' && activeSlotId === n.high.id) return focusTarget(n.low);
        }
      }
      // Multi-line root navigation
      const nextLine = dir === 'down' ? activeLineIdx + 1 : activeLineIdx - 1;
      if (nextLine >= 0 && nextLine < lines.length) {
        activeLineIdx = nextLine;
        activeSlotId = lines[nextLine].id;
        caretIdx = lines[nextLine].items.length;
        render();
        return true;
      }
      return false;
    }

    function pasteTextAtCaret(rawText) {
      justEvaluated = false;
      const txt = String(rawText || '').trim();
      if (!txt) return;
      const sl = getActiveSlot();
      const isRootEmpty = !parentMap.has(activeSlotId) && sl.items.length === 0 && lines.length === 1;
      if (isRootEmpty || txt.includes('\n')) {
        snapshot();
        if (isRootEmpty) {
          setCode(txt);
          return;
        }
        const parsedLines = codeToLineSlots(txt);
        if (parsedLines.length > 1) {
          lines.splice(activeLineIdx + 1, 0, ...parsedLines.slice(1));
        }
        const items = parsedLines[0] ? parsedLines[0].items : [];
        sl.items.splice(caretIdx, 0, ...items);
        caretIdx += items.length;
        render();
        return;
      }
      snapshot();
      const parsed = codeToLineSlots(txt);
      const items = parsed[0] ? parsed[0].items : [];
      if (items.length) {
        sl.items.splice(caretIdx, 0, ...items);
        caretIdx += items.length;
      }
      render();
    }

    function clearAll() {
      justEvaluated = false;
      snapshot();
      lines = [mkSlot()];
      activeLineIdx = 0;
      activeSlotId = lines[0].id;
      caretIdx = 0;
      if (shift2nd) {
        shift2nd = false;
        renderPalette();
      }
      render();
    }

    function moveCaret(dir) {
      justEvaluated = false;
      rebuildIndex();
      const sl = getActiveSlot();
      if (dir === 'left') {
        if (caretIdx > 0) {
          const prev = sl.items[caretIdx - 1];
          const children = prev.kind !== 'tok' ? getChildSlots(prev) : [];
          if (children.length) {
            const lastChild = children[children.length - 1];
            activeSlotId = lastChild.id;
            caretIdx = lastChild.items.length;
          } else {
            caretIdx--;
          }
        } else {
          const p = parentMap.get(activeSlotId);
          if (p) {
            const siblings = p.node ? getChildSlots(p.node) : [];
            const sIdx = siblings.findIndex(ch => ch.id === activeSlotId);
            if (sIdx > 0) {
              const prevSib = siblings[sIdx - 1];
              activeSlotId = prevSib.id;
              activeLineIdx = p.lineIdx;
              caretIdx = prevSib.items.length;
            } else {
              activeSlotId = p.parentSlot.id;
              activeLineIdx = p.lineIdx;
              caretIdx = p.itemIdx;
            }
          }
        }
      } else if (dir === 'right') {
        if (caretIdx < sl.items.length) {
          const nxt = sl.items[caretIdx];
          const children = nxt.kind !== 'tok' ? getChildSlots(nxt) : [];
          if (children.length) {
            activeSlotId = children[0].id;
            caretIdx = 0;
          } else {
            caretIdx++;
          }
        } else {
          const p = parentMap.get(activeSlotId);
          if (p) {
            const siblings = p.node ? getChildSlots(p.node) : [];
            const sIdx = siblings.findIndex(ch => ch.id === activeSlotId);
            if (sIdx >= 0 && sIdx < siblings.length - 1) {
              const nextSib = siblings[sIdx + 1];
              activeSlotId = nextSib.id;
              activeLineIdx = p.lineIdx;
              caretIdx = 0;
            } else {
              activeSlotId = p.parentSlot.id;
              activeLineIdx = p.lineIdx;
              caretIdx = p.itemIdx + 1;
            }
          }
        }
      } else if (dir === 'next' || dir === 'prev') {
        const curPos = slotOrder.indexOf(activeSlotId);
        // Skip descendants of nodes already on the passed side of the caret:
        // - next (Tab / 下格): skip descendants of sl.items[0 .. caretIdx - 1] (e.g. completed x^2, sin(x), (a+b))
        // - prev (Shift+Tab): skip descendants of sl.items[caretIdx .. end]
        const skipIds = new Set();
        const collectDesc = node => {
          if (!node || node.kind === 'tok') return;
          for (const ch of getChildSlots(node)) {
            skipIds.add(ch.id);
            for (const sub of ch.items) collectDesc(sub);
          }
        };
        const passedItems = dir === 'next' ? sl.items.slice(0, caretIdx) : sl.items.slice(caretIdx);
        for (const it of passedItems) collectDesc(it);

        let nxtId = null;
        if (dir === 'next') {
          for (let i = curPos + 1; i < slotOrder.length; i++) {
            if (!skipIds.has(slotOrder[i])) { nxtId = slotOrder[i]; break; }
          }
          if (!nxtId) {
            const p = parentMap.get(activeSlotId);
            if (p) {
              activeSlotId = p.parentSlot.id;
              activeLineIdx = p.lineIdx;
              caretIdx = p.itemIdx + 1;
              render();
              return;
            }
          }
        } else {
          for (let i = curPos - 1; i >= 0; i--) {
            if (!skipIds.has(slotOrder[i])) { nxtId = slotOrder[i]; break; }
          }
          if (!nxtId) {
            const p = parentMap.get(activeSlotId);
            if (p) {
              activeSlotId = p.parentSlot.id;
              activeLineIdx = p.lineIdx;
              caretIdx = p.itemIdx;
              render();
              return;
            }
          }
        }
        if (nxtId) {
          const ent = slotMap.get(nxtId);
          if (ent) { activeSlotId = nxtId; activeLineIdx = ent.lineIdx; caretIdx = ent.slot.items.length; }
        }
      } else if (dir === 'out') {
        const p = parentMap.get(activeSlotId);
        if (p) { activeSlotId = p.parentSlot.id; activeLineIdx = p.lineIdx; caretIdx = p.itemIdx + 1; }
      }
      render();
    }

    function getCode() {
      return lines.map(slotToExpr).filter(Boolean).join('\n');
    }

    function getLatexLines() {
      return lines.map(slotToLatex).filter(Boolean);
    }

    function setCode(code) {
      justEvaluated = false;
      lines = codeToLineSlots(code);
      activeLineIdx = 0;
      activeSlotId = lines[0].id;
      caretIdx = lines[0].items.length;
      render();
    }

    function addLine() {
      justEvaluated = false;
      snapshot();
      const nl = mkSlot();
      lines.splice(activeLineIdx + 1, 0, nl);
      activeLineIdx++;
      activeSlotId = nl.id;
      caretIdx = 0;
      render();
    }

    function doUndo() {
      justEvaluated = false;
      if (!undoStack.length) return;
      const prev = JSON.parse(undoStack.pop());
      lines = prev.lines;
      activeLineIdx = prev.activeLineIdx;
      activeSlotId = prev.activeSlotId;
      caretIdx = prev.caretIdx;
      render();
    }

    // 2D row-first hit test for wrapped root slots (prevents tapping row 2 right blank from jumping to row 1!)
    function pickCaret2DInSlot(slotEl, sid, ent, clientX, clientY) {
      const children = [];
      // Omit :scope > because root slot wraps contiguous number/identifier tokens inside .wps-chunk;
      // sid is globally unique per slot so this strictly matches ONLY this slot's own tokens & nodes!
      const childEls = slotEl.querySelectorAll(`[data-sid="${sid}"][data-idx]`);
      for (const cel of childEls) {
        const cr = cel.getBoundingClientRect();
        if (cr.width <= 0 && cr.height <= 0) continue;
        children.push({ idx: Number(cel.dataset.idx), rect: cr });
      }
      if (!children.length) return ent.slot.items.length;

      // Group direct children into visual wrapped rows by vertical overlap
      const rows = [];
      for (const ch of children) {
        const cy = (ch.rect.top + ch.rect.bottom) * 0.5;
        let row = rows.find(r => cy >= r.top - 6 && cy <= r.bottom + 6);
        if (!row) {
          row = { top: ch.rect.top, bottom: ch.rect.bottom, items: [] };
          rows.push(row);
        } else {
          if (ch.rect.top < row.top) row.top = ch.rect.top;
          if (ch.rect.bottom > row.bottom) row.bottom = ch.rect.bottom;
        }
        row.items.push(ch);
      }

      // If user tapped open blank canvas well below the final visual row, place caret at very end
      const lastRow = rows[rows.length - 1];
      if (clientY > lastRow.bottom + 12) return ent.slot.items.length;

      // 1) Find visual row containing clientY (±6px); if in row gap, choose closest vertical row
      let targetRow = rows.find(r => clientY >= r.top - 6 && clientY <= r.bottom + 6);
      if (!targetRow) {
        let bestDist = Infinity;
        for (const r of rows) {
          const dist = clientY < r.top ? (r.top - clientY) : (clientY > r.bottom ? (clientY - r.bottom) : 0);
          if (dist < bestDist) { bestDist = dist; targetRow = r; }
        }
      }

      // 2) Within ONLY targetRow, locate caret by X; right of row's last item => lastIdxInRow + 1
      const rowItems = targetRow.items;
      let bestIdx = rowItems[rowItems.length - 1].idx + 1;
      for (const item of rowItems) {
        if (clientX < item.rect.left + item.rect.width * 0.5) {
          bestIdx = item.idx;
          break;
        }
      }
      return bestIdx;
    }

    // Click inside 2D formula canvas to place caret directly in ANY slot (NEVER hijacked by outer .wps-node-wrap!)
    linesEl.addEventListener('click', e => {
      justEvaluated = false;
      const hasPtrCoords = (typeof e.clientX === 'number' && typeof e.clientY === 'number' && (e.clientX !== 0 || e.clientY !== 0));

      // Priority 1: Direct click on an atomic character token (.wps-tok ONLY — NOT .wps-node-wrap!)
      const tokEl = e.target.closest('.wps-tok[data-sid][data-idx]');
      if (tokEl) {
        const sid = tokEl.dataset.sid;
        const idx = Number(tokEl.dataset.idx);
        const rect = tokEl.getBoundingClientRect();
        const ent = slotMap.get(sid);
        if (ent) {
          const isSingleTokSub = parentMap.has(sid) && ent.slot.items.length === 1;
          const threshold = isSingleTokSub ? 0.25 : 0.45;
          const after = hasPtrCoords && rect.width > 0 ? (e.clientX - rect.left) >= rect.width * threshold : true;
          activeSlotId = sid;
          activeLineIdx = ent.lineIdx;
          caretIdx = after ? idx + 1 : idx;
          render();
          if (!isMobile) sinkEl.focus();
          return;
        }
      }

      // Priority 2: Closest [data-slot] (empty subslot [□], filled subslot padding/gap, or wrapped root slot!)
      const slotEl = e.target.closest('[data-slot]');
      if (slotEl) {
        const sid = slotEl.dataset.slot;
        const ent = slotMap.get(sid);
        if (ent) {
          activeSlotId = sid;
          activeLineIdx = ent.lineIdx;
          if (ent.slot.items.length === 0) {
            caretIdx = 0;
          } else if (parentMap.has(sid) && ent.slot.items.length === 1 && ent.slot.items[0].kind === 'tok') {
            const sr = slotEl.getBoundingClientRect();
            caretIdx = (hasPtrCoords && sr.width > 0 && (e.clientX - sr.left) < sr.width * 0.25) ? 0 : 1;
          } else if (hasPtrCoords) {
            caretIdx = pickCaret2DInSlot(slotEl, sid, ent, e.clientX, e.clientY);
          } else {
            caretIdx = ent.slot.items.length;
          }
          render();
          if (!isMobile) sinkEl.focus();
          return;
        }
      }

      // Priority 3: Click directly on outer structural chrome (.wps-node-wrap outside any subslot)
      const nodeWrap = e.target.closest('.wps-node-wrap[data-sid][data-idx]');
      if (nodeWrap) {
        const sid = nodeWrap.dataset.sid;
        const idx = Number(nodeWrap.dataset.idx);
        const rect = nodeWrap.getBoundingClientRect();
        const after = hasPtrCoords && rect.width > 0 ? (e.clientX - rect.left) > rect.width * 0.5 : true;
        const ent = slotMap.get(sid);
        if (ent) {
          activeSlotId = sid;
          activeLineIdx = ent.lineIdx;
          caretIdx = after ? idx + 1 : idx;
          render();
          if (!isMobile) sinkEl.focus();
          return;
        }
      }

      // Priority 4: Click on empty area of the line row (use 2D row-first hit test if row has wrapped content!)
      const lineRow = e.target.closest('[data-line]');
      if (lineRow) {
        const li = Number(lineRow.dataset.line);
        const rootSid = lines[li].id;
        const rootEnt = slotMap.get(rootSid);
        const rootEl = lineRow.querySelector(`[data-slot="${rootSid}"]`);
        activeLineIdx = li;
        activeSlotId = rootSid;
        caretIdx = (hasPtrCoords && rootEl && rootEnt && rootEnt.slot.items.length > 0)
          ? pickCaret2DInSlot(rootEl, rootSid, rootEnt, e.clientX, e.clientY)
          : lines[li].items.length;
        render();
        if (!isMobile) sinkEl.focus();
      }
    });

    // Prevent keypad/ribbon/toolbar buttons from stealing desktop physical keyboard focus (desktop only; mobile must allow blur!)
    if (!isMobile) {
      container.addEventListener('mousedown', e => {
        if (e.target && e.target.closest('button')) {
          e.preventDefault();
        }
      });
    }

    function isOtherEditableElement(el) {
      if (!el || el === sinkEl || el === document.body || el === document.documentElement) return false;
      const tag = (el.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (el.isContentEditable) return true;
      return false;
    }

    const wrapEl = container.querySelector('.wps-wrap');
    function syncFocusVisual() {
      if (!wrapEl) return;
      const otherActive = isOtherEditableElement(document.activeElement);
      wrapEl.classList.toggle('wps-unfocused', otherActive);
    }
    document.addEventListener('focusin', syncFocusVisual);
    document.addEventListener('focusout', () => setTimeout(syncFocusVisual, 0));
    container.addEventListener('click', e => {
      if (e.target && !isOtherEditableElement(e.target) && wrapEl) {
        if (isOtherEditableElement(document.activeElement)) {
          try { document.activeElement.blur(); } catch (_) {}
        }
        wrapEl.classList.remove('wps-unfocused');
      }
    });

    function isEditorActiveForGlobalKey(e) {
      if (!container.isConnected) return false;
      // Must be visible (calculator view active, not hidden by display:none!)
      if (container.offsetParent === null) return false;
      // Do not intercept if API modal, mobile AI drawer, or bottom sheet backdrop is open
      if (document.querySelector('.mfs-api-backdrop.open')) return false;
      if (isMobile && document.querySelector('.mf-ai-panel.open')) return false;
      const sheetBackdrops = document.querySelectorAll('[data-sheet-backdrop], [data-wps-src-backdrop]');
      for (let i = 0; i < sheetBackdrops.length; i++) {
        const bd = sheetBackdrops[i];
        if (bd.style.display !== 'none' && getComputedStyle(bd).display !== 'none') return false;
      }
      const ownShell = container.closest('.mfs-shell');
      if (isMobile && ownShell && ownShell.querySelector('.mfs-right.is-open')) return false;
      if (isOtherEditableElement(document.activeElement)) return false;
      if (e && e.target && isOtherEditableElement(e.target)) return false;
      return true;
    }

    function isInsideCasesCond() {
      let sid = activeSlotId;
      while (sid && parentMap.has(sid)) {
        const p = parentMap.get(sid);
        if (p.node && p.node.kind === 'cases' && p.node.rows.some(r => r.cond.id === sid)) return true;
        sid = p.parentSlot.id;
      }
      return false;
    }

    const KNOWN_WORDS_RE = /\b(sin|cos|tan|cot|sec|csc|asin|acos|atan|arcsin|arccos|arctan|sinh|cosh|tanh|ln|lg|log|log10|log2|exp|sqrt|cbrt|root|abs|floor|ceil|round|fact|mod|gcd|lcm|nCr|nPr|comb|perm|ans|pi|e|i|inf|oo|int|iint|iint_polar|iiint|iiint_cyl|iiint_sph|diff|pd|lim|sum|prod|det|inv|rref|trans|transpose|rank|eigen|dot|cross|norm|arclen|volx|NaN)\b/gi;

    function isPureNumericDraft() {
      if (lines.length > 1 || isInsideCasesCond()) return false;
      const sl = getActiveSlot();
      if (caretIdx > 0 && sl.items[caretIdx - 1] && sl.items[caretIdx - 1].kind === 'tok') {
        const pt = sl.items[caretIdx - 1].text;
        if (pt === '<' || pt === '>' || pt === '!') return false;
      }
      const code = getCode().trim();
      if (!code || /[=<>≤≥≠;?:]/.test(code)) return false;
      const stripped = code.replace(KNOWN_WORDS_RE, '');
      return !/[a-zA-Z\u0370-\u03FF]/.test(stripped);
    }

    function handleEditorKeyDown(e) {
      if (e._wpsHandled) return;
      if (isComposing || e.isComposing || e.keyCode === 229) return;

      // Let native Ctrl+V / Cmd+V fire the paste event (handled in onPaste!)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e._wpsHandled = true; e.preventDefault(); onRun(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e._wpsHandled = true; e.preventDefault(); doUndo(); return; }
      if (e.key === 'Escape') { e._wpsHandled = true; e.preventDefault(); clearAll(); return; }
      if (e.key === 'Backspace') { e._wpsHandled = true; e.preventDefault(); backspace(); return; }
      if (e.key === 'Delete') { e._wpsHandled = true; e.preventDefault(); deleteForward(); return; }
      if (e.key === 'Home') { e._wpsHandled = true; e.preventDefault(); justEvaluated = false; caretIdx = 0; render(); return; }
      if (e.key === 'End') { e._wpsHandled = true; e.preventDefault(); justEvaluated = false; caretIdx = getActiveSlot().items.length; render(); return; }
      if (e.key === 'ArrowLeft') { e._wpsHandled = true; e.preventDefault(); moveCaret('left'); return; }
      if (e.key === 'ArrowRight') { e._wpsHandled = true; e.preventDefault(); moveCaret('right'); return; }
      if (e.key === 'ArrowUp') { e._wpsHandled = true; e.preventDefault(); moveCaretVertical('up'); return; }
      if (e.key === 'ArrowDown') { e._wpsHandled = true; e.preventDefault(); moveCaretVertical('down'); return; }
      if (e.key === 'Tab') { e._wpsHandled = true; e.preventDefault(); moveCaret(e.shiftKey ? 'prev' : 'next'); return; }
      if (e.key === 'Enter') {
        e._wpsHandled = true;
        e.preventDefault();
        if (e.shiftKey) addLine();
        else {
          onRun();
          dismissSystemKeyboard();
        }
        return;
      }
      if (e.key === '=' && !e.ctrlKey && !e.metaKey && !e.altKey && isPureNumericDraft()) {
        e._wpsHandled = true;
        e.preventDefault();
        onRun();
        return;
      }
      if (e.key === '(') { e._wpsHandled = true; e.preventDefault(); insertTemplate('paren'); return; }
      if (e.key === '|') { e._wpsHandled = true; e.preventDefault(); insertTemplate('abs'); return; }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e._wpsHandled = true;
        e.preventDefault();
        insertChar(e.key);
      }
    }

    // Physical keyboard support: BOTH sinkEl AND document-level capture when calculator is visible!
    sinkEl.addEventListener('compositionstart', () => { isComposing = true; });
    sinkEl.addEventListener('compositionend', () => {
      isComposing = false;
      if (sinkEl.value) {
        pasteTextAtCaret(sinkEl.value);
        sinkEl.value = '';
      }
    });
    sinkEl.addEventListener('blur', () => {
      if (isMobile) {
        sinkEl.setAttribute('inputmode', 'none');
        sinkEl.readOnly = true;
        if (sysKbBtn) sysKbBtn.classList.remove('active');
      }
    });
    sinkEl.addEventListener('keydown', handleEditorKeyDown);
    sinkEl.addEventListener('paste', e => {
      const txt = (e.clipboardData || window.clipboardData)?.getData('text');
      if (txt) {
        e.preventDefault();
        e._wpsPasteHandled = true;
        pasteTextAtCaret(txt);
      }
    });
    sinkEl.addEventListener('input', () => {
      if (isComposing) return;
      if (sinkEl.value) {
        const v = sinkEl.value;
        sinkEl.value = '';
        if (v.length > 1) pasteTextAtCaret(v);
        else insertChar(v);
      }
    });

    // Physical keyboard & paste capture enabled on BOTH desktop and mobile shell/single-file web!
    // (sinkEl.focus() stays gated by !isMobile so touch devices never unexpectedly pop up soft keyboards)
    document.addEventListener('keydown', e => {
      if (!isEditorActiveForGlobalKey(e)) return;
      // Blur any focused button so Enter never double-clicks a UI button
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
        try { document.activeElement.blur(); } catch (_) {}
      }
      handleEditorKeyDown(e);
    });
    document.addEventListener('paste', e => {
      if (e._wpsPasteHandled) return;
      if (!isEditorActiveForGlobalKey(e)) return;
      const txt = (e.clipboardData || window.clipboardData)?.getData('text');
      if (txt) {
        e.preventDefault();
        pasteTextAtCaret(txt);
      }
    });

    // Bind 2nd shift toggle, ribbon collapse toggle & category tabs
    const btn2nd = container.querySelector('[data-wps-2nd]');
    if (btn2nd) {
      btn2nd.addEventListener('click', () => {
        triggerFeedback('key');
        shift2nd = !shift2nd;
        if (shift2nd && ribbonCollapsed) {
          ribbonCollapsed = false;
          syncRibbonCollapse(true);
        }
        const curCat = RIBBON_CATS.find(c => c.id === activeCat);
        const hasAltInCur = curCat && curCat.items.some(it => !!it.alt);
        if (shift2nd && !hasAltInCur) {
          activeCat = 'basic';
          catsEl.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('active', b.dataset.cat === activeCat));
        }
        renderPalette();
      });
    }

    if (ribbonToggleBtn) {
      ribbonToggleBtn.addEventListener('click', () => {
        triggerFeedback('key');
        ribbonCollapsed = !ribbonCollapsed;
        syncRibbonCollapse(true);
      });
    }

    catsEl.querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        triggerFeedback('key');
        if (btn.dataset.cat === activeCat) {
          ribbonCollapsed = !ribbonCollapsed;
          syncRibbonCollapse(true);
          return;
        }
        activeCat = btn.dataset.cat;
        catsEl.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('active', b.dataset.cat === activeCat));
        if (ribbonCollapsed) {
          ribbonCollapsed = false;
          syncRibbonCollapse(true);
        }
        renderPalette();
      });
    });

    const plotTopBtn = container.querySelector('[data-wps-plot]');
    if (plotTopBtn && onPlot) plotTopBtn.addEventListener('click', () => { triggerFeedback('key'); onPlot(); });
    container.querySelector('[data-wps-addline]').addEventListener('click', () => { triggerFeedback('key'); addLine(); });
    container.querySelector('[data-wps-undo]').addEventListener('click', () => { triggerFeedback('key'); doUndo(); });

    container.querySelectorAll('[data-nav]').forEach(btn => {
      const nav = btn.dataset.nav;
      if (nav === 'syskb') {
        let sysKbWasOpen = false;
        btn.addEventListener('pointerdown', () => {
          sysKbWasOpen = !!(isMobile && document.activeElement === sinkEl && !sinkEl.readOnly);
        });
        btn.addEventListener('click', () => {
          triggerFeedback('key');
          const isOpenNow = !!(document.activeElement === sinkEl && !sinkEl.readOnly);
          const shouldDismiss = sysKbWasOpen || isOpenNow;
          sysKbWasOpen = false;
          if (shouldDismiss) {
            dismissSystemKeyboard();
          } else {
            sinkEl.readOnly = false;
            sinkEl.removeAttribute('inputmode');
            sinkEl.focus();
            if (sysKbBtn) sysKbBtn.classList.add('active');
          }
        });
        return;
      }
      const fbKind = (nav === 'run' || nav === 'clear' || nav === 'bksp') ? 'action' : 'key';
      bindFastKey(btn, () => {
        if (nav === 'bksp') backspace();
        else if (nav === 'clear') clearAll();
        else if (nav === 'run') onRun();
        else moveCaret(nav);
      }, fbKind);
    });

    container.querySelectorAll('[data-ch]').forEach(btn => {
      bindFastKey(btn, () => insertChar(btn.dataset.ch), 'key');
    });

    container.querySelectorAll('[data-tpl]').forEach(btn => {
      bindFastKey(btn, () => {
        const usedAlt = !!(shift2nd && btn.dataset.altTpl);
        const tpl = usedAlt ? btn.dataset.altTpl : btn.dataset.tpl;
        insertTemplate(tpl);
      }, 'key');
    });

    container.querySelector('[data-wps-applysrc]').addEventListener('click', () => {
      setCode(srcTa.value);
      if (isMobile) closeSourceSheet();
    });
    container.querySelector('[data-wps-applyrun]').addEventListener('click', () => {
      setCode(srcTa.value);
      if (isMobile) closeSourceSheet();
      onRun();
    });

    function hasIncompleteTemplate() {
      function checkSlot(sl) {
        for (const it of sl.items) {
          if (it.kind === 'tok') continue;
          if (it.kind === 'frac' && (it.num.items.length === 0 || it.den.items.length === 0)) return true;
          if (it.kind === 'sup' && (it.base.items.length === 0 || it.exp.items.length === 0)) return true;
          if (it.kind === 'sqrt' && it.body.items.length === 0) return true;
          if (it.kind === 'root' && (it.idx.items.length === 0 || it.body.items.length === 0)) return true;
          if (it.kind === 'fn_call' && it.body.items.length === 0) return true;
          if (it.kind === 'fn2' && (it.a.items.length === 0 || it.b.items.length === 0)) return true;
          if (it.kind === 'log_base' && (it.base.items.length === 0 || it.body.items.length === 0)) return true;
          if (it.kind === 'comb' && (it.n.items.length === 0 || it.k.items.length === 0)) return true;
          if (it.kind === 'perm' && (it.n.items.length === 0 || it.k.items.length === 0)) return true;
          if (it.kind === 'cases' && it.rows.some((r, idx) => r.expr.items.length === 0 || (idx < it.rows.length - 1 && r.cond.items.length === 0))) return true;
          for (const ch of getChildSlots(it)) if (checkSlot(ch)) return true;
        }
        return false;
      }
      return lines.some(checkSlot);
    }

    function focusEditor() {
      if (isMobile) return;
      try { sinkEl.focus({ preventScroll: true }); } catch (_) { try { sinkEl.focus(); } catch (__) {} }
    }

    renderPalette();
    render();
    if (!isMobile) {
      setTimeout(() => { if (container.offsetParent !== null) focusEditor(); }, 0);
    }

    return {
      getCode,
      getLatexLines,
      setCode,
      insertChar,
      insertTemplate,
      pasteText: pasteTextAtCaret,
      backspace,
      deleteForward,
      clear: clearAll,
      addLine,
      resizeActiveStructure,
      hasIncompleteTemplate,
      setEvaluated(flag) { justEvaluated = !!flag; },
      isEvaluated: () => justEvaluated,
      getLiveSlotEl: () => liveSlotEl,
      getLines: () => lines,
      getActiveSlotId: () => activeSlotId,
      getCaretIdx: () => caretIdx,
      openSourceSheet,
      closeSourceSheet,
      isRibbonCollapsed: () => ribbonCollapsed,
      focus: focusEditor
    };
  }

  MF.WPSEditor = { createEditor, codeToLineSlots, slotToExpr, slotToLatex, RIBBON_CATS };
})(typeof window !== 'undefined' ? window : globalThis);
