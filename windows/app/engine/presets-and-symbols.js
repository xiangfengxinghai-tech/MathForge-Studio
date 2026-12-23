/**
 * MathForge Core — Pure-Insertion Graph Symbols, Integral Bound Chips, 3D Regions & 4-Stage Classic Presets
 * NOTE:
 * - Graph symbol buttons ONLY insert clean math characters at the caret — NEVER jump away from pages!
 * - Every preset is explicitly tagged with stage: 'junior' | 'high' | 'calc' | 'linalg'
 * - Existing indices plot2d[0..11] & plot3d[0..8] are preserved strictly for link compatibility!
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});

  // Pure-insertion quick symbol bar for 2D/3D Graph expression inputs
  MF.GRAPH_SYMBOLS = [
    { label: '√□', title: '平方根 √()', insert: '√()' },
    { label: '∛□', title: '立方根 ∛()', insert: '∛()' },
    { label: '□²', title: '平方 ²', insert: '²' },
    { label: '□³', title: '立方 ³', insert: '³' },
    { label: '□ⁿ', title: '任意次幂 ^()', insert: '^()' },
    { label: '|□|', title: '绝对值 |x|', insert: '|x|' },
    { label: 'π', title: '圆周率 π', insert: 'π' },
    { label: 'θ', title: '极角 θ', insert: 'θ' },
    { label: 'sin', title: 'sin()', insert: 'sin()' },
    { label: 'cos', title: 'cos()', insert: 'cos()' },
    { label: 'tan', title: 'tan()', insert: 'tan()' },
    { label: 'ln', title: 'ln()', insert: 'ln()' },
    { label: 'lg', title: 'lg()', insert: 'lg()' },
    { label: 'e^□', title: '自然指数 e^()', insert: 'e^()' },
    { label: '分段', title: '分段函数：条件 ? 值1 : 值2', insert: 'x<0 ? -x : x²' },
    { label: '=', title: '隐函数等号 =', insert: ' = ' }
  ];

  // Quick bound chips for integral upper/lower limit editing
  MF.BOUND_CHIPS = [
    { label: '0', val: '0' },
    { label: '1', val: '1' },
    { label: '-1', val: '-1' },
    { label: '2', val: '2' },
    { label: 'π/2', val: 'π/2' },
    { label: 'π', val: 'π' },
    { label: '2π', val: '2π' },
    { label: 'e', val: 'e' },
    { label: '∞', val: '∞' },
    { label: '-∞', val: '-∞' },
    { label: 'x', val: 'x' },
    { label: 'x²', val: 'x²' },
    { label: '1-x', val: '1-x' },
    { label: '√(1-x²)', val: '√(1-x²)' },
    { label: '1-x-y', val: '1-x-y' },
    { label: 'r', val: 'r' }
  ];

  // One-click 3D geometric region presets for Triple Integral Ω
  MF.TRIPLE_REGIONS = [
    { name: '球体 (半径 2)', coord: 'spherical', thetaLow: '0', thetaHigh: '2π', phiLow: '0', phiHigh: 'π', rhoLow: '0', rhoHigh: '2' },
    { name: '上半球体 (z≥0)', coord: 'spherical', thetaLow: '0', thetaHigh: '2π', phiLow: '0', phiHigh: 'π/2', rhoLow: '0', rhoHigh: '2' },
    { name: '圆柱体 (R=2, H=3)', coord: 'cylindrical', thetaLow: '0', thetaHigh: '2π', rLow: '0', rHigh: '2', zLow: '0', zHigh: '3' },
    { name: '圆锥体 (z=r 到 2)', coord: 'cylindrical', thetaLow: '0', thetaHigh: '2π', rLow: '0', rHigh: '2', zLow: 'r', zHigh: '2' },
    { name: '第一卦限四面体', coord: 'cartesian', order: 'dzdydx', xLow: '0', xHigh: '1', yLow: '0', yHigh: '1-x', zLow: '0', zHigh: '1-x-y' },
    { name: '单位立方体 [0,1]³', coord: 'cartesian', order: 'dzdydx', xLow: '0', xHigh: '1', yLow: '0', yHigh: '1', zLow: '0', zHigh: '1' }
  ];

  MF.PRESETS = {
    school: [
      // 初中专属计算例题 (stage: 'junior')
      { stage: 'junior', name: '二次函数全性质体检', desc: 'y = x² - 4x + 3', tool: 'analyze', cfg: { expr: 'x² - 4x + 3', x0: '5' } },
      { stage: 'junior', name: '一元二次方程求解', desc: '2x² - 5x - 3 = 0', tool: 'equation', cfg: { expr: '2x² - 5x - 3 = 0' } },
      { stage: 'junior', name: '根式与特殊角科学计算', desc: '√2 + √8 + sin(30°)×4', tool: 'eval', cfg: { expr: '√(2) + √(8) + sin(30°)×4', x0: '' } },
      { stage: 'junior', name: '二元一次方程组消元', desc: '2x + y = 5; x - y = 1', tool: 'sys2', cfg: { eq1: '2x + y = 5', eq2: 'x - y = 1' } },
      { stage: 'junior', name: '分式方程求解与验根', desc: '2/(x - 1) = 1/(x - 2)', tool: 'equation', cfg: { expr: '2/(x - 1) = 1/(x - 2)' } },
      { stage: 'junior', name: '整式平方差因式分解', desc: 'x² - 9', tool: 'factor', cfg: { expr: 'x² - 9' } },
      { stage: 'junior', name: '一元一次不等式解集', desc: '3x - 5 > 7', tool: 'ineq', cfg: { expr: '3x - 5 > 7' } },
      { stage: 'junior', name: '勾股数与二次根式化简', desc: '√(3² + 4²) + √(5² + 12²)', tool: 'eval', cfg: { expr: '√(3² + 4²) + √(5² + 12²)', x0: '' } },
      // 高中专属计算例题 (stage: 'high')
      { stage: 'high', name: '三次多项式因式分解', desc: 'x³ - 6x² + 11x - 6', tool: 'factor', cfg: { expr: 'x³ - 6x² + 11x - 6' } },
      { stage: 'high', name: '一元二次不等式解集', desc: 'x² - 5x + 6 > 0', tool: 'ineq', cfg: { expr: 'x² - 5x + 6 > 0' } },
      { stage: 'high', name: '指数超越方程 2ˣ = 16', desc: '2^x = 16', tool: 'equation', cfg: { expr: '2^x = 16' } },
      { stage: 'high', name: '组合数与阶乘计算', desc: 'C(6, 2) + 4!', tool: 'eval', cfg: { expr: 'C(6, 2) + 4!', x0: '' } },
      { stage: 'high', name: '对勾函数最值体检', desc: 'f(x) = x + 4/x', tool: 'analyze', cfg: { expr: 'x + 4/x', x0: '2' } },
      { stage: 'high', name: '对数换底与化简计算', desc: 'log(2, 32) + lg(100) + ln(e³)', tool: 'eval', cfg: { expr: 'log(2, 32) + lg(100) + ln(e^3)', x0: '' } },
      { stage: 'high', name: '分式不等式穿根求解', desc: '(x - 1)/(x - 3) > 0', tool: 'ineq', cfg: { expr: '(x - 1)/(x - 3) > 0' } }
    ],
    plot2d: [
      // Indices 0..11 strictly preserved!
      { stage: 'junior', name: '初中二次抛物线与直线', desc: 'y = x² - 2x - 3 与 y = x - 1', layers: [{ type: 'explicit', expr: 'x² - 2x - 3' }, { type: 'explicit', expr: 'x - 1' }] },
      { stage: 'high', name: '分段函数演示', desc: 'x<0 ? -x : x²/2', layers: [{ type: 'explicit', expr: 'x<0 ? -x : x²/2' }] },
      { stage: 'calc', name: '阻尼正弦振荡', desc: 'y = e^(-0.25x)·sin(2x)', layers: [{ type: 'explicit', expr: 'e^(-0.25x)×sin(2x)' }, { type: 'explicit', expr: 'e^(-0.25x)' }] },
      { stage: 'junior', name: '大尺度抛物线 (测缩放)', desc: 'y = x² - 100x', layers: [{ type: 'explicit', expr: 'x² - 100x' }] },
      { stage: 'high', name: '心形线 (极坐标)', desc: 'r = 2(1 - sin θ)', layers: [{ type: 'polar', expr: '2(1 - sin(θ))', tMin: 0, tMax: 6.2832 }] },
      { stage: 'high', name: '四叶玫瑰线 (极坐标)', desc: 'r = 3·cos(2θ)', layers: [{ type: 'polar', expr: '3cos(2θ)', tMin: 0, tMax: 6.2832 }] },
      { stage: 'calc', name: '笛卡尔叶形线 (隐函数)', desc: 'x³ + y³ - 3xy = 0', layers: [{ type: 'implicit', expr: 'x³ + y³ - 3xy' }] },
      { stage: 'calc', name: '涡旋向量场 (2D 场)', desc: 'F(x,y) = (-y, x)', layers: [{ type: 'vectorfield', expr: '-y', expr2: 'x' }] },
      { stage: 'high', name: '椭圆与直线求交', desc: 'x²/9 + y²/4 = 1 与 y = 0.5x + 0.5', layers: [{ type: 'implicit', expr: 'x²/9 + y²/4 = 1' }, { type: 'explicit', expr: '0.5x + 0.5' }] },
      { stage: 'high', name: '双曲线与渐近线', desc: 'x²/4 - y²/4 = 1 与 y = ±x', layers: [{ type: 'implicit', expr: 'x²/4 - y²/4 = 1' }, { type: 'explicit', expr: 'x' }, { type: 'explicit', expr: '-x' }] },
      { stage: 'high', name: '圆与抛物线求交', desc: 'x² + y² = 9 与 y = x² - 3', layers: [{ type: 'implicit', expr: 'x² + y² = 9' }, { type: 'explicit', expr: 'x² - 3' }] },
      { stage: 'high', name: '双圆相交 (隐式求交)', desc: 'x² + y² = 9 与 (x-3)² + y² = 9', layers: [{ type: 'implicit', expr: 'x² + y² = 9' }, { type: 'implicit', expr: '(x-3)² + y² = 9' }] },
      // Appended 12..15 for rich junior & high visual examples
      { stage: 'junior', name: '反比例函数与一次函数交点', desc: 'y = 4/x 与 y = x', layers: [{ type: 'explicit', expr: '4/x' }, { type: 'explicit', expr: 'x' }] },
      { stage: 'junior', name: '双一次函数交点与围成三角形', desc: 'y = -0.5x + 2 与 y = x - 1', layers: [{ type: 'explicit', expr: '-0.5x + 2' }, { type: 'explicit', expr: 'x - 1' }] },
      { stage: 'high', name: '高中导数 · 三次函数极值对比', desc: 'f(x)=x³-3x 与导函数 f\'(x)=3x²-3', layers: [{ type: 'explicit', expr: 'x³ - 3x' }, { type: 'explicit', expr: '3x² - 3' }] },
      { stage: 'high', name: '常见切线放缩 eˣ ≥ x+1', desc: 'y = e^x 与切线 y = x + 1', layers: [{ type: 'explicit', expr: 'e^x' }, { type: 'explicit', expr: 'x + 1' }] }
    ],
    plot3d: [
      // Indices 0..8 strictly preserved (all multivariable calculus / 3D analytic geometry -> stage: 'calc')
      { stage: 'calc', name: '墨西哥草帽波纹曲面', desc: '2.5·sin(r)/r', mode: 'surface', expr: '2.5×sin(√(x²+y²))/(√(x²+y²)+0.001)', xMin: -8, xMax: 8, yMin: -8, yMax: 8 },
      { stage: 'calc', name: '双曲抛物面 (马鞍面)', desc: 'z = (x² - y²)/3', mode: 'surface', expr: '(x² - y²)/3', xMin: -3, xMax: 3, yMin: -3, yMax: 3, showTangent: true, tx: 1.0, ty: 0.8 },
      { stage: 'calc', name: '旋转抛物面 (碗状)', desc: 'z = (x² + y²)/3', mode: 'surface', expr: '(x² + y²)/3', xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
      { stage: 'calc', name: '三维圆环面 (甜甜圈)', desc: '参数曲面圆环', mode: 'parametric', exprX: '(2 + 0.75cos(v))cos(u)', exprY: '(2 + 0.75cos(v))sin(u)', exprZ: '0.75sin(v)', uMin: '0', uMax: '2π', vMin: '0', vMax: '2π' },
      { stage: 'calc', name: '莫比乌斯带 (参数曲面)', desc: '单侧不可定向曲面', mode: 'parametric', exprX: '(2 + v×cos(u/2))cos(u)', exprY: '(2 + v×cos(u/2))sin(u)', exprZ: 'v×sin(u/2)', uMin: '0', uMax: '2π', vMin: '-0.6', vMax: '0.6' },
      { stage: 'calc', name: '圆柱螺旋线 + Frenet标架', desc: '(2cos t, 2sin t, 0.32t)', mode: 'curve', exprX: '2cos(t)', exprY: '2sin(t)', exprZ: '0.32t', tMin: '0', tMax: '6π' },
      { stage: 'calc', name: '单叶双曲面 (隐式 F=0)', desc: 'x² + y² - z² = 1', mode: 'implicit', expr: 'x² + y² - z² - 1', range: 2.6 },
      { stage: 'calc', name: '球体三重积分区域 Ω', desc: '球坐标 ρ∈[0,2]', mode: 'triple-integral', coord: 'spherical', expr: 'x² + y² + z²', bounds: { l1: '0', h1: '2π', l2: '0', h2: 'π', l3: '0', h3: '2' } },
      { stage: 'calc', name: '抛物面曲顶柱体 (二重积分)', desc: 'z = 4 - x² - y²', mode: 'double-integral', coord: 'polar', expr: '4 - x² - y²', uLow: '0', uHigh: '2π', vLow: '0', vHigh: '1.8' }
    ],
    calculus: [
      { stage: 'high', name: '高中导数 · 三次函数求导与极值', desc: 'd/dx (x³ - 3x² + 2)', tool: 'deriv', cfg: { expr: 'x³ - 3x² + 2', v: 'x', order: 1 } },
      { stage: 'calc', name: '三重积分 · 球坐标经典例题', desc: '∭(x²+y²+z²) dV (球体 R=2)', tool: 'triple', cfg: { coord: 'spherical', expr: 'x² + y² + z²', thetaLow: '0', thetaHigh: '2π', phiLow: '0', phiHigh: 'π', rhoLow: '0', rhoHigh: '2' } },
      { stage: 'calc', name: '三重积分 · 柱坐标圆锥体', desc: '∭ z dV (z=r 到 2)', tool: 'triple', cfg: { coord: 'cylindrical', expr: 'z', thetaLow: '0', thetaHigh: '2π', rLow: '0', rHigh: '2', zLow: 'r', zHigh: '2' } },
      { stage: 'calc', name: '三重积分 · 直角坐标四面体', desc: '∭(x+y+z) dxdydz', tool: 'triple', cfg: { coord: 'cartesian', order: 'dzdydx', expr: 'x + y + z', xLow: '0', xHigh: '1', yLow: '0', yHigh: '1-x', zLow: '0', zHigh: '1-x-y' } },
      { stage: 'calc', name: '二重积分 · 极坐标抛物面体积', desc: '∬(x²+y²) dσ (圆盘 R=2)', tool: 'double', cfg: { coord: 'polar', expr: 'x² + y²', thetaLow: '0', thetaHigh: '2π', rLow: '0', rHigh: '2' } },
      { stage: 'calc', name: '不定积分 · 分部积分 x·eˣ', desc: '∫ x·e^x dx', tool: 'indefinite', cfg: { expr: 'x×e^x', v: 'x' } },
      { stage: 'calc', name: '不定积分 · 循环分部 eˣsin x', desc: '∫ e^x·sin(x) dx', tool: 'indefinite', cfg: { expr: 'e^x×sin(x)', v: 'x' } },
      { stage: 'calc', name: '不定积分 · 凑微分法', desc: '∫ x·e^(x²) dx', tool: 'indefinite', cfg: { expr: 'x×e^(x²)', v: 'x' } },
      { stage: 'calc', name: '定积分 · 牛顿-莱布尼茨', desc: '∫₀^π x·sin(x) dx', tool: 'definite', cfg: { expr: 'x×sin(x)', v: 'x', low: '0', high: 'π' } },
      { stage: 'calc', name: '极限 · 洛必达法则 (0/0)', desc: 'lim(x→0) (sin x - x)/x³', tool: 'limit', cfg: { expr: '(sin(x) - x)/x³', v: 'x', target: '0' } },
      { stage: 'calc', name: '求导 · 复合链式与乘法法则', desc: 'd/dx [x²·sin(3x) + ln(x²+1)]', tool: 'deriv', cfg: { expr: 'x²×sin(3x) + ln(x² + 1)', v: 'x', order: 1 } },
      { stage: 'calc', name: '偏导与海森矩阵', desc: 'f(x,y) = x³ - 3xy + y³', tool: 'partial', cfg: { expr: 'x³ - 3xy + y³', variable: 'x' } },
      { stage: 'calc', name: '麦克劳林展开 · sin(x)', desc: '5阶泰勒展开对比', tool: 'taylor', cfg: { expr: 'sin(x)', v: 'x', center: '0', order: 5 } },
      { stage: 'calc', name: '二阶阻尼振动 ODE', desc: "y'' + 2y' + 5y = 0", tool: 'ode', cfg: { odeType: 'second-const', a: '1', b: '2', c: '5' } },
      { stage: 'calc', name: '一阶线性微分方程 ODE', desc: "y' + 2xy = x", tool: 'ode', cfg: { odeType: 'first-linear', P: '2*x', Q: 'x' } }
    ],
    linalg: [
      { stage: 'linalg', name: '3×3 可对角化特征值矩阵', desc: '特征值/特征向量分解', A: [['4', '1', '0'], ['0', '2', '0'], ['0', '1', '3']], b: ['5', '4', '6'], op: 'eigen' },
      { stage: 'linalg', name: '3×3 可逆方阵 (求逆/行列式)', desc: '精确 BigInt 分数求逆', A: [['1', '2', '3'], ['0', '1', '4'], ['5', '6', '0']], b: ['14', '14', '17'], op: 'inv' },
      { stage: 'linalg', name: '含自由变量无穷多解方程组', desc: '高斯消元通解与基础解系', A: [['1', '2', '-1', '3'], ['2', '4', '-1', '5'], ['1', '2', '0', '2']], b: ['1', '3', '2'], op: 'solve' },
      { stage: 'linalg', name: '2×2 错切拉伸变换 (2D可视化)', desc: '矩阵特征值与平面网格动画', A: [['1.6', '0.8'], ['0.3', '1.2']], b: ['2', '1'], op: 'eigen' },
      { stage: 'linalg', name: '3×3 施密特正交化向量组', desc: 'Gram-Schmidt 标准正交基', A: [['1', '1', '0'], ['1', '0', '1'], ['0', '1', '1']], b: ['1', '2', '3'], op: 'gs' },
      { stage: 'linalg', name: '3×3 实对称矩阵正交对角化', desc: '对称阵不同特征值特征向量正交', A: [['2', '1', '0'], ['1', '2', '0'], ['0', '0', '3']], b: ['3', '3', '3'], op: 'eigen' },
      { stage: 'linalg', name: '4×4 上三角行列式速算', desc: '主对角线元素乘积 det(A)=120', A: [['2', '1', '0', '3'], ['0', '3', '-1', '2'], ['0', '0', '4', '1'], ['0', '0', '0', '5']], b: ['1', '2', '3', '4'], op: 'det' },
      { stage: 'linalg', name: '降秩奇异矩阵的 RREF 与极大无关组', desc: 'rank(A)=2 识别主元列与自由列', A: [['1', '2', '3'], ['2', '4', '6'], ['1', '3', '5']], b: ['6', '12', '9'], op: 'rref' },
      { stage: 'linalg', name: '正定二次型矩阵特征值检验', desc: '对称三对角阵全正特征值', A: [['2', '-1', '0'], ['-1', '2', '-1'], ['0', '-1', '2']], b: ['1', '0', '1'], op: 'eigen' },
      { stage: 'linalg', name: '3×3 伴随与逆矩阵精确分数求逆', desc: '初等行变换 [A|E]→[E|A⁻¹]', A: [['2', '1', '1'], ['1', '3', '2'], ['1', '0', '0']], b: ['4', '6', '1'], op: 'inv' },
      { stage: 'linalg', name: '矩阵乘法 A·B 不可交换演练', desc: '2×3 与 3×2 非方阵乘法', A: [['1', '2', '0'], ['0', '-1', '3']], B: [['2', '1'], ['0', '3'], ['1', '-2']], b: ['1', '2'], op: 'mul' },
      { stage: 'linalg', name: '唯一解线性方程组 Ax = b', desc: '满秩方阵高斯-若尔当消元', A: [['2', '1', '-1'], ['-3', '-1', '2'], ['-2', '1', '2']], b: ['8', '-11', '-3'], op: 'solve' }
    ]
  };

  MF.renderRichMathText = function (text) {
    if (!text) return '';
    const mathSlots = [];
    // Extract inline $...$ BEFORE HTML escaping / markdown so <, >, &, *, ` inside TeX stay intact
    const withTokens = String(text).replace(/\$([^$]+)\$/g, (_, tex) => {
      const idx = mathSlots.length;
      mathSlots.push(MF.Parser.renderLatex(tex, false));
      return `\uE000MATH${idx}\uE001`;
    });
    const escaped = withTokens
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code style="background:rgba(56,189,248,0.14);color:var(--accent);padding:1px 5px;border-radius:4px;font-family:Consolas,monospace;font-size:0.92em;">$1</code>');
    return escaped.replace(/\uE000MATH(\d+)\uE001/g, (_, i) => mathSlots[Number(i)] || '');
  };

  // =========================================================================
  // Shared Tactile Haptic & Offline Web Audio Keypress Feedback Controller
  // =========================================================================
  const HAPTIC_KEY = 'mf_haptic_enabled';
  const SOUND_KEY = 'mf_sound_enabled';
  let hapticEnabled = false;
  let soundEnabled = false;
  let audioCtx = null;
  try {
    hapticEnabled = localStorage.getItem(HAPTIC_KEY) === '1';
    soundEnabled = localStorage.getItem(SOUND_KEY) === '1';
  } catch (_) {}

  function ensureAudioCtx() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        try { audioCtx.resume(); } catch (_) {}
      }
      return audioCtx;
    }
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) {
      audioCtx = null;
    }
    return audioCtx;
  }

  function triggerVibrate(kind) {
    if (!hapticEnabled) return;
    if (global.AndroidBridge && typeof global.AndroidBridge.vibrateKey === 'function') {
      try { global.AndroidBridge.vibrateKey(); return; } catch (_) {}
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(kind === 'action' ? 16 : 12); } catch (_) {}
    }
  }

  function triggerBeep(kind) {
    if (!soundEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isAction = kind === 'action';
      osc.type = isAction ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isAction ? 410 : 880, now);
      osc.frequency.exponentialRampToValueAtTime(isAction ? 205 : 510, now + (isAction ? 0.022 : 0.018));
      gain.gain.setValueAtTime(isAction ? 0.085 : 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (isAction ? 0.024 : 0.020));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (isAction ? 0.026 : 0.022));
    } catch (_) {}
  }

  MF.Feedback = {
    isHapticEnabled: () => hapticEnabled,
    isSoundEnabled: () => soundEnabled,
    setHaptic(flag) {
      hapticEnabled = !!flag;
      try { localStorage.setItem(HAPTIC_KEY, hapticEnabled ? '1' : '0'); } catch (_) {}
      if (hapticEnabled) triggerVibrate('key');
      return hapticEnabled;
    },
    setSound(flag) {
      soundEnabled = !!flag;
      try { localStorage.setItem(SOUND_KEY, soundEnabled ? '1' : '0'); } catch (_) {}
      if (soundEnabled) triggerBeep('key');
      return soundEnabled;
    },
    toggleHaptic() { return this.setHaptic(!hapticEnabled); },
    toggleSound() { return this.setSound(!soundEnabled); },
    tap(kind) {
      triggerVibrate(kind || 'key');
      triggerBeep(kind || 'key');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
