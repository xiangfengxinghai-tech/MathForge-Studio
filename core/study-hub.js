/**
 * MathForge Study Hub v2.0 — 4-Stage Knowledge, Encyclopedia, Persistent Practice & Presets Hub
 * Covers: 初中数学 (5章) · 高中数学 (7章) · 大学高等数学 (6章) · 大学线性代数 (4章)
 * Features:
 * - Strict 4-stage separation across Formulas, Encyclopedia, Quizzes & Presets (global search keeps cross-stage badges)
 * - Preserves horizontal/vertical scroll positions & active sub-tab across renders/stage switches
 * - localStorage-persisted solvedMap (choices, blank inputs, explanations), accuracy stats, wrong-only filter & mobile blank symbol chips
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});

  const STAGES = [
    { id: 'junior', label: '📘 初中数学', short: '📘 初中' },
    { id: 'high',   label: '📗 高中数学', short: '📗 高中' },
    { id: 'calc',   label: '📙 高等数学', short: '📙 高数' },
    { id: 'linalg', label: '📕 线性代数', short: '📕 线代' }
  ];

  const STAGE_MAP = Object.fromEntries(STAGES.map(s => [s.id, s]));
  const SOLVED_STORE_KEY = 'mathforge_study_solved_v2';
  const BLANK_SYMS = ['π', '√', '/', '²', '-', '∞'];

  // =========================================================================
  // 22 CHAPTERS — 112 CORE FORMULAS + 108 CHOICE & FILL-IN-THE-BLANK PROBLEMS
  // =========================================================================
  const CHAPTERS = [
    // ==================== 📘 初中数学 (5 Chapters) ====================
    {
      id: 'jr_alg', stage: 'junior', title: '第1章 · 数与式、方程与不等式',
      summary: '整式因式分解、分式方程与增根、二元一次方程组、一元二次方程求根公式与韦达定理、二次根式',
      formulas: [
        { name: '平方差与完全平方公式', tag: '必背', latex: 'a^{2}-b^{2}=(a+b)(a-b),\\quad (a\\pm b)^{2}=a^{2}\\pm 2ab+b^{2}', note: '因式分解顺序：**一提公因式 → 二套公式 → 三十字相乘 → 四分组分解**。', action: { label: '🧩 演练因式分解', cmd: { type: 'run-school', tool: 'factor', cfg: { expr: 'x² - 9' } } } },
        { name: '一元二次方程求根公式', tag: '高频', latex: 'ax^{2}+bx+c=0 \\implies x = \\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}\\quad (\\Delta=b^{2}-4ac \\ge 0)', note: '$\\Delta>0$ 两不等实根，$\\Delta=0$ 两相等实根，$\\Delta<0$ 无实根。', action: { label: '⚖ 现场解方程', cmd: { type: 'run-school', tool: 'equation', cfg: { expr: '2x² - 5x - 3 = 0' } } } },
        { name: '韦达定理（根与系数关系）', tag: '高频', latex: 'x_1 + x_2 = -\\frac{b}{a},\\quad x_1 x_2 = \\frac{c}{a}', note: '求 $x_1^2+x_2^2 = (x_1+x_2)^2 - 2x_1x_2$ 或 $\\frac{1}{x_1}+\\frac{1}{x_2}=\\frac{x_1+x_2}{x_1x_2}$ 免求根直接代！' },
        { name: '分式方程解法与增根检验', tag: '易错必考', latex: '\\frac{A}{B} = \\frac{C}{D} \\xrightarrow{\\times\\text{最简公分母}} \\text{整式方程} \\xrightarrow{\\text{检验公分母}\\neq 0} \\text{原方程解}', note: '去分母后求出的根若使最简公分母为 $0$，则是**增根**必须舍去！', action: { label: '⚖ 解分式方程', cmd: { type: 'run-school', tool: 'equation', cfg: { expr: '2/(x - 1) = 1/(x - 2)' } } } },
        { name: '二元一次方程组消元法', tag: '基础', latex: '\\begin{cases} a_1 x + b_1 y = c_1 \\\\ a_2 x + b_2 y = c_2 \\end{cases} \\xrightarrow{\\text{代入 / 加减消元}} (x, y)', note: '方程组的唯一解正是两条一次函数直线的交点坐标！', action: { label: '⚖ 加减消元演示', cmd: { type: 'run-school', tool: 'sys2', cfg: { eq1: '2x + y = 5', eq2: 'x - y = 1' } } } },
        { name: '二次根式与幂运算律', tag: '基础', latex: '\\sqrt{a^{2}} = |a|,\\quad a^{m}\\cdot a^{n}=a^{m+n},\\quad a^{-p}=\\frac{1}{a^{p}}\\;(a\\neq 0)', note: '切记 $\\sqrt{a^2}=|a|$（注意正负号），分母有理化同乘共轭根式。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '已知方程 $x^2 - 5x + 6 = 0$ 的两根为 $x_1, x_2$，则 $x_1^2 + x_2^2$ 的值是？', opts: ['A. 11', 'B. 13', 'C. 19', 'D. 25'], ans: 1, explain: '由韦达定理 $x_1+x_2=5,\\; x_1x_2=6$，故 $x_1^2+x_2^2=(x_1+x_2)^2-2x_1x_2=25-12=13$。' },
        { type: 'blank', diff: '基础', q: '因式分解：$x^2 - 9 = (x + 3)($ ____ $)$，请填写括号内式子：', answers: ['x-3'], displayAns: 'x - 3', explain: '直接套平方差公式 $a^2-b^2=(a+b)(a-b)$，得 $(x+3)(x-3)$。' },
        { type: 'choice', diff: '进阶', q: '若关于 $x$ 的分式方程 $\\frac{x}{x-2} = 1 + \\frac{m}{x-2}$ 有增根，则 $m$ 的值为？', opts: ['A. 0', 'B. 1', 'C. 2', 'D. -2'], ans: 2, explain: '去分母得 $x = (x-2) + m \\implies m = 2$；增根只能使分母 $x-2=0$ 即 $x=2$，代入整式方程得 $m = 2$。' },
        { type: 'blank', diff: '基础', q: '解方程组 $\\begin{cases} 2x + y = 7 \\\\ x - y = 2 \\end{cases}$，则 $x =$ ____ ：', answers: ['3'], displayAns: '3', explain: '两式相加消去 $y$：$3x = 9 \\implies x = 3$（代入得 $y = 1$）。' },
        { type: 'choice', diff: '进阶', q: '若 $a < 0$，则化简 $\\sqrt{a^2} - a$ 的结果是？', opts: ['A. 0', 'B. 2a', 'C. -2a', 'D. -a'], ans: 2, explain: '因为 $a < 0$，所以 $\\sqrt{a^2} = |a| = -a$，于是 $\\sqrt{a^2} - a = -a - a = -2a$！' }
      ]
    },
    {
      id: 'jr_func', stage: 'junior', title: '第2章 · 一次、反比例与二次函数',
      summary: '直线斜率截距、反比例 k 几何意义、二次函数顶点式与平移口诀、函数图像交点',
      formulas: [
        { name: '一次函数与交点求法', tag: '基础', latex: 'y = kx + b\\;(k\\neq 0),\\quad \\text{x轴交点 }\\left(-\\frac{b}{k},0\\right),\\;\\text{y轴交点 }(0,b)', note: '$k>0$ 增，$k<0$ 减；两直线平行 $\\iff k_1=k_2$。' },
        { name: '反比例函数面积不变性', tag: '高频', latex: 'y = \\frac{k}{x}\\;(k\\neq 0),\\quad S_{\\text{矩形}} = |x\\cdot y| = |k|,\\; S_{\\triangle} = \\frac{|k|}{2}', note: '双曲线上任一点向两坐标轴作垂线，围成矩形面积恒为 $|k|$，三角形面积为 $\\frac{|k|}{2}$。', action: { label: '📈 2D 看反比例交点', cmd: { type: 'open-2d-preset', index: 12, ints: true } } },
        { name: '二次函数顶点式与对称轴', tag: '压轴核心', latex: 'y = a\\left(x + \\frac{b}{2a}\\right)^{2} + \\frac{4ac-b^{2}}{4a},\\quad \\text{对称轴 } x = -\\frac{b}{2a}', note: '平移口诀：「**左加右减（对 $x$），上加下减（对整体）**」。', action: { label: '🔎 函数性质体检', cmd: { type: 'run-school', tool: 'analyze', cfg: { expr: 'x² - 4x + 3', x0: '2' } } } },
        { name: '二次函数交点式（两根式）', tag: '高频', latex: 'y = a(x - x_1)(x - x_2)\\quad (\\Delta \\ge 0)', note: '已知抛物线与 $x$ 轴两交点 $(x_1,0),(x_2,0)$ 时设交点式最省事，对称轴为 $x = \\frac{x_1+x_2}{2}$！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '抛物线 $y = (x - 2)^2 + 3$ 向左平移 2 个单位，再向下平移 1 个单位后解析式是？', opts: ['A. y = x² + 2', 'B. y = (x - 4)² + 2', 'C. y = x² + 4', 'D. y = (x - 4)² + 4'], ans: 0, explain: '左加右减得 $(x-2+2)^2 = x^2$，下减 1 得 $3-1=2$，故为 $y = x^2 + 2$。' },
        { type: 'blank', diff: '基础', q: '二次函数 $y = x^2 - 6x + 5$ 的顶点纵坐标（最小值）等于 ____ ：', answers: ['-4'], displayAns: '-4', explain: '配方得 $y = (x-3)^2 - 4$，开口向上，当 $x=3$ 时取最小值 $-4$。' },
        { type: 'choice', diff: '进阶', q: '点 $P$ 在反比例函数 $y = \\frac{6}{x}$ 的图像上，过 $P$ 作 $PA \\perp x$ 轴于 $A$，则 $\\triangle OAP$ 的面积是？', opts: ['A. 2', 'B. 3', 'C. 6', 'D. 12'], ans: 1, explain: '反比例函数三角形面积不变性：$S_{\\triangle OAP} = \\frac{|k|}{2} = \\frac{6}{2} = 3$。' },
        { type: 'blank', diff: '基础', q: '一次函数 $y = 2x - 6$ 与 $x$ 轴交点的横坐标为 ____ ：', answers: ['3'], displayAns: '3', explain: '令 $y = 0$ 得 $2x - 6 = 0 \\implies x = 3$。' },
        { type: 'choice', diff: '拔高', q: '抛物线 $y = ax^2 + bx + c$ 开口向上，对称轴在 $y$ 轴右侧，且与 $y$ 轴交于负半轴，则 $a, b, c$ 符号是？', opts: ['A. a>0, b>0, c<0', 'B. a>0, b<0, c<0', 'C. a>0, b<0, c>0', 'D. a<0, b>0, c<0'], ans: 1, explain: '开口向上 $a>0$；对称轴 $x=-\\frac{b}{2a}>0$（左同右异）故 $b<0$；与 $y$ 轴交点 $(0,c)$ 在负半轴故 $c<0$！' }
      ]
    },
    {
      id: 'jr_quad', stage: 'junior', title: '第3章 · 全等三角形与特殊四边形',
      summary: '全等五大判定、等腰与中位线、平行四边形/矩形/菱形/正方形性质与对角线判定',
      formulas: [
        { name: '全等三角形五大判定定理', tag: '必背', latex: '\\text{一般}:\\; \\text{SSS},\\;\\text{SAS},\\;\\text{ASA},\\;\\text{AAS};\\quad \\text{直角三角形}:\\; \\text{HL}', note: '注意 **SSA**（边边角）与 **AAA**（角角角）都不能判定全等！角平分线上的点到角两边距离相等。' },
        { name: '三角形中位线与多边形内角和', tag: '高频', latex: 'DE \\parallel BC\\;\\&\\; DE = \\frac{1}{2}BC,\\quad S_{\\text{内角}} = (n-2)\\times 180^{\\circ}', note: '任意凸多边形外角和恒为 **$360^\\circ$**（与边数无关）！' },
        { name: '平行四边形判定与性质', tag: '基础', latex: '\\text{对边平行且相等} \\iff \\text{一组对边平行且相等} \\iff \\text{对角线互相平分}', note: '平行四边形是中心对称图形（对称中心为对角线交点），但不一定是轴对称图形。' },
        { name: '矩形与菱形的核心区别', tag: '高频', latex: '\\text{矩形}:\\text{对角线相等};\\quad \\text{菱形}:\\text{对角线垂直平分},\\; S_{\\text{菱形}}=\\frac{1}{2}d_1 d_2', note: '记住**菱形面积 = 对角线乘积的一半**（其实任意对角线互相垂直的四边形都适用！）。' },
        { name: '正方形与中点四边形规律', tag: '压轴常客', latex: '\\text{正方形}:\\; d = \\sqrt{2}\\,a,\\; S = a^{2} = \\frac{1}{2}d^{2}', note: '顺次连结任意四边形各边中点必得平行四边形；原对角线相等→菱形；原对角线垂直→矩形；既等又垂直→正方形！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '在 $\\text{Rt}\\triangle ABC$ 和 $\\text{Rt}\\triangle DEF$ 中，$\\angle C=\\angle F=90^\\circ$，若 $AB=DE,\\; AC=DF$，判定全等的依据是？', opts: ['A. SAS', 'B. ASA', 'C. HL', 'D. SSA'], ans: 2, explain: '斜边 $AB=DE$ 与一直角边 $AC=DF$ 对应相等，满足直角三角形专属判定 **HL**！' },
        { type: 'blank', diff: '基础', q: '已知一个菱形的两条对角线长分别为 $6$ 和 $8$，则该菱形的面积等于 ____ ：', answers: ['24'], displayAns: '24', explain: '菱形面积 $S = \\frac{1}{2}d_1 d_2 = \\frac{1}{2}\\times 6\\times 8 = 24$（边长为 $\\sqrt{3^2+4^2}=5$）。' },
        { type: 'choice', diff: '进阶', q: '顺次连接「矩形」各边中点所得到的新四边形一定是？', opts: ['A. 矩形', 'B. 菱形', 'C. 正方形', 'D. 等腰梯形'], ans: 1, explain: '矩形的两条对角线**相等**，由三角形中位线定理知新四边形四条边全等于矩形对角线的一半，故必为**菱形**！' },
        { type: 'blank', diff: '基础', q: '正六边形的内角和等于 ____ 度（填纯数字）：', answers: ['720'], displayAns: '720', explain: '$(n - 2)\\times 180^\\circ = (6 - 2)\\times 180^\\circ = 720^\\circ$。' },
        { type: 'choice', diff: '拔高', q: '下列条件中，能使「平行四边形 $ABCD$」成为「正方形」的是？', opts: ['A. AC = BD', 'B. AC ⊥ BD', 'C. AC = BD 且 AC ⊥ BD', 'D. AB = CD'], ans: 2, explain: '平行四边形中 $AC=BD$ 得矩形，$AC\\perp BD$ 得菱形，同时满足才是**正方形**！' }
      ]
    },
    {
      id: 'jr_geom', stage: 'junior', title: '第4章 · 勾股定理、相似与圆',
      summary: '勾股定理、相似三角形比例、垂径定理、圆周角、圆的切线定理、弧长与扇形面积',
      formulas: [
        { name: '勾股定理与直角三角形斜边中线', tag: '必背', latex: 'a^{2} + b^{2} = c^{2},\\quad m_c = \\frac{1}{2}c', note: '直角三角形斜边上的中线等于斜边的一半；常见勾股数 $(3,4,5),(5,12,13),(7,24,25),(8,15,17)$。' },
        { name: '相似三角形性质与射影模型', tag: '高频', latex: '\\frac{C_1}{C_2} = k,\\quad \\frac{S_1}{S_2} = k^{2},\\quad CD^{2} = AD\\cdot BD', note: '对应边、高、中线、周长比均等于相似比 $k$，**面积比等于相似比的平方 $k^2$**！' },
        { name: '垂径定理与圆周角定理', tag: '高频', latex: 'r^{2} = d^{2} + \\left(\\frac{L}{2}\\right)^{2},\\quad \\angle_{\\text{圆周}} = \\frac{1}{2}\\angle_{\\text{圆心}}', note: '垂直于弦的直径平分弦；直径所对圆周角恒为 $90^\\circ$；圆内接四边形对角互补。' },
        { name: '圆的切线判定与切线长定理', tag: '压轴常客', latex: 'OA \\perp l\\;\\&\\; A\\in\\odot O \\iff l\\text{ 与 }\\odot O\\text{ 相切};\\quad PA = PB', note: '辅助线口诀：「**有交点，连半径，证垂直；无交点，作垂直，证半径**」。切线长相等且 $OP$ 平分 $\\angle APB$。' },
        { name: '圆的弧长与扇形面积', tag: '高频', latex: 'l = \\frac{n\\pi R}{180},\\quad S_{\\text{扇}} = \\frac{n\\pi R^{2}}{360} = \\frac{1}{2}lR', note: '圆锥侧面积展开即扇形：$S_{\\text{侧}} = \\pi r l$（$r$ 为底面半径，$l$ 为母线长）。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '两个相似三角形的对应边之比为 $2:3$，则它们的面积之比为？', opts: ['A. 2 : 3', 'B. 4 : 6', 'C. 4 : 9', 'D. 8 : 27'], ans: 2, explain: '相似三角形面积比等于相似比的平方：$2^2 : 3^2 = 4 : 9$。' },
        { type: 'blank', diff: '基础', q: '半径为 $6$、圆心角为 $60^\\circ$ 的扇形，其弧长等于 ____ （答案保留 $\\pi$，如 `2π`）：', answers: ['2π', '2pi', '2*pi'], displayAns: '2π', explain: '$l = \\frac{60 \\times \\pi \\times 6}{180} = 2\\pi$。' },
        { type: 'blank', diff: '进阶', q: '在半径为 $5$ 的圆中，一条弦的弦心距 $d = 3$，则这条弦的长 $L =$ ____ ：', answers: ['8'], displayAns: '8', explain: '由垂径定理得半弦长 $= \\sqrt{r^2 - d^2} = \\sqrt{5^2 - 3^2} = 4$，故整条弦长 $L = 2\\times 4 = 8$。' },
        { type: 'choice', diff: '进阶', q: '从 $\\odot O$ 外一点 $P$ 引两条切线 $PA, PB$（切点 $A, B$），若 $\\angle APB = 60^\\circ$ 且 $PA = 4$，则弦 $AB$ 的长为？', opts: ['A. 2', 'B. 4', 'C. 4√3', 'D. 8'], ans: 1, explain: '由切线长定理 $PA = PB = 4$，又 $\\angle APB = 60^\\circ$，故 $\\triangle PAB$ 是等边三角形，$AB = 4$！' },
        { type: 'choice', diff: '基础', q: '若圆弧所对的圆心角为 $100^\\circ$，则该弧所对的圆周角等于？', opts: ['A. 50°', 'B. 100°', 'C. 200°', 'D. 80°'], ans: 0, explain: '同弧所对的圆周角等于圆心角的一半：$\\frac{100^\\circ}{2} = 50^\\circ$。' }
      ]
    },
    {
      id: 'jr_trig', stage: 'junior', title: '第5章 · 锐角三角函数与统计概率',
      summary: '30°/45°/60° 特殊角三角函数、平均数/中位数/众数、方差与树状图古典概率',
      formulas: [
        { name: '锐角三角函数定义与特殊角', tag: '必背', latex: '\\sin 30^{\\circ}=\\frac{1}{2},\\;\\sin 45^{\\circ}=\\frac{\\sqrt{2}}{2},\\;\\sin 60^{\\circ}=\\frac{\\sqrt{3}}{2},\\;\\tan 45^{\\circ}=1', note: '$\\sin A = \\frac{\\text{对边}}{\\text{斜边}},\\; \\cos A = \\frac{\\text{邻边}}{\\text{斜边}},\\; \\tan A = \\frac{\\text{对边}}{\\text{邻边}}$；坡度 $i = \\tan\\alpha$。', action: { label: '🔢 算 sin(30°)+cos(60°)', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: 'sin(30°) + cos(60°)', x0: '' } } } },
        { name: '平均数、中位数与众数', tag: '必考', latex: '\\bar{x} = \\frac{x_1+x_2+\\cdots+x_n}{n},\\quad \\text{中位数须先按大小排序！}', note: '偶数个数据的中位数是中间两个数的平均数；众数是出现次数最多的数（可不唯一）。' },
        { name: '方差公式（波动稳定性）', tag: '高频', latex: 's^{2} = \\frac{1}{n}\\sum_{i=1}^{n}(x_i - \\bar{x})^{2}', note: '方差越小，数据越稳定集中！每项都加 $c$ 方差不变；每项都乘 $k$ 方差变 $k^2 s^2$。' },
        { name: '树状图/列表法求古典概率', tag: '高频', latex: 'P(A) = \\frac{m}{n}\\quad (\\text{等可能结果数 } n,\\; \\text{事件包含 } m\\text{ 种})', note: '两步试验用列表法，三步用**树状图**；审题必看清 **「放回」还是「不放回」**！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '计算 $\\sin 30^\\circ + \\cos 60^\\circ - \\tan 45^\\circ$ 的结果是？', opts: ['A. 0', 'B. 1', 'C. 1/2', 'D. √3 - 1'], ans: 0, explain: '$\\frac{1}{2} + \\frac{1}{2} - 1 = 0$。' },
        { type: 'blank', diff: '基础', q: '抛掷一枚质地均匀的六面骰子，点数大于 $4$ 的概率是 ____ （填最简分数）：', answers: ['1/3'], displayAns: '1/3', explain: '大于 4 的点数有 5、6 共 2 种，总计 6 种，概率 $P = \\frac{2}{6} = \\frac{1}{3}$。' },
        { type: 'blank', diff: '进阶', q: '数据 $2, 8, 4, 6$ 的中位数等于 ____ ：', answers: ['5'], displayAns: '5', explain: '先排序为 $2, 4, 6, 8$，中间两数 $4$ 和 $6$ 的平均数为 $\\frac{4+6}{2} = 5$。' },
        { type: 'choice', diff: '进阶', q: '袋中有 2 个红球和 1 个白球，**不放回**连续摸出 2 个球，用树状图算两球都是红球的概率为？', opts: ['A. 1/3', 'B. 4/9', 'C. 2/3', 'D. 1/2'], ans: 0, explain: '不放回共 $3\\times 2 = 6$ 种等可能有序结果，两球均红有 $2\\times 1 = 2$ 种，故 $P = \\frac{2}{6} = \\frac{1}{3}$！' }
      ]
    },

    // ==================== 📗 高中数学 (7 Chapters) ====================
    {
      id: 'high_set', stage: 'high', title: '第1章 · 集合、逻辑与基本不等式',
      summary: '集合运算、充分必要条件、基本(均值)不等式、权方和与柯西不等式求最值',
      formulas: [
        { name: '集合与充分必要条件', tag: '必考', latex: 'p \\implies q:\\; p\\text{ 是 }q\\text{ 的充分条件},\\; q\\text{ 是 }p\\text{ 的必要条件}', note: '小范围推大范围：「小充分，大必要」。原命题与逆否命题同真同假。' },
        { name: '基本（均值）不等式链', tag: '压轴常客', latex: '\\frac{2}{\\frac{1}{a}+\\frac{1}{b}} \\le \\sqrt{ab} \\le \\frac{a+b}{2} \\le \\sqrt{\\frac{a^{2}+b^{2}}{2}}\\quad (a,b>0)', note: '必查口诀 **「一正、二定、三相等」**，当且仅当 $a=b$ 时取等号。', action: { label: '📈 2D 看 x+4/x 最小值', cmd: { type: 'plot-2d-multi', exprs: ['x + 4/x', '4'] } } },
        { name: '二维柯西不等式与权方和', tag: '进阶', latex: '(a^{2}+b^{2})(c^{2}+d^{2}) \\ge (ac+bd)^{2},\\quad \\frac{x^{2}}{a}+\\frac{y^{2}}{b} \\ge \\frac{(x+y)^{2}}{a+b}', note: '当且仅当成比例时取等号，配凑“$1$ 的代换”与分式最值极快！' },
        { name: '一元二次不等式解集口诀', tag: '基础', latex: 'a>0,\\;\\Delta>0:\\; ax^{2}+bx+c>0\\text{ 取两边},\\; <0\\text{ 取中间}', note: '分式不等式 $\\frac{f(x)}{g(x)} > 0 \\iff f(x)g(x) > 0$（注意分母不为 $0$）。', action: { label: '📊 解二次不等式', cmd: { type: 'run-school', tool: 'ineq', cfg: { expr: 'x² - 5x + 6 > 0' } } } }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '“$x > 3$” 是 “$x > 1$” 的什么条件？', opts: ['A. 充分不必要条件', 'B. 必要不充分条件', 'C. 充要条件', 'D. 既不充分也不必要'], ans: 0, explain: '$x>3$ 范围更小，能推出 $x>1$，但 $x>1$ 不能推出 $x>3$（如 $x=2$），故为充分不必要条件。' },
        { type: 'blank', diff: '基础', q: '已知 $x > 0$，则 $y = 2x + \\frac{8}{x}$ 的最小值是 ____ ：', answers: ['8'], displayAns: '8', explain: '由均值不等式 $2x + \\frac{8}{x} \\ge 2\\sqrt{2x \\cdot \\frac{8}{x}} = 2\\sqrt{16} = 8$，当 $x=2$ 时取等。' },
        { type: 'choice', diff: '基础', q: '集合 $A = \\{1, 2, 3\\}$，则 $A$ 的真子集共有几个？', opts: ['A. 6 个', 'B. 7 个', 'C. 8 个', 'D. 9 个'], ans: 1, explain: '$n$ 个元素的集合子集有 $2^n = 8$ 个，去掉自身得真子集 $2^n - 1 = 7$ 个！' },
        { type: 'blank', diff: '进阶', q: '已知 $a>0, b>0$ 且 $a + b = 1$，则 $\\frac{1}{a} + \\frac{4}{b}$ 的最小值为 ____ ：', answers: ['9'], displayAns: '9', explain: '“1 的代换”：$(a+b)(\\frac{1}{a}+\\frac{4}{b}) = 5 + \\frac{b}{a} + \\frac{4a}{b} \\ge 5 + 2\\sqrt{4} = 9$！' },
        { type: 'choice', diff: '进阶', q: '不等式 $\\frac{x - 1}{x - 3} \\le 0$ 的解集是？', opts: ['A. [1, 3]', 'B. [1, 3)', 'C. (1, 3]', 'D. (-∞, 1] ∪ (3, +∞)'], ans: 1, explain: '等价于 $(x-1)(x-3) \\le 0$ 且分母 $x \\neq 3$，故为 $[1, 3)$！' }
      ]
    },
    {
      id: 'high_func', stage: 'high', title: '第2章 · 函数性质与指对幂函数',
      summary: '奇偶单调周期性、对数运算法则与换底公式、对勾函数与零点存在定理',
      formulas: [
        { name: '对数运算与换底公式', tag: '高频', latex: '\\log_a(MN)=\\log_a M+\\log_a N,\\quad \\log_a b = \\frac{\\ln b}{\\ln a},\\quad a^{\\log_a N}=N', note: '记住 $\\log_a 1 = 0,\\; \\log_a a = 1$，真数必须严格 $>0$。', action: { label: '🔢 计算 log(2, 32)', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: 'log(2, 32)', x0: '' } } } },
        { name: '函数对称性与周期性结论', tag: '必背', latex: 'f(a+x)=f(a-x) \\implies \\text{轴 } x=a;\\quad f(x+T)=f(x)', note: '若 $f(a+x)+f(a-x)=2b$，则关于点 $(a,b)$ 中心对称；双对称必出周期！' },
        { name: '对勾（耐克）函数最值', tag: '高频', latex: 'f(x)=x+\\frac{a}{x}\\;(a>0):\\; (0,\\sqrt{a}]\\text{ 减},\\; [\\sqrt{a},+\\infty)\\text{ 增}', note: '奇函数，第一象限拐点在 $(\\sqrt{a}, 2\\sqrt{a})$。', action: { label: '🔎 体检 x + 4/x', cmd: { type: 'run-school', tool: 'analyze', cfg: { expr: 'x + 4/x', x0: '2' } } } },
        { name: '零点存在定理与指数增长比较', tag: '高频', latex: 'f(a)\\cdot f(b)<0 \\implies \\exists c\\in(a,b),\\; f(c)=0;\\quad \\ln x \\ll x^{\\alpha} \\ll e^{x}', note: '当 $x\\to +\\infty$ 时，指数爆炸远快于幂函数，幂函数远快于对数函数。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '若偶函数 $f(x)$ 在 $[0, +\\infty)$ 上单调递增，则 $f(-2)$ 与 $f(3)$ 的大小关系是？', opts: ['A. f(-2) > f(3)', 'B. f(-2) < f(3)', 'C. f(-2) = f(3)', 'D. 无法判断'], ans: 1, explain: '偶函数满足 $f(-2)=f(2)$，又在 $[0,+\\infty)$ 单调递增且 $2<3$，故 $f(-2)=f(2)<f(3)$。' },
        { type: 'blank', diff: '基础', q: '计算：$\\log_2 8 + \\ln e^2 =$ ____ ：', answers: ['5'], displayAns: '5', explain: '$\\log_2 8 = 3$，$\\ln e^2 = 2$，相加得 $3 + 2 = 5$。' },
        { type: 'choice', diff: '进阶', q: '已知定义在 $\\mathbb{R}$ 上的奇函数 $f(x)$ 满足 $f(x+2) = -f(x)$，则 $f(x)$ 的最小正周期是？', opts: ['A. 1', 'B. 2', 'C. 4', 'D. 6'], ans: 2, explain: '$f(x+4) = -f(x+2) = -[-f(x)] = f(x)$，故周期 $T = 4$！' },
        { type: 'blank', diff: '进阶', q: '函数 $f(x) = \\log_2(x - 1)$ 的图像恒过定点 $(x_0, 0)$，则 $x_0 =$ ____ ：', answers: ['2'], displayAns: '2', explain: '令真数 $x - 1 = 1$ 得 $x_0 = 2$，此时 $f(2) = \\log_2 1 = 0$。' },
        { type: 'choice', diff: '基础', q: '函数 $f(x) = \\ln x + 2x - 6$ 的零点一定位于哪个区间？', opts: ['A. (1, 2)', 'B. (2, 3)', 'C. (3, 4)', 'D. (0, 1)'], ans: 1, explain: '$f(2) = \\ln 2 - 2 < 0$，$f(3) = \\ln 3 > 0$，异号且单调递增，故唯一零点在 $(2, 3)$ 内！' }
      ]
    },
    {
      id: 'high_deriv', stage: 'high', title: '第3章 · 导数与函数应用',
      summary: '高中基本求导与运算法则、曲线切线方程、单调性与极值最值、常见切线放缩不等式',
      formulas: [
        { name: '高中必背求导公式与四则法则', tag: '必背', latex: '(x^{n})\'=nx^{n-1},\\; (e^{x})\'=e^{x},\\; (\\ln x)\'=\\frac{1}{x},\\; \\left(\\frac{u}{v}\\right)\'=\\frac{u\'v-uv\'}{v^{2}}', note: '复合函数链式法则：$[f(g(x))]\' = f\'(g(x))\\cdot g\'(x)$，切勿漏乘内层导数！', action: { label: 'd/dx 演练高中求导', cmd: { type: 'run-calc', tool: 'deriv', cfg: { expr: 'x³ - 3x² + 2', v: 'x', order: 1 } } } },
        { name: '曲线切线方程（「在」与「过」的区别）', tag: '高考必考', latex: '\\text{在点 } (x_0, f(x_0))\\text{ 处切线}:\\quad y - f(x_0) = f\'(x_0)(x - x_0)', note: '若题目说「**过**某点 $(a,b)$ 作切线」，必须先设切点 $(x_0, f(x_0))$，写出切线再把 $(a,b)$ 代入解 $x_0$！' },
        { name: '导数判单调性与极值、最值', tag: '压轴核心', latex: 'f\'(x)>0 \\implies \\text{增},\\quad f\'(x)<0 \\implies \\text{减};\\quad f\'(x_0)=0\\text{ 且变号} \\implies \\text{极值点}', note: '闭区间 $[a, b]$ 最值 = 比较所有**极值**与两**端点值** $f(a), f(b)$！', action: { label: '📈 2D 看 x³-3x 与导数', cmd: { type: 'open-2d-preset', index: 14 } } },
        { name: '高考黄金切线放缩不等式', tag: '压轴大招', latex: 'e^{x} \\ge x + 1\\;(x=0\\text{取等}),\\quad \\ln x \\le x - 1\\;(x=1\\text{取等}),\\quad e^{x} \\ge ex', note: '同构变形神技：$x e^x = e^{x+\\ln x}$，$\\frac{e^x}{x} = e^{x-\\ln x}$，配切线放缩秒杀压轴不等式！', action: { label: '📈 2D 验证 eˣ ≥ x+1', cmd: { type: 'open-2d-preset', index: 15 } } },
        { name: '三次函数对称中心与极值特征', tag: '进阶', latex: 'f(x)=ax^{3}+bx^{2}+cx+d:\\quad \\text{对称中心 } x_0 = -\\frac{b}{3a}\\;(f\'\'(x_0)=0)', note: '三次函数必有唯一对称中心；$f\'(x)=0$ 有两不等实根时存在一极大值一极小值。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '曲线 $y = x^3 - 2x + 1$ 在点 $(1, 0)$ 处的切线斜率是？', opts: ['A. 0', 'B. 1', 'C. 2', 'D. 3'], ans: 1, explain: '$y\' = 3x^2 - 2$，代入 $x = 1$ 得切线斜率 $k = 3(1)^2 - 2 = 1$。' },
        { type: 'blank', diff: '基础', q: '函数 $f(x) = x^3 - 3x$ 的极大值等于 ____ ：', answers: ['2'], displayAns: '2', explain: '$f\'(x) = 3x^2 - 3 = 3(x+1)(x-1)$；$(-\\infty,-1)$ 增、$(-1,1)$ 减，故 $x=-1$ 取极大值 $f(-1) = (-1)^3 - 3(-1) = 2$。' },
        { type: 'choice', diff: '进阶', q: '函数 $f(x) = x - \\ln x$ 的单调递减区间是？', opts: ['A. (-∞, 1)', 'B. (0, 1)', 'C. (1, +∞)', 'D. (0, e)'], ans: 1, explain: '先看定义域 $x > 0$！$f\'(x) = 1 - \\frac{1}{x} = \\frac{x-1}{x} < 0 \\implies 0 < x < 1$。' },
        { type: 'blank', diff: '进阶', q: '若不等式 $e^x \\ge x + a$ 对一切 $x \\in \\mathbb{R}$ 恒成立，则实数 $a$ 的最大值是 ____ ：', answers: ['1'], displayAns: '1', explain: '由黄金切线放缩 $e^x \\ge x + 1$（$x=0$ 取等），故 $a \\le (e^x - x)_{\\min} = 1$！' },
        { type: 'choice', diff: '拔高', q: '已知 $f(x) = \\frac{\\ln x}{x}\\;(x>0)$，则 $f(x)$ 的最大值为？', opts: ['A. 1', 'B. 1/e', 'C. e', 'D. 0'], ans: 1, explain: '$f\'(x) = \\frac{1 - \\ln x}{x^2}$，在 $(0, e)$ 增、$(e, +\\infty)$ 减，故在 $x = e$ 处取得最大值 $f(e) = \\frac{1}{e}$！' }
      ]
    },
    {
      id: 'high_trig', stage: 'high', title: '第4章 · 三角恒等变换与解三角形',
      summary: '三角诱导公式、Asin(ωx+φ) 图像变换、和差与二倍角/降幂、辅助角、正余弦定理',
      formulas: [
        { name: '三角诱导公式与同角关系', tag: '必背', latex: '\\sin\\left(\\frac{\\pi}{2}-\\alpha\\right)=\\cos\\alpha,\\; \\sin(\\pi-\\alpha)=\\sin\\alpha,\\; \\sin^{2}\\alpha+\\cos^{2}\\alpha=1', note: '终极口诀：**「奇变偶不变，符号看象限」**（把 $\\alpha$ 视作锐角定原函数正负号）！' },
        { name: '两角和差与二倍角/降幂公式', tag: '必背', latex: '\\sin(2\\alpha)=2\\sin\\alpha\\cos\\alpha,\\quad \\cos(2\\alpha)=2\\cos^{2}\\alpha-1=1-2\\sin^{2}\\alpha', note: '降幂公式（高数积分也天天用！）：$\\sin^2\\alpha=\\frac{1-\\cos 2\\alpha}{2},\\; \\cos^2\\alpha=\\frac{1+\\cos 2\\alpha}{2}$。' },
        { name: '正弦型函数 y = A sin(ωx + φ)', tag: '高频', latex: 'y = A\\sin(\\omega x + \\varphi)\\;(\\omega>0):\\; T = \\frac{2\\pi}{\\omega},\\; \\text{对称轴 } \\omega x + \\varphi = k\\pi + \\frac{\\pi}{2}', note: '平移务必针对**单个 $x$**：$y=\\sin(2x) \\to \\sin(2x+\\frac{\\pi}{3}) = \\sin[2(x+\\frac{\\pi}{6})]$ 是向左平移 $\\frac{\\pi}{6}$ 而非 $\\frac{\\pi}{3}$！', action: { label: '📈 2D 看 2sin(2x+π/3)', cmd: { type: 'plot-2d-expr', expr: '2*sin(2*x + pi/3)' } } },
        { name: '辅助角公式', tag: '高频', latex: 'a\\sin x + b\\cos x = \\sqrt{a^{2}+b^{2}}\\sin(x+\\varphi)\\quad \\left(\\tan\\varphi=\\frac{b}{a}\\right)', note: '求周期与最值的神器，最大值为 $\\sqrt{a^2+b^2}$！' },
        { name: '正弦定理与余弦定理', tag: '大题核心', latex: '\\frac{a}{\\sin A}=\\frac{b}{\\sin B}=\\frac{c}{\\sin C}=2R,\\quad c^{2}=a^{2}+b^{2}-2ab\\cos C', note: '三角形面积 $S = \\frac{1}{2}ab\\sin C$；看到边角混合优先用正弦定理边化角。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '函数 $f(x) = 3\\sin x + 4\\cos x$ 的最大值是？', opts: ['A. 4', 'B. 5', 'C. 7', 'D. 12'], ans: 1, explain: '由辅助角公式，最大值为 $\\sqrt{3^2+4^2} = 5$。' },
        { type: 'blank', diff: '基础', q: '在 $\\triangle ABC$ 中，$a=3,\\; b=4,\\; C=60^\\circ$，由余弦定理得 $c^2 =$ ____ ：', answers: ['13'], displayAns: '13', explain: '$c^2 = 3^2 + 4^2 - 2\\times 3\\times 4\\times \\cos 60^\\circ = 9 + 16 - 12 = 13$。' },
        { type: 'choice', diff: '进阶', q: '将 $y = \\sin 2x$ 的图像向左平移 $\\frac{\\pi}{6}$ 个单位后，得到的函数解析式是？', opts: ['A. y = sin(2x + π/6)', 'B. y = sin(2x + π/3)', 'C. y = sin(2x - π/3)', 'D. y = sin(2x - π/6)'], ans: 1, explain: '平移对 $x$ 左加右减：$y = \\sin\\left[2\\left(x + \\frac{\\pi}{6}\\right)\\right] = \\sin\\left(2x + \\frac{\\pi}{3}\\right)$！' },
        { type: 'blank', diff: '基础', q: '若 $\\sin\\alpha = \\frac{3}{5}$ 且 $\\alpha \\in (0, \\frac{\\pi}{2})$，则 $\\cos 2\\alpha =$ ____ （填分数或小数）：', answers: ['7/25', '0.28'], displayAns: '7/25', explain: '$\\cos 2\\alpha = 1 - 2\\sin^2\\alpha = 1 - 2\\times \\frac{9}{25} = \\frac{7}{25}$。' },
        { type: 'choice', diff: '进阶', q: '利用诱导公式化简 $\\cos\\left(\\frac{\\pi}{2} + \\alpha\\right)$ 等于？', opts: ['A. sin α', 'B. -sin α', 'C. cos α', 'D. -cos α'], ans: 1, explain: '奇变（$\\cos \\to \\sin$），$\\frac{\\pi}{2}+\\alpha$ 在第二象限，原函数 $\\cos$ 为负，故为 $-\\sin\\alpha$！' }
      ]
    },
    {
      id: 'high_seq', stage: 'high', title: '第5章 · 数列、平面向量与复数',
      summary: '等差等比求和、由 Sₙ 求 aₙ、裂项相消与错位相减、平面向量点积与复数运算',
      formulas: [
        { name: '等差与等比数列前 n 项和', tag: '必背', latex: 'S_n^{\\text{差}} = \\frac{n(a_1+a_n)}{2},\\quad S_n^{\\text{比}} = \\frac{a_1(1-q^{n})}{1-q}\\;(q\\neq 1)', note: '等比数列求和务必讨论公比 $q=1$ 与 $q\\neq 1$！等差中项 $2a_n=a_{n-1}+a_{n+1}$。' },
        { name: '由前 n 项和 Sₙ 求通项 aₙ', tag: '大题必查', latex: 'a_n = \\begin{cases} S_1, & n = 1 \\\\ S_n - S_{n-1}, & n \\ge 2 \\end{cases}', note: '求出 $n\\ge 2$ 表达式后，**务必检验 $n=1$ 是否吻合**，不吻合必须保留分段形式！' },
        { name: '裂项相消与错位相减求和模板', tag: '大题核心', latex: '\\frac{1}{n(n+1)} = \\frac{1}{n} - \\frac{1}{n+1},\\quad \\frac{1}{(2n-1)(2n+1)} = \\frac{1}{2}\\left(\\frac{1}{2n-1}-\\frac{1}{2n+1}\\right)', note: '「等差 $\\times$ 等比」型数列 $\\{a_n q^n\\}$ 求和用**错位相减法**（$S_n - qS_n$）。' },
        { name: '平面向量点积、平行与垂直', tag: '高频', latex: '\\mathbf{a}\\cdot\\mathbf{b}=x_1x_2+y_1y_2=|\\mathbf{a}||\\mathbf{b}|\\cos\\theta', note: '垂直 $\\iff x_1x_2+y_1y_2=0$；平行 $\\iff x_1y_2 - x_2y_1 = 0$；投影向量为 $\\frac{\\mathbf{a}\\cdot\\mathbf{b}}{|\\mathbf{b}|^2}\\mathbf{b}$。' },
        { name: '复数模长与欧拉公式', tag: '高频', latex: 'z = a+bi,\\; |z|=\\sqrt{a^{2}+b^{2}},\\; z\\cdot\\bar{z}=|z|^{2},\\; e^{i\\theta}=\\cos\\theta+i\\sin\\theta', note: '除法分子分母同乘分母的共轭复数 $c-di$；$|z_1 z_2| = |z_1||z_2|$。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '已知向量 $\\mathbf{a}=(2, 3),\\; \\mathbf{b}=(x, -4)$，若 $\\mathbf{a} \\perp \\mathbf{b}$，则 $x =$？', opts: ['A. 6', 'B. -6', 'C. 8/3', 'D. -8/3'], ans: 0, explain: '向量垂直等价于点积为 $0$：$2x + 3\\times(-4) = 0 \\implies 2x = 12 \\implies x = 6$。' },
        { type: 'blank', diff: '基础', q: '等差数列 $\\{a_n\\}$ 中 $a_1 = 2$，公差 $d = 3$，前 $5$ 项和 $S_5 =$ ____ ：', answers: ['40'], displayAns: '40', explain: '$a_5 = 2 + 4\\times 3 = 14$，$S_5 = \\frac{5\\times(2+14)}{2} = 40$。' },
        { type: 'blank', diff: '进阶', q: '已知数列前 $n$ 项和 $S_n = n^2 + 1$，则 $a_1 + a_3 =$ ____ ：', answers: ['7'], displayAns: '7', explain: '务必分段算！$a_1 = S_1 = 2$，$a_3 = S_3 - S_2 = 10 - 5 = 5$，故 $a_1 + a_3 = 7$（不要错用 $2n-1$ 算 $a_1$！）。' },
        { type: 'choice', diff: '进阶', q: '裂项求和：$\\frac{1}{1\\times 2} + \\frac{1}{2\\times 3} + \\cdots + \\frac{1}{9\\times 10}$ 等于？', opts: ['A. 8/9', 'B. 9/10', 'C. 10/11', 'D. 1'], ans: 1, explain: '裂项相消得 $(1 - \\frac{1}{2}) + (\\frac{1}{2} - \\frac{1}{3}) + \\cdots + (\\frac{1}{9} - \\frac{1}{10}) = 1 - \\frac{1}{10} = \\frac{9}{10}$！' },
        { type: 'blank', diff: '基础', q: '复数 $z = \\frac{3 + 4i}{i}$ 的模长 $|z| =$ ____ ：', answers: ['5'], displayAns: '5', explain: '$|z| = \\frac{|3 + 4i|}{|i|} = \\frac{\\sqrt{3^2+4^2}}{1} = 5$。' }
      ]
    },
    {
      id: 'high_conic', stage: 'high', title: '第6章 · 圆锥曲线与解析几何',
      summary: '直线距离、圆、椭圆、双曲线、抛物线标准方程、离心率、渐近线、弦长与点差法',
      formulas: [
        { name: '点到直线距离与圆的弦长', tag: '必背', latex: 'd = \\frac{|Ax_0+By_0+C|}{\\sqrt{A^{2}+B^{2}}},\\quad L_{\\text{圆弦}} = 2\\sqrt{r^{2}-d^{2}}', note: '两直线垂直 $\\iff k_1k_2=-1$；圆方程 $(x-a)^2+(y-b)^2=r^2$。' },
        { name: '椭圆标准方程与性质', tag: '压轴核心', latex: '\\frac{x^{2}}{a^{2}}+\\frac{y^{2}}{b^{2}}=1\\;(a>b>0),\\; c^{2}=a^{2}-b^{2},\\; e=\\frac{c}{a}\\in(0,1)', note: '第一定义 $|PF_1|+|PF_2|=2a$，面积 $S=\\pi ab$，通径 $\\frac{2b^2}{a}$。', action: { label: '📈 2D 画椭圆与直线交点', cmd: { type: 'open-2d-preset', index: 8, ints: true } } },
        { name: '双曲线标准方程与渐近线', tag: '压轴核心', latex: '\\frac{x^{2}}{a^{2}}-\\frac{y^{2}}{b^{2}}=1,\\; c^{2}=a^{2}+b^{2},\\; e=\\frac{c}{a}>1,\\; y=\\pm\\frac{b}{a}x', note: '第一定义 $||PF_1|-|PF_2||=2a$；渐近线口诀：「把右边 1 改成 0」！', action: { label: '📈 2D 画双曲线与渐近线', cmd: { type: 'open-2d-preset', index: 9, ints: true } } },
        { name: '抛物线焦点、准线与弦长公式', tag: '压轴核心', latex: 'y^{2}=2px:\\; F\\left(\\frac{p}{2},0\\right),\\; x=-\\frac{p}{2};\\quad |AB|=\\sqrt{1+k^{2}}\\,|x_1-x_2|', note: '抛物线离心率恒为 $e=1$；焦半径 $|PF|=x_0+\\frac{p}{2}$；联立直线设而不求用韦达！', action: { label: '📈 2D 画圆与抛物线交点', cmd: { type: 'open-2d-preset', index: 10, ints: true } } },
        { name: '点差法（中点弦秒杀结论）', tag: '进阶大招', latex: '\\text{椭圆}:\\; k_{AB}\\cdot k_{OM} = -\\frac{b^{2}}{a^{2}};\\quad \\text{双曲线}:\\; k_{AB}\\cdot k_{OM} = \\frac{b^{2}}{a^{2}}', note: '遇到弦中点 $M(x_0, y_0)$ 求直线斜率，直接套点差法一步出答案！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '双曲线 $\\frac{x^2}{9} - \\frac{y^2}{16} = 1$ 的离心率 $e$ 与渐近线方程分别是？', opts: ['A. e = 5/3，y = ±(4/3)x', 'B. e = 5/4，y = ±(3/4)x', 'C. e = √7/3，y = ±(4/3)x', 'D. e = 5/3，y = ±(3/4)x'], ans: 0, explain: '$a=3, b=4$，双曲线 $c=\\sqrt{a^2+b^2}=5$，故 $e=\\frac{5}{3}$，渐近线 $y=\\pm\\frac{4}{3}x$。' },
        { type: 'blank', diff: '基础', q: '抛物线 $y^2 = 8x$ 的焦点横坐标为 ____ ：', answers: ['2'], displayAns: '2', explain: '对比 $y^2 = 2px$ 得 $2p = 8 \\implies p = 4$，焦点 $F(\\frac{p}{2}, 0) = (2, 0)$。' },
        { type: 'blank', diff: '基础', q: '椭圆 $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$ 的焦距 $|F_1F_2| = 2c$ 等于 ____ ：', answers: ['8'], displayAns: '8', explain: '$a^2=25, b^2=9 \\implies c = \\sqrt{25-9} = 4$，故焦距 $2c = 8$。' },
        { type: 'blank', diff: '进阶', q: '点 $(3, 4)$ 到直线 $3x - 4y + 2 = 0$ 的距离等于 ____ （填分数或小数）：', answers: ['1', '5/5'], displayAns: '1', explain: '$d = \\frac{|3\\times 3 - 4\\times 4 + 2|}{\\sqrt{3^2 + (-4)^2}} = \\frac{|-5|}{5} = 1$。' },
        { type: 'choice', diff: '拔高', q: '过椭圆 $\\frac{x^2}{16} + \\frac{y^2}{4} = 1$ 内一点 $M(2, 1)$ 的弦被 $M$ 平分，则该弦所在直线的斜率是？', opts: ['A. -1/2', 'B. 1/2', 'C. -1/4', 'D. -2'], ans: 0, explain: '点差法：$k_{AB} \\cdot k_{OM} = -\\frac{b^2}{a^2} = -\\frac{4}{16} = -\\frac{1}{4}$，又 $k_{OM} = \\frac{1}{2}$，故 $k_{AB} = -\\frac{1}{2}$！' }
      ]
    },
    {
      id: 'high_prob', stage: 'high', title: '第7章 · 立体几何与概率统计',
      summary: '体积表面积、线面平行垂直定理、空间向量角距、排列组合、条件/贝叶斯、超几何、正态 3σ 与线性回归',
      formulas: [
        { name: '空间几何体体积与表面积', tag: '必背', latex: 'V_{\\text{球}}=\\frac{4}{3}\\pi R^{3},\\; S_{\\text{球}}=4\\pi R^{2},\\; V_{\\text{锥}}=\\frac{1}{3}Sh', note: '球内接长方体体对角线等于球直径 $2R = \\sqrt{a^2+b^2+c^2}$。' },
        { name: '线面平行/垂直与面面垂直判定定理', tag: '大题必背', latex: 'a\\not\\subset\\alpha,\\;b\\subset\\alpha,\\;a\\parallel b\\implies a\\parallel\\alpha;\\quad l\\perp a,\\;l\\perp b,\\;a\\cap b=O\\implies l\\perp\\alpha', note: '面面垂直判定：一个平面过另一个平面的垂线则两面垂直；面面垂直性质：垂直于交线的直线必垂直于另一平面！' },
        { name: '空间向量法求线面角与点面距', tag: '大题神器', latex: '\\sin\\theta = \\frac{|\\mathbf{a}\\cdot\\mathbf{n}|}{|\\mathbf{a}||\\mathbf{n}|},\\quad d = \\frac{|\\mathbf{PA}\\cdot\\mathbf{n}|}{|\\mathbf{n}|}', note: '切记线面角是 $\\sin\\theta$，二面角余弦值用两法向量点积再看图定锐钝！' },
        { name: '排列组合与二项式通项', tag: '高频', latex: 'C_n^{k}=\\frac{n!}{k!(n-k)!},\\quad T_{k+1}=C_n^{k}\\,a^{n-k}b^{k}', note: '组合数性质：$C_n^k = C_n^{n-k}$，系数和令 $x=1$。' },
        { name: '条件概率、贝叶斯、二项与超几何分布', tag: '高频', latex: 'P(A\\mid B)=\\frac{P(AB)}{P(B)},\\quad P_{\\text{超几何}}(X=k)=\\frac{C_M^{k}C_{N-M}^{n-k}}{C_N^{n}}', note: '有放回选二项分布 $B(n,p)$（$E=np, D=np(1-p)$）；**不放回**选超几何分布 $H(N,M,n)$（$E=n\\frac{M}{N}$）！' },
        { name: '正态分布 3σ 原则与一元线性回归', tag: '高频', latex: 'P(|X-\\mu|\\le\\sigma)\\approx 68.3\\%,\\; 2\\sigma\\approx 95.4\\%,\\; 3\\sigma\\approx 99.7\\%,\\quad \\hat{y}=\\hat{b}x+\\hat{a}', note: '经验回归直线 $\\hat{y}=\\hat{b}x+\\hat{a}$ **必过样本中心点 $(\\bar{x}, \\bar{y})$**！', action: { label: '📈 2D 看标准正态曲线', cmd: { type: 'plot-2d-expr', expr: 'e^(-x²/2)/√(2π)' } } }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '若随机变量 $X \\sim B(10, 0.3)$，则 $X$ 的数学期望 $E(X)$ 和方差 $D(X)$ 分别是？', opts: ['A. 3 和 2.1', 'B. 3 和 0.9', 'C. 7 和 2.1', 'D. 3 和 3'], ans: 0, explain: '二项分布 $E(X)=np=10\\times 0.3=3$，$D(X)=np(1-p)=3\\times 0.7=2.1$。' },
        { type: 'blank', diff: '基础', q: '计算组合数 $C_6^2 =$ ____ ：', answers: ['15'], displayAns: '15', explain: '$C_6^2 = \\frac{6\\times 5}{2\\times 1} = 15$。' },
        { type: 'blank', diff: '进阶', q: '经验回归直线 $\\hat{y} = 2x + \\hat{a}$ 过样本中心 $(\\bar{x}, \\bar{y}) = (3, 10)$，则截距 $\\hat{a} =$ ____ ：', answers: ['4'], displayAns: '4', explain: '回归直线必过样本中心：$10 = 2\\times 3 + \\hat{a} \\implies \\hat{a} = 4$。' },
        { type: 'choice', diff: '进阶', q: '10 件产品中含 3 件次品，**不放回**随机抽取 2 件，次品数 $X$ 服从超几何分布，则 $E(X) =$？', opts: ['A. 0.3', 'B. 0.6', 'C. 0.9', 'D. 1.2'], ans: 1, explain: '超几何分布期望公式 $E(X) = n\\frac{M}{N} = 2\\times \\frac{3}{10} = 0.6$！' },
        { type: 'choice', diff: '基础', q: '正方体棱长为 $2$，则其外接球的表面积等于？', opts: ['A. 4π', 'B. 8π', 'C. 12π', 'D. 16π'], ans: 2, explain: '外接球直径等于体对角线 $2R = \\sqrt{2^2+2^2+2^2} = 2\\sqrt{3} \\implies R = \\sqrt{3}$，表面积 $4\\pi R^2 = 12\\pi$！' }
      ]
    },

    // ==================== 📙 大学高等数学 (6 Chapters) ====================
    {
      id: 'calc_lim', stage: 'calc', title: '第1章 · 极限、连续与渐近线',
      summary: '两大重要极限、等价无穷小替换、洛必达法则、泰勒求极限与水平/铅直/斜渐近线',
      formulas: [
        { name: '两大重要极限', tag: '必背', latex: '\\lim_{x\\to 0}\\frac{\\sin x}{x}=1,\\quad \\lim_{x\\to\\infty}\\left(1+\\frac{1}{x}\\right)^{x}=e', note: '第二重要极限变体：$\\lim_{u\\to 0}(1+u)^{1/u} = e$，专治 $1^\\infty$ 未定式（$\\lim u^v = e^{\\lim v(u-1)}$）！' },
        { name: 'x→0 黄金等价无穷小表', tag: '高频', latex: '\\sin x\\sim\\tan x\\sim\\ln(1+x)\\sim e^{x}-1\\sim x,\\quad 1-\\cos x\\sim\\frac{1}{2}x^{2}', note: '**乘除可直接替换，加减谨慎使用**（加减建议用泰勒展开到不抵消阶）！', action: { label: 'lim 演练洛必达法则', cmd: { type: 'run-calc', tool: 'limit', cfg: { expr: '(sin(x)-x)/x³', v: 'x', target: '0', dir: 'both' } } } },
        { name: '洛必达法则 (L\'Hôpital)', tag: '必考', latex: '\\lim\\frac{f(x)}{g(x)} = \\lim\\frac{f\'(x)}{g\'(x)}\\quad \\left(\\frac{0}{0}\\text{ 或 }\\frac{\\infty}{\\infty}\\text{ 型}\\right)', note: '注意是分子分母**分别求导**，且需先化简非零因子与等价无穷小再洛必达！' },
        { name: '间断点分类与连续三要素', tag: '必考', latex: '\\lim_{x\\to x_0^{-}}f(x) = \\lim_{x\\to x_0^{+}}f(x) = f(x_0)', note: '第一类（左右极限均存在）：可去（相等）、跳跃（不等）；第二类：无穷或振荡间断点。' },
        { name: '水平、铅直与斜渐近线求法', tag: '高频', latex: '\\text{斜渐近线 } y=kx+b:\\quad k=\\lim_{x\\to\\infty}\\frac{f(x)}{x},\\quad b=\\lim_{x\\to\\infty}[f(x)-kx]', note: '先查无定义点得铅直渐近线，再查 $\\pm\\infty$ 极限得水平渐近线，无水平再查斜渐近线！', action: { label: '📈 2D 看斜渐近线', cmd: { type: 'plot-2d-multi', exprs: ['(x^2 + 1)/x', 'x'] } } }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '求极限 $\\lim_{x\\to 0} \\frac{1 - \\cos x}{x^2}$ 等于？', opts: ['A. 0', 'B. 1/2', 'C. 1', 'D. 2'], ans: 1, explain: '$x\\to 0$ 时 $1-\\cos x \\sim \\frac{1}{2}x^2$，故极限为 $\\frac{1}{2}$。' },
        { type: 'blank', diff: '进阶', q: '求极限 $\\lim_{x\\to 0} \\frac{\\sin x - x}{x^3} =$ ____ （填最简分数）：', answers: ['-1/6'], displayAns: '-1/6', explain: '用泰勒展开 $\\sin x = x - \\frac{x^3}{6} + o(x^3)$ 或连续洛必达 2 次可得 $-\\frac{1}{6}$。' },
        { type: 'choice', diff: '进阶', q: '求 $1^\\infty$ 型极限 $\\lim_{x\\to \\infty} \\left(1 + \\frac{2}{x}\\right)^{3x}$ 等于？', opts: ['A. e²', 'B. e³', 'C. e⁵', 'D. e⁶'], ans: 3, explain: '指数部分 $\\lim 3x\\cdot \\frac{2}{x} = 6$，故极限为 $e^6$！' },
        { type: 'choice', diff: '基础', q: '点 $x = 0$ 是函数 $f(x) = \\frac{|x|}{x}$ 的哪类间断点？', opts: ['A. 可去间断点', 'B. 跳跃间断点', 'C. 无穷间断点', 'D. 振荡间断点'], ans: 1, explain: '左极限为 $-1$，右极限为 $+1$，左右极限均存在但不相等，故为**跳跃间断点**！' },
        { type: 'blank', diff: '进阶', q: '曲线 $y = \\frac{2x^2 + 3x + 1}{x}$ 的斜渐近线 $y = kx + b$ 中，截距 $b =$ ____ ：', answers: ['3'], displayAns: '3', explain: '化简得 $y = 2x + 3 + \\frac{1}{x}$，当 $x\\to\\infty$ 时 $\\frac{1}{x}\\to 0$，斜渐近线为 $y = 2x + 3$，故 $b = 3$。' }
      ]
    },
    {
      id: 'calc_diff', stage: 'calc', title: '第2章 · 一元微分学与中值定理',
      summary: '求导表、链式/隐函数求导、罗尔/拉格朗日/柯西/泰勒中值定理、极值拐点与曲率',
      formulas: [
        { name: '高频基本求导公式', tag: '必背', latex: '(x^{n})\'=nx^{n-1},\\; (e^{x})\'=e^{x},\\; (\\ln x)\'=\\frac{1}{x},\\; (\\arctan x)\'=\\frac{1}{1+x^{2}}', note: '还有 $(\\tan x)\'=\\sec^2 x,\\; (\\arcsin x)\'=\\frac{1}{\\sqrt{1-x^2}},\\; (a^x)\'=a^x\\ln a$。', action: { label: 'd/dx 演练分步求导', cmd: { type: 'open-calc', tool: 'deriv' } } },
        { name: '链式、乘除与隐函数/参数求导', tag: '必考', latex: '(uv)\'=u\'v+uv\',\\quad F(x,y)=0\\implies \\frac{dy}{dx}=-\\frac{F_x}{F_y},\\quad \\frac{dy}{dx}=\\frac{y\'(t)}{x\'(t)}', note: '参数方程二阶导切勿忘再除 $x\'(t)$：$\\frac{d^2y}{dx^2} = \\frac{d(y\'/x\')/dt}{x\'(t)}$！' },
        { name: '罗尔、拉格朗日与柯西中值定理', tag: '证明核心', latex: 'f(a)=f(b)\\Rightarrow f\'(\\xi)=0;\\quad f(b)-f(a)=f\'(\\xi)(b-a);\\quad \\frac{f(b)-f(a)}{g(b)-g(a)}=\\frac{f\'(\\xi)}{g\'(\\xi)}', note: '三者层层推广：罗尔 → 拉格朗日（$g(x)=x$）→ 柯西（双函数比值，洛必达法则的理论基石）。' },
        { name: '带拉格朗日余项的泰勒中值定理', tag: '压轴大招', latex: 'f(x) = \\sum_{k=0}^{n}\\frac{f^{(k)}(x_0)}{k!}(x-x_0)^{k} + \\frac{f^{(n+1)}(\\xi)}{(n+1)!}(x-x_0)^{n+1}', note: '专治含**高阶导数 $f\'\'(\\xi)$** 的中值不等式证明（展开到二阶再消去一阶导）！' },
        { name: '极值、拐点与曲率公式', tag: '高频', latex: 'K = \\frac{|y\'\'|}{(1+y\'^{2})^{3/2}},\\quad R = \\frac{1}{K}', note: '驻点 $f\'=0$；拐点为 $f\'\'$ 变号分界点；曲率圆半径 $R = 1/K$。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '函数 $y = \\ln(x^2 + 1)$ 的导数 $y\'$ 是？', opts: ['A. 1/(x²+1)', 'B. 2x/(x²+1)', 'C. 2x·ln(x²+1)', 'D. x/(x²+1)'], ans: 1, explain: '链式法则：外层 $(\\ln u)\'=\\frac{1}{u}$，内层 $(x^2+1)\'=2x$，相乘得 $\\frac{2x}{x^2+1}$。' },
        { type: 'blank', diff: '基础', q: '已知隐函数 $x^2 + y^2 = 5$，在点 $(1, 2)$ 处的斜率 $\\frac{dy}{dx} =$ ____ ：', answers: ['-1/2', '-0.5'], displayAns: '-1/2', explain: '由 $\\frac{dy}{dx} = -\\frac{F_x}{F_y} = -\\frac{2x}{2y} = -\\frac{x}{y}$，代入 $(1,2)$ 得 $-\\frac{1}{2}$。' },
        { type: 'blank', diff: '进阶', q: '抛物线 $y = x^2$ 在顶点 $(0, 0)$ 处的曲率 $K =$ ____ ：', answers: ['2'], displayAns: '2', explain: '$y\'=2x\\to 0$，$y\'\'=2$，代入曲率公式 $K = \\frac{|2|}{(1+0)^{3/2}} = 2$。' },
        { type: 'choice', diff: '进阶', q: '函数 $f(x) = x(x-1)(x-2)$ 在区间 $[0, 2]$ 上满足罗尔定理，$f\'(x)=0$ 在 $(0, 2)$ 内至少有几个根？', opts: ['A. 0 个', 'B. 1 个', 'C. 2 个', 'D. 3 个'], ans: 2, explain: '分别在 $[0, 1]$ 和 $[1, 2]$ 上各套一次罗尔定理，得 $(0, 1)$ 与 $(1, 2)$ 内各至少有 1 根，共至少 2 个根！' },
        { type: 'blank', diff: '基础', q: '计算 $\\left(\\arctan x\\right)\'$ 在 $x = 1$ 处的值等于 ____ ：', answers: ['1/2', '0.5'], displayAns: '1/2', explain: '$(\\arctan x)\' = \\frac{1}{1+x^2}$，代入 $x=1$ 得 $\\frac{1}{2}$。' }
      ]
    },
    {
      id: 'calc_int', stage: 'calc', title: '第3章 · 不定积分与定积分应用',
      summary: '基本积分速查表、换元法与三角代换、分部积分、点火公式(Wallis)、变限积分与旋转体',
      formulas: [
        { name: '高频基本不定积分速查表', tag: '必背', latex: '\\int\\frac{dx}{x}=\\ln|x|+C,\\; \\int\\frac{dx}{1+x^{2}}=\\arctan x+C,\\; \\int\\frac{dx}{\\sqrt{1-x^{2}}}=\\arcsin x+C', note: '易漏绝对值与常数 $C$！另背 $\\int\\sec^2 x\\,dx = \\tan x + C$，$\\int\\frac{dx}{x^2-a^2}=\\frac{1}{2a}\\ln|\\frac{x-a}{x+a}|+C$。' },
        { name: '第一换元（凑微分）与第二换元（三角代换）', tag: '高频', latex: '\\sqrt{a^{2}-x^{2}}\\Rightarrow x=a\\sin t;\\quad \\sqrt{a^{2}+x^{2}}\\Rightarrow x=a\\tan t;\\quad \\sqrt{x^{2}-a^{2}}\\Rightarrow x=a\\sec t', note: '定积分换元务必**「换元必换限」**，换完限就不用再代回原变量！' },
        { name: '分部积分与牛顿-莱布尼茨', tag: '必背', latex: '\\int u\\,dv = uv - \\int v\\,du,\\quad \\int_{a}^{b} f(x)\\,dx = F(b)-F(a)', note: '分部积分选 $u$ 口诀：**「反对幂指三」**（反三角 > 对数 > 幂 > 指数 > 三角）。', action: { label: '∫ 演练分部积分 x·eˣ', cmd: { type: 'run-calc', tool: 'indefinite', cfg: { expr: 'x×e^x', v: 'x' } } } },
        { name: '华里士（点火）公式与对称区间技巧', tag: '速算神器', latex: '\\int_{0}^{\\pi/2}\\sin^{n}x\\,dx = \\frac{n-1}{n}\\cdot\\frac{n-3}{n-2}\\cdots\\begin{cases} \\frac{\\pi}{2}, & n\\text{偶} \\\\ 1, & n\\text{奇} \\end{cases}', note: '对称区间 $[-a, a]$：**奇偶性（奇零偶倍）**；$\\int_0^{\\pi/2}f(\\sin x)dx = \\int_0^{\\pi/2}f(\\cos x)dx$！', action: { label: '∫ₐᵇ 验算 ∫₀^(π/2) sin⁴x', cmd: { type: 'run-calc', tool: 'definite', cfg: { expr: 'sin(x)^4', v: 'x', low: '0', high: 'π/2' } } } },
        { name: '变限积分求导公式', tag: '高频', latex: '\\frac{d}{dx}\\int_{\\alpha(x)}^{\\beta(x)} f(t)\\,dt = f(\\beta(x))\\beta\'(x) - f(\\alpha(x))\\alpha\'(x)', note: '常与洛必达法则联合考查 $0/0$ 型极限！' },
        { name: '弧长与绕 x/y 轴旋转体体积', tag: '应用', latex: 's=\\int_{a}^{b}\\sqrt{1+y\'^{2}}\\,dx,\\quad V_x=\\pi\\int_{a}^{b}[f(x)]^{2}\\,dx,\\quad V_y=2\\pi\\int_{a}^{b}x|f(x)|\\,dx', note: '圆盘法绕 $x$ 轴，柱壳法绕 $y$ 轴；平面两曲线围成面积 $S = \\int_a^b |f_1(x)-f_2(x)|\\,dx$。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '计算定积分 $\\int_0^\\pi \\sin x\\,dx$ 的值是？', opts: ['A. 0', 'B. 1', 'C. 2', 'D. π'], ans: 2, explain: '$\\left[-\\cos x\\right]_0^\\pi = (-\\cos\\pi) - (-\\cos 0) = 1 - (-1) = 2$。' },
        { type: 'blank', diff: '基础', q: '计算广义积分 $\\int_0^{+\\infty} e^{-x}\\,dx =$ ____ ：', answers: ['1'], displayAns: '1', explain: '$\\lim_{t\\to +\\infty} [-e^{-x}]_0^t = 0 - (-1) = 1$。' },
        { type: 'choice', diff: '进阶', q: '利用奇偶性与半圆面积，计算 $\\int_{-2}^{2} \\left(x^3\\cos x + \\sqrt{4 - x^2}\\right)\\,dx =$？', opts: ['A. π', 'B. 2π', 'C. 4π', 'D. 0'], ans: 1, explain: '$x^3\\cos x$ 是奇函数积分为 $0$；$\\sqrt{4-x^2}$ 是半径 $2$ 的上半圆，面积 $= \\frac{1}{2}\\pi(2^2) = 2\\pi$！' },
        { type: 'blank', diff: '进阶', q: '利用点火公式计算 $\\int_0^{\\pi/2} \\cos^3 x\\,dx =$ ____ （填最简分数）：', answers: ['2/3'], displayAns: '2/3', explain: '$n=3$ 为奇数：$\\frac{3-1}{3}\\times 1 = \\frac{2}{3}$。' },
        { type: 'blank', diff: '进阶', q: '设 $F(x) = \\int_0^{x^2} \\cos t\\,dt$，则 $F\'(\\sqrt{\\pi}) =$ ____ （提示：保留 $\\pi$ 或算值）：', answers: ['-2√π', '-2*sqrt(pi)', '-2sqrt(pi)'], displayAns: '-2√π', explain: '$F\'(x) = \\cos(x^2)\\cdot 2x$，代入 $x=\\sqrt{\\pi}$ 得 $\\cos(\\pi)\\cdot 2\\sqrt{\\pi} = -2\\sqrt{\\pi}$。' }
      ]
    },
    {
      id: 'calc_multi', stage: 'calc', title: '第4章 · 多元微分、条件极值与二次曲面',
      summary: '偏导数、全微分、梯度与方向导数、二元极值 AC-B²、拉格朗日乘数法与二次曲面',
      formulas: [
        { name: '全微分、梯度与方向导数', tag: '必背', latex: 'dz = f_x dx + f_y dy,\\quad \\nabla f = (f_x, f_y, f_z),\\quad \\frac{\\partial f}{\\partial l} = \\nabla f \\cdot \\mathbf{e}_l', note: '梯度方向即函数增长最快的方向，最大方向导数等于 $|\\nabla f|$。', action: { label: '∂ 打开偏导与海森矩阵', cmd: { type: 'open-calc', tool: 'partial' } } },
        { name: '多元复合链式与隐函数求偏导', tag: '必考', latex: 'F(x,y,z)=0 \\implies \\frac{\\partial z}{\\partial x} = -\\frac{F_x}{F_z},\\quad \\frac{\\partial z}{\\partial y} = -\\frac{F_y}{F_z}', note: '二阶混合偏导连续时次序可换：$f_{xy} = f_{yx}$！' },
        { name: '二元极值 AC - B² 判别法', tag: '大题核心', latex: 'A=f_{xx},\\; B=f_{xy},\\; C=f_{yy}:\\quad AC-B^{2}>0\\text{ 极值},\\; <0\\text{ 鞍点}', note: '当 $AC-B^2>0$ 时：$A>0$ 极小值，$A<0$ 极大值。' },
        { name: '拉格朗日乘数法（条件极值）', tag: '压轴必考', latex: 'L(x,y,\\lambda) = f(x,y) + \\lambda\\varphi(x,y) \\implies L_x=0,\\; L_y=0,\\; \\varphi(x,y)=0', note: '几何本质：目标函数等高线与约束曲线相切，即梯度共线 $\\nabla f = -\\lambda\\nabla\\varphi$！' },
        { name: '常见 3D 二次曲面方程', tag: '可视化', latex: '\\text{马鞍面: } z=\\frac{x^{2}-y^{2}}{3},\\quad \\text{单叶双曲面: } x^{2}+y^{2}-z^{2}=1', note: '可在 3D 立体建模中自由旋转和切换六视图观察！', action: { label: '🧊 3D 看马鞍面', cmd: { type: 'open-3d-preset', index: 1 } } }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '对于二元函数 $z = x^2 - y^2$，原点 $(0, 0)$ 处是？', opts: ['A. 极大值点', 'B. 极小值点', 'C. 鞍点（非极值）', 'D. 不可微点'], ans: 2, explain: '$A=f_{xx}=2,\\; B=0,\\; C=f_{yy}=-2$，$AC-B^2 = -4 < 0$，是典型的马鞍面鞍点！' },
        { type: 'blank', diff: '基础', q: '函数 $f(x, y) = x^2 y + 3y$ 在点 $(2, 1)$ 处对 $x$ 的偏导数 $f_x(2, 1) =$ ____ ：', answers: ['4'], displayAns: '4', explain: '固定 $y$ 当常数求导得 $f_x = 2xy$，代入 $(2,1)$ 得 $2\\times 2\\times 1 = 4$。' },
        { type: 'blank', diff: '进阶', q: '函数 $f(x, y) = x^2 + y^2$ 在点 $(3, 4)$ 处的最大方向导数 $|\\nabla f(3, 4)| =$ ____ ：', answers: ['10'], displayAns: '10', explain: '$\\nabla f = (2x, 2y) = (6, 8)$，模长 $|\\nabla f| = \\sqrt{6^2+8^2} = 10$！' },
        { type: 'choice', diff: '进阶', q: '用拉格朗日乘数法求 $f(x, y) = xy$ 在约束 $x + y = 6$ 下的最大值，最大值等于？', opts: ['A. 6', 'B. 8', 'C. 9', 'D. 12'], ans: 2, explain: '$L = xy + \\lambda(x+y-6)$，令 $L_x=y+\\lambda=0,\\; L_y=x+\\lambda=0 \\implies x=y=3$，最大值 $xy = 9$！' },
        { type: 'choice', diff: '基础', q: '方程 $x^2 + y^2 - z^2 = 1$ 在三维空间中表示哪种二次曲面？', opts: ['A. 椭球面', 'B. 单叶双曲面', 'C. 双叶双曲面', 'D. 圆锥面'], ans: 1, explain: '两正一负且右端为 $+1$ 是**单叶双曲面**（右端 $-1$ 为双叶双曲面，右端 $0$ 为圆锥面）。' }
      ]
    },
    {
      id: 'calc_multint', stage: 'calc', title: '第5章 · 重积分、曲线曲面积分与场论',
      summary: '极/柱/球坐标雅可比、两类曲线积分、两类曲面积分、格林/高斯/斯托克斯公式',
      formulas: [
        { name: '二重积分极坐标变换', tag: '必背', latex: '\\iint_{D} f(x,y)\\,dx\\,dy = \\iint_{D} f(r\\cos\\theta, r\\sin\\theta)\\,r\\,dr\\,d\\theta', note: '切记千万别漏掉面积微元雅可比因子 **$r$**！', action: { label: '∬ 打开二重积分', cmd: { type: 'open-calc', tool: 'double' } } },
        { name: '三重积分柱坐标与球坐标', tag: '压轴核心', latex: 'dV_{\\text{柱}}=r\\,dz\\,dr\\,d\\theta,\\quad dV_{\\text{球}}=\\rho^{2}\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', note: '圆柱/圆锥用柱坐标；球体/半球/含 $x^2+y^2+z^2$ 果断用球坐标！', action: { label: '∭ 打开三重积分编辑器', cmd: { type: 'open-calc', tool: 'triple' } } },
        { name: '第一类与第二类曲线积分', tag: '高频', latex: '\\int_L f\\,ds = \\int_a^b f\\sqrt{x\'^2+y\'^2}\\,dt,\\quad \\int_L Pdx+Qdy = \\int_a^b (Px\'+Qy\')\\,dt', note: '第一类（对弧长）无方向性，上下限**下小上大**；第二类（对坐标）有方向性，从起点积到终点！' },
        { name: '第一类与第二类曲面积分', tag: '高频', latex: '\\iint_\\Sigma f\\,dS = \\iint_{D_{xy}} f\\sqrt{1+z_x^2+z_y^2}\\,d\\sigma,\\quad \\iint_\\Sigma R\\,dxdy = \\pm\\iint_{D_{xy}} R\\,dxdy', note: '第一类（对面积）看投影放大因子 $\\sqrt{1+z_x^2+z_y^2}$；第二类（对坐标/通量）看曲面侧法向量朝向定正负！' },
        { name: '格林公式（2D 边界转区域）', tag: '必考', latex: '\\oint_L Pdx+Qdy = \\iint_D\\left(\\frac{\\partial Q}{\\partial x}-\\frac{\\partial P}{\\partial y}\\right)d\\sigma', note: '正向边界：人沿边界走，区域 $D$ 永远在左手边；若 $\\frac{\\partial Q}{\\partial x}=\\frac{\\partial P}{\\partial y}$ 则积分与路径无关！' },
        { name: '高斯散度公式与斯托克斯旋度公式', tag: '场论巅峰', latex: '\\oiint_{\\Sigma}\\mathbf{F}\\cdot d\\mathbf{S}=\\iiint_{\\Omega}(\\nabla\\cdot\\mathbf{F})\\,dV,\\quad \\oint_{\\Gamma}\\mathbf{F}\\cdot d\\mathbf{r}=\\iint_{\\Sigma}(\\nabla\\times\\mathbf{F})\\cdot d\\mathbf{S}', note: '遇到**非闭合**曲面可先补一个平面构成闭合曲面，再用高斯公式减去补面通量！', action: { label: '∇ 算散度与旋度', cmd: { type: 'open-calc', tool: 'vecfield' } } }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '利用球坐标计算半径为 $R$ 的球体体积 $\\iiint_{\\Omega} 1\\,dV$，积分限 $\\varphi$ 应从 $0$ 积到？', opts: ['A. π/2', 'B. π', 'C. 2π', 'D. R'], ans: 1, explain: '完整球体的天顶角 $\\varphi \\in [0, \\pi]$（北极到南极），方位角 $\\theta \\in [0, 2\\pi]$。' },
        { type: 'blank', diff: '基础', q: '向量场 $\\mathbf{F} = (x, 2y, 3z)$ 的散度 $\\nabla \\cdot \\mathbf{F} =$ ____ ：', answers: ['6'], displayAns: '6', explain: '$\\nabla \\cdot \\mathbf{F} = \\frac{\\partial x}{\\partial x} + \\frac{\\partial (2y)}{\\partial y} + \\frac{\\partial (3z)}{\\partial z} = 1 + 2 + 3 = 6$。' },
        { type: 'blank', diff: '进阶', q: '设 $L$ 为正向单位圆周 $x^2 + y^2 = 1$，由格林公式得 $\\oint_L (-y\\,dx + x\\,dy) =$ ____ （保留 $\\pi$）：', answers: ['2π', '2pi', '2*pi'], displayAns: '2π', explain: '$\\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} = 1 - (-1) = 2$，故积分为 $\\iint_{x^2+y^2\\le 1} 2\\,d\\sigma = 2\\pi$！' },
        { type: 'choice', diff: '进阶', q: '在单连通区域内，第二类曲线积分 $\\int_L P\\,dx + Q\\,dy$ 与路径无关的充要条件是？', opts: ['A. ∂P/∂x = ∂Q/∂y', 'B. ∂Q/∂x = ∂P/∂y', 'C. P = Q', 'D. ∂P/∂x + ∂Q/∂y = 0'], ans: 1, explain: '格林公式中 $\\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} \\equiv 0$ 时任意闭曲线积分为 $0$，即与路径无关！' },
        { type: 'blank', diff: '进阶', q: '设 $\\Sigma$ 为球面 $x^2+y^2+z^2=4$ 外侧，由高斯公式得 $\\oiint_\\Sigma (x\\,dydz + y\\,dzdx + z\\,dxdy) =$ ____ （保留 $\\pi$）：', answers: ['32π', '32pi', '32*pi'], displayAns: '32π', explain: '散度为 $1+1+1=3$，乘球体积 $\\frac{4}{3}\\pi(2^3) = \\frac{32\\pi}{3}$，得 $3\\times \\frac{32\\pi}{3} = 32\\pi$！' }
      ]
    },
    {
      id: 'calc_ser', stage: 'calc', title: '第6章 · 无穷级数与常微分方程',
      summary: '正项/交错级数审敛、幂级数与麦克劳林展开、一阶线性 ODE、二阶齐次与非齐次 ODE',
      formulas: [
        { name: '正项级数比值与根值审敛法', tag: '必背', latex: '\\rho = \\lim_{n\\to\\infty}\\frac{u_{n+1}}{u_n}\\;\\text{或}\\;\\lim_{n\\to\\infty}\\sqrt[n]{u_n}:\\quad \\rho<1\\text{ 收敛},\\; \\rho>1\\text{ 发散}', note: '看到**阶乘 $n!$ 或指数 $a^n$** 果断用比值审敛法；看到 $n$ 次方果断用根值审敛法！' },
        { name: '交错级数莱布尼茨审敛与绝对收敛', tag: '高频', latex: '\\sum_{n=1}^{\\infty}(-1)^{n-1}u_n:\\; u_n\\ge u_{n+1}\\;\\&\\;\\lim u_n=0 \\implies \\text{收敛}', note: '$\\sum|a_n|$ 收敛称为**绝对收敛**；原级数收敛但 $\\sum|a_n|$ 发散称为**条件收敛**（如 $\\sum \\frac{(-1)^{n-1}}{n}$）！' },
        { name: '必背三大麦克劳林展开与收敛半径', tag: '高频', latex: 'e^{x}=\\sum_{n=0}^{\\infty}\\frac{x^{n}}{n!},\\; \\sin x = x - \\frac{x^{3}}{3!} + \\frac{x^{5}}{5!} - \\cdots,\\; \\frac{1}{1-x}=\\sum_{n=0}^{\\infty}x^{n}\\;(|x|<1)', note: '幂级数收敛半径 $R = \\lim\\left|\\frac{a_n}{a_{n+1}}\\right|$，端点 $\\pm R$ 必须单独代入检验！', action: { label: 'Σ 演练泰勒展开', cmd: { type: 'run-calc', tool: 'taylor', cfg: { expr: 'sin(x)', v: 'x', center: '0', order: 5 } } } },
        { name: '一阶线性非齐次 ODE 通解公式', tag: '高频', latex: 'y\'+P(x)y=Q(x) \\implies y=e^{-\\int Pdx}\\left(\\int Q(x)e^{\\int Pdx}\\,dx + C\\right)', note: '先识别标准型（确保 $y\'$ 系数为 $1$！），再用积分因子 $e^{\\int Pdx}$ 一步写出通解。', action: { label: 'ODE 演练一阶线性方程', cmd: { type: 'run-calc', tool: 'ode', cfg: { odeType: 'first-linear', P: '2*x', Q: 'x' } } } },
        { name: '二阶常系数齐次 ODE 特征方程', tag: '必考', latex: 'ay\'\' + by\' + cy = 0 \\implies ar^{2} + br + c = 0', note: '两实根 $C_1e^{r_1x}+C_2e^{r_2x}$；重根 $(C_1+C_2x)e^{rx}$；复根 $\\alpha\\pm\\beta i$ 得 $e^{\\alpha x}(C_1\\cos\\beta x+C_2\\sin\\beta x)$。', action: { label: 'ODE 求解阻尼振动', cmd: { type: 'open-calc', tool: 'ode' } } },
        { name: '二阶常系数非齐次 ODE 特解设法', tag: '压轴常客', latex: 'y\'\'+py\'+qy = P_m(x)e^{\\lambda x} \\implies y^{*} = x^{k}Q_m(x)e^{\\lambda x}', note: '关键在 $k$：$\\lambda$ 不是特征根取 $k=0$；是单特征根取 $k=1$；是二重特征根取 $k=2$！通解 $= Y_{\\text{齐}} + y^*$。' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '级数 $\\sum_{n=1}^\\infty \\frac{1}{n^p}$ 收敛的充要条件是？', opts: ['A. p > 0', 'B. p ≥ 1', 'C. p > 1', 'D. p < 1'], ans: 2, explain: '$p$-级数结论：$p > 1$ 收敛，$p \\le 1$ 发散（如 $p=1$ 的调和级数发散！）。' },
        { type: 'blank', diff: '基础', q: '等比级数 $\\sum_{n=0}^\\infty \\left(\\frac{1}{2}\\right)^n = 1 + \\frac{1}{2} + \\frac{1}{4} + \\cdots$ 的和等于 ____ ：', answers: ['2'], displayAns: '2', explain: '首项 $a=1$，公比 $q=\\frac{1}{2}$，收敛和 $S = \\frac{1}{1 - 1/2} = 2$。' },
        { type: 'choice', diff: '进阶', q: '交错调和级数 $\\sum_{n=1}^\\infty \\frac{(-1)^{n-1}}{n}$ 的敛散性是？', opts: ['A. 绝对收敛', 'B. 条件收敛', 'C. 发散', 'D. 无法判定'], ans: 1, explain: '由莱布尼茨审敛法原级数收敛，但加绝对值后变成调和级数 $\\sum\\frac{1}{n}$ 发散，故为**条件收敛**！' },
        { type: 'blank', diff: '进阶', q: '幂级数 $\\sum_{n=1}^\\infty \\frac{x^n}{3^n}$ 的收敛半径 $R =$ ____ ：', answers: ['3'], displayAns: '3', explain: '$a_n = 3^{-n}$，$R = \\lim_{n\\to\\infty}\\left|\\frac{a_n}{a_{n+1}}\\right| = 3$。' },
        { type: 'choice', diff: '拔高', q: '解二阶非齐次 ODE $y\'\' - 3y\' + 2y = e^x$ 时，特解 $y^*$ 应设为？', opts: ['A. A·eˣ', 'B. A·x·eˣ', 'C. A·x²·eˣ', 'D. (Ax + B)·eˣ'], ans: 1, explain: '特征方程 $r^2-3r+2=0$ 的根为 $r_1=1, r_2=2$；右端 $\\lambda=1$ 是单特征根，故取 $k=1$，设 $y^* = Axe^x$！' }
      ]
    },

    // ==================== 📕 大学线性代数 (4 Chapters, 22 Formulas!) ====================
    {
      id: 'la_det', stage: 'linalg', title: '第1章 · 行列式、初等矩阵与逆矩阵',
      summary: '行列式性质与展开、初等矩阵左行右列、伴随矩阵全部性质、逆矩阵与分块求逆、克拉默法则',
      formulas: [
        { name: '行列式核心运算律', tag: '必背', latex: '\\det(AB)=\\det(A)\\det(B),\\quad \\det(kA)=k^{n}\\det(A),\\quad \\det(A^{-1})=\\frac{1}{\\det(A)}', note: '极易踩坑：$n$ 阶矩阵提公因子 $k$ 出来是 **$k^n$**，不是 $k$！且 $\\det(A^T)=\\det(A)$。', action: { label: '📏 演练行列式分步', cmd: { type: 'run-linalg', op: 'det' } } },
        { name: '按行展开与范德蒙德行列式', tag: '高频', latex: '\\sum_{j=1}^{n} a_{ij}A_{kj} = \\delta_{ik}|A|,\\quad \\det(V) = \\prod_{1\\le i < j \\le n}(x_j - x_i)', note: '某行元素乘**另一行**的代数余子式之和恒为 **$0$**！三角阵行列式为主对角线乘积。' },
        { name: '初等矩阵与「左行右列」定理', tag: '必考', latex: 'E_{ij}^{-1}=E_{ij},\\quad E_i(k)^{-1}=E_i\\left(\\frac{1}{k}\\right),\\quad E_{ij}(k)^{-1}=E_{ij}(-k)', note: '对 $A$ 做初等**行**变换 $\\iff$ **左乘**初等矩阵 $PA$；做初等**列**变换 $\\iff$ **右乘** $AQ$！' },
        { name: '伴随矩阵 A* 核心性质全集', tag: '考研必背', latex: 'AA^{*}=|A|E,\\quad |A^{*}|=|A|^{n-1},\\quad (kA)^{*}=k^{n-1}A^{*},\\quad (A^{*})^{-1}=\\frac{1}{|A|}A', note: '伴随矩阵的秩：$R(A)=n\\Rightarrow n$；$R(A)=n-1\\Rightarrow 1$；$R(A)<n-1\\Rightarrow 0$！' },
        { name: '逆矩阵公式与分块矩阵求逆', tag: '高频', latex: 'A^{-1}=\\frac{1}{|A|}A^{*},\\quad (AB)^{-1}=B^{-1}A^{-1},\\quad \\begin{bmatrix} A & O \\\\ O & B \\end{bmatrix}^{-1}=\\begin{bmatrix} A^{-1} & O \\\\ O & B^{-1} \\end{bmatrix}', note: '实操求逆用初等行变换 $[A\\mid E]\\to[E\\mid A^{-1}]$；副对角分块求逆要互换位置！', action: { label: '🔄 演练初等变换求逆', cmd: { type: 'run-linalg', op: 'inv' } } },
        { name: '克拉默法则 (Cramer)', tag: '基础', latex: 'A\\mathbf{x}=\\mathbf{b}\\;(|A|\\neq 0) \\implies x_j = \\frac{D_j}{D}', note: '齐次方程 $A\\mathbf{x}=\\mathbf{0}$ 有非零解的充要条件是系数行列式 $|A| = 0$！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '设 $A$ 为 $3$ 阶方阵，且 $\\det(A) = 2$，则 $\\det(2A)$ 等于？', opts: ['A. 4', 'B. 6', 'C. 8', 'D. 16'], ans: 3, explain: '$\\det(2A) = 2^3 \\det(A) = 8 \\times 2 = 16$！（千万别错算成 $2\\times 2=4$）。' },
        { type: 'blank', diff: '基础', q: '计算二阶行列式 $\\det\\begin{bmatrix} 3 & 2 \\\\ 1 & 4 \\end{bmatrix} =$ ____ ：', answers: ['10'], displayAns: '10', explain: '主对角线乘积减副对角线乘积：$3\\times 4 - 2\\times 1 = 10$。' },
        { type: 'blank', diff: '进阶', q: '设 $A$ 为 $3$ 阶方阵且 $|A| = 3$，则 $|2A^*| =$ ____ ：', answers: ['72'], displayAns: '72', explain: '$|2A^*| = 2^3 |A^*| = 8 \\times |A|^{3-1} = 8 \\times 3^2 = 72$！' },
        { type: 'choice', diff: '进阶', q: '把单位矩阵 $E$ 的第 $1$ 行乘 $3$ 加到第 $2$ 行得到初等矩阵 $P$，则 $P^{-1}$ 对应什么操作？', opts: ['A. 第 1 行乘 3 加到第 2 行', 'B. 第 1 行乘 -3 加到第 2 行', 'C. 第 2 行乘 -3 加到第 1 行', 'D. 第 1 行乘 1/3 加到第 2 行'], ans: 1, explain: '倍加初等矩阵的逆矩阵只需把倍数取相反数：$E_{21}(3)^{-1} = E_{21}(-3)$！' },
        { type: 'choice', diff: '拔高', q: '设 $A$ 为 $4$ 阶方阵且 $\\rank(A) = 3$，则其伴随矩阵 $A^*$ 的秩 $\\rank(A^*)$ 等于？', opts: ['A. 0', 'B. 1', 'C. 3', 'D. 4'], ans: 1, explain: '当 $n$ 阶矩阵满足 $R(A) = n - 1$ 时，$A^*$ 非零且满足 $AA^* = O$，故 $R(A^*) = 1$！' }
      ]
    },
    {
      id: 'la_sys', stage: 'linalg', title: '第2章 · 矩阵秩、向量组与线性方程组',
      summary: '矩阵秩八大不等式、极大无关组求法、基与坐标变换、Ax=b 解的判定与秩-零度定理',
      formulas: [
        { name: '矩阵秩核心不等式全集', tag: '考研必背', latex: 'R(AB)\\le\\min\\{R(A),R(B)\\},\\quad R(A)+R(B)-n\\le R(AB),\\quad R(A^{T}A)=R(A)', note: '重要推论：**若 $AB=O$，必有 $R(A)+R(B)\\le n$**；且 $\\max\\{R(A),R(B)\\}\\le R(A,B)\\le R(A)+R(B)$！' },
        { name: '向量组线性相关性与极大无关组', tag: '高频', latex: '\\text{极大无关组求法}:\\; \\text{按列排成矩阵 } A \\xrightarrow{\\text{初等行变换}} \\text{RREF 主元列即极大无关组！}', note: '注意：求列向量组极大无关组**只能做行变换**（行变换保持列之间的线性关系不变）！', action: { label: '📐 演练 RREF 找主元列', cmd: { type: 'run-linalg', op: 'rref' } } },
        { name: '非齐次方程组解的判定与通解', tag: '必考', latex: '\\text{唯一解}\\iff R(A)=R(A\\mid b)=n;\\quad \\text{无穷多解}\\iff R(A)=R(A\\mid b)<n', note: '若 $R(A) < R(A\\mid b)$ 则无解；通解 $=$ 特解 $\\boldsymbol{\\eta}^* +$ 齐次基础解系线性组合。', action: { label: '🎯 演练解 Ax=b', cmd: { type: 'run-linalg', op: 'solve' } } },
        { name: '秩-零度定理与基础解系维数', tag: '高频', latex: '\\dim C(A) + \\dim N(A) = \\rank(A) + (n - \\rank(A)) = n', note: '齐次方程 $Ax=0$ 基础解系含 $n - r$ 个线性无关解向量（即自由变量个数）。' },
        { name: '矩阵等价与向量组等价区分', tag: '易错点', latex: 'A \\cong B \\iff R(A) = R(B)\\;(\\text{同型});\\quad \\text{向量组等价} \\iff R(A)=R(B)=R(A,B)', note: '向量组等价要求能**互相线性表示**，比单纯秩相等严格得多！' },
        { name: '基变换与过渡矩阵公式', tag: '进阶', latex: '(\\beta_1,\\dots,\\beta_n)=(\\alpha_1,\\dots,\\alpha_n)C \\implies \\mathbf{x} = C\\mathbf{y}', note: '旧基到新基右乘过渡矩阵 $C$，坐标变换公式反过来：旧坐标 $= C \\times$ 新坐标！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '设 $A$ 是 $4\\times 5$ 矩阵且 $\\rank(A) = 3$，则齐次方程 $Ax = 0$ 基础解系中含有几个解向量？', opts: ['A. 1 个', 'B. 2 个', 'C. 3 个', 'D. 4 个'], ans: 1, explain: '未知数个数 $n=5$，基础解系维数 $= n - \\rank(A) = 5 - 3 = 2$ 个！' },
        { type: 'blank', diff: '基础', q: '已知 3 阶矩阵 $A$ 可逆（满秩），则 $\\rank(A) =$ ____ ：', answers: ['3'], displayAns: '3', explain: '$n$ 阶方阵可逆 $\\iff \\det(A)\\neq 0 \\iff \\rank(A) = n = 3$。' },
        { type: 'choice', diff: '进阶', q: '设 $A$ 为 $3\\times 4$ 矩阵，$B$ 为 $4\\times 3$ 矩阵，且 $R(A)=3,\\; R(B)=2$，则 $R(AB)$ 最大可能是？', opts: ['A. 1', 'B. 2', 'C. 3', 'D. 4'], ans: 1, explain: '由 $R(AB) \\le \\min\\{R(A), R(B)\\} = \\min\\{3, 2\\} = 2$，故最大不超过 $2$！' },
        { type: 'blank', diff: '进阶', q: '设 $\\boldsymbol{\\eta}_1, \\boldsymbol{\\eta}_2, \\boldsymbol{\\eta}_3$ 是非齐次方程 $Ax=b$ 的解，若 $k\\boldsymbol{\\eta}_1 + 2\\boldsymbol{\\eta}_2 - 3\\boldsymbol{\\eta}_3$ 仍是 $Ax=b$ 的解，则 $k =$ ____ ：', answers: ['2'], displayAns: '2', explain: '非齐次方程解的线性组合仍为解 $\\iff$ 系数之和为 $1$：$k + 2 - 3 = 1 \\implies k = 2$！' },
        { type: 'choice', diff: '基础', q: '若 $n$ 维向量组 $\\boldsymbol{\\alpha}_1, \\dots, \\boldsymbol{\\alpha}_s$ 中向量个数 $s > n$（个数大于维数），则该向量组必然？', opts: ['A. 线性无关', 'B. 线性相关', 'C. 构成空间的一组基', 'D. 全为零向量'], ans: 1, explain: '「以多表少必相关」：$s > n$ 时齐次方程未知数多于方程数，必有非零解，故必线性相关！' }
      ]
    },
    {
      id: 'la_eig', stage: 'linalg', title: '第3章 · 特征值、相似对角化与正交化',
      summary: '特征方程与迹/行列式、相似矩阵必要条件、对角化判定、施密特正交化与实对称正交对角化',
      formulas: [
        { name: '特征值两大速验不变量', tag: '秒杀技巧', latex: '\\sum_{i=1}^{n}\\lambda_i = \\tr(A) = \\sum a_{ii},\\quad \\prod_{i=1}^{n}\\lambda_i = \\det(A)', note: '算完特征值立刻检查「和等于对角线之和，积等于行列式」！多项式矩阵 $f(A)$ 特征值为 $f(\\lambda)$。', action: { label: '✨ 演练特征值分步', cmd: { type: 'run-linalg', op: 'eigen' } } },
        { name: '相似矩阵 6 大必要条件 (A ∼ B)', tag: '考研必背', latex: 'P^{-1}AP=B \\implies |A|=|B|,\\; \\tr(A)=\\tr(B),\\; R(A)=R(B),\\; |\\lambda E-A|=|\\lambda E-B|', note: '记忆口诀：**「同秩、同行、同迹、同特征值、同特征多项式、同可逆性」**，反推参数秒杀！' },
        { name: '一般方阵可相似对角化充要条件', tag: '高频', latex: 'A \\sim \\Lambda \\iff A\\text{ 有 }n\\text{ 个线性无关特征向量} \\iff \\text{每个 }k\\text{ 重特征值满足 } n - R(\\lambda E - A) = k', note: '充分条件：$A$ 有 $n$ 个互不相同的特征值，或 $A$ 是实对称矩阵！' },
        { name: '施密特正交化与正交矩阵', tag: '高频', latex: '\\boldsymbol{\\beta}_2 = \\boldsymbol{\\alpha}_2 - \\frac{\\boldsymbol{\\alpha}_2\\cdot\\boldsymbol{\\beta}_1}{\\boldsymbol{\\beta}_1\\cdot\\boldsymbol{\\beta}_1}\\boldsymbol{\\beta}_1,\\quad Q^{T}Q=E \\iff Q^{-1}=Q^{T}', note: '正交矩阵列向量两两正交且为单位向量，行列式 $|Q| = \\pm 1$，保长度保夹角！', action: { label: '⊥ 演练施密特正交化', cmd: { type: 'run-linalg', op: 'gs' } } },
        { name: '实对称矩阵正交对角化步骤', tag: '大题核心', latex: 'A^{T}=A \\implies \\exists Q\\;(Q^{T}Q=E),\\quad Q^{T}AQ = Q^{-1}AQ = \\Lambda', note: '标准 4 步：① 求全部实特征值；② 求各特征值特征向量；③ 重根的特征向量施密特正交化；④ 全部单位化按列拼成 $Q$！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '已知 2 阶矩阵 $A = \\begin{bmatrix} 4 & 1 \\\\ 0 & 2 \\end{bmatrix}$，它的两个特征值是？', opts: ['A. 4 和 2', 'B. 4 和 1', 'C. 2 和 0', 'D. 6 和 8'], ans: 0, explain: '上三角矩阵的特征值就是主对角线元素：$4$ 和 $2$（和为 $6$，积为 $8$）。' },
        { type: 'blank', diff: '基础', q: '若 3 阶矩阵 $A$ 的特征值为 $1, 2, 5$，则 $\\det(A) =$ ____ ：', answers: ['10'], displayAns: '10', explain: '矩阵行列式等于所有特征值的乘积：$1 \\times 2 \\times 5 = 10$。' },
        { type: 'blank', diff: '进阶', q: '若矩阵 $A = \\begin{bmatrix} 2 & 1 \\\\ 3 & a \\end{bmatrix}$ 与 $B = \\begin{bmatrix} 5 & 0 \\\\ 0 & 1 \\end{bmatrix}$ 相似，则 $a =$ ____ ：', answers: ['4'], displayAns: '4', explain: '相似矩阵必同迹：$\\tr(A) = 2 + a = \\tr(B) = 5 + 1 = 6 \\implies a = 4$！' },
        { type: 'choice', diff: '进阶', q: '若 $\\lambda = 3$ 是可逆矩阵 $A$ 的特征值，则 $A^2 + 2A^{-1}$ 对应的一个特征值是？', opts: ['A. 9', 'B. 29/3', 'C. 11', 'D. 15'], ans: 1, explain: '$f(A)$ 的特征值为 $f(\\lambda) = 3^2 + 2\\times \\frac{1}{3} = 9 + \\frac{2}{3} = \\frac{29}{3}$！' },
        { type: 'choice', diff: '拔高', q: '设 $Q$ 是 $n$ 阶正交矩阵，则 $\\det(Q)$ 的可能取值是？', opts: ['A. 只能是 1', 'B. 1 或 -1', 'C. 任意非零实数', 'D. 0 或 1'], ans: 1, explain: '由 $Q^T Q = E$ 两边取行列式得 $|Q|^2 = 1 \\implies |Q| = \\pm 1$！' }
      ]
    },
    {
      id: 'la_quad', stage: 'linalg', title: '第4章 · 二次型、惯性指数、正定与 SVD',
      summary: '二次型矩阵表示、配方法化标准形、正负惯性指数与合同、正定判定、最小二乘与 SVD',
      formulas: [
        { name: '二次型矩阵表示与合同变换', tag: '必背', latex: 'f(\\mathbf{x})=\\mathbf{x}^{T}A\\mathbf{x}\\;(A^{T}=A),\\quad \\mathbf{x}=C\\mathbf{y}\\implies f=\\mathbf{y}^{T}(C^{T}AC)\\mathbf{y}', note: '交叉项 $2a_{ij}x_ix_j$ 写进对称矩阵时**系数务必平分一半**放在 $(i,j)$ 与 $(j,i)$！' },
        { name: '配方法（拉格朗日配方）化标准形', tag: '大题核心', latex: 'f = d_1 y_1^{2} + d_2 y_2^{2} + \\cdots + d_r y_r^{2}', note: '含平方项时按变量逐个完全配方；**只含交叉项（如 $x_1x_2$）时先令 $x_1=y_1+y_2,\\; x_2=y_1-y_2$** 造出平方差！' },
        { name: '惯性定理与矩阵合同充要条件', tag: '高频', latex: 'A \\simeq B\\;(C^{T}AC=B) \\iff p_A=p_B\\;\\&\\; q_A=q_B,\\quad p + q = R(A)', note: '正平方项个数叫**正惯性指数 $p$**，负平方项个数叫**负惯性指数 $q$**，可逆线性变换下 $p, q$ 恒定不变！' },
        { name: '正定矩阵五大等价判定', tag: '考研必考', latex: 'f(\\mathbf{x})>0\\;(\\forall\\mathbf{x}\\neq 0) \\iff \\lambda_i>0 \\iff \\Delta_k>0 \\iff p=n \\iff A=D^{T}D\\;(|D|\\neq 0)', note: '对称矩阵各顺序主子式 $\\Delta_1, \\Delta_2, \\dots, \\Delta_n$ 全大于 $0$ 即正定，正定阵主对角元素必全 $>0$！' },
        { name: '最小二乘法与 SVD 奇异值分解', tag: '工科/AI核心', latex: 'A^{T}A\\hat{\\mathbf{x}}=A^{T}\\mathbf{b},\\quad A_{m\\times n}=U\\Sigma V^{T}', note: '超定方程组用正规方程求最优投影解；SVD 奇异值是 $A^TA$ 特征值的算术平方根，适用任意形状矩阵！' }
      ],
      problems: [
        { type: 'choice', diff: '基础', q: '下列对称矩阵中，属于「正定矩阵」的是？', opts: ['A. diag(2, 3)', 'B. diag(2, -1)', 'C. diag(0, 3)', 'D. diag(-2, -3)'], ans: 0, explain: '正定矩阵充要条件是全部特征值严格大于 $0$，仅 $\\operatorname{diag}(2, 3)$ 满足 $2>0,\\; 3>0$。' },
        { type: 'blank', diff: '基础', q: '二次型 $f(x_1, x_2) = 2x_1^2 + 6x_1x_2 + 5x_2^2$ 对应的对称矩阵非对角元素 $a_{12} =$ ____ ：', answers: ['3'], displayAns: '3', explain: '交叉项 $2a_{12}x_1x_2 = 6x_1x_2$，故对称矩阵中要平分一半：$a_{12} = a_{21} = 3$。' },
        { type: 'blank', diff: '进阶', q: '化二次型 $f(x_1, x_2) = 2x_1 x_2$ 为标准形后，其正惯性指数 $p =$ ____ ：', answers: ['1'], displayAns: '1', explain: '令 $x_1 = y_1 + y_2,\\; x_2 = y_1 - y_2$ 得 $f = 2y_1^2 - 2y_2^2$，一正一负，故 $p = 1,\\; q = 1$！' },
        { type: 'choice', diff: '进阶', q: '若实对称矩阵 $A = \\begin{bmatrix} 2 & t \\\\ t & 2 \\end{bmatrix}$ 是正定矩阵，则实数 $t$ 的取值范围是？', opts: ['A. t > 0', 'B. -2 < t < 2', 'C. t > 2', 'D. t ≠ 2'], ans: 1, explain: '顺序主子式 $\\Delta_1 = 2 > 0$，$\\Delta_2 = 4 - t^2 > 0 \\implies -2 < t < 2$！' },
        { type: 'choice', diff: '拔高', q: '设 3 阶实二次型标准形为 $f = 3y_1^2 - 2y_2^2$，则它的秩 $r$ 与正惯性指数 $p$ 分别是？', opts: ['A. r = 3, p = 2', 'B. r = 2, p = 1', 'C. r = 2, p = 2', 'D. r = 1, p = 1'], ans: 1, explain: '共 2 个非零平方项故秩 $r = p + q = 2$，其中正项 1 个故正惯性指数 $p = 1$！' }
      ]
    }
  ];

  // Assign stable canonical problem IDs once across the entire session/app!
  CHAPTERS.forEach(ch => {
    ch.problems.forEach((p, idx) => { p._pid = `${ch.id}_p${idx}`; });
  });

  // =========================================================================
  // PERSISTENT SOLVED MAP (localStorage)
  // =========================================================================
  function loadSolvedMap() {
    const map = new Map();
    try {
      const raw = localStorage.getItem(SOLVED_STORE_KEY);
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') {
          Object.keys(obj).forEach(k => {
            if (obj[k] && typeof obj[k] === 'object') map.set(k, obj[k]);
          });
        }
      }
    } catch (_) {}
    return map;
  }

  function saveSolvedMap(map) {
    try {
      const obj = {};
      map.forEach((v, k) => { obj[k] = v; });
      localStorage.setItem(SOLVED_STORE_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  // =========================================================================
  // SMART MATH-EQUIVALENT FILL-IN-THE-BLANK GRADER
  // =========================================================================
  function normBlankText(s) {
    return String(s || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '')
      .replace(/－|—/g, '-')
      .replace(/＋/g, '+')
      .replace(/／/g, '/')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/²/g, '^2')
      .replace(/π/g, 'pi')
      .replace(/√/g, 'sqrt');
  }

  function checkBlankAnswer(userRaw, acceptedList) {
    const uNorm = normBlankText(userRaw);
    if (!uNorm) return false;
    for (const acc of acceptedList) {
      if (uNorm === normBlankText(acc)) return true;
    }
    if (MF.Parser) {
      try {
        const uVal = MF.Parser.evalAST(MF.Parser.parseExpr(userRaw), {});
        if (Number.isFinite(uVal)) {
          for (const acc of acceptedList) {
            try {
              const aVal = MF.Parser.evalAST(MF.Parser.parseExpr(acc), {});
              if (Number.isFinite(aVal) && Math.abs(uVal - aVal) < 1e-5) return true;
            } catch (_) {}
          }
        }
      } catch (_) {}
    }
    return false;
  }

  function getStageMeta(stageId) {
    return STAGE_MAP[stageId] || STAGE_MAP.high;
  }

  // Helper: flatten ALL presets across all buckets with exact 4-stage metadata
  function collectAllPresets() {
    const PSET = MF.PRESETS || {};
    const out = [];
    (PSET.school || []).forEach(it => out.push({
      stage: it.stage || 'high',
      catLabel: it.stage === 'junior' ? '📘 初中求解' : '📗 高中求解',
      name: it.name,
      desc: it.desc || '',
      cmd: { type: 'run-school', tool: it.tool, cfg: it.cfg }
    }));
    (PSET.plot2d || []).forEach((it, idx) => out.push({
      stage: it.stage || 'high',
      catLabel: `${getStageMeta(it.stage || 'high').short} · 2D 图像`,
      name: it.name,
      desc: it.desc || '',
      cmd: { type: 'open-2d-preset', index: idx, ints: idx >= 8 || idx === 0 || idx === 12 || idx === 13 }
    }));
    (PSET.calculus || []).forEach(it => out.push({
      stage: it.stage || 'calc',
      catLabel: it.stage === 'high' ? '📗 高中导数' : '📙 高等数学',
      name: it.name,
      desc: it.desc || '',
      cmd: { type: 'run-calc', tool: it.tool, cfg: it.cfg }
    }));
    (PSET.plot3d || []).forEach((it, idx) => out.push({
      stage: it.stage || 'calc',
      catLabel: `${getStageMeta(it.stage || 'calc').short} · 3D 建模`,
      name: it.name,
      desc: it.desc || '',
      cmd: { type: 'open-3d-preset', index: idx }
    }));
    (PSET.linalg || []).forEach(it => out.push({
      stage: it.stage || 'linalg',
      catLabel: '📕 线性代数',
      name: it.name,
      desc: it.desc || '',
      cmd: { type: 'run-linalg', A: it.A, B: it.B, b: it.b, op: it.op || 'eigen' }
    }));
    return out;
  }

  // Global cross-stage search across ALL formulas, 85+ concepts, 108+ problems + 26 quizzes & all presets!
  // Every hit carries an explicit 4-stage badge (初中/高中/高数/线代)!
  function searchStudyHub(query) {
    const kw = String(query || '').trim().toLowerCase();
    if (!kw) return null;
    const formulas = [];
    const problems = [];
    const concepts = [];
    const presets = [];

    for (const ch of CHAPTERS) {
      const stageMeta = getStageMeta(ch.stage);
      const chMatch = (ch.title + ' ' + ch.summary).toLowerCase().includes(kw);
      for (const f of ch.formulas) {
        if (chMatch || (f.name + ' ' + f.note + ' ' + f.tag).toLowerCase().includes(kw)) {
          formulas.push({ ch, stageMeta, f });
        }
      }
      for (const p of ch.problems) {
        if (chMatch || (p.q + ' ' + p.explain + ' ' + (p.displayAns || '')).toLowerCase().includes(kw)) {
          problems.push({ ch, stageMeta, p, pid: p._pid });
        }
      }
    }

    const allConcepts = (MF.AIAssistant && MF.AIAssistant.CONCEPTS) || [];
    for (const c of allConcepts) {
      if ((c.name + ' ' + c.title + ' ' + (c.keys || []).join(' ') + ' ' + c.body).toLowerCase().includes(kw)) {
        concepts.push(c);
      }
    }

    const allQuizzes = (MF.AIAssistant && MF.AIAssistant.QUIZZES) || [];
    allQuizzes.forEach((qz, qIdx) => {
      if ((qz.q + ' ' + qz.explain + ' ' + (qz.level || '')).toLowerCase().includes(kw)) {
        const st = qz.stage || (qz.cat === 'calc' ? 'calc' : qz.cat === 'linalg' ? 'linalg' : 'high');
        const stMeta = getStageMeta(st);
        problems.push({
          ch: { id: 'quiz_' + st, title: qz.level || '互动小测' },
          stageMeta: stMeta,
          pid: `qz_${st}_${qIdx}`,
          p: { type: 'choice', isQuiz: true, diff: '小测', q: qz.q, opts: qz.opts, ans: qz.ans, explain: qz.explain, action: qz.action }
        });
      }
    });

    for (const item of collectAllPresets()) {
      if ((item.name + ' ' + item.desc + ' ' + item.catLabel).toLowerCase().includes(kw)) {
        presets.push(item);
      }
    }

    return { formulas, concepts, problems, presets };
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const CONCEPT_CAT_META = {
    junior: { stage: 'junior', label: '📘 初中核心概念' },
    school: { stage: 'high',   label: '📗 高中代数、函数与导数' },
    geom:   { stage: 'high',   label: '🔺 高中圆锥曲线与解析几何' },
    prob:   { stage: 'high',   label: '🎲 高中立体几何与概率统计' },
    calc:   { stage: 'calc',   label: '📙 大学高等数学（微积分·拓展）' },
    linalg: { stage: 'linalg', label: '📕 大学线性代数' }
  };

  // =========================================================================
  // INTERACTIVE MOUNTABLE UI (STRICT 4-STAGE PARTITIONED KNOWLEDGE & PRACTICE HUB)
  // =========================================================================
  function mountStudyHub(container, opts) {
    opts = opts || {};
    const isMobile = !!opts.mobile;
    const onAction = opts.onAction || function () {};

    let activeStage = opts.initialStage || 'high'; // 'junior' | 'high' | 'calc' | 'linalg'
    let activeChapterId = (CHAPTERS.find(c => c.stage === activeStage) || CHAPTERS[0]).id;
    let activeSubTab = 'formulas'; // 'formulas' | 'wiki' | 'practice' | 'presets'
    let probFilter = 'all'; // 'all' | 'choice' | 'blank' | 'quiz' | 'wrong'
    let searchQuery = '';
    let _stageJustChanged = false;
    const solvedMap = loadSolvedMap();

    function getMajorGroup(st) {
      return (st === 'junior' || st === 'high') ? 'school' : 'uni';
    }

    // Strict 4-stage filters (NEVER mix junior/high or calc/linalg!)
    function getStageConcepts(stageId) {
      const all = (MF.AIAssistant && MF.AIAssistant.CONCEPTS) || [];
      return all.filter(c => {
        const st = c.stage || (c.cat === 'calc' ? 'calc' : c.cat === 'linalg' ? 'linalg' : c.cat === 'junior' ? 'junior' : 'high');
        return st === stageId;
      });
    }

    function getStageQuizzes(stageId) {
      const all = (MF.AIAssistant && MF.AIAssistant.QUIZZES) || [];
      const out = [];
      all.forEach((qz, qIdx) => {
        const st = qz.stage || (qz.cat === 'calc' ? 'calc' : qz.cat === 'linalg' ? 'linalg' : qz.cat === 'junior' ? 'junior' : 'high');
        if (st === stageId) {
          out.push(Object.assign({}, qz, { _pid: `qz_${st}_${qIdx}` }));
        }
      });
      return out;
    }

    function getStagePresets(stageId) {
      return collectAllPresets().filter(item => item.stage === stageId);
    }

    function renderFormulaCard(f, extraMeta) {
      const P = MF.Parser;
      const badgeText = extraMeta ? `${extraMeta.stageMeta.short} · ${f.tag}` : f.tag;
      return `
        <div class="mf-fcard">
          <div class="mf-fcard-top">
            <span class="mf-fcard-name">${escHtml(f.name)}</span>
            <span class="mf-fcard-badge">${escHtml(badgeText)}</span>
          </div>
          <div class="mf-fcard-math">${P.renderLatex(f.latex, true)}</div>
          <div class="mf-fcard-note">${MF.renderRichMathText(f.note)}</div>
          ${(f.action || extraMeta) ? `<div class="mf-fcard-acts">
            ${f.action ? `<button type="button" class="mf-study-actbtn" data-f-act='${escHtml(JSON.stringify(f.action.cmd))}'>${escHtml(f.action.label)}</button>` : ''}
            ${extraMeta ? `<button type="button" class="mf-study-actbtn" data-jump-ch="${extraMeta.ch.id}" data-jump-st="${extraMeta.ch.stage}">📂 进入该章节</button>` : ''}
          </div>` : ''}
        </div>
      `;
    }

    function renderConceptCard(c, showStageBadge) {
      const P = MF.Parser;
      const stMeta = getStageMeta(c.stage || (CONCEPT_CAT_META[c.cat] && CONCEPT_CAT_META[c.cat].stage) || 'high');
      const catMeta = CONCEPT_CAT_META[c.cat] || { label: stMeta.label };
      const badge = showStageBadge ? `${stMeta.short} · ${catMeta.label.replace(/^[^\u4e00-\u9fa5]+/, '')}` : catMeta.label;
      return `
        <div class="mf-fcard mf-ccard">
          <div class="mf-fcard-top">
            <span class="mf-fcard-name">${escHtml(c.title || c.name)}</span>
            <span class="mf-fcard-badge">${escHtml(badge)}</span>
          </div>
          <div class="mf-fcard-note" style="white-space:pre-line;">${MF.renderRichMathText(c.body)}</div>
          ${c.latex ? `<div class="mf-fcard-math">${P.renderLatex(c.latex, true)}</div>` : ''}
          ${(c.actions && c.actions.length) ? `<div class="mf-fcard-acts">
            ${c.actions.map(a => `<button type="button" class="mf-study-actbtn" data-f-act='${escHtml(JSON.stringify(a.cmd))}'>${escHtml(a.label)}</button>`).join('')}
          </div>` : ''}
        </div>
      `;
    }

    function renderPresetCard(item) {
      return `
        <button type="button" class="mf-preset-card" data-f-act='${escHtml(JSON.stringify(item.cmd))}'>
          <div class="mf-preset-top">
            <span class="mf-preset-name">${escHtml(item.name)}</span>
            <span class="mf-fcard-badge">${escHtml(item.catLabel)}</span>
          </div>
          ${item.desc ? `<div class="mf-preset-desc">${escHtml(item.desc)}</div>` : ''}
        </button>
      `;
    }

    function buildExplainHtml(p, state, msg) {
      const ansText = p.type === 'choice' ? p.opts[p.ans] : p.displayAns;
      return `
        ${msg ? `<div style="font-weight:800;margin-bottom:4px;color:${state === 'ok' ? '#34d399' : '#fb7185'};">${escHtml(msg)}</div>` : ''}
        <div><strong>标准答案：</strong>${MF.renderRichMathText(ansText)}</div>
        <div style="margin-top:4px;color:var(--text-muted);">${MF.renderRichMathText(p.explain)}</div>
        ${p.action ? `<div style="margin-top:7px;"><button type="button" class="mf-study-actbtn" data-f-act='${escHtml(JSON.stringify(p.action.cmd))}'>${escHtml(p.action.label)}</button></div>` : ''}
      `;
    }

    function renderProblemCard(p, pid, chTitle) {
      const isBlank = p.type === 'blank';
      const rec = solvedMap.get(pid) || null;
      const diffCls = p.diff === '拔高' ? 'is-hard' : p.diff === '进阶' ? 'is-mid' : 'is-easy';
      const stateCls = rec ? (rec.ok ? ' is-solved-ok' : ' is-solved-bad') : '';

      let fbStyle = 'display:none;';
      let fbCls = 'mf-pcard-fb';
      let fbHtml = '';
      if (rec) {
        fbStyle = 'display:block;';
        fbCls = 'mf-pcard-fb ' + (rec.ok ? 'ok' : 'bad');
        const msg = isBlank
          ? (rec.ok ? '✅ 填空正确！完全吻合标准答案' : `❌ 上次答案「${rec.val || ''}」与标准答案不符，来看看推导：`)
          : (rec.ok ? '✅ 回答正确！' : '❌ 回答有误，请看详细解析：');
        fbHtml = buildExplainHtml(p, rec.ok ? 'ok' : 'bad', msg);
      }

      return `
        <div class="mf-pcard ${isBlank ? 'is-blank' : ''}${stateCls}" data-pid="${escHtml(pid)}">
          <div class="mf-pcard-head">
            <div class="mf-pcard-tags">
              <span class="mf-pcard-tag">${isBlank ? '✏️ 填空题' : '☑ 选择题'}${chTitle ? ' · ' + escHtml(chTitle) : ''}</span>
              ${p.diff ? `<span class="mf-diff-tag ${diffCls}">${escHtml(p.diff)}</span>` : ''}
              ${rec ? `<span class="mf-solved-dot ${rec.ok ? 'ok' : 'bad'}">${rec.ok ? '✓ 已掌握' : '✕ 错题'}</span>` : ''}
            </div>
            <button type="button" class="mf-ans-toggle" data-show-ans="${escHtml(pid)}">👁 解析</button>
          </div>
          <div class="mf-pcard-q">${MF.renderRichMathText(p.q)}</div>
          ${!isBlank ? `
            <div class="mf-choice-grid">
              ${p.opts.map((o, oi) => {
                let optCls = 'mf-copt';
                if (rec) {
                  if (oi === p.ans) optCls += ' ok';
                  else if (oi === rec.pick) optCls += ' bad';
                }
                return `<button type="button" class="${optCls}" data-pick="${oi}">${MF.renderRichMathText(o)}</button>`;
              }).join('')}
            </div>
          ` : `
            <div class="mf-blank-row">
              <input type="text" class="mf-blank-inp" value="${escHtml(rec && rec.val ? rec.val : '')}" placeholder="输入答案（支持分数 1/2、根号 √2、π）" />
              <button type="button" class="mf-blank-btn" data-grade-blank="${escHtml(pid)}">提交批改</button>
            </div>
            <div class="mf-blank-syms" aria-label="快捷数学符号">
              ${BLANK_SYMS.map(sym => `<button type="button" class="mf-bsym-btn" data-bsym="${escHtml(sym)}">${escHtml(sym)}</button>`).join('')}
            </div>
          `}
          <div class="mf-pcard-fb ${rec ? (rec.ok ? 'ok' : 'bad') : ''}" style="${fbStyle}">${fbHtml}</div>
        </div>
      `;
    }

    function updatePracticeStatsBar(root, allPool) {
      const statEl = root && root.querySelector('[data-practice-stats]');
      const wrongBtn = root && root.querySelector('[data-pfilt="wrong"]');
      if (!statEl && !wrongBtn) return;
      let done = 0, okCnt = 0, wrongCnt = 0;
      for (const item of allPool) {
        const rec = solvedMap.get(item._pid);
        if (rec) {
          done++;
          if (rec.ok) okCnt++; else wrongCnt++;
        }
      }
      const rate = done > 0 ? Math.round((okCnt / done) * 100) : 0;
      if (statEl) {
        statEl.innerHTML = `已做 <strong>${done}/${allPool.length}</strong> 题 · 正确率 <strong>${done ? rate + '%' : '—'}</strong>${wrongCnt ? ` · <span style="color:#fb7185;">错题 ${wrongCnt}</span>` : ''}`;
      }
      if (wrongBtn) {
        wrongBtn.textContent = `❌ 只看错题 (${wrongCnt})`;
      }
    }

    function bindProblemInteractions(root, probLookup, allPool) {
      if (!root) return;
      root.querySelectorAll('.mf-pcard').forEach(card => {
        const pid = card.dataset.pid;
        const p = probLookup[pid];
        if (!p) return;
        const fb = card.querySelector('.mf-pcard-fb');

        const markCardHeader = ok => {
          card.classList.remove('is-solved-ok', 'is-solved-bad');
          card.classList.add(ok ? 'is-solved-ok' : 'is-solved-bad');
          const tagsBox = card.querySelector('.mf-pcard-tags');
          if (tagsBox) {
            let dot = tagsBox.querySelector('.mf-solved-dot');
            if (!dot) {
              dot = document.createElement('span');
              tagsBox.appendChild(dot);
            }
            dot.className = 'mf-solved-dot ' + (ok ? 'ok' : 'bad');
            dot.textContent = ok ? '✓ 已掌握' : '✕ 错题';
          }
        };

        const showExplanation = (state, msg) => {
          fb.style.display = 'block';
          fb.className = 'mf-pcard-fb' + (state ? ' ' + state : '');
          fb.innerHTML = buildExplainHtml(p, state, msg);
          fb.querySelectorAll('[data-f-act]').forEach(btn => {
            btn.addEventListener('click', () => { try { onAction(JSON.parse(btn.dataset.fAct)); } catch (_) {} });
          });
        };

        card.querySelector('[data-show-ans]').addEventListener('click', () => {
          if (fb.style.display === 'block' && !fb.classList.contains('ok') && !fb.classList.contains('bad')) {
            fb.style.display = 'none';
          } else {
            showExplanation('', '');
          }
        });

        if (p.type === 'choice') {
          card.querySelectorAll('.mf-copt').forEach(btn => {
            btn.addEventListener('click', () => {
              const pick = Number(btn.dataset.pick);
              const ok = pick === p.ans;
              solvedMap.set(pid, { ok, pick, ts: Date.now() });
              saveSolvedMap(solvedMap);
              markCardHeader(ok);
              card.querySelectorAll('.mf-copt').forEach((ob, oi) => {
                ob.classList.remove('ok', 'bad');
                if (oi === p.ans) ob.classList.add('ok');
                else if (oi === pick) ob.classList.add('bad');
              });
              showExplanation(ok ? 'ok' : 'bad', ok ? '✅ 回答正确！' : '❌ 回答有误，请看详细解析：');
              if (allPool) updatePracticeStatsBar(root, allPool);
            });
          });
        } else {
          const inp = card.querySelector('.mf-blank-inp');
          card.querySelectorAll('[data-bsym]').forEach(sbtn => {
            sbtn.addEventListener('mousedown', e => e.preventDefault());
            sbtn.addEventListener('click', () => {
              const sym = sbtn.dataset.bsym;
              const start = inp.selectionStart ?? inp.value.length;
              const end = inp.selectionEnd ?? inp.value.length;
              inp.value = inp.value.slice(0, start) + sym + inp.value.slice(end);
              inp.focus();
              try { inp.setSelectionRange(start + sym.length, start + sym.length); } catch (_) {}
            });
          });
          const grade = () => {
            const val = inp.value.trim();
            if (!val) { showExplanation('bad', '请先输入你的答案，或点右上角直接查看答案与解析'); return; }
            const ok = checkBlankAnswer(val, p.answers);
            solvedMap.set(pid, { ok, val, ts: Date.now() });
            saveSolvedMap(solvedMap);
            markCardHeader(ok);
            showExplanation(ok ? 'ok' : 'bad', ok ? '✅ 填空正确！完全吻合标准答案' : `❌ 你的答案「${val}」与标准答案不符，来看看推导：`);
            if (allPool) updatePracticeStatsBar(root, allPool);
          };
          card.querySelector('[data-grade-blank]').addEventListener('click', grade);
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') grade(); });
        }
      });

      root.querySelectorAll('[data-f-act]').forEach(btn => {
        btn.addEventListener('click', () => {
          try { onAction(JSON.parse(btn.dataset.fAct)); } catch (_) {}
        });
      });
      root.querySelectorAll('[data-jump-ch]').forEach(btn => {
        btn.addEventListener('click', () => {
          searchQuery = '';
          _stageJustChanged = (activeStage !== btn.dataset.jumpSt);
          activeStage = btn.dataset.jumpSt;
          activeChapterId = btn.dataset.jumpCh;
          activeSubTab = 'formulas';
          render();
        });
      });
      const resetBtn = root.querySelector('[data-reset-progress]');
      if (resetBtn && allPool) {
        resetBtn.addEventListener('click', () => {
          for (const item of allPool) solvedMap.delete(item._pid);
          saveSolvedMap(solvedMap);
          if (probFilter === 'wrong') probFilter = 'all';
          render();
        });
      }
    }

    function renderMainContent() {
      const probLookup = {};
      let activePool = null;

      if (searchQuery.trim()) {
        const res = searchStudyHub(searchQuery);
        const fHtml = res.formulas.length
          ? `<h3 class="mf-sec-h">📐 匹配公式（${res.formulas.length} 条）</h3>
             <div class="mf-formula-grid">${res.formulas.map(item => renderFormulaCard(item.f, item)).join('')}</div>`
          : '';
        const cHtml = res.concepts.length
          ? `<h3 class="mf-sec-h">📖 匹配概念百科（${res.concepts.length} 条）</h3>
             <div class="mf-formula-grid">${res.concepts.map(c => renderConceptCard(c, true)).join('')}</div>`
          : '';
        const pHtml = res.problems.length
          ? `<h3 class="mf-sec-h">✏️ 匹配练习与小测（${res.problems.length} 题）</h3>
             <div class="mf-prob-list">${res.problems.map(item => {
               probLookup[item.pid] = item.p;
               return renderProblemCard(item.p, item.pid, `${item.stageMeta.short} · ${item.ch.title}`);
             }).join('')}</div>`
          : '';
        const prHtml = res.presets.length
          ? `<h3 class="mf-sec-h">⭐ 匹配经典例题（${res.presets.length} 个）</h3>
             <div class="mf-preset-grid">${res.presets.map(renderPresetCard).join('')}</div>`
          : '';
        const total = res.formulas.length + res.concepts.length + res.problems.length + res.presets.length;
        const empty = !total
          ? `<div style="padding:28px 12px;color:var(--text-muted);font-size:13px;">未找到包含「${escHtml(searchQuery)}」的内容，可尝试搜索：全等、圆锥曲线、导数、点火公式、拉格朗日、伴随矩阵、惯性指数。</div>`
          : '';
        const conceptTotal = ((MF.AIAssistant && MF.AIAssistant.CONCEPTS) || []).length;
        return {
          html: `<div class="mf-study-head"><div><h2>🔍 全库搜索：「${escHtml(searchQuery)}」</h2><p>跨初中 / 高中 / 高数 / 线代全部公式、${conceptTotal} 词条百科、题库与经典例题实时检索（共匹配 ${total} 项）</p></div></div>${empty}${fHtml}${cHtml}${pHtml}${prHtml}`,
          probLookup,
          activePool: null
        };
      }

      const ch = CHAPTERS.find(c => c.id === activeChapterId) || CHAPTERS.find(c => c.stage === activeStage) || CHAPTERS[0];
      const stageMeta = getStageMeta(ch.stage);
      const stageConcepts = getStageConcepts(activeStage);
      const stageQuizzes = getStageQuizzes(activeStage);
      const stagePresets = getStagePresets(activeStage);

      let bodyHtml = '';
      if (activeSubTab === 'formulas') {
        bodyHtml = `<div class="mf-formula-grid">${ch.formulas.map(f => renderFormulaCard(f, null)).join('')}</div>`;
      } else if (activeSubTab === 'wiki') {
        if (activeStage === 'high') {
          const catOrder = ['school', 'geom', 'prob'];
          bodyHtml = catOrder.map(catId => {
            const list = stageConcepts.filter(c => c.cat === catId);
            if (!list.length) return '';
            const meta = CONCEPT_CAT_META[catId];
            return `<h3 class="mf-sec-h">${escHtml(meta.label)}（${list.length} 词条）</h3>
              <div class="mf-formula-grid">${list.map(c => renderConceptCard(c, false)).join('')}</div>`;
          }).join('');
        } else {
          bodyHtml = `<div class="mf-formula-grid">${stageConcepts.map(c => renderConceptCard(c, false)).join('')}</div>`;
        }
      } else if (activeSubTab === 'presets') {
        bodyHtml = `
          <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:10px;">
            点击任意 ${escHtml(stageMeta.label)} 经典例题，一键带入 <strong>🧮 计算器</strong> 分步演练或 <strong>📈 图像</strong> 演示：
          </div>
          <div class="mf-preset-grid">${stagePresets.map(renderPresetCard).join('')}</div>
        `;
      } else {
        // Unified Practice: chapter problems + strictly THIS stage's interactive quizzes!
        const quizAsProblems = stageQuizzes.map(qz => ({
          _pid: qz._pid,
          type: 'choice',
          isQuiz: true,
          diff: '小测',
          level: qz.level,
          q: qz.q,
          opts: qz.opts,
          ans: qz.ans,
          explain: qz.explain,
          action: qz.action
        }));
        const combinedPool = [...ch.problems, ...quizAsProblems];
        activePool = combinedPool;

        let done = 0, okCnt = 0, wrongCnt = 0;
        for (const item of combinedPool) {
          const rec = solvedMap.get(item._pid);
          if (rec) {
            done++;
            if (rec.ok) okCnt++; else wrongCnt++;
          }
        }
        const rate = done > 0 ? Math.round((okCnt / done) * 100) : 0;

        let filteredProbs;
        if (probFilter === 'quiz') filteredProbs = quizAsProblems;
        else if (probFilter === 'wrong') filteredProbs = combinedPool.filter(p => { const r = solvedMap.get(p._pid); return r && !r.ok; });
        else if (probFilter === 'choice' || probFilter === 'blank') filteredProbs = ch.problems.filter(p => p.type === probFilter);
        else filteredProbs = combinedPool;

        const emptyWrong = probFilter === 'wrong' && !filteredProbs.length
          ? `<div class="mf-empty-wrong">🎉 本章当前没有错题！继续保持，或者切换回「全部」挑战更多题目。</div>`
          : '';

        bodyHtml = `
          <div class="mf-practice-statsbar">
            <div class="mf-pstats-txt" data-practice-stats>已做 <strong>${done}/${combinedPool.length}</strong> 题 · 正确率 <strong>${done ? rate + '%' : '—'}</strong>${wrongCnt ? ` · <span style="color:#fb7185;">错题 ${wrongCnt}</span>` : ''}</div>
            <button type="button" class="mf-ans-toggle mf-reset-btn" data-reset-progress title="清空本章与本学段小测的答题记录">↺ 重置进度</button>
          </div>
          <div class="mf-pfilt-row">
            <button type="button" class="mf-ans-toggle ${probFilter === 'all' ? 'active' : ''}" data-pfilt="all">全部 (${combinedPool.length})</button>
            <button type="button" class="mf-ans-toggle ${probFilter === 'choice' ? 'active' : ''}" data-pfilt="choice">选择 (${ch.problems.filter(p => p.type === 'choice').length})</button>
            <button type="button" class="mf-ans-toggle ${probFilter === 'blank' ? 'active' : ''}" data-pfilt="blank">填空 (${ch.problems.filter(p => p.type === 'blank').length})</button>
            <button type="button" class="mf-ans-toggle ${probFilter === 'quiz' ? 'active' : ''}" data-pfilt="quiz">🎯 小测 (${quizAsProblems.length})</button>
            <button type="button" class="mf-ans-toggle ${probFilter === 'wrong' ? 'active' : ''}" data-pfilt="wrong">❌ 只看错题 (${wrongCnt})</button>
          </div>
          ${emptyWrong}
          <div class="mf-prob-list">
            ${filteredProbs.map(p => {
              const pid = p._pid;
              probLookup[pid] = p;
              return renderProblemCard(p, pid, p.isQuiz ? `互动小测 · ${p.level}` : '');
            }).join('')}
          </div>
        `;
      }

      const headTitle = activeSubTab === 'wiki'
        ? `${stageMeta.label} · 专属概念百科（${stageConcepts.length} 词条）`
        : activeSubTab === 'presets'
          ? `${stageMeta.label} · 专属经典例题库（${stagePresets.length} 例）`
          : `${stageMeta.short} · ${ch.title}`;
      const headSub = activeSubTab === 'wiki'
        ? `严格聚焦「${stageMeta.label.replace(/^[^\u4e00-\u9fa5]+/, '')}」核心概念，支持一键带入计算器或图像演示`
        : activeSubTab === 'presets'
          ? `精选本学段高频题型与函数/矩阵演示，点击即刻打开演算`
          : ch.summary;

      const html = `
        <div class="mf-study-head">
          <div>
            <h2>${escHtml(headTitle)}</h2>
            <p>${escHtml(headSub)}</p>
          </div>
        </div>
        <div class="mf-study-subtabs">
          <div class="mf-study-seg">
            <button type="button" class="mf-study-segbtn ${activeSubTab === 'formulas' ? 'active' : ''}" data-stab="formulas">${isMobile ? `公式 (${ch.formulas.length})` : `📐 常用公式 (${ch.formulas.length})`}</button>
            <button type="button" class="mf-study-segbtn ${activeSubTab === 'wiki' ? 'active' : ''}" data-stab="wiki">${isMobile ? `百科 (${stageConcepts.length})` : `📖 概念百科 (${stageConcepts.length})`}</button>
            <button type="button" class="mf-study-segbtn ${activeSubTab === 'practice' ? 'active' : ''}" data-stab="practice">${isMobile ? `刷题 (${ch.problems.length + stageQuizzes.length})` : `✏️ 刷题小测 (${ch.problems.length + stageQuizzes.length})`}</button>
            <button type="button" class="mf-study-segbtn ${activeSubTab === 'presets' ? 'active' : ''}" data-stab="presets">${isMobile ? `例题 (${stagePresets.length})` : `⭐ 经典例题 (${stagePresets.length})`}</button>
          </div>
        </div>
        ${bodyHtml}
      `;
      return { html, probLookup, activePool };
    }

    function render() {
      // 1. Preserve horizontal/vertical scroll positions BEFORE DOM rebuild!
      const prevChapStrip = container.querySelector('.mf-study-chap-strip');
      const prevNav = container.querySelector('.mf-study-nav');
      const prevSeg = container.querySelector('.mf-study-seg');
      const savedChapLeft = prevChapStrip ? prevChapStrip.scrollLeft : 0;
      const savedNavTop = prevNav ? prevNav.scrollTop : 0;
      const savedSegLeft = prevSeg ? prevSeg.scrollLeft : 0;
      const resetChapScroll = _stageJustChanged;
      _stageJustChanged = false;

      const major = getMajorGroup(activeStage);
      const subStages = major === 'school'
        ? STAGES.filter(s => s.id === 'junior' || s.id === 'high')
        : STAGES.filter(s => s.id === 'calc' || s.id === 'linalg');
      const stageChapters = CHAPTERS.filter(c => c.stage === activeStage);
      if (!stageChapters.some(c => c.id === activeChapterId)) activeChapterId = stageChapters[0].id;
      const { html: mainHtml, probLookup, activePool } = renderMainContent();
      const conceptTotal = ((MF.AIAssistant && MF.AIAssistant.CONCEPTS) || []).length;

      const majorBarHtml = `
        <div class="mf-major-switch">
          <button type="button" class="mf-major-btn ${major === 'school' ? 'active' : ''}" data-major="school">🎒 初高中</button>
          <button type="button" class="mf-major-btn ${major === 'uni' ? 'active' : ''}" data-major="uni">🎓 大学（高数·线代）</button>
        </div>
        <div class="mf-study-stage-grid">
          ${subStages.map(s => `<button type="button" class="mf-study-sbtn ${s.id === activeStage ? 'active' : ''}" data-st="${s.id}">${s.label}</button>`).join('')}
        </div>
      `;

      if (!isMobile) {
        container.innerHTML = `
          <div class="mf-study-shell">
            <aside class="mf-study-nav">
              ${majorBarHtml}
              <div class="mf-study-search">
                <input type="text" id="mfStudySearchInp" value="${escHtml(searchQuery)}" placeholder="🔍 搜公式 / ${conceptTotal}词条百科 / 刷题 / 例题..." />
                ${searchQuery ? '<button type="button" class="mf-ans-toggle" id="mfStudySearchClr">✕</button>' : ''}
              </div>
              <div class="mf-study-chap-list">
                ${stageChapters.map(c => `
                  <button type="button" class="mf-study-chap-btn ${!searchQuery && c.id === activeChapterId ? 'active' : ''}" data-ch="${c.id}">
                    <div class="mf-study-chap-title">${escHtml(c.title)}</div>
                    <div class="mf-study-chap-meta">${c.formulas.length} 条公式 · ${c.problems.length} 道章节题</div>
                  </button>
                `).join('')}
              </div>
            </aside>
            <div class="mf-study-main" id="mfStudyMain">${mainHtml}</div>
          </div>
        `;
      } else {
        const mobileStageBarHtml = `
          <div class="mf-stage-bar-m" role="tablist" aria-label="学段切换">
            <button type="button" class="mf-stpill-m ${activeStage === 'junior' ? 'active' : ''}" data-st="junior">初中</button>
            <button type="button" class="mf-stpill-m ${activeStage === 'high' ? 'active' : ''}" data-st="high">高中</button>
            <span class="mf-stdiv-m" aria-hidden="true"></span>
            <button type="button" class="mf-stpill-m ${activeStage === 'calc' ? 'active' : ''}" data-st="calc">高数</button>
            <button type="button" class="mf-stpill-m ${activeStage === 'linalg' ? 'active' : ''}" data-st="linalg">线代</button>
          </div>
        `;
        container.innerHTML = `
          <div class="mf-study-mobile">
            ${mobileStageBarHtml}
            <div class="mf-study-search">
              <input type="text" id="mfStudySearchInp" value="${escHtml(searchQuery)}" placeholder="🔍 搜全库公式 / 百科 / 刷题 / 例题..." />
              ${searchQuery ? '<button type="button" class="mf-ans-toggle" id="mfStudySearchClr">✕</button>' : ''}
            </div>
            ${(activeSubTab === 'formulas' || activeSubTab === 'practice') && !searchQuery ? `
            <div class="mf-study-chap-strip">
              ${stageChapters.map(c => `<button type="button" class="mf-study-chap-pill ${c.id === activeChapterId ? 'active' : ''}" data-ch="${c.id}">${escHtml(c.title.replace(/^第\d+章\s*·\s*/, ''))}</button>`).join('')}
            </div>` : ''}
            <div id="mfStudyMain">${mainHtml}</div>
          </div>
        `;
      }

      // 2. Restore scroll positions immediately & only scroll active pill if clipped out of view!
      const nextChapStrip = container.querySelector('.mf-study-chap-strip');
      if (nextChapStrip) {
        nextChapStrip.scrollLeft = resetChapScroll ? 0 : savedChapLeft;
        const activePill = nextChapStrip.querySelector('.mf-study-chap-pill.active');
        if (activePill) {
          const pillLeft = activePill.offsetLeft;
          const pillRight = pillLeft + activePill.offsetWidth;
          const viewLeft = nextChapStrip.scrollLeft;
          const viewRight = viewLeft + nextChapStrip.clientWidth;
          if (pillLeft < viewLeft + 4) {
            nextChapStrip.scrollLeft = Math.max(0, pillLeft - 12);
          } else if (pillRight > viewRight - 4) {
            nextChapStrip.scrollLeft = Math.max(0, pillRight - nextChapStrip.clientWidth + 12);
          }
        }
      }
      const nextNav = container.querySelector('.mf-study-nav');
      if (nextNav) nextNav.scrollTop = resetChapScroll ? 0 : savedNavTop;
      const nextSeg = container.querySelector('.mf-study-seg');
      if (nextSeg) nextSeg.scrollLeft = savedSegLeft;

      // 3. Bind navigation — switching stages PRESERVES activeSubTab (no forced kick back to formulas)!
      container.querySelectorAll('[data-major]').forEach(b => b.addEventListener('click', () => {
        const m = b.dataset.major;
        const targetSt = m === 'school' ? 'high' : 'calc';
        _stageJustChanged = (activeStage !== targetSt);
        activeStage = targetSt;
        searchQuery = '';
        activeChapterId = CHAPTERS.find(c => c.stage === activeStage).id;
        render();
      }));
      container.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => {
        const nextSt = b.dataset.st;
        _stageJustChanged = (activeStage !== nextSt);
        activeStage = nextSt;
        searchQuery = '';
        activeChapterId = CHAPTERS.find(c => c.stage === activeStage).id;
        render();
      }));
      container.querySelectorAll('[data-ch]').forEach(b => b.addEventListener('click', () => {
        searchQuery = '';
        activeChapterId = b.dataset.ch;
        if (activeSubTab === 'wiki' || activeSubTab === 'presets') activeSubTab = 'formulas';
        render();
      }));
      container.querySelectorAll('[data-stab]').forEach(b => b.addEventListener('click', () => {
        activeSubTab = b.dataset.stab;
        render();
      }));
      container.querySelectorAll('[data-pfilt]').forEach(b => b.addEventListener('click', () => {
        probFilter = b.dataset.pfilt;
        render();
      }));

      const sInp = container.querySelector('#mfStudySearchInp');
      if (sInp) {
        sInp.addEventListener('input', e => {
          searchQuery = e.target.value;
          const pos = e.target.selectionStart;
          render();
          const nextInp = container.querySelector('#mfStudySearchInp');
          if (nextInp) { nextInp.focus(); try { nextInp.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }
      const clr = container.querySelector('#mfStudySearchClr');
      if (clr) clr.addEventListener('click', () => { searchQuery = ''; render(); });

      bindProblemInteractions(container.querySelector('#mfStudyMain'), probLookup, activePool);
    }

    render();

    return {
      openStage(stage, chapterId, subTab) {
        if (stage && STAGES.some(s => s.id === stage)) {
          _stageJustChanged = (activeStage !== stage);
          activeStage = stage;
        }
        if (chapterId && CHAPTERS.some(c => c.id === chapterId)) activeChapterId = chapterId;
        else activeChapterId = CHAPTERS.find(c => c.stage === activeStage).id;
        if (subTab) activeSubTab = subTab;
        searchQuery = '';
        render();
      },
      search(kw) {
        searchQuery = String(kw || '');
        render();
      },
      getActiveStage: () => activeStage,
      getActiveSubTab: () => activeSubTab
    };
  }

  MF.StudyHub = {
    STAGES,
    CHAPTERS,
    checkBlankAnswer,
    searchStudyHub,
    mount: mountStudyHub
  };
})(typeof window !== 'undefined' ? window : globalThis);
