/**
 * MathForge Core v3.0 — Floating Draggable AI Math Tutor, 68-Concept Searchable Encyclopedia & 14 Interactive Quizzes
 * Tabs: 💬 问答/解题 | 📖 概念百科 (初高中/圆锥曲线/概率立体/高数/线代 + 实时搜索) | 🎯 互动教学小测
 */
(function (global) {
  'use strict';

  const MF = (global.MathForge = global.MathForge || {});

  const QUICK_PROMPTS = [
    '什么是圆锥曲线？',
    '怎么找两个函数的交点？',
    '什么是隐函数？',
    '椭圆和双曲线有什么区别？',
    '什么是贝叶斯公式？',
    '高数怎么从头学？',
    '怎么输入根号？',
    '解方程 2x² - 5x - 3 = 0',
    '求积分 x*e^x',
    '什么是三重积分？'
  ];

  // =========================================================================
  // 85+ 4-STAGE ENCYCLOPEDIA (初中 · 高中 · 大学高等数学 · 大学线性代数)
  // Every concept carries exact stage: 'junior' | 'high' | 'calc' | 'linalg'
  // =========================================================================
  const CONCEPTS = [
    // ==================== 0. 初中数学核心百科 (stage: 'junior') ====================
    {
      stage: 'junior', cat: 'junior', name: '有理数、无理数与实数分类',
      keys: ['有理数', '无理数', '实数', '相反数', '绝对值几何意义', '科学记数法'],
      title: '有理数、无理数与实数体系',
      body: '• **有理数**：整数与分数统称有理数（小数形式为有限小数或无限循环小数，都能写成 $\\frac{p}{q}$）。\n• **无理数**：无限不循环小数（如 $\\sqrt{2}, \\pi, 0.1010010001\\dots$），与有理数合称**实数**，与数轴上的点一一对应。\n• **绝对值 $|a|$**：数轴上点 $a$ 到原点的距离，恒有 $|a| \\ge 0$；非负数之和为 $0$ 时每一项必为 $0$（如 $|x-2| + \\sqrt{y+3} = 0 \\implies x=2, y=-3$）。',
      latex: '\\text{实数 }\\mathbb{R} = \\text{有理数 }\\mathbb{Q} \\cup \\text{无理数},\\quad |a| = \\begin{cases} a, & a\\ge 0 \\\\ -a, & a<0 \\end{cases}',
      actions: [{ label: '🔢 科学计算器体验根式', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: '√(2) + √(8)', x0: '' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '整式乘法与因式分解四大方法',
      keys: ['因式分解', '提公因式', '十字相乘', '平方差', '完全平方', '整式乘法'],
      title: '因式分解四大法宝：提、套、十、分',
      body: '记住标准四步顺序「**一提、二套、三十字、四分组**」：\n1. **提公因式**：有公因式先提出来；\n2. **套公式**：平方差 $a^2-b^2=(a+b)(a-b)$、完全平方 $a^2\\pm 2ab+b^2=(a\\pm b)^2$；\n3. **十字相乘法**：$x^2+(p+q)x+pq = (x+p)(x+q)$（拆分常数项凑中间系数）；\n4. **分组分解**：四项式常“二二分组”或“三一分组”再套平方差。分解必须彻底到不能再分！',
      latex: 'a^{2}-b^{2}=(a+b)(a-b),\\quad x^{2}+(p+q)x+pq=(x+p)(x+q)',
      actions: [{ label: '🧩 现场演练因式分解', cmd: { type: 'run-school', tool: 'factor', cfg: { expr: 'x² - 9' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '分式、分式方程与增根检验',
      keys: ['分式方程', '增根', '分式有意义', '最简公分母', '分式化简'],
      title: '分式方程为什么一定要检验「增根」？',
      body: '• **分式有意义条件**：分母不能为 $0$；分式值为 $0$ 需同时满足「分子 $=0$ 且分母 $\\neq 0$」。\n• **解分式方程三步曲**：① 两边同乘**最简公分母**化为整式方程；② 解整式方程；③ **必须代入最简公分母检验**！\n• **增根成因**：两边同乘含未知数的公分母时，若某个解正好让公分母为 $0$，它不是原方程的解，必须舍去！',
      latex: '\\frac{A}{B} = \\frac{C}{D} \\xrightarrow{\\times\\text{最简公分母}} \\text{整式方程} \\xrightarrow{\\text{检验 } B\\neq 0,\\; D\\neq 0} \\text{原方程的根}',
      actions: [{ label: '⚖ 解分式方程演练', cmd: { type: 'run-school', tool: 'equation', cfg: { expr: '2/(x - 1) = 1/(x - 2)' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '二次根式化简与分母有理化',
      keys: ['二次根式', '最简二次根式', '分母有理化', '同类二次根式'],
      title: '二次根式性质与分母有理化技巧',
      body: '• **两大核心公式**：$(\\sqrt{a})^2 = a\\;(a\\ge 0)$，而 **$\\sqrt{a^2} = |a|$**（先加绝对值再根据 $a$ 的正负去符号，中考最高频陷阱！）。\n• **乘除律**：$\\sqrt{ab} = \\sqrt{a}\\cdot\\sqrt{b}\\;(a\\ge 0, b\\ge 0)$。\n• **分母有理化**：遇 $\\frac{1}{\\sqrt{a}+\\sqrt{b}}$ 上下同乘共轭因式 $\\sqrt{a}-\\sqrt{b}$，利用平方差瞬间消去分母根号！',
      latex: '\\sqrt{a^{2}} = |a|,\\quad \\frac{1}{\\sqrt{a}+\\sqrt{b}} = \\frac{\\sqrt{a}-\\sqrt{b}}{a - b}',
      actions: [{ label: '🔢 根式化简计算', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: '√(12) + √(27) - √(3)', x0: '' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '二元一次方程组与消元思想',
      keys: ['二元一次方程组', '代入消元', '加减消元', '方程组'],
      title: '二元一次方程组：代入消元与加减消元',
      body: '解二元一次方程组的核心是 **“消元”**（把两个未知数化成一元一次方程）：\n• **代入消元法**：当某个方程中有系数为 $1$ 或 $-1$ 的未知数时，直接解出它代入另一方程；\n• **加减消元法**：当同一未知数系数相等或互为相反数（或易乘倍数对齐）时，两式相加/相减立刻消去！\n• **几何意义**：方程组的唯一解，正是两条一次函数直线的**交点坐标**！',
      latex: '\\begin{cases} a_1 x + b_1 y = c_1 \\\\ a_2 x + b_2 y = c_2 \\end{cases} \\iff \\text{两直线交点 } (x_0, y_0)',
      actions: [{ label: '⚖ 演练加减消元分步', cmd: { type: 'run-school', tool: 'sys2', cfg: { eq1: '2x + y = 5', eq2: 'x - y = 1' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '一元一次不等式与数轴解集',
      keys: ['一元一次不等式', '不等式性质', '变号', '不等式组', '同大取大'],
      title: '一元一次不等式核心坑点与口诀',
      body: '• **头号易错点**：不等式两边同乘或同除以一个**负数**时，**不等号方向必须反转**！（如 $-2x > 6 \\implies x < -3$）。\n• **不等式组解集口诀**：\n  - **同大取大**（$x>2$ 且 $x>5 \\implies x>5$）；\n  - **同小取小**（$x<2$ 且 $x<5 \\implies x<2$）；\n  - **大小小大中间找**；**大大小小找不到（无解）**。',
      latex: 'a > b,\\; c < 0 \\implies ac < bc,\\quad \\frac{a}{c} < \\frac{b}{c}',
      actions: [{ label: '📊 求解一次不等式', cmd: { type: 'run-school', tool: 'ineq', cfg: { expr: '3x - 5 > 7' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '一次函数与反比例函数图像性质',
      keys: ['一次函数', '正比例函数', '反比例', 'k的几何意义', '截距'],
      title: '一次函数 y=kx+b 与反比例函数 y=k/x 图像精要',
      body: '• **一次函数 $y = kx + b\\;(k\\neq 0)$**：$k$ 定升降（$k>0$ 左低右高，$k<0$ 左高右低），$b$ 定与 $y$ 轴交点 $(0, b)$；两直线平行 $\\iff k_1 = k_2$。\n• **反比例函数 $y = \\frac{k}{x}\\;(k\\neq 0)$**：$k>0$ 在一三象限、每支递减；$k<0$ 在二四象限、每支递增。\n• **中考必考面积不变性**：双曲线上任一点 $P(x,y)$ 向两轴作垂线，围成矩形面积恒为 **$|k|$**，直角三角形面积恒为 **$\\frac{|k|}{2}$**！',
      latex: 'y = kx + b,\\quad y = \\frac{k}{x} \\implies S_{\\text{矩形}} = |x\\cdot y| = |k|,\\; S_{\\triangle} = \\frac{|k|}{2}',
      actions: [{ label: '📈 2D 画反比例与直线交点', cmd: { type: 'open-2d-preset', index: 12, ints: true } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '全等三角形判定 (SSS/SAS/ASA/AAS/HL)',
      keys: ['全等三角形', '全等判定', 'SSS', 'SAS', 'ASA', 'AAS', 'HL', 'SSA'],
      title: '全等三角形五大判定与 SSA 陷阱',
      body: '能够完全重合的两个三角形叫**全等三角形**（对应边相等、对应角相等）。\n• **一般三角形四大判定**：**SSS**（边边边）、**SAS**（边角边，角必须是夹角！）、**ASA**（角边角）、**AAS**（角角边）。\n• **直角三角形专属**：**HL**（斜边和一条直角边对应相等）。\n• **两大不能判定组合**：**AAA**（只能证相似，大小可缩放）和 **SSA**（边边角可能画出锐角/钝角两个不同三角形）！',
      latex: '\\triangle ABC \\cong \\triangle A\'B\'C\' \\implies AB=A\'B\',\\; \\angle A=\\angle A\',\\; S_1=S_2',
      actions: [{ label: '📚 进入初中全等与四边形章', cmd: { type: 'open-study', stage: 'junior', chapter: 'jr_quad' } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '特殊四边形家族 (平行四边形/矩形/菱形/正方形)',
      keys: ['特殊四边形', '平行四边形', '矩形', '菱形', '正方形', '中位线', '对角线'],
      title: '特殊四边形的包含关系与对角线速判',
      body: '记住从一般到特殊的进化树（**全部看对角线秒判**！）：\n• **平行四边形**：对角线**互相平分**（对边平行且相等、对角相等）；\n• **矩形** = 平行四边形 + 一个直角（或**对角线相等**）；\n• **菱形** = 平行四边形 + 一组邻边相等（或**对角线互相垂直**），面积 $S = \\frac{1}{2}d_1 d_2$！\n• **正方形** = 既是矩形又是菱形，对角线**相等、垂直且互相平分**！\n• **三角形中位线**：平行于第三边且等于第三边的一半。',
      latex: 'S_{\\text{菱形}} = \\frac{1}{2} d_1 d_2,\\quad \\text{中位线 } DE \\parallel BC\\;\\&\\; DE = \\frac{1}{2}BC',
      actions: [{ label: '📚 刷全等与四边形专题题', cmd: { type: 'open-study', stage: 'junior', chapter: 'jr_quad', subTab: 'practice' } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '相似三角形与勾股定理应用',
      keys: ['相似三角形', '相似比', '勾股定理', '位似', 'A字型', '8字型', '射影定理'],
      title: '相似三角形判定模型与面积比性质',
      body: '• **三大判定**：① 两角对应相等（AA，最常用！）；② 两边成比例且夹角相等（SAS）；③ 三边成比例（SSS）。\n• **高频几何模型**：「A 字型」「8 字型」「母子/射影定理」（直角三角形斜边高满足 $CD^2 = AD\\cdot BD$）。\n• **核心比例性质**：相似比为 $k$ 时，周长比/对应高比/中线比 $= k$，但 **面积比 $= k^2$**！\n• **勾股定理**：$a^2+b^2=c^2$，常见勾股数 $(3,4,5),(5,12,13),(8,15,17),(7,24,25)$。',
      latex: '\\triangle ABC \\sim \\triangle A\'B\'C\' \\implies \\frac{C_1}{C_2} = k,\\quad \\frac{S_1}{S_2} = k^{2}',
      actions: [{ label: '🔢 验证勾股数计算', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: '√(5² + 12²)', x0: '' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '圆的垂径定理、圆周角与切线定理',
      keys: ['垂径定理', '圆周角', '圆心角', '切线判定', '切线长定理', '扇形面积', '弧长'],
      title: '初中圆的五大黄金定理',
      body: '1. **垂径定理**：垂直于弦的直径平分弦且平分弦所对的两条弧（作弦心距构造直角三角形 $r^2 = d^2 + (\\frac{L}{2})^2$）；\n2. **圆周角定理**：同弧所对圆周角等于圆心角的一半；**直径所对圆周角恒为 $90^\\circ$**！\n3. **切线判定口诀**：「**有交点，连半径，证垂直；无交点，作垂直，证半径**」；\n4. **切线长定理**：从圆外一点引圆的两条切线，切线长相等，且点与圆心连线平分两切线夹角；\n5. **弧长与扇形**：$l = \\frac{n\\pi R}{180},\\; S = \\frac{n\\pi R^2}{360} = \\frac{1}{2}lR$。',
      latex: 'r^{2} = d^{2} + \\left(\\frac{L}{2}\\right)^{2},\\quad l = \\frac{n\\pi R}{180},\\quad S_{\\text{扇}} = \\frac{1}{2}lR',
      actions: [{ label: '📚 进入初中三角形与圆章节', cmd: { type: 'open-study', stage: 'junior', chapter: 'jr_geom' } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '锐角三角函数与解直角三角形',
      keys: ['锐角三角函数', '解直角三角形', '仰角', '俯角', '坡度', '坡比'],
      title: '锐角三角函数与坡度/仰角应用',
      body: '在直角三角形 $\\text{Rt}\\triangle ABC$（$\\angle C = 90^\\circ$）中：\n• $\\sin A = \\frac{\\text{对边}}{\\text{斜边}},\\; \\cos A = \\frac{\\text{邻边}}{\\text{斜边}},\\; \\tan A = \\frac{\\text{对边}}{\\text{邻边}}$；\n• **互余关系**：$\\sin A = \\cos(90^\\circ - A)$；**同角关系**：$\\sin^2 A + \\cos^2 A = 1,\\; \\tan A = \\frac{\\sin A}{\\cos A}$；\n• **坡度（坡比）$i$**：铅直高度与水平宽度之比 $i = \\frac{h}{l} = \\tan\\alpha$。',
      latex: '\\sin A = \\frac{a}{c},\\quad \\cos A = \\frac{b}{c},\\quad \\tan A = \\frac{a}{b},\\quad i = \\tan\\alpha',
      actions: [{ label: '🔢 算 sin(30°)+cos(60°)', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: 'sin(30°) + cos(60°)', x0: '' } } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '中位数、众数、方差与树状图概率',
      keys: ['中位数', '众数', '平均数', '树状图', '列表法', '频率估计概率', '极差'],
      title: '初中统计三数、方差与树状图求概率',
      body: '• **平均数 $\\bar{x}$**：易受极端值影响；**中位数**：先**从小到大排序**，奇数个取正中，偶数个取中间两数平均；**众数**：出现次数最多的数据（可不唯一）。\n• **方差 $s^2 = \\frac{1}{n}\\sum(x_i-\\bar{x})^2$**：越小说明数据越稳定整齐！\n• **两步/三步随机试验求概率**：务必区分**放回**与**不放回**，用**列表法**或**画树状图**列出全部等可能结果再数占比 $P(A) = \\frac{m}{n}$。',
      latex: 's^{2} = \\frac{1}{n}\\sum_{i=1}^{n}(x_i - \\bar{x})^{2},\\quad P(A) = \\frac{m}{n}',
      actions: [{ label: '📚 刷初中统计概率习题', cmd: { type: 'open-study', stage: 'junior', chapter: 'jr_trig', subTab: 'practice' } }]
    },

    // ==================== 1. 高中代数、函数与导数 (stage: 'high') ====================
    {
      stage: 'calc', cat: 'calc', name: '隐函数',
      keys: ['隐函数', '隐式', 'F(x,y)=0', '隐方程', '隐式方程'],
      title: '什么是隐函数 (Implicit Function)？',
      body: '平时常见的 $y = x^2 + 1$ 叫**显函数**——因为 $y$ 已经被单独解出来放在等号左边。\n而如果 $x$ 和 $y$ 混在一起写成 $F(x,y) = 0$，**没有（或很难）把 $y$ 单独表示成 $x$ 的式子**，方程所确定的 $y$ 与 $x$ 的关系就叫**隐函数**！\n• 最经典例子：圆 $x^2 + y^2 = 9$、椭圆 $\\frac{x^2}{9}+\\frac{y^2}{4}=1$、笛卡尔叶形线 $x^3 + y^3 - 3xy = 0$。\n• **隐函数求导法则**：把 $y$ 看作 $x$ 的函数，方程两边同时对 $x$ 求导（遇 $y$ 乘 $y\'$），或用偏导公式：',
      latex: 'F(x, y) = 0 \\implies \\frac{dy}{dx} = -\\frac{F_x}{F_y}\\quad (F_y \\neq 0)',
      actions: [
        { label: '📈 2D 画笛卡尔叶形线 (隐函数)', cmd: { type: 'open-2d-preset', index: 6 } },
        { label: '🔮 3D 画隐式单叶双曲面', cmd: { type: 'open-3d-preset', index: 6 } }
      ]
    },
    {
      stage: 'high', cat: 'school', name: '显函数与函数本质',
      keys: ['显函数', '什么是函数', '函数的定义', '映射', '一一映射'],
      title: '什么是函数与显函数？',
      body: '**函数**就像一台“加工机器”：每输入一个定义域里的 $x$，都**唯一对应**输出一个 $y = f(x)$（一个 $x$ 不能对应两个不同的 $y$，几何上表现为“竖线检验法”）。\n当 $y$ 被明确写成 $x$ 的解析式（如 $y = 2x+1$）时，就称为**显函数**。',
      latex: 'y = f(x),\\quad x \\in D \\text{（定义域）},\\; y \\in R \\text{（值域）}',
      actions: [{ label: '🔎 体验函数性质体检', cmd: { type: 'open-school', tool: 'analyze' } }]
    },
    {
      stage: 'high', cat: 'school', name: '函数交点与零点',
      keys: ['函数交点', '两函数交点', '曲线交点', '交点', '零点', '零点存在定理', '二分法'],
      title: '两条函数曲线的交点与零点怎么找？',
      body: '• **代数本质**：曲线 $y = f(x)$ 与 $y = g(x)$ 的交点坐标 $(x_0, y_0)$，就是联立方程组解出 **$f(x) = g(x)$**（即求差函数 $h(x) = f(x) - g(x)$ 的**零点**！）。\n• **零点存在定理**：若连续函数在区间端点异号 $f(a)\\cdot f(b) < 0$，则 $(a, b)$ 内至少有一个零点（计算机常用**二分法**不断折半逼近）。\n• **本软件黑科技**：在 2D 视图中添加 2 条及以上函数（支持显函数、隐式圆锥曲线互交），系统会**自动高亮玫红交点圆环并标注精确坐标**，鼠标靠近自动磁吸，点 **「✕ 找交点」** 可跨范围一键框选！',
      latex: '\\begin{cases} y = f(x) \\\\ y = g(x) \\end{cases} \\iff f(x) - g(x) = 0',
      actions: [
        { label: '📈 2D 看抛物线与直线交点', cmd: { type: 'open-2d-preset', index: 0 } },
        { label: '📈 2D 看椭圆与直线求交点', cmd: { type: 'open-2d-preset', index: 8 } }
      ]
    },
    {
      stage: 'high', cat: 'school', name: '反函数',
      keys: ['反函数', '逆函数', 'f^-1'],
      title: '什么是反函数 (Inverse Function)？',
      body: '如果原函数 $y = f(x)$ 是“把 $x$ 变成 $y$”，且一一对应（单调函数必有反函数），那么**反函数 $x = f^{-1}(y)$ 就是倒过来把 $y$ 变回 $x$**！\n• 例子：$y = e^x$ 与 $y = \\ln x$ 互为反函数；$y = \\sin x\\;([-\\frac{\\pi}{2},\\frac{\\pi}{2}])$ 与 $y = \\arcsin x$ 互为反函数。\n• **几何特征**：原函数与反函数的图像关于直线 **$y = x$ 对称**！',
      latex: 'f\\left(f^{-1}(x)\\right) = x,\\quad \\left(f^{-1}\\right)\'(y) = \\frac{1}{f\'(x)}',
      actions: [{ label: '📈 2D 对比 eˣ 与 ln(x)', cmd: { type: 'plot-2d-multi', exprs: ['e^x', 'ln(x)', 'x'] } }]
    },
    {
      stage: 'high', cat: 'school', name: '复合函数',
      keys: ['复合函数', '套娃函数', 'f(g(x))'],
      title: '什么是复合函数 (Composite Function)？',
      body: '把一个函数 $u = g(x)$ 的输出直接塞进另一个函数 $y = f(u)$ 当输入，像“俄罗斯套娃”一样串起来，就是**复合函数 $y = f(g(x))$**！\n• 例子：$y = \\sin(x^2 + 1)$ 是外层 $\\sin(u)$ 与内层 $u = x^2+1$ 复合而成。\n• 求导时必须用**链式法则**：外层求导乘以内层求导！',
      latex: '\\frac{d}{dx} f(g(x)) = f\'(g(x)) \\cdot g\'(x)',
      actions: [{ label: 'd/dx 演练复合函数求导', cmd: { type: 'run-calc', tool: 'deriv', cfg: { expr: 'sin(x² + 1)', v: 'x', order: 1 } } }]
    },
    {
      stage: 'high', cat: 'school', name: '分段函数',
      keys: ['分段函数', '绝对值函数', '符号函数'],
      title: '什么是分段函数 (Piecewise Function)？',
      body: '在不同区间上使用不同解析式的函数叫做**分段函数**，例如绝对值函数 $|x|$ 在 $x<0$ 时等于 $-x$，在 $x\\ge 0$ 时等于 $x$。\n在本软件的 2D 建模中，直接输入 `x<0 ? -x : x²`（或点键盘上的「分段」键）即可画出分段曲线！',
      latex: 'f(x) = \\begin{cases} -x, & x < 0 \\\\ x^2, & x \\ge 0 \\end{cases}',
      actions: [{ label: '📈 2D 演示分段函数', cmd: { type: 'open-2d-preset', index: 1 } }]
    },
    {
      stage: 'high', cat: 'school', name: '定义域与值域',
      keys: ['定义域', '值域', '取值范围'],
      title: '定义域与值域怎么找？',
      body: '**定义域**是自变量 $x$ 允许取值的集合，初高中到高数最核心的四条禁区：\n1. 分母不能为 $0$；\n2. 偶次根号 $\\sqrt{\\Box}$ 里面必须 $\\ge 0$；\n3. 对数 $\\ln(\\Box), \\log_a(\\Box)$ 真数必须 $> 0$；\n4. $\\tan x$ 要求 $x \\neq k\\pi + \\frac{\\pi}{2}$。',
      latex: '\\sqrt{u} \\implies u \\ge 0,\\quad \\ln(u) \\implies u > 0,\\quad \\frac{1}{u} \\implies u \\neq 0',
      actions: [{ label: '🔎 函数性质一键体检', cmd: { type: 'open-school', tool: 'analyze' } }]
    },
    {
      stage: 'high', cat: 'school', name: '奇偶性与单调性',
      keys: ['奇偶性', '奇函数', '偶函数', '单调性', '增函数', '减函数', '周期性'],
      title: '函数的奇偶性、单调性与周期性',
      body: '• **偶函数**：$f(-x) = f(x)$，图像关于 **$y$ 轴对称**（如 $x^2, \\cos x, |x|$）。\n• **奇函数**：$f(-x) = -f(x)$，图像关于**原点中心对称**（如 $x^3, \\sin x$），若在 $0$ 有定义必有 $f(0)=0$。\n• **单调性**：高数中直接看一阶导数符号：$f\'(x)>0$ 单调递增，$f\'(x)<0$ 单调递减！',
      latex: '\\text{偶: } f(-x)=f(x),\\quad \\text{奇: } f(-x)=-f(x)',
      actions: [{ label: '🔎 自动判定函数奇偶性', cmd: { type: 'open-school', tool: 'analyze' } }]
    },
    {
      stage: 'junior', cat: 'junior', name: '二次函数与韦达定理',
      keys: ['二次函数', '韦达定理', '配方法', '判别式', '一元二次', '求根公式', '对称轴'],
      title: '二次函数、配方法与韦达定理',
      body: '对 $y = ax^2 + bx + c\\;(a\\neq 0)$：\n• **配方顶点式**：$y = a(x-h)^2 + k$，对称轴 $x = -\\frac{b}{2a}$，顶点 $(h, k)$。\n• **判别式** $\\Delta = b^2 - 4ac$：$>0$ 两实根，$=0$ 一重根，$<0$ 无实根（有一对共轭复根）。\n• **韦达定理**：$x_1 + x_2 = -\\frac{b}{a},\\; x_1 x_2 = \\frac{c}{a}$。',
      latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
      actions: [
        { label: '⚖ 演练一元二次方程', cmd: { type: 'run-school', tool: 'equation', cfg: { expr: '2x² - 5x - 3 = 0' } } },
        { label: '🔎 二次函数配方体检', cmd: { type: 'run-school', tool: 'analyze', cfg: { expr: 'x² - 4x + 3', x0: '5' } } }
      ]
    },
    {
      stage: 'high', cat: 'school', name: '对勾函数与幂/反比例函数',
      keys: ['对勾函数', '耐克函数', '幂函数', '反比例函数', 'x+a/x', '飘带函数'],
      title: '对勾函数（耐克函数）、幂函数与反比例函数',
      body: '• **对勾函数 $f(x) = x + \\frac{a}{x}\\;(a>0)$**：因第一象限形状像“耐克对勾”得名！它是奇函数，在 $x = \\sqrt{a}$ 处取得极小值 $2\\sqrt{a}$（由均值不等式秒得！），在 $(0, \\sqrt{a}]$ 递减、$[\\sqrt{a}, +\\infty)$ 递增。\n• **反比例函数 $y = \\frac{k}{x}$**：图像是以坐标轴为渐近线的等轴双曲线。\n• **幂函数 $y = x^\\alpha$**：所有幂函数图像在第一象限都必过定点 **$(1, 1)$**！',
      latex: 'f(x) = x + \\frac{a}{x} \\ge 2\\sqrt{a}\\quad (x>0,\\; a>0)',
      actions: [{ label: '📈 2D 画出对勾函数 x + 4/x', cmd: { type: 'plot-2d-expr', expr: 'x + 4/x' } }]
    },
    {
      stage: 'high', cat: 'school', name: '指数与对数函数',
      keys: ['指数函数', '对数函数', '自然对数', 'ln', 'e是什么', '换底公式', '对数'],
      title: '指数函数、对数函数与自然常数 e',
      body: '• **对数的本质**就是“求指数”：$\\log_a b = c \\iff a^c = b$（比如 $\\log_2 8 = 3$ 因为 $2^3=8$）。\n• **自然常数 $e \\approx 2.71828$** 是连续复利极限 $\\lim_{n\\to\\infty}(1+\\frac{1}{n})^n$，神奇之处在于 $(e^x)\' = e^x$，导数等于它自己！\n• **换底公式**：$\\log_a b = \\frac{\\ln b}{\\ln a}$。',
      latex: '\\log_a(MN) = \\log_a M + \\log_a N,\\quad e^{\\ln x} = x',
      actions: [{ label: '🔢 算一下 log(2, 32)', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: 'log(2, 32)', x0: '' } } }]
    },
    {
      stage: 'high', cat: 'school', name: '三角函数与特殊角',
      keys: ['三角函数', '特殊角', '正弦', '余弦', '正切', '弧度', '诱导公式', '双曲函数'],
      title: '三角函数、弧度制与特殊角速查',
      body: '• **弧度与角度换算**：$180^\\circ = \\pi\\text{ rad}$（本软件支持直接打 `°`，如 `sin(30°)`）。\n• **特殊角**：$30^\\circ(\\frac{\\pi}{6})$ 的 $\\sin=\\frac{1}{2},\\cos=\\frac{\\sqrt{3}}{2}$；$45^\\circ(\\frac{\\pi}{4})$ 的 $\\sin=\\cos=\\frac{\\sqrt{2}}{2},\\tan=1$；$60^\\circ(\\frac{\\pi}{3})$ 的 $\\sin=\\frac{\\sqrt{3}}{2},\\cos=\\frac{1}{2}$。\n• **诱导公式口诀**：「奇变偶不变，符号看象限」。',
      latex: '\\sin^{2}\\theta + \\cos^{2}\\theta = 1,\\quad \\sin(2\\theta) = 2\\sin\\theta\\cos\\theta',
      actions: [{ label: '🔢 计算 sin(30°) + √(8)', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: 'sin(30°) + √(8)', x0: '' } } }]
    },
    {
      stage: 'high', cat: 'school', name: '正弦定理与余弦定理',
      keys: ['正弦定理', '余弦定理', '解三角形', '三角形面积', '辅助角公式', '二倍角', '和差化积', '积化和差'],
      title: '解三角形双壁：正弦定理、余弦定理与辅助角公式',
      body: '在任意 $\\triangle ABC$ 中（对边为 $a,b,c$，外接圆半径 $R$）：\n• **正弦定理**（边角互化利器）：$\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R$。\n• **余弦定理**（勾股定理的推广）：$c^2 = a^2 + b^2 - 2ab\\cos C$。\n• **面积公式**：$S = \\frac{1}{2}ab\\sin C$；**辅助角公式**：$a\\sin x + b\\cos x = \\sqrt{a^2+b^2}\\sin(x+\\varphi)$。',
      latex: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R,\\quad c^{2} = a^{2} + b^{2} - 2ab\\cos C',
      actions: [{ label: '📈 2D 画辅助角叠加 sin(x)+cos(x)', cmd: { type: 'plot-2d-expr', expr: 'sin(x) + cos(x)' } }]
    },
    {
      stage: 'high', cat: 'school', name: '集合、逻辑与充要条件',
      keys: ['集合', '子集', '交集', '并集', '补集', '充分条件', '必要条件', '充要条件', '逻辑', '命题', '逆否命题', '德摩根'],
      title: '集合运算与充分/必要/充要条件秒判法',
      body: '• **集合三运算**：交集 $A\\cap B$（共同元素）、并集 $A\\cup B$（全部合并）、补集 $\\complement_U A$。\n• **充分与必要口诀（小推大！）**：\n  - 若 $p \\implies q$，则 $p$ 是 $q$ 的**充分条件**（有 $p$ 就够了），$q$ 是 $p$ 的**必要条件**（没 $q$ 就不行）；\n  - 若 $p \\iff q$，互为**充要条件**。\n  - 例如：“$x > 2$”范围比“$x > 0$”小，小范围能推出大范围，所以 $x>2$ 是 $x>0$ 的**充分不必要条件**！',
      latex: 'A \\subset B \\implies (x\\in A \\text{ 是 } x\\in B \\text{ 的充分不必要条件})',
      actions: [{ label: '📊 演练不等式解集', cmd: { type: 'run-school', tool: 'ineq', cfg: { expr: 'x² - 5x + 6 > 0' } } }]
    },
    {
      stage: 'high', cat: 'school', name: '基本(均值)不等式与柯西不等式',
      keys: ['均值不等式', '基本不等式', '柯西不等式', '一正二定三相等', '算术平均', '几何平均', '绝对值不等式', '最值'],
      title: '基本(均值)不等式 & 柯西不等式',
      body: '• **基本不等式（AM-GM）**：对正数 $a, b > 0$，有 $\\frac{a+b}{2} \\ge \\sqrt{ab}$（当且仅当 $a=b$ 取等号）。\n  使用必查三字诀：**「一正、二定、三相等」**！（积定和最小，和定积最大）。\n• **柯西不等式（向量夹角本质）**：$(a_1^2+a_2^2)(b_1^2+b_2^2) \\ge (a_1b_1+a_2b_2)^2$，当且仅当成比例时取等！',
      latex: '\\frac{a + b}{2} \\ge \\sqrt{ab} \\ge \\frac{2}{\\frac{1}{a}+\\frac{1}{b}}\\quad (a,b>0)',
      actions: [{ label: '📈 2D 验证 x + 4/x 最小值 4', cmd: { type: 'plot-2d-multi', exprs: ['x + 4/x', '4'] } }]
    },
    {
      stage: 'high', cat: 'school', name: '数列、排列组合与复数',
      keys: ['数列', '等差数列', '等比数列', '排列组合', '阶乘', '复数', '虚数', '欧拉公式'],
      title: '数列、排列组合与复数速记',
      body: '• **等差数列**：$S_n = \\frac{n(a_1+a_n)}{2}$；**等比数列**：$S_n = \\frac{a_1(1-q^n)}{1-q}\\;(q\\neq 1)$。\n• **排列与组合**：排列 $A_n^k = \\frac{n!}{(n-k)!}$（看顺序），组合 $C_n^k = \\frac{n!}{k!(n-k)!}$（不看顺序）。\n• **复数**：引入虚数单位 $i^2 = -1$，使负数也能开平方，欧拉公式把指数与三角统一为 $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$。',
      latex: 'C_{n}^{k} = \\frac{n!}{k!(n-k)!},\\quad e^{i\\pi} + 1 = 0',
      actions: [{ label: '🔢 算组合数 C(6,2) + 4!', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: 'C(6, 2) + 4!', x0: '' } } }]
    },
    {
      stage: 'high', cat: 'school', name: '数学归纳法、反证法与二项式定理',
      keys: ['数学归纳法', '反证法', '二项式定理', '杨辉三角', '通项公式'],
      title: '数学归纳法、反证法与二项式定理',
      body: '• **数学归纳法**（多米诺骨牌原理）：① 验证第一块骨牌 $n=1$ 成立（奠基）；② 假设 $n=k$ 成立，推导出 $n=k+1$ 也成立（递推），即可断定对一切正整数都成立！\n• **反证法**：先假设结论不成立，经过严密推导得出矛盾，从而证明原结论必真（如证明 $\\sqrt{2}$ 是无理数）。\n• **二项式定理**：$(a+b)^n$ 展开的第 $k+1$ 项通项为 $T_{k+1} = C_n^k a^{n-k} b^k$。',
      latex: '(a + b)^{n} = \\sum_{k=0}^{n} C_{n}^{k}\\, a^{n-k} b^{k}',
      actions: [{ label: '🧩 展开多项式 (x+1)³', cmd: { type: 'run-school', tool: 'factor', cfg: { expr: '(x+1)^3' } } }]
    },
    {
      stage: 'high', cat: 'school', name: '参数方程与极坐标',
      keys: ['参数方程', '极坐标', '极径', '极角', '心形线', '玫瑰线'],
      title: '什么是参数方程与极坐标？',
      body: '• **参数方程**：引入第三方变量 $t$（常理解为“时间”），分别描述轨迹坐标 $x=x(t), y=y(t)$，轻松表达圆、椭圆、摆线、螺旋线等非单值曲线！\n• **极坐标**：不用 $(x,y)$ 网格，改用“到原点距离 $r$ + 旋转角度 $\\theta$”定位点，画心形线、玫瑰线、圆形区域极其简洁！',
      latex: 'x = r\\cos\\theta,\\quad y = r\\sin\\theta,\\quad r^{2} = x^{2} + y^{2}',
      actions: [{ label: '❤️ 2D 体验极坐标心形线', cmd: { type: 'open-2d-preset', index: 4 } }]
    },
    {
      stage: 'high', cat: 'school', name: '高中导数应用与切线放缩',
      keys: ['高中导数', '切线放缩', 'e^x>=x+1', 'lnx<=x-1', '极值与最值', '切线方程', '含参讨论'],
      title: '高中导数压轴核心：切线、单调极值与切线放缩',
      body: '• **切线方程**：在点 $(x_0, f(x_0))$ 处的切线为 $y - f(x_0) = f\'(x_0)(x - x_0)$（注意区分「在某点处」与「过某点」作切线！）。\n• **单调与极值**：$f\'(x)>0$ 递增，$f\'(x)<0$ 递减；$f\'(x_0)=0$ 且左右变号才是极值点。\n• **两大高考黄金切线放缩**（直接秒杀不等式证明！）：\n  1. $e^x \\ge x + 1$（$x=0$ 取等）；\n  2. $\\ln x \\le x - 1\\;(x>0)$（$x=1$ 取等）。',
      latex: 'e^{x} \\ge x + 1,\\quad \\ln x \\le x - 1\\;(x>0),\\quad y - f(x_0) = f\'(x_0)(x - x_0)',
      actions: [
        { label: '📈 2D 看 eˣ ≥ x+1 切线放缩', cmd: { type: 'open-2d-preset', index: 15 } },
        { label: '📚 进入高中导数专题章', cmd: { type: 'open-study', stage: 'high', chapter: 'high_deriv' } }
      ]
    },

    // ==================== 2. 高中圆锥曲线与解析几何 (stage: 'high') ====================
    {
      stage: 'high', cat: 'geom', name: '圆锥曲线 (总览与统一定义)',
      keys: ['圆锥曲线', '二次曲线', '圆锥截线', 'conic', '什么是圆锥曲线'],
      title: '🔺 什么是圆锥曲线 (Conic Sections)？',
      body: '用一把**平面刀**以不同倾斜角度去切一个**对顶双圆锥**，切出来的截面边缘就是大名鼎鼎的**圆锥曲线**，共四大成员：\n1. **圆**（水平横切，离心率 $e = 0$）；\n2. **椭圆**（斜切且不穿过底面，离心率 $0 < e < 1$）；\n3. **抛物线**（刀面与圆锥母线平行，离心率 $e = 1$）；\n4. **双曲线**（刀面更陡同时切到上下两半圆锥，离心率 $e > 1$）。\n• **统一第二定义**：平面上动点 $P$ 到定点（焦点 $F$）的距离与到定直线（准线 $l$）的距离之比为常数 **$e$（离心率）**！代数上它们全部都是二元二次方程 $Ax^2+Bxy+Cy^2+Dx+Ey+F=0$。',
      latex: '\\frac{|PF|}{d(P, l)} = e:\\quad 0<e<1\\text{（椭圆）},\\; e=1\\text{（抛物线）},\\; e>1\\text{（双曲线）}',
      actions: [
        { label: '📈 2D 画椭圆与直线求交点', cmd: { type: 'open-2d-preset', index: 8 } },
        { label: '📈 2D 画双曲线与渐近线', cmd: { type: 'open-2d-preset', index: 9 } },
        { label: '📈 2D 画圆与抛物线求交点', cmd: { type: 'open-2d-preset', index: 10 } }
      ]
    },
    {
      stage: 'high', cat: 'geom', name: '椭圆 (Ellipse)',
      keys: ['椭圆', '长轴', '短轴', '焦距', '焦点三角形', '椭圆方程'],
      title: '椭圆的定义、标准方程与核心性质',
      body: '• **几何定义**（画椭圆的绳子法）：平面内到两定点（焦点 $F_1, F_2$）的距离**之和**等于定长 $2a\\;(2a > |F_1F_2|=2c)$ 的点的轨迹！\n• **核心三量关系**：$a$ 是半长轴（最大！），$b$ 是半短轴，$c$ 是半焦距，满足 **$a^2 = b^2 + c^2$**。\n• **离心率** $e = \\frac{c}{a} \\in (0, 1)$：$e$ 越接近 $0$ 越圆，$e$ 越接近 $1$ 越扁！\n• **面积公式**：$S = \\pi a b$；行星绕太阳运行轨道就是椭圆（开普勒第一定律）！',
      latex: '\\frac{x^{2}}{a^{2}} + \\frac{y^{2}}{b^{2}} = 1\\quad (a>b>0),\\quad |PF_1| + |PF_2| = 2a',
      actions: [{ label: '📈 2D 绘制椭圆与直线交点', cmd: { type: 'open-2d-preset', index: 8 } }]
    },
    {
      stage: 'high', cat: 'geom', name: '双曲线 (Hyperbola)',
      keys: ['双曲线', '实轴', '虚轴', '双曲线渐近线', '等轴双曲线', '双曲线方程'],
      title: '双曲线的定义、标准方程与渐近线',
      body: '• **几何定义**：平面内到两焦点 $F_1, F_2$ 的距离**之差的绝对值**等于定长 $2a\\;(0 < 2a < 2c)$ 的点的轨迹，由左右（或上下）两支组成！\n• **核心三量关系**：在双曲线里 **$c$ 最大**！满足 **$c^2 = a^2 + b^2$**（注意和椭圆相反！）。\n• **渐近线秒求法**：把标准方程右边的 $1$ 改成 $0$！$\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 0 \\implies y = \\pm\\frac{b}{a}x$。\n• **离心率**：$e = \\frac{c}{a} = \\sqrt{1 + (\\frac{b}{a})^2} > 1$，$e$ 越大开口越宽！',
      latex: '\\frac{x^{2}}{a^{2}} - \\frac{y^{2}}{b^{2}} = 1,\\quad \\left||PF_1| - |PF_2|\\right| = 2a,\\quad y = \\pm\\frac{b}{a}x',
      actions: [{ label: '📈 2D 绘制双曲线与渐近线', cmd: { type: 'open-2d-preset', index: 9 } }]
    },
    {
      stage: 'high', cat: 'geom', name: '抛物线 (标准方程·焦点·准线)',
      keys: ['抛物线', '抛物线标准方程', 'y²=2px', '通径', '焦点弦', '焦半径'],
      title: '抛物线的几何定义、焦点与准线',
      body: '• **几何定义**：平面内到**一个定点（焦点 $F$）**与到**一条定直线（准线 $l$）**距离**相等**的点的轨迹，离心率恒为 **$e = 1$**！\n• **开口向右标准方程**：$y^2 = 2px\\;(p > 0)$：\n  - 焦点 $F(\\frac{p}{2}, 0)$，准线 $x = -\\frac{p}{2}$，**焦半径** $|PF| = x_0 + \\frac{p}{2}$，过焦点垂直对称轴的**通径长** $= 2p$。\n• **光学神奇性质**：从焦点发出的光线经抛物面反射后全部变成**平行光**（手电筒反光碗、卫星锅盖原理！）。初中二次函数 $y=ax^2+bx+c$ 就是开口向上/下的抛物线！',
      latex: 'y^{2} = 2px\\;(p>0):\\quad F\\left(\\frac{p}{2}, 0\\right),\\quad l: x = -\\frac{p}{2},\\quad e = 1',
      actions: [{ label: '📈 2D 绘制圆与抛物线求交点', cmd: { type: 'open-2d-preset', index: 10 } }]
    },
    {
      stage: 'high', cat: 'geom', name: '圆的方程与直线/圆位置关系',
      keys: ['圆的方程', '圆的标准方程', '圆的一般方程', '圆与直线', '相切', '相离', '切线长', '双圆'],
      title: '圆的方程及直线与圆、圆与圆的位置关系',
      body: '• **标准方程**：$(x - a)^2 + (y - b)^2 = r^2$（圆心 $(a,b)$，半径 $r$）。\n• **直线与圆位置关系**（用圆心到直线距离 $d$ 比半径 $r$，比联立 $\\Delta$ 快十倍！）：\n  - $d < r$ **相交**（弦长 $L = 2\\sqrt{r^2 - d^2}$）；\n  - $d = r$ **相切**；$d > r$ **相离**。\n• 在本软件 2D 中选「隐函数」直接输入 `x² + y² = 9` 即可画圆并自动求交点！',
      latex: '(x - a)^{2} + (y - b)^{2} = r^{2},\\quad L_{\\text{弦}} = 2\\sqrt{r^{2} - d^{2}}',
      actions: [{ label: '📈 2D 演示双圆相交求交点', cmd: { type: 'open-2d-preset', index: 11 } }]
    },
    {
      stage: 'high', cat: 'geom', name: '直线方程、斜率与点到直线距离',
      keys: ['直线方程', '斜率', '倾斜角', '点斜式', '截距式', '点到直线距离', '两直线平行', '两直线垂直'],
      title: '直线斜率、位置判定与点到直线距离公式',
      body: '• **斜率**：$k = \\tan\\alpha = \\frac{y_2 - y_1}{x_2 - x_1}$（竖直线 $x=x_0$ 斜率不存在）。\n• **平行与垂直**：$l_1 \\parallel l_2 \\iff k_1 = k_2$（且不重合）；$l_1 \\perp l_2 \\iff k_1 k_2 = -1$。\n• **点 $P(x_0, y_0)$ 到直线 $Ax + By + C = 0$ 的距离**（解析几何最高频公式！）：',
      latex: 'd = \\frac{|Ax_0 + By_0 + C|}{\\sqrt{A^{2} + B^{2}}}',
      actions: [{ label: '📈 去 2D 坐标系画直线与交点', cmd: { type: 'switch-view', view: '2d' } }]
    },
    {
      stage: 'high', cat: 'geom', name: '离心率、焦点与准线速查',
      keys: ['离心率', '焦点', '准线', '准线方程', '第二定义'],
      title: '圆锥曲线三大法宝：离心率 e、焦点与准线',
      body: '记住这张对比表，圆锥曲线不再混淆：\n• **椭圆**：$c^2 = a^2 - b^2$，$e = \\frac{c}{a} \\in (0, 1)$，准线 $x = \\pm\\frac{a^2}{c}$。\n• **双曲线**：$c^2 = a^2 + b^2$，$e = \\frac{c}{a} > 1$，准线 $x = \\pm\\frac{a^2}{c}$，渐近线斜率 $\\pm\\frac{b}{a}$。\n• **抛物线**：$e = 1$，焦点到准线距离 $= p$。\n• 只要看到题目问“动点到焦点距离”，立刻想到**焦半径公式**或用准线把斜线段转化成水平/竖直距离！',
      latex: 'e_{\\text{椭圆}} = \\sqrt{1 - \\frac{b^2}{a^2}} < 1,\\quad e_{\\text{双曲}} = \\sqrt{1 + \\frac{b^2}{a^2}} > 1',
      actions: [{ label: '📈 2D 看双曲线与渐近线', cmd: { type: 'open-2d-preset', index: 9 } }]
    },
    {
      stage: 'high', cat: 'geom', name: '联立方程、弦长公式与点差法',
      keys: ['设而不求', '弦长公式', '弦长', '点差法', '中点弦', '联立'],
      title: '解析几何压轴大招：联立设而不求 & 点差法',
      body: '• **求直线与圆锥曲线交点弦长**（不必硬解复杂求根公式！）：\n  把直线 $y = kx + m$ 代入圆锥曲线，得到关于 $x$ 的一元二次方程 $Ax^2+Bx+C=0$，用韦达定理写出 $x_1+x_2$ 与 $x_1 x_2$，直接套**弦长公式**！\n• **点差法**（专治中点弦斜率）：把交点 $A(x_1,y_1), B(x_2,y_2)$ 代入曲线方程相减，平方差因式分解瞬间得出 $k_{AB} \\cdot k_{OM} = \\mp\\frac{b^2}{a^2}$！',
      latex: '|AB| = \\sqrt{1 + k^{2}}\\,|x_1 - x_2| = \\sqrt{1 + k^{2}}\\cdot\\sqrt{(x_1+x_2)^{2} - 4x_1 x_2}',
      actions: [{ label: '📈 2D 验证椭圆与直线交点', cmd: { type: 'open-2d-preset', index: 8 } }]
    },

    // ==================== 3. 高中立体几何与概率统计 (stage: 'high') ====================
    {
      stage: 'high', cat: 'prob', name: '立体几何基础与体积表面积',
      keys: ['立体几何', '线面垂直', '线面平行', '面面垂直', '二面角', '三垂线', '球的体积', '圆锥体积', '棱锥', '表面积'],
      title: '立体几何核心定理与体积/表面积公式',
      body: '• **线面垂直判定**：一条直线垂直于平面内的**两条相交直线**，则垂直于整个平面！\n• **常用体积公式**：\n  - 柱体 $V = Sh$；锥体（圆锥/棱锥）$V = \\frac{1}{3}Sh$；\n  - 球体体积 $V = \\frac{4}{3}\\pi R^3$，球体表面积 $S = 4\\pi R^2$（注意：球体积对 $R$ 求导正好等于球表面积！）。',
      latex: 'V_{\\text{球}} = \\frac{4}{3}\\pi R^{3},\\quad S_{\\text{球}} = 4\\pi R^{2},\\quad V_{\\text{锥}} = \\frac{1}{3}Sh',
      actions: [{ label: '🧊 3D 看球体三重积分体积模型', cmd: { type: 'open-3d-preset', index: 7 } }]
    },
    {
      stage: 'high', cat: 'prob', name: '空间向量法解立体几何',
      keys: ['空间向量', '法向量', '点到平面距离', '异面直线夹角', '线面角'],
      title: '用空间向量与法向量秒杀立体几何角度与距离',
      body: '建系写出各点坐标后，一切空间角和距离都变成简单的**向量点积**！设平面法向量为 $\\mathbf{n}$：\n• **线面角 $\\theta$**（直线方向向量 $\\mathbf{a}$）：$\\sin\\theta = \\frac{|\\mathbf{a}\\cdot\\mathbf{n}|}{|\\mathbf{a}||\\mathbf{n}|}$（注意是 $\\sin$！）；\n• **二面角 $\\alpha$**（两法向量 $\\mathbf{n}_1, \\mathbf{n}_2$）：$|\\cos\\alpha| = \\frac{|\\mathbf{n}_1\\cdot\\mathbf{n}_2|}{|\\mathbf{n}_1||\\mathbf{n}_2|}$；\n• **点 $P$ 到平面距离**（$A$ 为面上任一点）：$d = \\frac{|\\mathbf{PA}\\cdot\\mathbf{n}|}{|\\mathbf{n}|}$。',
      latex: '\\sin\\theta = \\frac{|\\mathbf{a}\\cdot\\mathbf{n}|}{|\\mathbf{a}||\\mathbf{n}|},\\quad d = \\frac{|\\mathbf{PA}\\cdot\\mathbf{n}|}{|\\mathbf{n}|}',
      actions: [{ label: '🧮 打开线性代数/向量工作台', cmd: { type: 'switch-view', view: 'linalg' } }]
    },
    {
      stage: 'high', cat: 'prob', name: '概率基础与古典概型',
      keys: ['概率', '古典概型', '互斥事件', '独立事件', '几何概型', '样本空间', '随机事件'],
      title: '概率基础：互斥、对立与相互独立',
      body: '• **加法公式**：$P(A\\cup B) = P(A) + P(B) - P(AB)$；若 $A,B$ **互斥**（不能同时发生，$AB=\\emptyset$），则直接相加。\n• **相互独立**（最容易与互斥混淆！）：$A$ 发不发生不影响 $B$ 的概率，等价于 **$P(AB) = P(A)P(B)$**。\n• **对立事件**：$P(\\bar{A}) = 1 - P(A)$（算“至少发生一次”时常用 $1 -$ 一次都不发生！）。',
      latex: 'P(A\\cup B) = P(A)+P(B)-P(AB),\\quad \\text{独立} \\iff P(AB)=P(A)P(B)',
      actions: [{ label: '🔢 算组合数概率 C(6,2)', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: 'C(6, 2)', x0: '' } } }]
    },
    {
      stage: 'high', cat: 'prob', name: '条件概率、全概率与贝叶斯公式',
      keys: ['条件概率', '全概率', '贝叶斯', 'Bayes', '后验概率', '先验概率'],
      title: '条件概率、全概率与大名鼎鼎的贝叶斯公式',
      body: '• **条件概率 $P(A|B)$**：已知事件 $B$ 已经发生的条件下，$A$ 发生的概率（把样本空间缩小到了 $B$！）。\n• **全概率公式**：按原因 $B_1, B_2, \\dots$ 分类求和，“由因推果”。\n• **贝叶斯公式（Bayes）**：反过来 **“由果溯因”**——看到检测结果呈阳性（果 $B$），倒推真的患病（因 $A_i$）的**后验概率**！在医疗诊断、垃圾邮件过滤和 AI 机器学习中无处不在！',
      latex: 'P(A_i \\mid B) = \\frac{P(A_i)\\,P(B \\mid A_i)}{\\sum_j P(A_j)\\,P(B \\mid A_j)}',
      actions: [{ label: '🎯 去知识库刷题练条件概率', cmd: { type: 'open-study', stage: 'high', subTab: 'practice' } }]
    },
    {
      stage: 'high', cat: 'prob', name: '数学期望、方差与标准差',
      keys: ['期望', '数学期望', '方差', '标准差', '协方差', '相关系数', '均值', '中位数', '众数'],
      title: '数学期望 E(X)、方差 D(X) 与标准差',
      body: '• **数学期望 $E(X)$**：随机变量长期重复试验的**加权平均值**（重心），具有完美线性性质 $E(aX+b)=aE(X)+b$。\n• **方差 $D(X)$**：衡量数据偏离平均值的**波动/离散程度**（风险大小），记住平方缩放：$D(aX+b) = a^2 D(X)$！\n• **标准差** $\\sigma = \\sqrt{D(X)}$，与原数据量纲一致。计算方差最省力公式：',
      latex: 'D(X) = E\\left[(X - E(X))^{2}\\right] = E(X^{2}) - \\left[E(X)\\right]^{2}',
      actions: [{ label: '🔢 用科学计算器算均值方差', cmd: { type: 'open-school', tool: 'eval' } }]
    },
    {
      stage: 'high', cat: 'prob', name: '高中常见分布 (二项·超几何·正态 3σ)',
      keys: ['正态分布', '高斯分布', '二项分布', '超几何分布', '概率密度', '分布函数', '3σ'],
      title: '高中核心分布：二项分布、超几何分布与正态分布 3σ',
      body: '• **二项分布 $X\\sim B(n,p)$**（**有放回**独立重复试验）：$P(X=k)=C_n^k p^k(1-p)^{n-k}$，期望 $E(X)=np$，方差 $D(X)=np(1-p)$。\n• **超几何分布 $H(N,M,n)$**（**不放回**抽样，总数 $N$ 中含 $M$ 个次品抽 $n$ 个）：$P(X=k)=\\frac{C_M^k C_{N-M}^{n-k}}{C_N^n}$，期望 $E(X)=n\\frac{M}{N}$。\n• **正态分布 $X\\sim N(\\mu, \\sigma^2)$**：对称轴 $x=\\mu$，**$3\\sigma$ 原则**：约 $68.3\\%$ 落在 $\\mu\\pm\\sigma$，**$95.4\\%$ 落在 $\\mu\\pm 2\\sigma$**，$99.7\\%$ 落在 $\\mu\\pm 3\\sigma$！',
      latex: 'f(x) = \\frac{1}{\\sqrt{2\\pi}\\sigma} e^{-\\frac{(x-\\mu)^{2}}{2\\sigma^{2}}},\\quad E(X_{\\text{超几何}})=n\\frac{M}{N}',
      actions: [{ label: '📈 2D 绘制标准正态钟形曲线', cmd: { type: 'plot-2d-expr', expr: 'e^(-x²/2)/√(2π)' } }]
    },
    {
      stage: 'high', cat: 'prob', name: '一元线性回归与相关系数',
      keys: ['线性回归', '回归直线', '相关系数', '残差', '决定系数', '样本中心'],
      title: '一元线性回归方程与相关性检验',
      body: '• **经验回归直线 $\\hat{y} = \\hat{b}x + \\hat{a}$**：用最小二乘法使残差平方和 $\\sum(y_i - \\hat{y}_i)^2$ 最小，**必过样本中心点 $(\\bar{x}, \\bar{y})$**！\n• **相关系数 $r \\in [-1, 1]$**：$|r|$ 越接近 $1$，线性相关性越强；$r>0$ 正相关，$r<0$ 负相关。\n• **决定系数 $R^2$**：越接近 $1$ 说明回归模型拟合效果越好。',
      latex: '\\hat{b} = \\frac{\\sum (x_i-\\bar{x})(y_i-\\bar{y})}{\\sum (x_i-\\bar{x})^{2}},\\quad \\hat{a} = \\bar{y} - \\hat{b}\\bar{x}',
      actions: [{ label: '📚 进入高中概率统计章节', cmd: { type: 'open-study', stage: 'high', chapter: 'high_prob' } }]
    },

    // ==================== 4. 大学高等数学 / 微积分与大学概率拓展 (stage: 'calc') ====================
    {
      stage: 'calc', cat: 'calc', name: '泊松分布、大数定律与中心极限定理（大学拓展）',
      keys: ['泊松分布', '大数定律', '中心极限定理', 'CLT', '均匀分布', '指数分布', '假设检验', '置信区间'],
      title: '大学概率拓展：泊松分布、大数定律与中心极限定理',
      body: '• **泊松分布 $X\\sim P(\\lambda)$**：描述单位时间/空间内稀有事件发生次数，$P(X=k)=\\frac{\\lambda^k e^{-\\lambda}}{k!}$，且 **$E(X)=D(X)=\\lambda$**（当 $n$ 很大、$p$ 很小时可近似二项分布 $\\lambda=np$）。\n• **大数定律**：独立同分布随机变量样本均值 $\\bar{X}_n$ 依概率收敛于数学期望 $\\mu$（频率稳定于概率的严格证明）。\n• **中心极限定理 (CLT)**：大量独立同分布随机变量之和标准化后趋近于标准正态分布 $N(0,1)$！',
      latex: 'P(X=k)=\\frac{\\lambda^{k}e^{-\\lambda}}{k!},\\quad \\frac{\\sum_{i=1}^{n} X_i - n\\mu}{\\sqrt{n}\\sigma} \\xrightarrow{d} N(0, 1)',
      actions: [{ label: '📈 2D 绘制标准正态钟形曲线', cmd: { type: 'plot-2d-expr', expr: 'e^(-x²/2)/√(2π)' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '高数从头学路线',
      keys: ['怎么学高数', '从头学', '学习路线', '高数入门', '目录', '自学高数'],
      title: '🗺 高等数学零基础 5 步学习路线',
      body: '**第 1 步（地基）**：复习初高中函数性质、圆锥曲线、三角与指对数（在「📚 知识与刷题 → 🎒 初高中」系统热身）。\n**第 2 步（核心大门）**：理解**极限**与**连续**，掌握洛必达法则与等价无穷小。\n**第 3 步（变化率）**：掌握**导数**（链式/乘除法则）、**微分**与中值定理，看懂极值、拐点与曲率。\n**第 4 步（累积量）**：攻克**不定积分**（凑微分、分部积分）与**定积分**（牛顿-莱布尼茨公式、旋转体体积）。\n**第 5 步（升维 3D）**：进入下册**偏导数、梯度、二重/三重积分、级数与微分方程**，配合本软件 3D 立体建模直观理解！',
      actions: [
        { label: '🎒 先复习初高中知识与公式', cmd: { type: 'open-study', stage: 'high' } },
        { label: '🎓 进入大学高数知识库', cmd: { type: 'open-study', stage: 'calc' } }
      ]
    },
    {
      stage: 'calc', cat: 'calc', name: '极限与无穷小',
      keys: ['极限', '无穷小', '等价无穷小', 'ε-δ', '趋近', '重要极限'],
      title: '什么是极限与无穷小？',
      body: '**极限 $\\lim_{x\\to a} f(x) = L$** 关心的是“$x$ 无限靠近 $a$（但不等于 $a$）时，$f(x)$ 无限逼近哪个值”，并不要求 $f(a)$ 本身有定义（比如 $\\frac{\\sin x}{x}$ 在 $x=0$ 无定义，但极限是 $1$）。\n**无穷小**是指极限为 $0$ 的变量（不是“很小的常数”！）。$x\\to 0$ 时必背等价无穷小：$\\sin x \\sim x,\\; \\tan x \\sim x,\\; e^x-1 \\sim x,\\; \\ln(1+x) \\sim x,\\; 1-\\cos x \\sim \\frac{1}{2}x^2$。',
      latex: '\\lim_{x\\to 0} \\frac{\\sin x}{x} = 1,\\quad \\lim_{x\\to \\infty} \\left(1 + \\frac{1}{x}\\right)^{x} = e',
      actions: [{ label: 'lim 演练洛必达极限', cmd: { type: 'run-calc', tool: 'limit', cfg: { expr: '(sin(x)-x)/x³', v: 'x', target: '0', dir: 'both' } } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '连续与间断点',
      keys: ['连续', '间断点', '可去间断点', '跳跃间断点', '无穷间断点'],
      title: '什么是函数连续与间断点？',
      body: '直观上“一笔画完不断开”就是**连续**，严格定义三要素：① $f(x_0)$ 有定义；② 极限存在；③ **极限值等于函数值** $\\lim_{x\\to x_0}f(x) = f(x_0)$。\n不连续的点叫**间断点**：左右极限相等但 $\\neq f(x_0)$ 叫**可去间断点**；左右极限存在但不相等叫**跳跃间断点**（如 $\\frac{|x|}{x}$）；极限为无穷叫**无穷间断点**（如 $\\frac{1}{x}$）。',
      latex: '\\lim_{x\\to x_0^{-}} f(x) = \\lim_{x\\to x_0^{+}} f(x) = f(x_0)',
      actions: [{ label: 'lim 检测 |x|/x 跳跃间断', cmd: { type: 'run-calc', tool: 'limit', cfg: { expr: 'abs(x)/x', v: 'x', target: '0', dir: 'both' } } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '导数与微分',
      keys: ['导数', '微分', '切线斜率', '瞬时变化率', '可导', '可微'],
      title: '导数与微分的几何与物理含义',
      body: '• **导数 $f\'(x_0)$**：物理上是**瞬时速度/变化率**，几何上是曲线在 $x_0$ 处的**切线斜率**。\n• **微分 $dy = f\'(x)\\,dx$**：是用切线的线性增量去近似曲线真实增量 $\\Delta y$（“以直代曲”的核心思想！）。\n• 关系：一元函数中 **可导 $\\iff$ 可微**，且可导必连续，但连续不一定可导（如 $|x|$ 在 $0$ 处有尖角不可导）。',
      latex: 'f\'(x_0) = \\lim_{\\Delta x\\to 0}\\frac{f(x_0+\\Delta x)-f(x_0)}{\\Delta x},\\quad dy = f\'(x)\\,dx',
      actions: [{ label: 'd/dx 去体验分步求导', cmd: { type: 'open-calc', tool: 'deriv' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '高阶导数与莱布尼茨公式',
      keys: ['高阶导数', '莱布尼茨公式', 'n阶导数', '二阶导数'],
      title: '高阶导数与乘积 n 阶求导的莱布尼茨公式',
      body: '对导函数再次求导得到二阶导 $f\'\'(x)$（物理上是**加速度**，几何上决定曲线**凹凸性**），继续求导即 $n$ 阶导数 $f^{(n)}(x)$。\n求两个函数乘积 $u(x)v(x)$ 的 $n$ 阶导数，形式与二项式定理完全一致，这就是**莱布尼茨公式**：',
      latex: '(uv)^{(n)} = \\sum_{k=0}^{n} C_{n}^{k}\\, u^{(n-k)} v^{(k)}',
      actions: [{ label: 'd/dx 演练高阶符号求导', cmd: { type: 'run-calc', tool: 'deriv', cfg: { expr: 'x²×e^x', v: 'x', order: 2 } } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '驻点、极值、拐点与凹凸性',
      keys: ['驻点', '极值', '拐点', '凹凸性', '渐近线', '单调区间'],
      title: '驻点、极值、拐点与渐近线怎么区分？',
      body: '• **驻点**：满足 $f\'(x_0) = 0$ 的点（切线水平），极值点常出现在驻点或不可导点，但驻点不一定是极值（如 $x^3$ 在 $0$ 点）。\n• **凹凸性**：$f\'\'(x) > 0$ 曲线向上凹（像笑脸碗口朝上）；$f\'\'(x) < 0$ 向下凸。\n• **拐点**：**凹凸性发生改变的分界点**（通常 $f\'\'(x_0) = 0$ 且左右 $f\'\'$ 变号）！\n• **渐近线**：曲线无限靠近却永不相交的直线（水平/铅直/斜渐近线）。',
      latex: 'f\'(x_0)=0\\;\\&\\;f\'\'(x_0)>0 \\implies \\text{极小值};\\quad f\'\'(x_0)\\text{ 变号} \\implies \\text{拐点}',
      actions: [{ label: '📈 2D 看 x³-3x 极值与拐点', cmd: { type: 'plot-2d-expr', expr: 'x³ - 3x' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '曲率与曲率圆',
      keys: ['曲率', '曲率半径', '曲率圆', '弯曲程度'],
      title: '什么是曲率 K 与曲率半径 R？',
      body: '**曲率 $K$** 用来精确量化一条曲线在某一点的**“转弯急剧程度”**（单位弧长上切线转过的角度 $|d\\alpha/ds|$）：\n• 直线的曲率处处为 $0$；半径为 $R$ 的圆处处曲率为 $K = \\frac{1}{R}$（圆越小弯得越急！）。\n• 与曲线在某点相切且曲率相同的圆叫**曲率圆**，它的半径 $R = \\frac{1}{K}$ 叫曲率半径（铁路弯道与过山车设计核心指标！）。',
      latex: 'K = \\frac{|y\'\'|}{(1 + y\'^{2})^{3/2}},\\quad R = \\frac{1}{K}',
      actions: [{ label: 'd/dx 计算曲线二阶导', cmd: { type: 'open-calc', tool: 'deriv' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '中值定理与洛必达法则',
      keys: ['中值定理', '罗尔', '拉格朗日', '柯西中值', '洛必达'],
      title: '三大中值定理与洛必达法则',
      body: '• **拉格朗日中值定理**：开车两小时平均时速 80km/h，途中必然至少有一瞬间车速正好是 80km/h（几何上：必有一点切线平行于两端点连线！）。\n• **洛必达法则**：专治 $\\frac{0}{0}$、$\\frac{\\infty}{\\infty}$ 型极限——分子分母**分别求导**后再取极限！',
      latex: '\\frac{f(b)-f(a)}{b-a} = f\'(\\xi),\\quad \\lim \\frac{f(x)}{g(x)} = \\lim \\frac{f\'(x)}{g\'(x)}',
      actions: [{ label: 'lim 演练洛必达法则', cmd: { type: 'run-calc', tool: 'limit', cfg: { expr: '(sin(x)-x)/x³', v: 'x', target: '0', dir: 'both' } } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '不定积分与定积分',
      keys: ['不定积分', '定积分', '原函数', '牛顿莱布尼茨', '牛顿-莱布尼茨', '黎曼和', '分部积分', '凑微分', '换元积分'],
      title: '不定积分 vs 定积分 & 积分两大绝招',
      body: '• **不定积分 $\\int f(x)dx = F(x) + C$**：求导的逆运算，结果是一族**函数**。\n• **定积分 $\\int_a^b f(x)dx$**：把曲边梯形切成无穷细小矩形求和（黎曼和），结果是一个**数值**（有正负的面积），通过**牛顿-莱布尼茨公式** $F(b)-F(a)$ 计算！\n• **两大技巧**：① 凑微分（第一换元）；② **分部积分**口诀 **「反对幂指三」**（靠前选 $u$）。',
      latex: '\\int_{a}^{b} f(x)\\,dx = F(b) - F(a),\\quad \\int u\\,dv = uv - \\int v\\,du',
      actions: [
        { label: '∫ 演练分部积分 x·eˣ', cmd: { type: 'run-calc', tool: 'indefinite', cfg: { expr: 'x×e^x', v: 'x' } } },
        { label: '∫ₐᵇ 体验可视化定积分', cmd: { type: 'open-calc', tool: 'definite' } }
      ]
    },
    {
      stage: 'calc', cat: 'calc', name: '变限积分与微积分基本定理',
      keys: ['变限积分', '变上限积分', '积分上限函数', '微积分基本定理'],
      title: '变限积分求导公式与微积分基本定理',
      body: '把定积分的上限换成变量 $x$，就构造出**积分上限函数** $\\Phi(x) = \\int_a^x f(t)\\,dt$。微积分基本定理告诉我们：**积分后再求导，正好还原出被积函数本身 $\\Phi\'(x) = f(x)$**（微分与积分互为逆运算！）。\n当上下限都是 $x$ 的函数时，套用链式法则（注意：求导变量 $x$ 不能留在被积函数里，要先换元提出来！）：',
      latex: '\\frac{d}{dx} \\int_{\\alpha(x)}^{\\beta(x)} f(t)\\,dt = f(\\beta(x))\\beta\'(x) - f(\\alpha(x))\\alpha\'(x)',
      actions: [{ label: '∫ₐᵇ 打开定积分计算', cmd: { type: 'open-calc', tool: 'definite' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '弧长与旋转体体积 (微元法)',
      keys: ['弧长', '旋转体', '旋转体体积', '侧面积', '微元法', '圆盘法', '柱壳法'],
      title: '定积分几何应用：曲线弧长与旋转体体积',
      body: '掌握**微元法**（先切一片算小微元，再积分累加），所有几何公式不用死背：\n• **平面曲线弧长**：把小弧段看成勾股斜边 $ds = \\sqrt{dx^2+dy^2} = \\sqrt{1+y\'^2}\\,dx$；\n• **绕 $x$ 轴旋转体体积（圆盘法）**：切片是半径 $|f(x)|$ 的薄圆盘，$dV = \\pi f(x)^2\\,dx$；\n• **绕 $y$ 轴旋转体体积（柱壳法）**：套娃圆筒展开，$dV = 2\\pi x |f(x)|\\,dx$！',
      latex: 's = \\int_{a}^{b}\\sqrt{1 + y\'^{2}}\\,dx,\\quad V_x = \\pi\\int_{a}^{b} [f(x)]^{2}\\,dx',
      actions: [{ label: '∫ₐᵇ 算旋转体定积分', cmd: { type: 'open-calc', tool: 'definite' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '广义积分 (反常积分)',
      keys: ['广义积分', '反常积分', '无穷限积分', '瑕积分'],
      title: '什么是广义积分（反常积分）？',
      body: '当积分区间延伸到**无穷远**（如 $\\int_0^{+\\infty} e^{-x}dx$）或被积函数在区间内出现**无穷大瑕点**（如 $\\int_0^1 \\frac{1}{\\sqrt{x}}dx$）时，称为广义积分，定义为普通定积分取极限。若极限有限则称**收敛**，否则**发散**。\n本软件定积分上下限直接支持输入 `∞` 和 `-∞`！',
      latex: '\\int_{0}^{+\\infty} e^{-x}\\,dx = \\lim_{t\\to +\\infty} \\left[-e^{-x}\\right]_{0}^{t} = 1',
      actions: [{ label: '∫ₐᵇ 算 ∫₀^∞ e⁻ˣ dx', cmd: { type: 'run-calc', tool: 'definite', cfg: { expr: 'e^(-x)', v: 'x', low: '0', high: '∞' } } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '空间解析几何与二次曲面',
      keys: ['二次曲面', '椭球面', '单叶双曲面', '双叶双曲面', '马鞍面', '双曲抛物面', '旋转抛物面', '锥面', '空间平面', '空间直线'],
      title: '空间平面、直线与五大经典 3D 二次曲面',
      body: '三维空间解析几何是高数下册重积分的绘图基础：\n• **空间平面**：$Ax + By + Cz + D = 0$（法向量 $(A,B,C)$）；\n• **五大经典二次曲面**：\n  1. 椭球面 $\\frac{x^2}{a^2}+\\frac{y^2}{b^2}+\\frac{z^2}{c^2}=1$；\n  2. 旋转抛物面（碗）$z = x^2+y^2$；\n  3. **双曲抛物面（马鞍面）** $z = x^2 - y^2$；\n  4. **单叶双曲面（冷却塔）** $x^2+y^2-z^2=1$；\n  5. 圆锥面 $z^2 = x^2 + y^2$。',
      latex: '\\text{马鞍面: } z = \\frac{x^{2}-y^{2}}{3},\\quad \\text{单叶双曲面: } x^{2}+y^{2}-z^{2}=1',
      actions: [
        { label: '🧊 3D 看马鞍面曲面', cmd: { type: 'open-3d-preset', index: 1 } },
        { label: '🔮 3D 看单叶双曲面', cmd: { type: 'open-3d-preset', index: 6 } }
      ]
    },
    {
      stage: 'calc', cat: 'calc', name: '偏导数、全微分与梯度',
      keys: ['偏导', '全微分', '方向导数', '梯度', '海森', '拉格朗日乘数'],
      title: '多元微积分：偏导数、全微分、梯度与拉格朗日乘数法',
      body: '• **偏导数 $\\frac{\\partial f}{\\partial x}$**：固定 $y, z$ 当常数，只沿 $x$ 轴切开曲面看斜率。\n• **梯度 $\\nabla f = (f_x, f_y, f_z)$**：指向函数爬坡**最陡的方向**。\n• **拉格朗日乘数法**：求约束条件 $\\varphi(x,y)=0$ 下的条件极值，构造 $L = f + \\lambda\\varphi$ 令各偏导为 $0$（几何上即等高线与约束曲线相切，梯度共线！）。',
      latex: 'df = \\frac{\\partial f}{\\partial x}dx + \\frac{\\partial f}{\\partial y}dy,\\quad \\nabla f = \\lambda \\nabla\\varphi',
      actions: [{ label: '∂ 打开偏导与海森矩阵', cmd: { type: 'open-calc', tool: 'partial' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '多元函数极值与 AC-B² 判别法',
      keys: ['多元极值', '二元极值', '鞍点', 'AC-B', '海森判别', '条件极值'],
      title: '二元函数极值判定与鞍点（AC - B² 法则）',
      body: '求 $z = f(x, y)$ 的无条件极值：先令一阶偏导 $f_x = 0, f_y = 0$ 找到驻点，再算二阶偏导 $A = f_{xx},\\; B = f_{xy},\\; C = f_{yy}$（即海森矩阵行列式 $\\det(H) = AC - B^2$）：\n1. **$AC - B^2 > 0$**：是极值点！（$A > 0$ 极小值，$A < 0$ 极大值）；\n2. **$AC - B^2 < 0$**：不是极值，而是像马鞍一样一方向上翘一方向下弯的**鞍点 (Saddle Point)**！\n3. **$AC - B^2 = 0$**：判别失效，需结合定义进一步考察。',
      latex: '\\det(H) = AC - B^{2} = f_{xx}f_{yy} - f_{xy}^{2}',
      actions: [
        { label: '∂ 自动求偏导与海森矩阵', cmd: { type: 'open-calc', tool: 'partial' } },
        { label: '🧊 3D 观察马鞍面鞍点', cmd: { type: 'open-3d-preset', index: 1 } }
      ]
    },
    {
      stage: 'calc', cat: 'calc', name: '二重积分',
      keys: ['二重积分', '曲顶柱体', '极坐标积分', 'X型', 'Y型'],
      title: '∬ 二重积分几何意义与积分顺序',
      body: '几何上表示底面为平面区域 $D$、顶面为 $z=f(x,y)$ 的**曲顶柱体体积**。\n• **直角坐标**支持 X-型（`dy dx`）和 Y-型（`dx dy`）；\n• 区域呈圆形/扇形时果断换**极坐标** $d\\sigma = r\\,dr\\,d\\theta$（别漏雅可比 $r$！）。',
      latex: '\\iint_{D} f(x,y)\\,dx\\,dy = \\iint_{D} f(r\\cos\\theta, r\\sin\\theta)\\,r\\,dr\\,d\\theta',
      actions: [
        { label: '∬ 打开二重积分编辑器', cmd: { type: 'open-calc', tool: 'double' } },
        { label: '🧊 3D 看曲顶柱体模型', cmd: { type: 'open-3d-preset', index: 8 } }
      ]
    },
    {
      stage: 'calc', cat: 'calc', name: '三重积分',
      keys: ['三重积分', '球坐标', '柱坐标', '雅可比', 'dV'],
      title: '∭ 三重积分与三大坐标系选择',
      body: '把三维空间体 $\\Omega$ 切成无数微元小块 $dV$ 累加（密度 $f=1$ 时就是三维体积）：\n• **直角坐标** $dz\\,dy\\,dx$：长方体、四面体；\n• **柱面坐标** $r\\,dz\\,dr\\,d\\theta$：圆柱、圆锥、旋转抛物面；\n• **球面坐标** $\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$：球体、半球体、球壳！',
      latex: '\\iiint_{\\Omega} f\\,dV = \\int_{\\theta_1}^{\\theta_2}d\\theta \\int_{\\varphi_1}^{\\varphi_2}d\\varphi \\int_{\\rho_1}^{\\rho_2} f\\cdot \\rho^{2}\\sin\\varphi\\,d\\rho',
      actions: [
        { label: '∭ 打开三重积分填槽编辑器', cmd: { type: 'open-calc', tool: 'triple' } },
        { label: '🧊 3D 看球体区域 Ω', cmd: { type: 'open-3d-preset', index: 7 } }
      ]
    },
    {
      stage: 'calc', cat: 'calc', name: '曲线/曲面积分与格林/高斯公式',
      keys: ['曲线积分', '曲面积分', '格林公式', '高斯公式', '斯托克斯', '散度', '旋度', '通量', '环流'],
      title: '场论三大巅峰公式：格林、高斯与斯托克斯',
      body: '它们本质上是牛顿-莱布尼茨公式向高维的推广（“边界积分 = 内部导数积分”）：\n• **格林公式 (2D)**：把闭曲线积分转为区域二重积分；\n• **高斯公式 (3D)**：闭合曲面通量 = 内部**散度 $\\nabla\\cdot\\mathbf{F}$** 的三重积分；\n• **斯托克斯公式 (3D)**：空间闭曲线环流 = 曲面内部**旋度 $\\nabla\\times\\mathbf{F}$** 的通量！',
      latex: '\\oiint_{\\Sigma} \\mathbf{F}\\cdot d\\mathbf{S} = \\iiint_{\\Omega} (\\nabla \\cdot \\mathbf{F})\\,dV',
      actions: [{ label: '∇ 去算三维散度与旋度', cmd: { type: 'open-calc', tool: 'vecfield' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '级数、泰勒展开与麦克劳林',
      keys: ['级数', '无穷级数', '泰勒', '麦克劳林', '泰勒展开', '泰勒级数'],
      title: '无穷级数与泰勒/麦克劳林展开',
      body: '• **无穷级数 $\\sum_{n=1}^\\infty a_n$**：前 $n$ 项部分和有极限则**收敛**（如 $\\sum \\frac{1}{2^n}=1$），调和级数 $\\sum \\frac{1}{n}$ **发散**。\n• **泰勒展开**：用无限项多项式精确逼近任意光滑函数（计算机算 $\\sin x, e^x$ 的核心原理！）。在 $x_0=0$ 处展开特称**麦克劳林级数**。',
      latex: 'f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(x_0)}{n!}(x-x_0)^{n}',
      actions: [{ label: 'Σ 演练 sin(x) 泰勒展开', cmd: { type: 'run-calc', tool: 'taylor', cfg: { expr: 'sin(x)', v: 'x', center: '0', order: 5 } } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '幂级数、收敛半径与判别法',
      keys: ['幂级数', '收敛半径', '收敛域', '收敛', '发散', '比值判别', '根值判别', '达朗贝尔', '莱布尼茨', '阿贝尔'],
      title: '级数审敛法与幂级数收敛半径 R',
      body: '• **正项级数判别**：比值法（达朗贝尔 $\\rho=\\lim\\frac{u_{n+1}}{u_n}$）与根值法：$<1$ 收敛，$>1$ 发散！\n• **交错级数**：莱布尼茨判别（通项单调递减趋于 $0$ 即收敛）。\n• **幂级数 $\\sum a_n x^n$ 收敛半径**：求 $R = \\lim_{n\\to\\infty}\\left|\\frac{a_n}{a_{n+1}}\\right|$，在 $(-R, R)$ 内绝对收敛，端点 $x=\\pm R$ 需单独检验！',
      latex: 'R = \\lim_{n\\to\\infty} \\left|\\frac{a_n}{a_{n+1}}\\right|,\\quad |x - x_0| < R',
      actions: [{ label: 'Σ 去泰勒/幂级数展开', cmd: { type: 'open-calc', tool: 'taylor' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '傅里叶变换与拉普拉斯变换',
      keys: ['傅里叶', '傅里叶变换', '傅里叶级数', '拉普拉斯变换', '拉氏变换', '频域', '时域', '卷积', 'FFT'],
      title: '傅里叶变换 & 拉普拉斯变换（工科灵魂）',
      body: '• **傅里叶级数/变换**：把任意复杂波形（声音、图像、心电图）拆解成不同频率正弦/余弦波的叠加，实现**时域 $\\leftrightarrow$ 频域**自由切换！\n• **拉普拉斯变换**：加上衰减因子 $e^{-st}$，神奇地把难解的**微分方程变成简单的代数多项式方程**，解完再逆变换回来，是自动控制与电路分析的必备神器！',
      latex: 'F(\\omega) = \\int_{-\\infty}^{+\\infty} f(t)e^{-i\\omega t}\\,dt,\\quad L\\{f\\}(s) = \\int_{0}^{+\\infty} f(t)e^{-st}\\,dt',
      actions: [{ label: 'ODE 体验阻尼振动方程', cmd: { type: 'open-calc', tool: 'ode' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '常微分方程 (ODE)',
      keys: ['微分方程', 'ODE', '通解', '特解', '特征方程', '分离变量', '齐次方程'],
      title: '什么是常微分方程 (ODE)？',
      body: '含有未知函数及其导数（$y\', y\'\'$）的方程叫**微分方程**，用来描述自然界“变化率与当前状态的关系”（如弹簧振动、人口增长、放射性衰变）。\n不含初始条件解出含任意常数 $C$ 的叫**通解**，代入初值定出 $C$ 的叫**特解**。二阶常系数齐次方程通过求解**特征方程** $ar^2+br+c=0$ 一步搞定！',
      latex: 'ay\'\' + by\' + cy = 0 \\implies ar^{2} + br + c = 0',
      actions: [{ label: 'ODE 演练阻尼振动方程', cmd: { type: 'open-calc', tool: 'ode' } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '基本积分速查与华里士(点火)公式',
      keys: ['点火公式', '华里士公式', 'Wallis', '基本积分表', '三角代换', '区间再现'],
      title: '定积分速算神器：点火公式 (Wallis) 与区间再现',
      body: '• **华里士（点火）公式** $\\int_0^{\\pi/2} \\sin^n x\\,dx = \\int_0^{\\pi/2} \\cos^n x\\,dx$：\n  - $n$ 为**奇数**：从 $\\frac{n-1}{n}$ 隔 $2$ 往下连乘到 $\\frac{2}{3} \\times 1$；\n  - $n$ 为**偶数**：从 $\\frac{n-1}{n}$ 隔 $2$ 往下连乘到 $\\frac{1}{2} \\times \\frac{\\pi}{2}$！\n• **区间再现公式**：$\\int_a^b f(x)\\,dx = \\int_a^b f(a+b-x)\\,dx$，两式相加秒杀 $\\int_0^{\\pi/2} \\frac{\\sin x}{\\sin x+\\cos x}dx = \\frac{\\pi}{4}$！',
      latex: '\\int_{0}^{\\pi/2}\\sin^{n}x\\,dx = \\begin{cases} \\frac{n-1}{n}\\cdot\\frac{n-3}{n-2}\\cdots\\frac{1}{2}\\cdot\\frac{\\pi}{2}, & n\\text{ 为偶} \\\\ \\frac{n-1}{n}\\cdot\\frac{n-3}{n-2}\\cdots\\frac{2}{3}\\cdot 1, & n\\text{ 为奇} \\end{cases}',
      actions: [{ label: '∫ₐᵇ 用计算器验证 ∫₀^(π/2) sin⁴x dx', cmd: { type: 'run-calc', tool: 'definite', cfg: { expr: 'sin(x)^4', v: 'x', low: '0', high: 'π/2' } } }]
    },
    {
      stage: 'calc', cat: 'calc', name: '水平、铅直与斜渐近线求法',
      keys: ['渐近线', '斜渐近线', '水平渐近线', '铅直渐近线'],
      title: '曲线三类渐近线完整判定流程',
      body: '1. **铅直渐近线 $x = x_0$**：找无定义点，若 $\\lim_{x\\to x_0^\\pm} f(x) = \\infty$ 则存在；\n2. **水平渐近线 $y = A$**：计算 $\\lim_{x\\to \\pm\\infty} f(x) = A$（有限常数）；\n3. **斜渐近线 $y = kx + b$**：若某侧无水平渐近线，先算 $k = \\lim_{x\\to \\infty} \\frac{f(x)}{x}\\;(\\neq 0)$，再算 $b = \\lim_{x\\to \\infty} [f(x) - kx]$！',
      latex: 'k = \\lim_{x\\to\\infty}\\frac{f(x)}{x},\\quad b = \\lim_{x\\to\\infty}\\left[f(x) - kx\\right]',
      actions: [{ label: '📈 2D 看 (x²+1)/x 斜渐近线 y=x', cmd: { type: 'plot-2d-multi', exprs: ['(x^2 + 1)/x', 'x'] } }]
    },

    // ==================== 5. 大学线性代数 (stage: 'linalg') ====================
    {
      stage: 'linalg', cat: 'linalg', name: '向量、点积与叉积',
      keys: ['向量', '内积', '点积', '外积', '叉积'],
      title: '向量、点积（内积）与叉积（外积）',
      body: '• **点积 $\\mathbf{a}\\cdot\\mathbf{b} = |a||b|\\cos\\theta$**：结果是一个**标量**，衡量两向量的同向程度；点积为 $0 \\iff$ 两向量**垂直（正交）**！\n• **叉积 $\\mathbf{a}\\times\\mathbf{b}$**（仅三维空间）：结果是一个**同时垂直于 $\\mathbf{a},\\mathbf{b}$ 的新向量**，长度等于二者围成的平行四边形面积！',
      latex: '\\mathbf{a}\\cdot\\mathbf{b} = \\sum a_i b_i = 0 \\iff \\mathbf{a} \\perp \\mathbf{b}',
      actions: [{ label: '⊥ 体验施密特正交化', cmd: { type: 'run-linalg', op: 'gs' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '线性相关与线性无关',
      keys: ['线性相关', '线性无关', '极大无关组', '基', '维数', '向量空间'],
      title: '什么是线性相关与线性无关？',
      body: '直观理解：一组向量里，如果**有某个向量是“多余的”**（能由其他向量缩放相加拼出来），就叫**线性相关**；如果谁都替代不了谁、各自指向独立的新维度，就叫**线性无关**！\n判定绝招：把向量按列排成矩阵 $A$ 化行最简形，**满列秩 ($\\rank(A)=n$) $\\iff$ 线性无关**！',
      latex: 'k_1\\boldsymbol{\\alpha}_1 + \\cdots + k_n\\boldsymbol{\\alpha}_n = \\mathbf{0} \\implies \\text{仅有全零解 } k_i = 0',
      actions: [{ label: '📐 用 RREF 判定秩与相关性', cmd: { type: 'run-linalg', op: 'rref' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '矩阵与线性变换',
      keys: ['矩阵', '线性变换', '矩阵乘法', '转置', '初等变换'],
      title: '矩阵的本质：空间的线性变换！',
      body: '别把矩阵只当成数字表格！一个 $2\\times 2$ 或 $3\\times 3$ 矩阵本质上是一台**空间变形机器**（旋转、拉伸、错切、反射）：它的每一列，就是原来的单位基向量 $\\mathbf{e}_1, \\mathbf{e}_2, \\mathbf{e}_3$ 变换后的新位置！\n矩阵乘法 $AB$ 就是“先做变换 $B$，再做变换 $A$”，所以一般 $AB \\neq BA$。',
      latex: 'A = \\begin{bmatrix} | & | \\\\ A\\mathbf{e}_1 & A\\mathbf{e}_2 \\\\ | & | \\end{bmatrix}',
      actions: [{ label: '🧮 打开线性代数工作台', cmd: { type: 'switch-view', view: 'linalg' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '行列式、秩与逆矩阵',
      keys: ['行列式', '矩阵的秩', '逆矩阵', '求逆', '伴随矩阵', '奇异矩阵', 'RREF', '满秩'],
      title: '行列式 det(A)、矩阵的秩与逆矩阵 A⁻¹',
      body: '• **行列式 $\\det(A)$**：几何上是线性变换把单位正方形/立方体的**面积或体积缩放的倍数**（负号表示空间翻转镜像）；$\\det(A)=0$ 说明空间被压扁降维了，不可逆！\n• **矩阵的秩 $\\rank(A)$**：变换后空间的真实维度（化行最简形后的非零行数）。\n• **逆矩阵 $A^{-1}$**：把空间还原回去的“撤销操作”，用增广矩阵 $[A\\mid E] \\to [E\\mid A^{-1}]$ 一步步算出！',
      latex: '\\det(A) \\neq 0 \\iff \\rank(A)=n \\iff A^{-1}\\text{ 存在}',
      actions: [
        { label: '📏 演示行列式分步计算', cmd: { type: 'run-linalg', op: 'det' } },
        { label: '🔄 演示初等行变换求逆', cmd: { type: 'run-linalg', op: 'inv' } }
      ]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '克拉默法则 (Cramer)',
      keys: ['克拉默', '克莱姆', 'Cramer'],
      title: '克拉默法则 (Cramer\'s Rule)',
      body: '对于未知数个数与方程个数相同的 $n$ 阶线性方程组 $A\\mathbf{x} = \\mathbf{b}$，只要系数行列式 **$D = \\det(A) \\neq 0$**，方程组必有**唯一解**：把第 $j$ 列替换成常数列 $\\mathbf{b}$ 得到行列式 $D_j$，则 $x_j = \\frac{D_j}{D}$！\n（适合 2~3 阶理论证明与手算；高阶数值求解更推荐高斯消元 RREF）。',
      latex: 'x_j = \\frac{D_j}{D}\\quad (D = \\det(A) \\neq 0)',
      actions: [{ label: '🎯 用高斯消元解 Ax=b', cmd: { type: 'run-linalg', op: 'solve' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '线性方程组解的判定',
      keys: ['线性方程组', '基础解系', '自由变量', 'Ax=b', '增广矩阵', '齐次线性方程组'],
      title: 'Ax = b 什么时候无解、唯一解或无穷多解？',
      body: '把增广矩阵 $[A\\mid b]$ 化为行最简形，比较系数矩阵秩 $R(A)$ 与增广矩阵秩 $R(A\\mid b)$：\n1. $R(A) < R(A\\mid b)$：出现矛盾行 $0 = c \\neq 0$ → **无解**；\n2. $R(A) = R(A\\mid b) = n$：无自由变量 → **唯一解**；\n3. $R(A) = R(A\\mid b) < n$：有 $n - R(A)$ 个自由变量 → **无穷多解（特解 + 齐次基础解系）**！',
      latex: '\\mathbf{x} = \\boldsymbol{\\eta}^{*} + k_1\\boldsymbol{\\xi}_1 + \\cdots + k_s\\boldsymbol{\\xi}_s',
      actions: [{ label: '🎯 演示解线性方程组 Ax=b', cmd: { type: 'run-linalg', op: 'solve' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '四大基本子空间 (列/零/行空间)',
      keys: ['子空间', '零空间', '核空间', '列空间', '行空间', '秩零度定理', 'nullspace', '像空间'],
      title: '矩阵的四大基本子空间与秩-零度定理',
      body: '对任意 $m\\times n$ 矩阵 $A$（设秩为 $r$）：\n• **列空间 $C(A)$**：$A$ 所有列向量的线性组合（即 $A\\mathbf{x}$ 能到达的全部输出空间），维数 $= r$；\n• **零空间（核空间）$N(A)$**：齐次方程 $A\\mathbf{x}=\\mathbf{0}$ 的全部解，即被 $A$ 压扁成原点的向量集合，维数 $= n - r$！\n• **秩-零度定理**（维数守恒定律）：',
      latex: '\\dim C(A) + \\dim N(A) = r + (n - r) = n',
      actions: [{ label: '📐 求 RREF 找主元列与零空间', cmd: { type: 'run-linalg', op: 'rref' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '施密特正交化与正交矩阵',
      keys: ['施密特', '正交化', 'Gram-Schmidt', '正交矩阵', '正交投影', '标准正交基'],
      title: '施密特正交化 (Gram-Schmidt) 与正交矩阵',
      body: '• **施密特正交化**：把一组歪斜的线性无关向量，通过依次减去“在前驱方向上的投影”，改造为两两垂直的**标准正交基**！\n• **正交矩阵 $Q$**：每一列都是单位长度且两两垂直，满足 **$Q^T Q = E \\implies Q^{-1} = Q^T$**（求逆直接转置即可！）。几何上它只做**刚体旋转或镜像**，绝不拉伸长度和角度！',
      latex: '\\boldsymbol{\\beta}_2 = \\boldsymbol{\\alpha}_2 - \\frac{\\boldsymbol{\\alpha}_2\\cdot\\boldsymbol{\\beta}_1}{\\boldsymbol{\\beta}_1\\cdot\\boldsymbol{\\beta}_1}\\boldsymbol{\\beta}_1,\\quad Q^{T}Q = E',
      actions: [{ label: '⊥ 演练施密特正交化分步', cmd: { type: 'run-linalg', op: 'gs' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '特征值、特征向量与对角化',
      keys: ['特征值', '特征向量', '对角化', '相似矩阵', '特征多项式'],
      title: '✨ 特征值与特征向量的几何直观',
      body: '矩阵 $A$ 作用在向量上通常既旋转又拉伸，而**特征向量 $\\mathbf{v}$ 是方向丝毫不变的“定海神针轴”**，仅按比例伸缩了 $\\lambda$ 倍（即特征值）！\n若 $n$ 阶矩阵有 $n$ 个线性无关特征向量，就可**相似对角化 $P^{-1}AP = \\Lambda$**，算矩阵高次幂 $A^{100} = P\\Lambda^{100}P^{-1}$ 瞬间变简单！',
      latex: 'A\\mathbf{v} = \\lambda\\mathbf{v} \\iff \\det(\\lambda E - A) = 0',
      actions: [{ label: '✨ 演示特征值分步求解', cmd: { type: 'run-linalg', op: 'eigen' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '矩阵分解 (LU / QR / SVD 奇异值分解)',
      keys: ['矩阵分解', 'SVD', '奇异值', '奇异值分解', 'LU分解', 'QR分解', 'Cholesky', '主成分分析', 'PCA'],
      title: '三大王牌矩阵分解：LU、QR 与奇异值分解 (SVD)',
      body: '• **LU 分解**：把 $A$ 拆成下三角 $L \\times$ 上三角 $U$，相当于把高斯消元过程存下来，换右边 $\\mathbf{b}$ 秒解方程！\n• **QR 分解**：$A = QR$（正交矩阵 $\\times$ 上三角矩阵），就是施密特正交化的矩阵形式，数值极稳！\n• **奇异值分解 (SVD)**（适用**任意 $m\\times n$ 矩阵**的终极分解！）：$A = U\\Sigma V^T$。几何本质是任何线性变换都能拆成 **「旋转 $V^T$ → 沿坐标轴按奇异值缩放 $\\Sigma$ → 再旋转 $U$」**，是图像压缩、推荐系统与 PCA 降维的核心引擎！',
      latex: 'A_{m\\times n} = U_{m\\times m}\\, \\Sigma_{m\\times n}\\, V_{n\\times n}^{T}',
      actions: [{ label: '✨ 先掌握特征值与正交分解', cmd: { type: 'run-linalg', op: 'eigen' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '二次型、规范形与正定矩阵',
      keys: ['二次型', '正定矩阵', '正定', '负定', '惯性定理', '顺序主子式', '标准形'],
      title: '二次型与正定矩阵判定',
      body: '• **二次型**：纯二次齐次多项式 $f(\\mathbf{x}) = \\mathbf{x}^T A \\mathbf{x}$（其中 $A$ 为对称矩阵），例如椭圆方程 $ax^2+2bxy+cy^2=1$ 就是一个二元二次型！通过正交变换旋转坐标系可消去交叉项 $xy$，化为只剩平方项的**标准形**。\n• **正定矩阵**：对一切非零向量 $\\mathbf{x}$ 恒有 $\\mathbf{x}^T A \\mathbf{x} > 0$（几何上像开口朝上的立体碗，有唯一全局极小值！）。\n• **两大判定**：① 所有特征值 $\\lambda_i > 0$；② 所有**顺序主子式** $\\Delta_1, \\Delta_2, \\dots, \\Delta_n > 0$！',
      latex: 'f(\\mathbf{x}) = \\mathbf{x}^{T} A \\mathbf{x} > 0\\;(\\forall \\mathbf{x}\\neq\\mathbf{0}) \\iff \\lambda_i > 0',
      actions: [{ label: '✨ 求矩阵特征值判正定', cmd: { type: 'run-linalg', op: 'eigen' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '最小二乘法 (AᵀAx = Aᵀb)',
      keys: ['最小二乘法', '最小二乘', '正规方程', '超定方程组', '伪逆'],
      title: '方程太多无精确解怎么办？最小二乘法！',
      body: '现实测量中方程数往往远大于未知数（超定方程组 $A\\mathbf{x}=\\mathbf{b}$ 无精确解，即 $\\mathbf{b}$ 不在列空间 $C(A)$ 里）。\n**最小二乘法**寻找使误差平方和 $\\|A\\mathbf{x} - \\mathbf{b}\\|^2$ **最小**的最优近似解 $\\hat{\\mathbf{x}}$！\n几何上就是把 $\\mathbf{b}$ **垂直投影**到列空间 $C(A)$，误差向量垂直于列空间，两边左乘 $A^T$ 立刻得到大名鼎鼎的**正规方程**：',
      latex: 'A^{T} A \\hat{\\mathbf{x}} = A^{T} \\mathbf{b} \\implies \\hat{\\mathbf{x}} = (A^{T} A)^{-1} A^{T} \\mathbf{b}',
      actions: [{ label: '🧮 打开矩阵工作台', cmd: { type: 'switch-view', view: 'linalg' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '内积空间与柯西-施瓦茨不等式',
      keys: ['内积空间', '欧氏空间', '范数', '模长', '柯西施瓦茨', '度量矩阵'],
      title: '内积空间、范数与柯西-施瓦茨不等式',
      body: '把三维几何中“点积”的对称性、线性性、正定性抽象出来，就定义了任意维度（甚至函数空间 $\\int f(x)g(x)dx$！）上的**内积**和**范数（长度）** $\\|\\mathbf{u}\\| = \\sqrt{\\mathbf{u}\\cdot\\mathbf{u}}$。\n任何内积空间都成立最核心的**柯西-施瓦茨不等式**（保证夹角余弦 $|\\cos\\theta|\\le 1$ 合理定义！）：',
      latex: '|\\mathbf{u}\\cdot\\mathbf{v}| \\le \\|\\mathbf{u}\\|\\cdot\\|\\mathbf{v}\\|',
      actions: [{ label: '⊥ 去体验标准正交化', cmd: { type: 'run-linalg', op: 'gs' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '初等矩阵与「左行右列」定理',
      keys: ['初等矩阵', '左行右列', '矩阵等价', '倍加矩阵', '对换矩阵'],
      title: '初等矩阵的本质与「左行右列」黄金法则',
      body: '对单位矩阵 $E$ 做**一次**初等变换得到的矩阵叫**初等矩阵**（共三类：倍乘 $E_i(k)$、对换 $E_{ij}$、倍加 $E_{ij}(k)$），它们全部可逆！\n• **左行右列定理**：对 $A$ 做一次初等**行**变换 $\\iff$ **左乘**对应初等矩阵 $PA$；做一次初等**列**变换 $\\iff$ **右乘** $AQ$。\n• **逆矩阵口诀**：$E_i(k)^{-1} = E_i(\\frac{1}{k})$，$E_{ij}^{-1} = E_{ij}$，$E_{ij}(k)^{-1} = E_{ij}(-k)$！',
      latex: 'PAQ = \\begin{bmatrix} E_r & O \\\\ O & O \\end{bmatrix},\\quad E_{ij}(k)^{-1} = E_{ij}(-k)',
      actions: [{ label: '🔄 演练初等行变换求逆', cmd: { type: 'run-linalg', op: 'inv' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '伴随矩阵 A* 性质与矩阵秩不等式',
      keys: ['伴随矩阵性质', 'A*', '秩不等式', '西尔维斯特', 'Frobenius', 'AB=0'],
      title: '考研线代必背：伴随矩阵 A* 与秩不等式',
      body: '• **伴随矩阵 $A^*$（$n\\ge 2$ 阶）核心公式**：\n  1. $|A^*| = |A|^{n-1}$；2. $(A^*)^{-1} = (A^{-1})^* = \\frac{1}{|A|}A$；3. $(kA)^* = k^{n-1}A^*$；\n  4. 秩关系：$R(A)=n \\implies R(A^*)=n$；$R(A)=n-1 \\implies R(A^*)=1$；$R(A)<n-1 \\implies R(A^*)=0$！\n• **高频秩不等式**：$R(AB)\\le \\min\\{R(A), R(B)\\}$；若 $AB=O$ 则 $R(A)+R(B)\\le n$；$R(A^TA)=R(A)$！',
      latex: '|A^{*}| = |A|^{n-1},\\quad (kA)^{*} = k^{n-1}A^{*},\\quad AB=O \\implies R(A)+R(B)\\le n',
      actions: [{ label: '📏 演练矩阵行列式与求逆', cmd: { type: 'run-linalg', op: 'inv' } }]
    },
    {
      stage: 'linalg', cat: 'linalg', name: '实对称矩阵正交对角化与惯性定理',
      keys: ['实对称矩阵', '正交对角化', '惯性指数', '正惯性指数', '负惯性指数', '合同矩阵', '配方法'],
      title: '实对称矩阵正交对角化与二次型惯性定理',
      body: '• **实对称矩阵 ($A^T=A$) 两大奇迹**：① 特征值全为实数，不同特征值的特征向量必正交；② 必存在正交矩阵 $Q$ 使 **$Q^T A Q = Q^{-1} A Q = \\Lambda$**（既是相似也是合同！）。\n• **惯性定理**：无论用配方法还是正交变换化二次型为标准形，正平方项个数（**正惯性指数 $p$**）与负平方项个数（**负惯性指数 $q$**）唯一确定！两实对称矩阵合同 $\\iff$ 正负惯性指数完全相同！',
      latex: 'Q^{T}AQ = \\Lambda,\\quad p + q = R(A),\\quad \\text{正定} \\iff p = n',
      actions: [{ label: '✨ 演练实对称阵特征值分解', cmd: { type: 'run-linalg', op: 'eigen' } }]
    }
  ];

  // =========================================================================
  // 26 4-STAGE INTERACTIVE TEACHING QUIZZES (初中 / 高中 / 高等数学 / 线性代数)
  // =========================================================================
  const QUIZZES = [
    // ---- 初中专属小测 (stage: 'junior') ----
    {
      stage: 'junior', cat: 'junior', level: '初中·方程',
      q: '解分式方程 $\\frac{2}{x-1} = \\frac{x+1}{x-1}$ 时，去分母解得 $x=1$，最终结论应该是？',
      opts: ['A. 原方程的解是 x = 1', 'B. x = 1 是增根，原方程无解', 'C. 原方程有无穷多解', 'D. 原方程的解是 x = -1'],
      ans: 1,
      explain: '选 B！把 $x=1$ 代入最简公分母 $x-1$ 得 $0$，分母不能为 $0$，故 $x=1$ 是**增根**，原分式方程无解！',
      action: { label: '⚖ 演练分式方程求解', cmd: { type: 'run-school', tool: 'equation', cfg: { expr: '2/(x - 1) = 1/(x - 2)' } } }
    },
    {
      stage: 'junior', cat: 'junior', level: '初中·二次函数',
      q: '二次函数 $f(x) = x^2 - 4x + 3$ 的顶点坐标和最小值是？',
      opts: ['A. 顶点 (2, -1)，最小值 -1', 'B. 顶点 (-2, 1)，最小值 1', 'C. 顶点 (2, 3)，最小值 3', 'D. 顶点 (4, -1)，最大值 -1'],
      ans: 0,
      explain: '选 A！配方得 $f(x) = (x - 2)^2 - 1$，开口向上，对称轴 $x=2$，顶点 $(2, -1)$，最小值 $-1$。',
      action: { label: '🔎 一键函数体检验证', cmd: { type: 'run-school', tool: 'analyze', cfg: { expr: 'x² - 4x + 3', x0: '2' } } }
    },
    {
      stage: 'junior', cat: 'junior', level: '初中·函数交点',
      q: '想精确求出抛物线 $y = x^2 - 2x - 3$ 与直线 $y = x - 1$ 的交点横坐标，本质上是解哪个方程？',
      opts: ['A. (x²-2x-3) + (x-1) = 0', 'B. x² - 2x - 3 = x - 1', 'C. 2x - 2 = 1', 'D. (x²-2x-3)(x-1) = 0'],
      ans: 1,
      explain: '选 B！两曲线交点同时满足两个方程，联立令 $y$ 相等即 $x^2 - 2x - 3 = x - 1 \\implies x^2 - 3x - 2 = 0$。',
      action: { label: '📈 2D 立即查看自动高亮交点', cmd: { type: 'open-2d-preset', index: 0 } }
    },
    {
      stage: 'junior', cat: 'junior', level: '初中·几何',
      q: '下列条件中，**不能**判定两个一般三角形全等的是？',
      opts: ['A. SSS（三边对应相等）', 'B. SAS（两边及夹角对应相等）', 'C. SSA（两边及其中一边的对角相等）', 'D. AAS（两角及其中一角的对边相等）'],
      ans: 2,
      explain: '选 C！**SSA**（边边角）与 **AAA**（角角角）都不能保证一般三角形全等；直角三角形的斜边和直角边（HL）才可以！',
      action: { label: '📚 复习全等与特殊四边形', cmd: { type: 'open-study', stage: 'junior', chapter: 'jr_quad' } }
    },
    {
      stage: 'junior', cat: 'junior', level: '初中·圆',
      q: '在 $\\odot O$ 中，直径 $AB$ 所对的圆周角 $\\angle ACB$ 的度数恒等于？',
      opts: ['A. 45°', 'B. 60°', 'C. 90°', 'D. 180°'],
      ans: 2,
      explain: '选 C！半圆（直径）所对圆心角为 $180^\\circ$，同弧所对圆周角等于圆心角的一半，故恒为 **$90^\\circ$**！',
      action: { label: '📚 复习初中圆的核心定理', cmd: { type: 'open-study', stage: 'junior', chapter: 'jr_geom' } }
    },
    {
      stage: 'junior', cat: 'junior', level: '初中·统计',
      q: '一组数据 $3, 7, 5, 3, 9$ 的「中位数」和「众数」分别是？',
      opts: ['A. 中位数 5，众数 3', 'B. 中位数 3，众数 5', 'C. 中位数 5，众数 5', 'D. 中位数 7，众数 3'],
      ans: 0,
      explain: '选 A！先从小到大排序为 $3, 3, 5, 7, 9$，正中间第 $3$ 个数是中位数 **$5$**；出现次数最多（2 次）的数是众数 **$3$**！',
      action: { label: '📚 进入初中统计与概率', cmd: { type: 'open-study', stage: 'junior', chapter: 'jr_trig' } }
    },

    // ---- 高中专属小测 (stage: 'high') ----
    {
      stage: 'high', cat: 'geom', level: '高中·圆锥曲线',
      q: '圆锥曲线的离心率 $e$ 决定曲线类型，当 **$e > 1$** 时，它表示哪种曲线？',
      opts: ['A. 圆', 'B. 椭圆', 'C. 抛物线', 'D. 双曲线'],
      ans: 3,
      explain: '选 D！记住离心率谱系：$e=0$ 是圆，$0<e<1$ 是椭圆，$e=1$ 是抛物线，**$e>1$ 是双曲线**！',
      action: { label: '📈 2D 看双曲线与渐近线', cmd: { type: 'open-2d-preset', index: 9 } }
    },
    {
      stage: 'high', cat: 'geom', level: '高中·圆锥曲线',
      q: '椭圆 $\\frac{x^2}{9} + \\frac{y^2}{4} = 1$ 上任意一点 $P$ 到两个焦点 $F_1, F_2$ 的距离之和 $|PF_1| + |PF_2|$ 等于？',
      opts: ['A. 3', 'B. 4', 'C. 6', 'D. 9'],
      ans: 2,
      explain: '选 C！这里 $a^2 = 9 \\implies a = 3$，根据椭圆第一定义，到两焦点距离之和恒为 **$2a = 6$**！',
      action: { label: '📈 2D 画该椭圆并与直线求交点', cmd: { type: 'open-2d-preset', index: 8 } }
    },
    {
      stage: 'high', cat: 'school', level: '高中·基本不等式',
      q: '已知 $x > 0$，利用基本(均值)不等式求对勾函数 $f(x) = x + \\frac{4}{x}$ 的最小值是？',
      opts: ['A. 2', 'B. 4（在 x = 2 处取得）', 'C. 8（在 x = 4 处取得）', 'D. 无最小值'],
      ans: 1,
      explain: '选 B！由 $x + \\frac{4}{x} \\ge 2\\sqrt{x \\cdot \\frac{4}{x}} = 4$，当且仅当 $x = \\frac{4}{x} \\implies x = 2$ 时取等号，最小值为 $4$！',
      action: { label: '📈 2D 验证 x + 4/x 与 y = 4 相切', cmd: { type: 'plot-2d-multi', exprs: ['x + 4/x', '4'] } }
    },
    {
      stage: 'high', cat: 'school', level: '高中·导数应用',
      q: '曲线 $y = e^x$ 在点 $(0, 1)$ 处的切线方程是？（也是高考高频切线放缩！）',
      opts: ['A. y = x', 'B. y = x + 1', 'C. y = 2x + 1', 'D. y = e·x + 1'],
      ans: 1,
      explain: '选 B！$y\' = e^x$，在 $x=0$ 处斜率 $k = e^0 = 1$，切线方程 $y - 1 = 1\\cdot(x - 0) \\implies y = x + 1$，且恒有 $e^x \\ge x + 1$！',
      action: { label: '📈 2D 验证 eˣ 与切线 y=x+1', cmd: { type: 'open-2d-preset', index: 15 } }
    },
    {
      stage: 'high', cat: 'school', level: '高中·反函数',
      q: '函数 $y = e^x$ 和它的反函数 $y = \\ln x$ 的图像关于哪条直线对称？',
      opts: ['A. x 轴', 'B. y 轴', 'C. 直线 y = x', 'D. 直线 y = -x'],
      ans: 2,
      explain: '选 C！任何互为反函数的两个函数（把 $(x,y)$ 对调为 $(y,x)$），图像必然关于一三象限角平分线 $y = x$ 对称！',
      action: { label: '📈 2D 画出对称效果', cmd: { type: 'plot-2d-multi', exprs: ['e^x', 'ln(x)', 'x'] } }
    },
    {
      stage: 'high', cat: 'school', level: '高中·三角函数',
      q: '函数 $y = 2\\sin\\left(3x + \\frac{\\pi}{4}\\right)$ 的最小正周期 $T$ 等于？',
      opts: ['A. 2π', 'B. π/3', 'C. 2π/3', 'D. 6π'],
      ans: 2,
      explain: '选 C！正弦型函数 $y = A\\sin(\\omega x + \\varphi)$ 的最小正周期为 $T = \\frac{2\\pi}{|\\omega|} = \\frac{2\\pi}{3}$。',
      action: { label: '📈 2D 画 2sin(3x + π/4)', cmd: { type: 'plot-2d-expr', expr: '2*sin(3*x + pi/4)' } }
    },
    {
      stage: 'high', cat: 'prob', level: '高中·概率统计',
      q: '已知事件 $A$ 与 $B$ **相互独立**，且 $P(A)=0.4,\\; P(B)=0.5$，那么两事件同时发生的概率 $P(AB)$ 是？',
      opts: ['A. 0.9', 'B. 0.2', 'C. 0', 'D. 0.1'],
      ans: 1,
      explain: '选 B！**相互独立**等价于 $P(AB) = P(A)P(B) = 0.4 \\times 0.5 = 0.2$（注意不要和“互斥 $P(AB)=0$”搞混！）。',
      action: { label: '📖 复习概率与贝叶斯公式', cmd: { type: 'ask-self', q: '什么是贝叶斯公式？' } }
    },
    {
      stage: 'high', cat: 'prob', level: '高中·正态分布',
      q: '若随机变量 $X \\sim N(\\mu, \\sigma^2)$，按正态分布 $3\\sigma$ 原则，落在区间 $(\\mu - 2\\sigma, \\mu + 2\\sigma)$ 内的概率约为？',
      opts: ['A. 68.3%', 'B. 95.4%', 'C. 99.7%', 'D. 50.0%'],
      ans: 1,
      explain: '选 B！牢记 $3\\sigma$ 三组数字：$\\pm 1\\sigma \\approx 68.3\\%$，**$\\pm 2\\sigma \\approx 95.4\\%$**，$\\pm 3\\sigma \\approx 99.7\\%$！',
      action: { label: '📈 2D 看标准正态钟形曲线', cmd: { type: 'plot-2d-expr', expr: 'e^(-x²/2)/√(2π)' } }
    },

    // ---- 大学高等数学小测 (stage: 'calc') ----
    {
      stage: 'calc', cat: 'calc', level: '高数·隐函数',
      q: '下列方程中，哪一个属于典型的「隐函数」方程？',
      opts: ['A. y = 2x + 3', 'B. x² + y² - 4 = 0', 'C. y = sin(x)', 'D. y = x² - 4x + 3'],
      ans: 1,
      explain: '选 B！在 $x^2 + y^2 - 4 = 0$ 中，$y$ 没有被单独解出在等号左侧，隐函数求导法则为 $\\frac{dy}{dx} = -\\frac{F_x}{F_y} = -\\frac{x}{y}$。',
      action: { label: '📈 去 2D 看看隐函数曲线', cmd: { type: 'open-2d-preset', index: 6 } }
    },
    {
      stage: 'calc', cat: 'calc', level: '高数·不定积分',
      q: '计算不定积分 $\\int x \\cdot e^x\\,dx$ 时，按分部积分「反对幂指三」口诀，应优先选谁作 $u$？',
      opts: ['A. 选 u = eˣ，dv = x dx', 'B. 选 u = x，dv = eˣ dx', 'C. 无法用分部积分', 'D. 直接把两项原函数相乘'],
      ans: 1,
      explain: '选 B！「反对幂指三」中幂函数 $x$ 排在指数函数 $e^x$ 前面，令 $u = x$ 求导一次即变成常数 $1$，轻松算出 $xe^x - e^x + C$！',
      action: { label: '∫ 查看完整分步推导', cmd: { type: 'run-calc', tool: 'indefinite', cfg: { expr: 'x×e^x', v: 'x' } } }
    },
    {
      stage: 'calc', cat: 'calc', level: '高数·三重积分',
      q: '在球面坐标系下计算三重积分 $\\iiint_\\Omega f\\,dV$，体积微元 $dV$ 必须乘上哪个雅可比因子？',
      opts: ['A. r', 'B. ρ', 'C. ρ² sin φ', 'D. ρ cos φ'],
      ans: 2,
      explain: '选 C！球面坐标变换的雅可比行列式为 $J = \\rho^2\\sin\\varphi$，所以 $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$（柱坐标才是 $r$）。',
      action: { label: '∭ 打开球坐标三重积分', cmd: { type: 'open-calc', tool: 'triple' } }
    },
    {
      stage: 'calc', cat: 'calc', level: '高数·微分学',
      q: '以下关于「拐点」的说法，哪一项是正确的？',
      opts: ['A. 拐点就是函数的极大值点', 'B. 拐点是曲线凹凸性发生改变的分界点', 'C. 只要 f\'\'(x₀)=0 就一定是拐点', 'D. 拐点处导数一定为 0'],
      ans: 1,
      explain: '选 B！拐点定义是凹凸性改变的点（两侧二阶导异号）；例如 $y=x^4$ 在 $0$ 点虽然 $f\'\'(0)=0$，但两侧二阶导恒正，所以不是拐点！',
      action: { label: '📈 2D 看 x³-3x 拐点(0,0)', cmd: { type: 'plot-2d-expr', expr: 'x³ - 3x' } }
    },
    {
      stage: 'calc', cat: 'calc', level: '高数·极限',
      q: '重要极限 $\\lim_{x\\to 0} \\frac{\\sin x - x}{x^3}$ 属于什么未定式，极限值是多少？',
      opts: ['A. 0/0 型，极限为 0', 'B. 0/0 型，极限为 -1/6', 'C. ∞/∞ 型，极限为 1', 'D. 极限不存在'],
      ans: 1,
      explain: '选 B！这是经典的 $0/0$ 型未定式，用泰勒展开 $\\sin x = x - \\frac{x^3}{6} + o(x^3)$ 或连续洛必达求导可得 $-\\frac{1}{6}$！',
      action: { label: 'lim 查看洛必达逐步求导', cmd: { type: 'run-calc', tool: 'limit', cfg: { expr: '(sin(x)-x)/x³', v: 'x', target: '0', dir: 'both' } } }
    },
    {
      stage: 'calc', cat: 'calc', level: '高数·定积分',
      q: '利用华里士（点火）公式计算 $\\int_0^{\\pi/2} \\sin^4 x\\,dx$ 等于？',
      opts: ['A. 3π/16', 'B. 3π/8', 'C. 2/3', 'D. π/4'],
      ans: 0,
      explain: '选 A！$n=4$ 为偶数：$\\frac{3}{4} \\times \\frac{1}{2} \\times \\frac{\\pi}{2} = \\frac{3\\pi}{16}$！',
      action: { label: '∫ₐᵇ 立即用计算器验算', cmd: { type: 'run-calc', tool: 'definite', cfg: { expr: 'sin(x)^4', v: 'x', low: '0', high: 'π/2' } } }
    },

    // ---- 大学线性代数小测 (stage: 'linalg') ----
    {
      stage: 'linalg', cat: 'linalg', level: '线代·行列式',
      q: '一个 $2\\times 2$ 矩阵的行列式 $\\det(A) = 0$，在几何上意味着什么？',
      opts: ['A. 图形旋转了 90°', 'B. 平面被压扁成直线或点，面积缩为 0（矩阵不可逆）', 'C. 图形面积不变', 'D. 矩阵一定是零矩阵'],
      ans: 1,
      explain: '选 B！$|\\det(A)|$ 是线性变换的面积缩放倍数，为 $0$ 说明原本的二维平面被压缩降维，信息丢失，因此不存在逆矩阵！',
      action: { label: '📏 打开行列式分步计算', cmd: { type: 'run-linalg', op: 'det' } }
    },
    {
      stage: 'linalg', cat: 'linalg', level: '线代·特征值',
      q: '矩阵 $A$ 的特征向量 $\\mathbf{v}$ 经过线性变换 $A\\mathbf{v}$ 后会发生什么？',
      opts: ['A. 必然旋转 45°', 'B. 方向保持在同一条直线上，仅伸缩 λ 倍', 'C. 必然变成零向量', 'D. 长度一定不变'],
      ans: 1,
      explain: '选 B！由 $A\\mathbf{v} = \\lambda\\mathbf{v}$ 可知，特征向量是线性变换下方向保持不变的特殊轴！',
      action: { label: '✨ 查看特征值分步求解', cmd: { type: 'run-linalg', op: 'eigen' } }
    },
    {
      stage: 'linalg', cat: 'linalg', level: '线代·伴随矩阵',
      q: '设 $A$ 为 $4$ 阶方阵且 $|A| = 3$，则伴随矩阵的行列式 $|A^*|$ 等于？',
      opts: ['A. 3', 'B. 9', 'C. 27', 'D. 81'],
      ans: 2,
      explain: '选 C！牢记伴随矩阵核心公式 $|A^*| = |A|^{n-1} = 3^{4-1} = 3^3 = 27$！',
      action: { label: '🔄 演练逆矩阵与伴随计算', cmd: { type: 'run-linalg', op: 'inv' } }
    },
    {
      stage: 'linalg', cat: 'linalg', level: '线代·矩阵的秩',
      q: '设 $A, B$ 均为 $3$ 阶非零矩阵，且满足 $AB = O$，则 $R(A) + R(B)$ 一定满足？',
      opts: ['A. R(A) + R(B) ≤ 3', 'B. R(A) + R(B) = 6', 'C. R(A) + R(B) ≥ 4', 'D. R(A) = 3'],
      ans: 0,
      explain: '选 A！由秩不等式 $R(A) + R(B) - n \\le R(AB) = 0$，得 $R(A) + R(B) \\le 3$，且两非零矩阵必都降秩（$<3$）！',
      action: { label: '📐 用 RREF 观察降秩矩阵', cmd: { type: 'run-linalg', op: 'rref' } }
    },
    {
      stage: 'linalg', cat: 'linalg', level: '线代·实对称阵',
      q: '关于 $n$ 阶实对称矩阵 $A\\;(A^T = A)$，下列结论中错误的是？',
      opts: ['A. 特征值一定全都是实数', 'B. 不同特征值对应的特征向量必然正交', 'C. 必然可以正交相似对角化', 'D. 必然是可逆矩阵'],
      ans: 3,
      explain: '选 D！实对称矩阵允许有 $0$ 特征值（例如零矩阵也是实对称矩阵），因此不一定可逆；前三项均是实对称阵的经典性质！',
      action: { label: '✨ 演练实对称阵特征值', cmd: { type: 'run-linalg', op: 'eigen' } }
    },
    {
      stage: 'linalg', cat: 'linalg', level: '线代·二次型',
      q: '两实对称矩阵 $A, B$ 合同（$C^TAC = B$）的充要条件是它们具有相同的？',
      opts: ['A. 行列式与迹', 'B. 全部特征值', 'C. 正、负惯性指数 (p, q)', 'D. 仅需秩相同即可'],
      ans: 2,
      explain: '选 C！由西尔维斯特惯性定理，实对称矩阵合同 $\\iff$ 正惯性指数 $p$ 与负惯性指数 $q$ 完全相同！',
      action: { label: '📚 进入线代二次型章节', cmd: { type: 'open-study', stage: 'linalg', chapter: 'la_quad' } }
    }
  ];

  // App Operation Guides & Stage Syllabus Overviews
  function checkAppHelp(q) {
    // 1. Operational guide for conic sections (e.g. "我想算圆锥曲线怎么操作？", "椭圆怎么画")
    if (/圆锥曲线|椭圆|双曲线|抛物线|圆的方程/.test(q) && /怎么操作|怎么算|怎么画|怎么输|怎么用|如何操作|如何算|如何画|在哪|哪里/.test(q)) {
      return {
        text: '在本软件中绘制并计算**圆锥曲线（椭圆 / 双曲线 / 抛物线 / 圆）**只需 3 步：\n1. 进入 **「📈 2D 图像」**，把曲线类型切换为 **「隐函数 `F(x,y)=0`」**，直接输入标准方程（支持直接写等号，例如 `x²/9 + y²/4 = 1`、`x²/4 - y²/4 = 1`、`x² + y² = 9`）；\n2. 叠加第 2 条直线（如 `0.5x + 0.5`）后，点击右上角 **「✕ 找交点：开」**，自动高亮**两曲线交点 + x/y 轴顶点与截距**；\n3. 想查圆锥曲线的焦点、准线、离心率、弦长公式或刷选择/填空例题，直接点下方进入 **「📚 公式题库 → 高中 · 圆锥曲线」**！',
        actions: [
          { label: '📈 2D 画椭圆与直线交点', cmd: { type: 'open-2d-preset', index: 8, ints: true } },
          { label: '📈 2D 画双曲线与渐近线', cmd: { type: 'open-2d-preset', index: 9, ints: true } },
          { label: '📚 打开圆锥曲线公式与例题', cmd: { type: 'open-study', stage: 'high', chapter: 'high_conic' } }
        ]
      };
    }

    // 2. Stage-by-stage Knowledge & Formula Syllabus Overviews (e.g. "高中有哪些知识点", "初中公式汇总")
    if (/高中/.test(q) && /知识点|知识|有哪些|目录|内容|公式|学什么|汇总|大纲|总结|章节|刷题|例题/.test(q)) {
      return {
        text: '**📗 高中数学核心知识点与公式总纲（7 大核心模块）**：\n1. **集合、逻辑与不等式**：交并补、充要条件、基本(均值)不等式、柯西与权方和不等式；\n2. **函数性质与指对幂**：奇偶性/单调性/周期性、对数运算与换底、对勾函数；\n3. **导数与函数应用**：切线方程、单调性与极值最值、常见切线放缩 ($e^x\\ge x+1, \\ln x\\le x-1$)；\n4. **三角函数与解三角形**：诱导/二倍角/$A\\sin(\\omega x+\\varphi)$/辅助角公式、正余弦定理；\n5. **数列、向量与复数**：由 $S_n$ 求 $a_n$、裂项/错位相减、平面向量点积、复数与欧拉公式；\n6. **圆锥曲线与解析几何**：直线距离、圆、椭圆、双曲线、抛物线、离心率与点差法；\n7. **立体几何与概率统计**：线面平行垂直定理、空间向量法向量、排列组合、超几何/二项/正态 $3\\sigma$ 与线性回归。\n已为你按章节整理好**全部公式汇总 + 选择/填空例题与错题追踪**，点下方直达！',
        actions: [
          { label: '📚 打开高中公式与分章节刷题', cmd: { type: 'open-study', stage: 'high' } },
          { label: '🔺 直达圆锥曲线章节', cmd: { type: 'open-study', stage: 'high', chapter: 'high_conic' } }
        ]
      };
    }
    if (/初中/.test(q) && /知识点|知识|有哪些|目录|内容|公式|学什么|汇总|大纲|总结|章节|刷题|例题/.test(q)) {
      return {
        text: '**📘 初中数学核心知识点与公式总纲（5 大核心模块）**：\n1. **数与式、方程与不等式**：平方差/完全平方公式、分式方程增根、二元一次方程组、求根公式与韦达定理；\n2. **一次、反比例与二次函数**：解析式、反比例 $|k|$ 面积、配方法顶点式、对称轴与最值；\n3. **全等三角形与特殊四边形**：全等五大判定 (SSS/SAS/ASA/AAS/HL)、平行四边形/矩形/菱形/正方形、中位线；\n4. **勾股定理、相似与圆**：勾股定理、相似面积比 $k^2$、垂径定理、圆周角、切线判定与切线长、弧长扇形；\n5. **锐角三角函数与统计概率**：$30^\\circ/45^\\circ/60^\\circ$ 特殊角、中位数/众数/方差与树状图概率。',
        actions: [{ label: '📚 打开初中公式与分章节刷题', cmd: { type: 'open-study', stage: 'junior' } }]
      };
    }
    if (/高数|微积分|大学数学|大学/.test(q) && /知识点|有哪些|目录|公式汇总|常用公式|汇总|章节|大纲|总结|刷题|例题/.test(q)) {
      return {
        text: '**📙 大学数学核心知识点总纲（高等数学 + 线性代数）**：\n**【高等数学 6 大模块】**\n1. 极限、连续与必背等价无穷小、洛必达法则；\n2. 一元微分学：求导表、链式/隐函数求导、三大中值定理、极值拐点与曲率；\n3. 一元积分学：凑微分/分部积分、牛顿-莱布尼茨、变限积分、旋转体体积；\n4. 多元微分与空间解析几何：偏导、梯度、二元极值 $AC-B^2$、拉格朗日乘数、二次曲面；\n5. 二重/三重积分（极/柱/球坐标）与格林/高斯/斯托克斯公式；\n6. 无穷级数（审敛法/泰勒展开）与常微分方程 (ODE)。\n**【线性代数 4 大模块】**：行列式与逆矩阵、向量秩与 $Ax=b$、特征值对角化与正交化、二次型正定与 SVD。',
        actions: [
          { label: '📙 打开高数公式与刷题', cmd: { type: 'open-study', stage: 'calc' } },
          { label: '📕 打开线代公式与刷题', cmd: { type: 'open-study', stage: 'linalg' } }
        ]
      };
    }
    if (/线代|线性代数/.test(q) && /知识点|有哪些|目录|公式汇总|常用公式|汇总|章节|大纲|总结|刷题|例题/.test(q)) {
      return {
        text: '**📕 大学线性代数核心知识点与公式总纲（4 大核心模块）**：\n1. **行列式与矩阵**：行列式性质、伴随与逆矩阵、克拉默法则；\n2. **向量组与方程组**：矩阵秩、线性相关性、$Ax=b$ 解的结构与四大子空间；\n3. **特征值与正交化**：特征方程、相似对角化、施密特正交化与正交矩阵；\n4. **二次型与矩阵分解**：标准形、正定矩阵顺序主子式、最小二乘法与 SVD 奇异值分解。',
        actions: [{ label: '📚 打开线代公式汇总与刷题', cmd: { type: 'open-study', stage: 'linalg' } }]
      };
    }
    if (/公式汇总|常用公式|公式表|知识点汇总|题库|刷题|填空题|选择题/.test(q)) {
      return {
        text: '软件已内置全新的 **「📚 知识与刷题」** 模块！\n• 按 **🎒 初高中（初中/高中）** 与 **🎓 大学（高数/线代）** 清晰分区，整合 **20 大章节、85+ 常用公式、68 条概念百科与互动刷题**；\n• 支持 **关键词一键搜索**，每章配齐 **选择题 + 填空题** 并可一键将例题带入计算器或 2D/3D 图像演示！',
        actions: [
          { label: '📚 立即打开知识与刷题', cmd: { type: 'open-study', stage: 'high' } },
          { label: '📙 查看大学高数知识库', cmd: { type: 'open-study', stage: 'calc' } }
        ]
      };
    }

    if (/相加|叠加|混合|自由组合|多积分|自由算式|草稿纸|自定义函数|连乘|复数计算|矩阵表达式/.test(q) && (/积分|求导|极限|求和|怎么|如何|能|支持|做不到|限制|自由/.test(q))) {
      return {
        text: '在首页 **「🧮 统一计算器」** 中，已全面支持自由组合表达式与微积分算子叠加，无需切换独立页面！\n• **任意微积分算子自由叠加与嵌套**：支持两定积分相加（`∫+∫`）、二重积分+定积分（`∬+∫`）、三重+二重积分（`∭+∬`）、导数+无穷级数−极限、变限积分求导；\n• **零代码可视化 2D 公式模板**：点下方公式模板栏（`📐 常用科学` / `∭ 微积分` / `🧮 矩阵`）填空拼接，或展开「🧩 辅助模板」直接填矩阵/重积分/ODE；\n• **多行草稿 + 自由方程 + 矩阵复数**：支持变量赋值、`Ans` 续算、自定义函数 `f(x)=...`、含积分反求上限（如 `∫(x²,x,0,a)=9`），变限积分还能直接 **一键 2D/3D 绘图**！',
        actions: [
          { label: '🧮 打开「∬ + ∫ 叠加」范例', cmd: { type: 'open-free', code: '∬(x + y, x, 0, 1, y, 0, 1) + ∫(t^2, t, 0, 2)' } },
          { label: '🧮 打开「∫ + ∫ 相加」范例', cmd: { type: 'open-free', code: '∫(sin(x), x, 0, π) + ∫(x^2, x, 0, 1)' } },
          { label: '⚖ 打开「含积分反求上限」', cmd: { type: 'open-free', code: '∫(x^2, x, 0, a) = 9' } }
        ]
      };
    }

    if (/交点|找交点|怎么找交点|截距/.test(q) && /怎么|如何|找|困难|看不到|标注|定位|开关/.test(q)) {
      return {
        text: '2D 图像右上角已配备 **「✕ 找交点：关/开」** 独立开关（默认关闭保持画布清爽，需要时一键开启）：\n1. 开启后同时标出 **两曲线交点（玫红）**、**x 轴交点（翠绿）** 与 **y 轴交点（天蓝）**（支持显函数与圆锥曲线隐函数）；\n2. 鼠标靠近任意交点 24px 内**自动磁吸锁定**并显示 6 位有效数字精确坐标；\n3. 交点在视野外时点 **「🔍 全局定位」** 自动跨范围搜索并一键居中框选；不需要时再点一次开关即可全部隐藏！',
        actions: [
          { label: '📈 2D 体验椭圆与直线交点', cmd: { type: 'open-2d-preset', index: 8 } },
          { label: '📈 2D 体验抛物线与直线交点', cmd: { type: 'open-2d-preset', index: 0 } }
        ]
      };
    }
    if (/根号|分数|怎么输|输入|符号|键盘|次方|平方|绝对值|不会输/.test(q)) {
      return {
        text: '在首页 **「🧮 计算器」** 中，下方已内建标准科学计算器键盘 + 4 组公式模板栏（`📐 常用科学`、`𝑓(x) 进阶`、`∭ 微积分`、`🧮 矩阵·方程`）：\n• 点 `a/b` 或按 `/` 自动把前面内容变成分数分子；\n• 点 `√□`、`□²`、`□ⁿ`、`°`、`%`、`mod`、`lg` 即点即出，支持真实 2D 排版与实时预览结果！',
        actions: [{ label: '🧮 打开统一计算器', cmd: { type: 'switch-view', view: 'calc' } }]
      };
    }
    if (/放大|缩小|缩放|看不全|太陡|视窗|范围|拖动|旋转/.test(q)) {
      return {
        text: '• **2D 视图**：滚轮 / 双指无限缩放（支持 ±10,000,000）；`Shift+滚轮` 单独调 Y 轴、`Ctrl+滚轮` 单独调 X 轴；曲线太陡点 **「🎯 适配」** 一键居中！\n• **3D 视图**：左键/单指自然方向 360° 拖动旋转，滚轮远近缩放，点 **「范围×2」** 扩大曲面定义域。',
        actions: [
          { label: '📈 去 2D 图像', cmd: { type: 'switch-view', view: 'graph', sub: '2d' } },
          { label: '🧊 去 3D 立体', cmd: { type: 'switch-view', view: 'graph', sub: '3d' } }
        ]
      };
    }
    if (/初高中|大学|切换模式|怎么区分/.test(q)) {
      return {
        text: '工具永不阉割！**计算器、2D/3D 图像、求导积分与矩阵对所有用户全程开放**。\n需要按学段系统复习公式、概念或刷题时，进入 **「📚 知识与刷题」** 即可清晰切换 **「🎒 初高中（初中/高中）」** 与 **「🎓 大学（高等数学/线性代数）」**！',
        actions: [
          { label: '🎒 去初高中知识库', cmd: { type: 'open-study', stage: 'high' } },
          { label: '🎓 去大学知识库', cmd: { type: 'open-study', stage: 'calc' } }
        ]
      };
    }
    if (/上下限|积分顺序|填槽|怎么填|反转限/.test(q)) {
      return {
        text: '在 **「🧮 计算器」** 中可直接点击 `∭ 微积分` 栏插入可编辑的 2D `∫ / ∬ / ∭` 填槽公式，或点上方 **「🧩 辅助模板 → ∭ 重积分向导」** 选择球体/圆柱/圆锥/四面体一键区域模板！',
        actions: [{ label: '∭ 打开重积分向导', cmd: { type: 'open-helper', tab: 'integral' } }]
      };
    }
    if (/导出|保存|OBJ|图片|PNG|相册|分享/.test(q)) {
      return {
        text: '在 **「📈 图像」** 页面右上角可一键导出高清 **PNG**，3D 模式还支持导出标准 **`.OBJ` 三维模型文件**，计算结果支持一键复制 LaTeX。',
        actions: [{ label: '🧊 去 3D 图像导出', cmd: { type: 'switch-view', view: 'graph', sub: '3d' } }]
      };
    }
    if (/主题|白天|护眼|白纸|深色|暗黑/.test(q)) {
      return {
        text: '支持 **深邃墨蓝（夜间护眼）** 与 **学术白纸（日间清晰）** 一键切换！',
        actions: [{ label: '☀ 立即切换主题', cmd: { type: 'toggle-theme' } }]
      };
    }
    if (/能做什么|怎么用|帮助|介绍|你好|hi|hello/i.test(q)) {
      return {
        text: `你好！我是**数绘 AI 导师** ✨\n• **直接发题**：支持解方程、解不等式、求导、积分、算根号或复合算式，离线秒解并一键跳入计算器查看分步；\n• **随口问概念**：内置 **${CONCEPTS.length} 个核心数学概念** 离线问答，完整百科与刷题已统一收纳在「📚 知识与刷题」；\n• **接入大模型**：点右上角 \`⚙\` 可使用统一的在线 AI API 配置深度推导超难题。`,
        actions: [
          { label: '📚 去知识库与刷题', cmd: { type: 'open-study', stage: 'high', subTab: 'wiki' } },
          { label: '🧮 回到统一计算器', cmd: { type: 'switch-view', view: 'calc' } }
        ]
      };
    }
    return null;
  }

  function extractMathFragment(q, keywordsRe) {
    let s = q.replace(keywordsRe, ' ').replace(/[？?！!，,。；;“”"']/g, ' ').trim();
    s = s.replace(/(的导数|的不定积分|的积分|的定积分|的极限|的解|怎么解|怎么算|等于多少|是多少|的值|怎么画|图像|模型)$/g, '').trim();
    return s;
  }

  function tryLiveMathSolve(q) {
    const P = MF.Parser, S = MF.SchoolMath, C = MF.Calculus;

    // 0. Compound free expressions (e.g. ∫(...)+∫(...), ∬(...)+∫(...), sum, matrix exprs, integral equations)
    if (MF.FreeExpr && MF.FreeExpr.isCompoundExprText(q) && !/什么是|啥是|怎么操作|怎么用|如何/.test(q)) {
      try {
        const cleanFree = q.replace(/^(请|帮我)?(计算|算一下|求|求解)?/g, '').trim();
        const nb = MF.FreeExpr.evaluateNotebook(cleanFree);
        const ok = nb.results.filter(r => r.kind !== 'error');
        if (ok.length > 0) {
          const last = ok[ok.length - 1];
          return {
            text: '已通过 **🧮 统一计算内核** 完成拆解与求值：',
            latex: `${last.inputLatex} = ${last.resultLatex}`,
            actions: [
              { label: '🧮 在计算器查看完整分步', cmd: { type: 'open-free', code: cleanFree } }
            ]
          };
        }
      } catch (_) {}
    }

    // 1. Direct plot requests
    if (/^(画|绘制|作图|建模|帮我画|显示)/.test(q) || /画一个|画一下/.test(q)) {
      if (/椭圆/.test(q)) return { text: '椭圆与直线求交点示例已就绪：', latex: '\\frac{x^{2}}{9} + \\frac{y^{2}}{4} = 1', actions: [{ label: '📈 2D 绘制椭圆与直线交点', cmd: { type: 'open-2d-preset', index: 8 } }] };
      if (/双曲线/.test(q)) return { text: '双曲线与渐近线示例已就绪：', latex: '\\frac{x^{2}}{4} - \\frac{y^{2}}{4} = 1', actions: [{ label: '📈 2D 绘制双曲线与渐近线', cmd: { type: 'open-2d-preset', index: 9 } }] };
      if (/马鞍面|双曲抛物面/.test(q)) return { text: '双曲抛物面（马鞍面）$z = \\frac{x^2 - y^2}{3}$ 已就绪：', latex: 'z = \\frac{x^{2} - y^{2}}{3}', actions: [{ label: '🧊 3D 渲染马鞍面', cmd: { type: 'open-3d-preset', index: 1 } }] };
      if (/圆环|甜甜圈|环面/.test(q)) return { text: '三维圆环面参数曲面模型已就绪：', actions: [{ label: '🍩 3D 渲染圆环面', cmd: { type: 'open-3d-preset', index: 3 } }] };
      if (/莫比乌斯/.test(q)) return { text: '莫比乌斯带 3D 模型已就绪：', actions: [{ label: '🌀 3D 渲染莫比乌斯带', cmd: { type: 'open-3d-preset', index: 4 } }] };
      if (/心形线|爱心/.test(q)) return { text: '极坐标心形线 $r = 2(1 - \\sin\\theta)$ 已就绪：', latex: 'r(\\theta) = 2(1 - \\sin\\theta)', actions: [{ label: '❤️ 2D 绘制心形线', cmd: { type: 'open-2d-preset', index: 4 } }] };
      let expr = extractMathFragment(q, /^(帮我|请)?(画|绘制|作图|建模|画出|显示)(一下|一个|出)?(2D|3D|二维|三维|函数|曲面|曲线)?/i);
      expr = expr.replace(/^[zy]\s*=\s*/i, '').replace(/^f\s*\([^)]*\)\s*=\s*/i, '').trim();
      if (expr) {
        try {
          const ast = P.parseExpr(expr);
          const vars = P.collectVars(ast);
          if (vars.has('y') || /3D|三维|曲面/i.test(q)) {
            return { text: `已识别二元曲面 $z = ${P.astToLatex(ast)}$：`, latex: `z = ${P.astToLatex(ast)}`, actions: [{ label: '🧊 在 3D 中生成曲面', cmd: { type: 'plot-3d-expr', expr } }] };
          }
          return { text: `已识别曲线 $y = ${P.astToLatex(ast)}$：`, latex: `y = ${P.astToLatex(ast)}`, actions: [{ label: '📈 在 2D 中绘制', cmd: { type: 'plot-2d-expr', expr } }] };
        } catch (_) {}
      }
    }

    // 2. Inequality
    if ((/不等式/.test(q) || /[<>≤≥]/.test(q)) && /[a-zA-Z]/.test(q) && !/什么是|概念|定义|均值|基本|柯西/.test(q)) {
      const m = q.match(/([0-9a-zA-Z√∛π°²³+\-*/^×÷().\s]+(?:<=|>=|<|>|≤|≥)[0-9a-zA-Z√∛π°²³+\-*/^×÷().\s]+)/);
      if (m) {
        try {
          const sol = S.solveInequality(m[1].trim());
          return { text: '已解出该不等式的区间解集：', latex: sol.resultLatex, actions: [{ label: '📊 查看完整解题步骤', cmd: { type: 'run-school', tool: 'ineq', cfg: { expr: m[1].trim() } } }] };
        } catch (_) {}
      }
    }

    // 3. Equation
    if ((/解方程|求根|求解/.test(q) || /=|＝/.test(q)) && !/求导|积分|极限|什么是|概念|最小二乘|Ax=b|圆锥|椭圆|双曲|抛物线|圆的/.test(q)) {
      const m = q.match(/([0-9a-zA-Z√∛π°²³+\-*/^×÷().\s]+(?:=|＝)[0-9a-zA-Z√∛π°²³+\-*/^×÷().\s]+)/);
      if (m) {
        try {
          const eq = m[1].trim();
          const sol = S.solveEquation(eq);
          return {
            text: '已为你算出方程的解（含判别式与验算）：',
            latex: sol.resultLatex,
            actions: [{ label: '⚖ 打开完整分步求解', cmd: { type: 'run-school', tool: 'equation', cfg: { expr: eq } } }]
          };
        } catch (_) {}
      }
    }

    // 4. Factor / Expand
    if (/因式分解|分解因式|多项式展开/.test(q) && !/什么是/.test(q)) {
      const expr = extractMathFragment(q, /^(请|帮我)?(因式分解|分解因式|多项式展开|展开)(一下)?/i);
      if (expr) {
        try {
          const sol = S.factorAndExpand(expr);
          return { text: '已完成展开与因式分解：', latex: sol.resultLatex, actions: [{ label: '🧩 查看步骤', cmd: { type: 'run-school', tool: 'factor', cfg: { expr } } }] };
        } catch (_) {}
      }
    }

    // 5. Derivative
    if (/求导|导数/.test(q) && !/偏导|公式|区别|什么|怎么理解|定义|隐函数|高阶|莱布尼茨|变限/.test(q)) {
      const expr = extractMathFragment(q, /^(请|帮我)?(求|算|计算)?(一下)?(导数|求导|对x求导)/i).replace(/^y\s*=\s*/i, '').replace(/^f\(x\)\s*=\s*/i, '').trim();
      if (expr) {
        try {
          const sol = C.differentiateWithSteps(expr, 'x', 1);
          return {
            text: `已完成符号求导${sol.verified ? '（已数值验算通过）' : ''}：`,
            latex: `\\frac{d}{dx}\\left(${sol.inputLatex}\\right) = ${sol.resultLatex}`,
            actions: [
              { label: 'd/dx 查看每步求导法则', cmd: { type: 'run-calc', tool: 'deriv', cfg: { expr, v: 'x', order: 1 } } },
              { label: '📈 2D 对比原函数与导函数', cmd: { type: 'plot-2d-multi', exprs: [expr, sol.resultString] } }
            ]
          };
        } catch (_) {}
      }
    }

    // 6. Indefinite Integral
    if ((/不定积分|求积分|算积分|积分/.test(q) || q.includes('∫')) && !/三重|二重|定积分|公式|什么|怎么|技巧|区别|广义|反常|曲线|曲面|变限/.test(q)) {
      let expr = extractMathFragment(q, /^(请|帮我)?(求|算|计算)?(一下)?(不定积分|积分)/i).replace(/∫/g, '').replace(/d[a-zA-Z]\s*$/i, '').trim();
      if (expr) {
        try {
          const sol = C.indefiniteIntegral(expr, 'x');
          return {
            text: sol.success ? '已求出解析原函数（并通过 $F\'(x)=f(x)$ 验算）：' : '该函数无初等封闭原函数，建议使用定积分数值求积：',
            latex: `\\int (${P.astToLatex(P.parseExpr(expr))})\\,dx = ${sol.resultLatex}`,
            actions: [{ label: '∫ 查看完整积分步骤', cmd: { type: 'run-calc', tool: 'indefinite', cfg: { expr, v: 'x' } } }]
          };
        } catch (_) {}
      }
    }

    // 7. Pure expression evaluation
    const strippedCalc = extractMathFragment(q, /^(请|帮我)?(算|计算|求值|求一下|等于)(一下)?/i);
    if (strippedCalc && /[0-9√∛π°!]|sin|cos|tan|log|ln|C\(/i.test(strippedCalc) && !/[\u4e00-\u9fa5]/.test(strippedCalc.replace(/根号|立方根|圆周率|绝对值/g, ''))) {
      try {
        const ast = P.parseExpr(strippedCalc);
        if (P.collectVars(ast).size === 0) {
          const sol = S.evaluateExpression(strippedCalc, '');
          return { text: '精确计算结果：', latex: `${P.astToLatex(ast)} = ${sol.resultLatex}`, actions: [{ label: '🔢 在计算器中打开', cmd: { type: 'run-school', tool: 'eval', cfg: { expr: strippedCalc, x0: '' } } }] };
        }
      } catch (_) {}
    }

    return null;
  }

  // Smart weighted concept matcher + related suggestions
  function matchConcept(q) {
    const low = q.toLowerCase();
    const cleaned = low.replace(/^(请问|帮我|给我)?(讲一下|解释一下|介绍一下|说说|什么是|啥是|啥叫)/g, '').replace(/[？?！!。，,\s]/g, '');
    let best = null, bestScore = 0;
    for (const c of CONCEPTS) {
      let score = 0;
      const cname = c.name.toLowerCase();
      if (cleaned && cname.includes(cleaned) && cleaned.length >= 2) score += cleaned.length * 5;
      for (const k of c.keys) {
        const kl = k.toLowerCase();
        if (low.includes(kl)) {
          score += kl.length * 4 + (cleaned === kl ? 10 : 0);
        }
      }
      if (score > bestScore) { bestScore = score; best = c; }
    }
    if (!best) return null;
    return {
      text: `**${best.title}**\n${best.body}`,
      latex: best.latex || null,
      actions: best.actions || []
    };
  }

  function suggestRelatedConcepts(q, limit) {
    const clean = String(q || '').replace(/什么是|啥是|啥叫|解释|概念|含义|定义|怎么|如何|请问|的|呢|吗|[？?！!。，,\s]/g, '');
    if (!clean) return [];
    const chars = Array.from(new Set(clean.toLowerCase().split('')));
    const scored = [];
    for (const c of CONCEPTS) {
      const hay = (c.name + ' ' + c.keys.join(' ') + ' ' + c.title).toLowerCase();
      let hits = 0;
      for (const ch of chars) if (hay.includes(ch)) hits++;
      if (hits > 0) scored.push({ c, hits });
    }
    scored.sort((a, b) => b.hits - a.hits);
    return scored.slice(0, limit || 4).map(s => s.c);
  }

  async function tryOnlineLLM(question) {
    const cfgRaw = localStorage.getItem('mf_ai_api_cfg');
    if (!cfgRaw) return null;
    let cfg;
    try { cfg = JSON.parse(cfgRaw); } catch (_) { return null; }
    if (!cfg.apiKey || !cfg.endpoint) return null;
    try {
      const resp = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.apiKey },
        body: JSON.stringify({
          model: cfg.model || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: '你是「数绘工坊」应用内嵌的中文数学导师，擅长初高中数学、圆锥曲线、概率统计、高等数学和线性代数，回答通俗易懂，公式用 $...$ 表示。' },
            { role: 'user', content: question }
          ]
        })
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      return content ? { text: content } : null;
    } catch (_) { return null; }
  }

  async function answerQuestion(question) {
    const q = String(question || '').trim();
    if (!q) return { text: '请输入你想问的概念、操作或数学题！' };

    const live = tryLiveMathSolve(q);
    if (live) return live;

    // Prioritize operational how-to & syllabus overview questions cleanly!
    const help = checkAppHelp(q);
    const isOperational = /怎么操作|怎么用|怎么输|怎么画|怎么找|如何操作|在哪里|怎么切换|怎么导出|怎么开关|有哪些知识点|知识点|公式汇总|常用公式|公式表|刷题|相加|叠加|混合|自由组合|自由算式|多积分/.test(q);
    if (isOperational && help) return help;

    const isConceptAsk = /什么是|啥是|啥叫|解释|概念|含义|意义|意思|定义|区别|怎么理解|怎么学/.test(q);
    if (isConceptAsk) {
      const c = matchConcept(q);
      if (c) return c;
    }
    if (help) return help;

    const concept = matchConcept(q);
    if (concept) return concept;

    const online = await tryOnlineLLM(q);
    if (online) return online;

    // Smart fuzzy fallback: suggest closest concepts from our 68-concept encyclopedia!
    const rel = suggestRelatedConcepts(q, 4);
    const actions = rel.map(c => ({ label: `📖 ${c.name}`, cmd: { type: 'ask-self', q: '什么是' + c.name + '？' } }));
    actions.push({ label: '📚 去知识库搜索全部百科', cmd: { type: 'open-study', stage: 'high', subTab: 'wiki' } });
    return {
      text: rel.length
        ? `离线知识库（共 ${CONCEPTS.length} 词条）中暂未精确匹配该问法，**你是不是想了解下面这些相关概念**？也可以直接发算式让我求解，或点右上角 \`⚙\` 接入在线大模型 API：`
        : `离线知识库（共 ${CONCEPTS.length} 词条）暂未收录该词条！你可以：\n1. 进入 **「📚 知识与刷题 → 📖 概念百科」** 搜索全部初高中与大学概念；\n2. 直接发算式让我求解（如 \`解方程 x²-5x+6=0\`、\`求积分 x*e^x\`）；\n3. 点右上角 \`⚙\` 配置统一在线 AI API！`,
      actions
    };
  }

  // =========================================================================
  // SLIM TOP-BAR TRIGGERED AI TUTOR DRAWER (NO PERMANENT FLOATING ORB!)
  // =========================================================================

  function initAiTutorDrawer(opts) {
    opts = opts || {};
    let onAction = opts.onAction || function () {};
    if (opts.mobile) document.body.classList.add('mf-mobile-env');

    let panel = document.getElementById('mfAiPanel');
    if (panel) panel.remove();

    panel = document.createElement('div');
    panel.id = 'mfAiPanel';
    panel.className = 'mf-ai-panel';
    panel.innerHTML = `
      <div class="mf-ai-header">
        <div class="mf-ai-title-wrap">
          <div class="mf-ai-avatar">🤖</div>
          <div>
            <div class="mf-ai-title">AI 数学导师 · 自由问答</div>
            <div class="mf-ai-sub" id="mfAiModeLbl">离线解题 + ${CONCEPTS.length} 词条问答（可配在线 AI）</div>
          </div>
        </div>
        <div class="mf-ai-hbtns">
          <button type="button" class="mf-ai-hbtn" id="mfAiSetBtn" title="统一配置在线 AI 大模型 API">⚙ API</button>
          <button type="button" class="mf-ai-hbtn" id="mfAiClrBtn" title="清空对话">🗑</button>
          <button type="button" class="mf-ai-hbtn" id="mfAiCloseBtn" title="关闭">✕</button>
        </div>
      </div>

      <div class="mf-ai-pane active" id="mfAiPaneChat">
        <div class="mf-ai-quick">
          <button type="button" class="mf-ai-qchip is-ctx" id="mfAiExplainCur" title="读取当前计算器公式并分步讲解思路">✨ 讲解当前计算器式子</button>
          ${QUICK_PROMPTS.map(p => `<button type="button" class="mf-ai-qchip">${p}</button>`).join('')}
        </div>
        <div class="mf-ai-messages" id="mfAiMsgs"></div>
        <div class="mf-ai-inputbar">
          <input id="mfAiInput" type="text" placeholder="问概念或直接发数学题，按 Enter 发送..." />
          <button type="button" class="mf-ai-send" id="mfAiSend">发送</button>
        </div>
      </div>
    `;

    document.body.appendChild(panel);

    const msgsEl = panel.querySelector('#mfAiMsgs');
    const inpEl = panel.querySelector('#mfAiInput');

    function syncMobileViewport() {
      if (!opts.mobile || !panel.classList.contains('open')) return;
      if (window.visualViewport) {
        const vv = window.visualViewport;
        panel.style.top = Math.max(6, Math.round(vv.offsetTop + 6)) + 'px';
        panel.style.height = Math.max(260, Math.round(vv.height - 12)) + 'px';
        panel.style.bottom = 'auto';
      }
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    if (opts.mobile && window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncMobileViewport);
      window.visualViewport.addEventListener('scroll', syncMobileViewport);
    }
    inpEl.addEventListener('focus', () => {
      if (opts.mobile) setTimeout(syncMobileViewport, 120);
    });

    function setPanelOpen(open) {
      panel.classList.toggle('open', open);
      if (!opts.mobile) {
        document.body.classList.toggle('mf-ai-open', open);
        setTimeout(() => { try { window.dispatchEvent(new Event('resize')); } catch (_) {} }, 220);
      }
      if (typeof opts.onOpenChange === 'function') opts.onOpenChange(open);
      if (open) {
        updateApiBadge();
        if (opts.mobile) syncMobileViewport();
        else setTimeout(() => inpEl.focus(), 60);
      } else if (opts.mobile) {
        panel.style.top = '';
        panel.style.height = '';
        panel.style.bottom = '';
      }
    }

    const origOnAction = onAction;
    onAction = cmd => {
      if (!cmd) return;
      if (cmd.type === 'ask-self') { handleSend(cmd.q); return; }
      if (cmd.type === 'ai-tab') {
        origOnAction({ type: 'open-study', stage: 'high', subTab: cmd.tab === 'quiz' ? 'practice' : 'wiki' });
        setPanelOpen(false);
        return;
      }
      origOnAction(cmd);
    };

    function appendMsg(role, payload) {
      const div = document.createElement('div');
      div.className = 'mf-ai-msg ' + role;
      if (role === 'user') {
        div.textContent = payload;
      } else {
        const htmlLines = MF.renderRichMathText(payload.text || '').replace(/\n/g, '<br/>');
        let inner = `<div>${htmlLines}</div>`;
        if (payload.latex) inner += `<div class="ai-math-box">${MF.Parser.renderLatex(payload.latex, true)}</div>`;
        if (payload.actions && payload.actions.length) {
          inner += `<div class="ai-actions">${payload.actions.map((a, i) => `<button type="button" class="mf-ai-actbtn" data-ai-act="${i}">${a.label}</button>`).join('')}</div>`;
        }
        div.innerHTML = inner;
        if (payload.actions && payload.actions.length) {
          div.querySelectorAll('[data-ai-act]').forEach(btn => {
            btn.addEventListener('click', () => {
              const act = payload.actions[Number(btn.dataset.aiAct)];
              onAction(act.cmd);
              if (opts.mobile && act.cmd && act.cmd.type !== 'ask-self') setPanelOpen(false);
            });
          });
        }
      }
      msgsEl.appendChild(div);
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    function pushWelcome() {
      msgsEl.innerHTML = '';
      appendMsg('bot', {
        text: `你好！我是**数绘 AI 导师** 🤖\n支持离线解题与 **${CONCEPTS.length} 词条**快速问答；公式表、完整概念百科与章节刷题已统一整理在 **「📚 知识与刷题」** 中！`,
        actions: [
          { label: '🔺 什么是圆锥曲线？', cmd: { type: 'ask-self', q: '什么是圆锥曲线？' } },
          { label: '📚 去知识与刷题中心', cmd: { type: 'open-study', stage: 'high', subTab: 'wiki' } }
        ]
      });
    }
    pushWelcome();

    async function handleSend(text) {
      const q = (text !== undefined ? text : inpEl.value).trim();
      if (!q) return;
      if (text === undefined) inpEl.value = '';
      appendMsg('user', q);
      const reply = await answerQuestion(q);
      appendMsg('bot', reply);
    }

    function prettyExprLabel(raw) {
      return String(raw || '')
        .replace(/\(\(([a-zA-Z0-9_.]+)\)\^\(([0-9]+)\)\)/g, '$1^$2')
        .replace(/\(\(([a-zA-Z0-9_.]+)\)\/\(([a-zA-Z0-9_.]+)\)\)/g, '$1/$2')
        .replace(/\s+/g, ' ')
        .trim();
    }

    async function explainCurrentCalc() {
      const ctx = typeof opts.getCalcContext === 'function' ? opts.getCalcContext() : null;
      const code = ctx && ctx.code ? String(ctx.code).trim() : '';
      if (!code) {
        appendMsg('bot', {
          text: '当前计算器输入框还是空的哦！先在左侧输入任意算式、方程、函数或积分（例如 `2x^2 - 5x - 3 = 0`、`y = x^2 - 4x + 3`、`int(sin(x),x,0,pi)`），再来点我一键讲解。'
        });
        return;
      }
      const dispCode = prettyExprLabel(code);
      appendMsg('user', `✨ 讲解当前计算器式子：${dispCode}`);

      // Prefer configured Online AI LLM when available
      if (MF.AIConfig && MF.AIConfig.hasApi()) {
        const prompt = `请作为耐心的中文数学导师，结合核心思路与易错点，分步讲解当前计算器中的数学表达式：${code}${ctx.plainResult ? `（当前本地算得参考结果：${ctx.plainResult}）` : ''}。公式请用 $...$ 表示。`;
        const online = await tryOnlineLLM(prompt);
        if (online) { appendMsg('bot', online); return; }
      }

      // Rich 100% Offline Contextual Explanation using the unified FreeExpr engine!
      try {
        if (MF.FreeExpr) {
          const run = MF.FreeExpr.evaluateNotebook(code, {
            angleMode: MF.Settings ? MF.Settings.angleMode : 'DEG',
            complexMode: MF.Settings ? MF.Settings.complexMode : false
          });
          const r = run && run.results && run.results[run.results.length - 1];
          if (r) {
            const kindTips = {
              equation: '这是一道**方程求解**问题：核心思路是先移项化为标准形 $F(x)=0$，一次/二次方程用配方法或求根公式（判别式 $\\Delta=b^2-4ac$），超越方程结合图像与数值逼近定位实根。',
              inequality: '这是一道**不等式求解**问题：关键在于先求对应方程的临界根（以及分母零点），再用数轴穿根法判定各区间符号，注意区间端点开闭与分母不为零。',
              function: '这是一个**一元函数/曲线表达式**：可从定义域、奇偶性、单调区间（一阶导 $f\'(x)$ 符号）、极值与凹凸性（二阶导 $f\'\'(x)$）全面分析，并对照 2D 图像建立几何直觉。',
              surface: '这是一个**三维空间曲面** $z = f(x, y)$ 或等值面 $F(x,y,z)=0$：可通过偏导数、梯度向量和 3D 旋转视图观察驻点（极大/极小/鞍点）与法向量方向。',
              symbolic: '这是一道**微积分符号推导**题：重点关注求导/积分法则（链式法则、分部积分、换元法或洛必达法则）的应用条件。',
              value: '这是一个**数值/精确求值表达式**：离线内核会自动优先执行 BigInt 精确分数/根式化简，并遵循当前 DEG/RAD 角度制式。'
            };
            const stepSummary = (r.steps || []).slice(0, 3).map((s, i) => `${i + 1}. **${s.title || '步骤'}**${s.desc ? '：' + s.desc : ''}`).join('\n');
            const body = [
              kindTips[r.kind] || '已解析当前公式并完成离线验算：',
              stepSummary ? `\n**解题脉络摘要：**\n${stepSummary}` : '',
              `\n💡 如需更口语化的手写推导，也可点右上角 \`⚙ API\` 接入 DeepSeek / 通义 / Gemini 模型。`
            ].filter(Boolean).join('\n');
            const actions = [];
            if (r.plotHint) {
              if (r.plotHint.mode === '2d') actions.push({ label: '📈 去 2D 画布看图像', cmd: { type: 'plot-2d-multi', exprs: r.plotHint.exprs, varName: r.plotHint.varName } });
              else if (r.plotHint.mode === '2d-implicit') actions.push({ label: '📈 绘制 2D 隐函数', cmd: { type: 'plot-2d-implicit', exprs: r.plotHint.exprs } });
              else if (r.plotHint.mode === '2d-polar') actions.push({ label: '📈 绘制 2D 极坐标', cmd: { type: 'plot-2d-polar', expr: r.plotHint.expr } });
              else if (r.plotHint.mode === '3d') actions.push({ label: '🧊 去 3D 画布看曲面', cmd: { type: 'plot-3d-expr', expr: r.plotHint.expr } });
              else if (r.plotHint.mode === '3d-implicit') actions.push({ label: '🧊 绘制 3D 隐式曲面', cmd: { type: 'plot-3d-implicit', expr: r.plotHint.expr } });
            }
            if (r.kind === 'function' && r.exprRaw && !r.curveType) {
              actions.push({ label: '🔎 执行函数性质体检', cmd: { type: 'run-school', tool: 'analyze', cfg: { expr: r.exprRaw } } });
            }
            appendMsg('bot', {
              text: body,
              latex: r.resultLatex || r.inputLatex || '',
              actions
            });
            return;
          }
        }
      } catch (_) {}
      const fallback = await answerQuestion(code);
      appendMsg('bot', fallback);
    }

    panel.querySelector('#mfAiSend').addEventListener('click', () => handleSend());
    inpEl.addEventListener('keydown', e => { if (e.key === 'Enter') handleSend(); });
    panel.querySelector('#mfAiExplainCur').addEventListener('click', explainCurrentCalc);
    panel.querySelectorAll('#mfAiPaneChat .mf-ai-qchip:not(#mfAiExplainCur)').forEach(ch => ch.addEventListener('click', () => handleSend(ch.textContent)));
    panel.querySelector('#mfAiCloseBtn').addEventListener('click', () => setPanelOpen(false));
    panel.querySelector('#mfAiClrBtn').addEventListener('click', pushWelcome);

    // Unified single AI API Configuration (shared with Calculator via MF.AIConfig!)
    function updateApiBadge() {
      const ok = MF.AIConfig ? MF.AIConfig.hasApi() : false;
      panel.querySelector('#mfAiModeLbl').textContent = ok
        ? `离线 ${CONCEPTS.length} 词条 + 已连接在线 AI API`
        : `离线解题 + ${CONCEPTS.length} 词条问答（点 ⚙ 可配在线 AI）`;
    }
    updateApiBadge();
    if (MF.AIConfig && MF.AIConfig.onChange) MF.AIConfig.onChange(updateApiBadge);

    panel.querySelector('#mfAiSetBtn').addEventListener('click', () => {
      if (MF.AIConfig && MF.AIConfig.openModal) {
        MF.AIConfig.openModal(() => updateApiBadge());
      }
    });

    return {
      open: () => setPanelOpen(true),
      close: () => setPanelOpen(false),
      toggle: () => setPanelOpen(!panel.classList.contains('open')),
      isOpen: () => panel.classList.contains('open'),
      ask: q => { setPanelOpen(true); return handleSend(q); },
      explainCurrent: () => { setPanelOpen(true); return explainCurrentCalc(); }
    };
  }

  MF.AIAssistant = {
    init: initAiTutorDrawer,
    answerQuestion,
    CONCEPTS,
    QUIZZES
  };
})(typeof window !== 'undefined' ? window : globalThis);
