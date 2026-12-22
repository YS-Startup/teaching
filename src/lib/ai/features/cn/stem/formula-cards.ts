import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { clip, pick, type BankEntry } from "./bank";

/**
 * 公式定理卡片: one card per formula or theorem of primary and junior maths
 * and science, each with its expression, the conditions it holds under, the
 * mistakes students make with it, a way to remember it and a small worked
 * example.
 *
 * Every card in the bank has been checked against the textbook treatment: a
 * formula without its conditions is a defect, and so is an example that does
 * not work out. The check note still asks the teacher to check each one
 * against the textbook the class uses, because editions differ.
 */

const SHAPE = record({
  title: s(),
  /** 卡片: the name, the expression, its conditions, the pitfalls, a memory aid and an example. */
  cards: list(record({ name: s(), expression: s(), conditions: s(), pitfalls: s(), memory: s(), example: s() })),
  checkNote: s(),
});

export type FormulaCardsDraft = Infer<typeof SHAPE>;

export interface FormulaCardsInput {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  notes: string;
}

interface Card {
  name: string;
  expression: string;
  conditions: string;
  pitfalls: string;
  memory: string;
  example: string;
}

interface CardSet {
  title: string;
  cards: Card[];
  /**
   * The same topic as a primary class learns it, where a term or a method of
   * the junior stage (移项) is not used. Omitted where the wording is the
   * same at every stage.
   */
  primary?: CardSet;
}

const BANK: BankEntry<CardSet>[] = [
  {
    keys: ["圆", "半径", "直径", "圆周率", "圆环"],
    value: {
      title: "圆的公式卡片",
      cards: [
        {
          name: "圆的周长",
          expression: "C = 2πr = πd（r 是半径，d 是直径）",
          conditions: "同一个圆中 d = 2r；π 是圆周率，计算时通常取 3.14。",
          pitfalls: "把直径当成半径代入 2πr；结果的单位写成了面积单位。",
          memory: "二派半径，派直径。",
          example: "半径 2 厘米的圆，周长 C = 2 × 3.14 × 2 = 12.56 厘米。",
        },
        {
          name: "圆的面积",
          expression: "S = πr²（r 是半径）",
          conditions: "题目给的是直径时，要先除以 2 换成半径；π 通常取 3.14。",
          pitfalls: "用直径直接平方；把周长公式当成面积公式；把单位写成厘米。",
          memory: "派乘半径的平方。",
          example: "半径 2 厘米的圆，面积 S = 3.14 × 2 × 2 = 12.56 平方厘米。",
        },
      ],
    },
  },
  {
    keys: ["三角形", "内角和", "勾股", "直角三角形"],
    value: {
      title: "三角形的公式定理卡片",
      cards: [
        {
          name: "三角形的面积",
          expression: "S = a × h ÷ 2（a 是底，h 是这条底对应的高）",
          conditions: "h 必须是底 a 对应的高；底和高的单位要相同。",
          pitfalls: "忘记除以 2；用错高（不是这条底对应的高）。",
          memory: "底乘高除以 2。",
          example: "底 6 厘米、高 4 厘米的三角形，面积 S = 6 × 4 ÷ 2 = 12 平方厘米。",
        },
        {
          name: "三角形的内角和",
          expression: "三角形的三个内角的和等于 180°。",
          conditions: "平面三角形；外角等于与它不相邻的两个内角之和。",
          pitfalls: "把外角当成内角；把内角和记成 360°。",
          memory: "三角形内角和 180 度。",
          example: "两个内角分别是 60° 和 50°，第三个内角是 180° − 60° − 50° = 70°。",
        },
        {
          name: "勾股定理",
          expression: "直角三角形两条直角边的平方和等于斜边的平方：a² + b² = c²（c 是斜边）。",
          conditions: "只适用于直角三角形；c 是直角所对的边。",
          pitfalls: "把斜边当成直角边；把定理用到不是直角的三角形上。",
          memory: "勾三股四弦五。",
          example: "两条直角边分别是 3 和 4，斜边 c = √(3² + 4²) = √25 = 5。",
        },
      ],
    },
  },
  {
    keys: ["长方形", "正方形", "矩形", "平行四边形", "梯形", "四边形", "组合图形", "多边形"],
    value: {
      title: "四边形与组合图形的公式卡片",
      cards: [
        {
          name: "长方形的面积",
          expression: "S = a × b（a 是长，b 是宽）",
          conditions: "长和宽用同一个长度单位。",
          pitfalls: "单位不统一就直接相乘；把周长公式当成面积公式。",
          memory: "长乘宽。",
          example: "长 5 厘米、宽 3 厘米的长方形，面积 S = 5 × 3 = 15 平方厘米。",
        },
        {
          name: "长方形的周长",
          expression: "C = 2 × (a + b)（a 是长，b 是宽）",
          conditions: "a、b 是相邻的两条边，单位相同。",
          pitfalls: "写成 a + b，漏乘 2；把周长和面积的单位混用。",
          memory: "长加宽的和乘 2。",
          example: "长 5 厘米、宽 3 厘米的长方形，周长 C = 2 × (5 + 3) = 16 厘米。",
        },
        {
          name: "平行四边形的面积",
          expression: "S = a × h（a 是底，h 是底 a 对应的高）",
          conditions: "h 是底 a 对应的高，不是斜边。",
          pitfalls: "把斜边当成高；底和高不对应。",
          memory: "底乘高。",
          example: "底 8 厘米、高 5 厘米的平行四边形，面积 S = 8 × 5 = 40 平方厘米。",
        },
        {
          name: "梯形的面积",
          expression: "S = (a + b) × h ÷ 2（a、b 是上底和下底，h 是两底之间的高）",
          conditions: "a、b 是互相平行的两条底；h 是两底之间的距离。",
          pitfalls: "忘记除以 2；把腰当成高。",
          memory: "上底加下底的和乘高除以 2。",
          example: "上底 3 厘米、下底 5 厘米、高 4 厘米的梯形，面积 S = (3 + 5) × 4 ÷ 2 = 16 平方厘米。",
        },
      ],
    },
  },
  {
    keys: ["运算律", "分配律", "交换律", "结合律", "简便计算"],
    value: {
      title: "运算律卡片",
      cards: [
        {
          name: "乘法分配律",
          expression: "a × (b + c) = a × b + a × c",
          conditions: "对任意数 a、b、c 成立；反过来 a × b + a × c = a × (b + c) 也成立。",
          pitfalls: "漏乘括号里的第二项；把 a × (b − c) 写成 ab + ac。",
          memory: "括号里的每一项都要乘。",
          example: "25 × (40 + 4) = 25 × 40 + 25 × 4 = 1000 + 100 = 1100。",
        },
        {
          name: "乘法结合律",
          expression: "(a × b) × c = a × (b × c)",
          conditions: "三个数相乘时，可以先算其中任意两个数的积。",
          pitfalls: "与分配律混淆；为了凑整而改变运算顺序，结果算错。",
          memory: "只有乘法时，可以任意结合。",
          example: "125 × 32 × 25 = (125 × 8) × (4 × 25) = 1000 × 100 = 100000。",
        },
      ],
    },
  },
  {
    keys: ["相遇", "追及", "行程", "速度和", "速度差", "路程和", "路程差"],
    value: {
      title: "行程问题的公式卡片",
      cards: [
        {
          name: "相遇问题（路程和）",
          expression: "路程和 = 速度和 × 相遇时间；相遇时间 = 总路程 ÷ 速度和。",
          conditions: "两人同时从两地相向出发；相遇时两人走的路程之和等于总路程。",
          pitfalls: "把速度差当成速度和（与追及问题混淆）；两人不是同时出发时仍按同时出发计算。",
          memory: "相遇用速度和，追及用速度差。",
          example: "两车同时从相距 240 千米的两地相向而行，速度分别是 60 千米/时和 40 千米/时，相遇时间 = 240 ÷ (60 + 40) = 2.4 小时。",
        },
        {
          name: "追及问题（路程差）",
          expression: "路程差 = 速度差 × 追及时间；追及时间 = 路程差 ÷ 速度差。",
          conditions: "两人同向出发；快者追上慢者时，两人走的路程之差等于出发时相距的距离。",
          pitfalls: "把速度和当成速度差；把总路程当成路程差。",
          memory: "追及用速度差。",
          example: "两人同向出发时相距 30 千米，速度分别是 60 千米/时和 40 千米/时，追上需要 30 ÷ (60 − 40) = 1.5 小时。",
        },
      ],
    },
  },
  {
    keys: ["方程", "一元一次", "未知数", "等式"],
    value: {
      title: "方程的公式定理卡片",
      cards: [
        {
          name: "一元一次方程的解",
          expression: "方程 ax + b = 0（a ≠ 0）的解是 x = −b ÷ a。",
          conditions: "a ≠ 0；ax + b = 0 中只含一个未知数，且未知数的次数是 1。",
          pitfalls: "移项忘记变号；系数化为 1 时除错。",
          memory: "移项变号，除以系数。",
          example: "2x − 6 = 0，移项得 2x = 6，两边同时除以 2，得 x = 3。",
        },
        {
          name: "等式的性质",
          expression: "等式两边同时加或减同一个数，或者同时乘或除以同一个不为 0 的数，等式仍然成立。",
          conditions: "两边做的是同一种运算；除数不能是 0。",
          pitfalls: "两边做的运算不同；两边同时除以一个可能为 0 的数。",
          memory: "两边同做，等式不变。",
          example: "3x = 15，两边同时除以 3，得 x = 5。",
        },
      ],
      primary: {
        title: "方程的公式定理卡片",
        cards: [
          {
            name: "等式的性质",
            expression: "等式两边同时加或减同一个数，或者同时乘或除以同一个不为 0 的数，等式仍然成立。",
            conditions: "两边做的是同一种运算；除数不能是 0。",
            pitfalls: "两边做的运算不同；两边同时除以一个可能为 0 的数。",
            memory: "两边同做，等式不变。",
            example: "3x = 15，两边同时除以 3，得 x = 5。",
          },
          {
            name: "解简易方程的步骤",
            expression: "两边同时加或减同一个数，消去常数项；两边同时除以未知数的系数，把系数化为 1。",
            conditions: "未知数的系数不为 0；每一步只做一种变形，并写在等号两边。",
            pitfalls: "一行里做了两种变形；求出结果后不检验。",
            memory: "先消常数，再化系数。",
            example: "2x + 3 = 11：两边同时减 3，得 2x = 8；两边同时除以 2，得 x = 4；检验：2 × 4 + 3 = 11。",
          },
        ],
      },
    },
  },
  {
    keys: ["一次函数", "正比例"],
    value: {
      title: "一次函数的公式卡片",
      cards: [
        {
          name: "一次函数",
          expression: "y = kx + b（k、b 是常数，k ≠ 0）；它的图像是一条直线。",
          conditions: "k ≠ 0；b = 0 时是正比例函数 y = kx。",
          pitfalls: "忘记 k ≠ 0；把 b 当成直线与 x 轴交点的横坐标。",
          memory: "k 定方向，b 定截距。",
          example: "y = 2x + 1 的图像经过点 (0, 1) 和 (1, 3)。",
        },
        {
          name: "一次函数的增减性",
          expression: "k > 0 时，y 随 x 的增大而增大；k < 0 时，y 随 x 的增大而减小。",
          conditions: "看的是 k 的符号；k 是直线的斜率。",
          pitfalls: "把增减性记反；把 b 的符号当成增减性的依据。",
          memory: "k 正上升，k 负下降。",
          example: "y = −2x + 1 中 k = −2 < 0，y 随 x 的增大而减小。",
        },
      ],
    },
  },
  {
    keys: ["反比例函数"],
    value: {
      title: "反比例函数的公式卡片",
      cards: [
        {
          name: "反比例函数",
          expression: "y = k ÷ x（k 是常数，k ≠ 0）；也可以写成 xy = k。",
          conditions: "k ≠ 0；自变量 x ≠ 0；图像是双曲线的两支，不与坐标轴相交。",
          pitfalls: "忘记 k ≠ 0 或 x ≠ 0；把图像画成与坐标轴相交。",
          memory: "乘积一定，k 是常数。",
          example: "y = 6 ÷ x 的图像经过点 (2, 3)。",
        },
        {
          name: "反比例函数的图像与性质",
          expression: "k > 0 时图像在一、三象限，y 随 x 的增大而减小；k < 0 时图像在二、四象限，y 随 x 的增大而增大。",
          conditions: "增减性只在同一支曲线上比较；图像上任一点与两条坐标轴围成的长方形面积等于 |k|。",
          pitfalls: "把增减性记反；跨两支曲线比较 y 的大小。",
          memory: "k 正一三，k 负二四。",
          example: "y = −6 ÷ x 中 k = −6 < 0，图像在二、四象限，并且经过点 (2, −3)。",
        },
      ],
    },
  },
  {
    keys: ["速度", "路程"],
    value: {
      title: "速度的公式卡片",
      cards: [
        {
          name: "速度",
          expression: "v = s ÷ t（s 是路程，t 是时间）",
          conditions: "s 和 t 的单位要配套：米与秒、千米与小时。",
          pitfalls: "单位不统一就直接相除；把速度写成“路程 × 时间”。",
          memory: "路程除以时间。",
          example: "3 小时行驶 120 千米，速度 v = 120 ÷ 3 = 40 千米/时。",
        },
      ],
    },
  },
  {
    keys: ["密度"],
    value: {
      title: "密度的公式卡片",
      cards: [
        {
          name: "密度",
          expression: "ρ = m ÷ V（m 是质量，V 是体积）",
          conditions: "同种均匀物质；用千克和立方米时，密度的单位是千克/立方米；用克和立方厘米时，是克/立方厘米。",
          pitfalls: "单位不统一就代入；认为密度随质量或体积变化（密度是物质本身的属性）。",
          memory: "质量除以体积。",
          example: "质量 54 克、体积 20 立方厘米的铝块，密度 ρ = 54 ÷ 20 = 2.7 克/立方厘米。",
        },
      ],
    },
  },
  {
    keys: ["欧姆", "电阻", "电流", "电压", "电路", "电功率", "串联", "并联"],
    value: {
      title: "电路的公式卡片",
      cards: [
        {
          name: "欧姆定律",
          expression: "I = U ÷ R（U 是导体两端的电压，R 是导体的电阻）",
          conditions: "同一段导体；U 用伏特、R 用欧姆时，I 的单位是安培；电阻由导体本身决定，与电压、电流无关。",
          pitfalls: "把公式写成 I = R ÷ U；认为导体的电阻随电压或电流变化。",
          memory: "电压除以电阻。",
          example: "导体两端的电压是 6 伏、电阻是 3 欧，电流 I = 6 ÷ 3 = 2 安。",
        },
        {
          name: "电功率",
          expression: "P = UI = U² ÷ R = I²R",
          conditions: "U、I、R 要取同一段电路或同一个用电器的值；P 的单位是瓦特。",
          pitfalls: "把不同用电器的电压和电流混在一起代入。",
          memory: "电压乘电流。",
          example: "灯泡两端电压是 6 伏、通过的电流是 0.5 安，功率 P = 6 × 0.5 = 3 瓦。",
        },
      ],
    },
  },
  {
    keys: ["压强", "压力", "液体压强"],
    value: {
      title: "压强的公式卡片",
      cards: [
        {
          name: "固体压强",
          expression: "p = F ÷ S（F 是压力，S 是受力面积）",
          conditions: "F 垂直作用在物体表面上；F 用牛、S 用平方米时，p 的单位是帕斯卡。",
          pitfalls: "用错受力面积；单位不统一；把压力直接当成重力（压力不一定等于重力）。",
          memory: "压力除以受力面积。",
          example: "压力 60 牛、受力面积 0.02 平方米，压强 p = 60 ÷ 0.02 = 3000 帕。",
        },
        {
          name: "液体压强",
          expression: "p = ρgh（ρ 是液体的密度，h 是该点到液面的竖直深度）",
          conditions: "液体内部；h 是深度，不是到容器底的距离；g 通常取 10 牛/千克。",
          pitfalls: "把深度算成到容器底的距离；认为液体压强与容器的形状有关。",
          memory: "密度乘 g 乘深度。",
          example: "水面下 0.5 米处的压强 p = 1000 × 10 × 0.5 = 5000 帕。",
        },
      ],
    },
  },
  {
    keys: ["浮力", "阿基米德", "浮沉", "排开"],
    value: {
      title: "浮力的公式卡片",
      cards: [
        {
          name: "阿基米德原理",
          expression: "F浮 = ρ液 g V排（V排 是物体排开液体的体积）",
          conditions: "物体浸在液体或气体中；ρ 用液体的密度，不是物体本身的密度。",
          pitfalls: "把物体的体积当成排开液体的体积（漂浮时 V排 小于物体的体积）；用错密度。",
          memory: "液体的密度乘 g 乘排开的体积。",
          example: "物体排开水的体积是 2 × 10⁻⁴ 立方米，浮力 F浮 = 1000 × 10 × 2 × 10⁻⁴ = 2 牛。",
        },
        {
          name: "物体的浮沉条件",
          expression: "上浮：F浮 > G；漂浮和悬浮：F浮 = G；下沉：F浮 < G。",
          conditions: "物体只受重力和浮力。",
          pitfalls: "漂浮时误以为 F浮 > G；把漂浮和悬浮混为一谈。",
          memory: "浮力等于重力时，漂浮或悬浮。",
          example: "漂浮在水面上的木块重 5 牛，它受到的浮力也是 5 牛。",
        },
      ],
    },
  },
  {
    keys: ["杠杆", "力臂", "滑轮"],
    value: {
      title: "杠杆的公式卡片",
      cards: [
        {
          name: "杠杆平衡条件",
          expression: "F₁ × l₁ = F₂ × l₂（l₁、l₂ 是力臂）",
          conditions: "力臂是支点到力的作用线的距离，不是到力的作用点的距离；l₁、l₂ 的单位要相同。",
          pitfalls: "把支点到力的作用点的距离当成力臂；力臂的单位不统一。",
          memory: "动力乘动力臂等于阻力乘阻力臂。",
          example: "动力 50 牛、动力臂 0.4 米，阻力臂 0.2 米，阻力 F₂ = 50 × 0.4 ÷ 0.2 = 100 牛。",
        },
      ],
    },
  },
  {
    keys: ["功", "功率", "机械效率"],
    value: {
      title: "功和功率的公式卡片",
      cards: [
        {
          name: "功",
          expression: "W = Fs（F 是力，s 是物体沿力的方向移动的距离）",
          conditions: "力与移动的方向一致；F 用牛、s 用米时，W 的单位是焦耳；物体受力但没有移动距离时不做功。",
          pitfalls: "把与力的方向垂直的距离也计入；单位用错。",
          memory: "力乘距离。",
          example: "用 20 牛的力把物体沿力的方向移动 3 米，做功 W = 20 × 3 = 60 焦。",
        },
        {
          name: "功率",
          expression: "P = W ÷ t（也可以写成 P = Fv）",
          conditions: "t 用秒时，P 的单位是瓦特；用 P = Fv 时，速度要用米/秒。",
          pitfalls: "把功率和功混为一谈；单位换算错误。",
          memory: "功除以时间。",
          example: "10 秒内做功 500 焦，功率 P = 500 ÷ 10 = 50 瓦。",
        },
      ],
    },
  },
  {
    keys: ["牛顿", "运动和力", "加速度", "合力", "重力", "惯性"],
    value: {
      title: "运动和力的公式卡片",
      cards: [
        {
          name: "牛顿第二定律",
          expression: "F = ma（F 是物体所受的合力，m 是质量，a 是加速度）",
          conditions: "F 用牛、m 用千克、a 用米/秒²；F 是合力，不是某一个力。",
          pitfalls: "把某一个力当成合力；单位不统一。",
          memory: "合力等于质量乘加速度。",
          example: "质量 2 千克的物体加速度是 3 米/秒²，所受合力 F = 2 × 3 = 6 牛。",
        },
        {
          name: "重力",
          expression: "G = mg（m 是质量，g 通常取 10 牛/千克）",
          conditions: "g 的取值以题目给出的为准；重力的方向竖直向下。",
          pitfalls: "把质量和重力混淆（质量用千克，重力用牛）；忘记题目给出的 g。",
          memory: "质量乘 g。",
          example: "质量 2 千克的物体，重力 G = 2 × 10 = 20 牛。",
        },
      ],
    },
  },
  {
    keys: ["热量", "比热容", "内能"],
    value: {
      title: "热量的公式卡片",
      cards: [
        {
          name: "热量的计算",
          expression: "Q = cmΔt（c 是比热容，m 是质量，Δt 是温度的变化量）",
          conditions: "c 用焦/(千克·℃)、m 用千克时，Q 的单位是焦耳；Δt 是末温与初温之差。",
          pitfalls: "把温度的变化量算成末温；单位不统一。",
          memory: "比热容乘质量乘温度的变化。",
          example: "2 千克的水温度升高 10 ℃，吸收的热量 Q = 4.2 × 10³ × 2 × 10 = 8.4 × 10⁴ 焦。",
        },
      ],
    },
  },

  {
    keys: ["立体图形", "长方体", "正方体", "圆柱", "圆锥", "体积", "表面积", "容积"],
    value: {
      title: "立体图形的公式卡片",
      cards: [
        {
          name: "长方体的表面积",
          expression: "S = 2 × (ab + ah + bh)（a、b、h 分别是长、宽、高）",
          conditions: "长方体有 6 个面，相对的两个面完全相同；求无盖的盒子时要去掉一个面。",
          pitfalls: "把表面积和体积的公式混用；漏算一对相同的面。",
          memory: "长宽、长高、宽高各一对。",
          example: "长 4 厘米、宽 3 厘米、高 2 厘米的长方体，表面积 2 × (12 + 8 + 6) = 52 平方厘米。",
        },
        {
          name: "长方体和正方体的体积",
          expression: "长方体 V = abh；正方体 V = a³（a 是棱长）",
          conditions: "体积是物体所占空间的大小；1 立方分米 = 1000 立方厘米 = 1 升；求容积时要从容器里面量。",
          pitfalls: "体积单位之间的进率按 100 计算；把容积和体积混为一谈。",
          memory: "长乘宽乘高。",
          example: "长 4 厘米、宽 3 厘米、高 2 厘米的长方体，体积 4 × 3 × 2 = 24 立方厘米；棱长 3 厘米的正方体，体积 3 × 3 × 3 = 27 立方厘米。",
        },
        {
          name: "圆柱的体积",
          expression: "V = πr²h（r 是底面半径，h 是高）",
          conditions: "圆柱的两个底面是相同的圆；体积等于底面积乘高。",
          pitfalls: "把直径当成半径；算出底面积后忘记乘高。",
          memory: "底面积乘高。",
          example: "底面半径 2 厘米、高 5 厘米的圆柱，体积 3.14 × 2 × 2 × 5 = 62.8 立方厘米。",
        },
        {
          name: "圆锥的体积",
          expression: "V = ⅓ × πr²h（r 是底面半径，h 是高）",
          conditions: "等底等高的圆锥体积是圆柱体积的三分之一。",
          pitfalls: "忘记乘 1/3；把圆锥的高当成斜高。",
          memory: "圆柱体积的三分之一。",
          example: "底面半径 2 厘米、高 6 厘米的圆锥，体积 3.14 × 2 × 2 × 6 ÷ 3 = 25.12 立方厘米。",
        },
      ],
    },
  },
  {
    keys: ["统计", "平均数"],
    value: {
      title: "统计的公式卡片",
      cards: [
        {
          name: "平均数",
          expression: "平均数 = 总数 ÷ 个数",
          conditions: "个数是数据的个数；求平均速度时用“总路程 ÷ 总时间”，不是速度的平均数。",
          pitfalls: "漏数或多数一个数据；把平均数当成每个数据都相等。",
          memory: "总数除以个数。",
          example: "四个数 80、85、90、95 的平均数是 350 ÷ 4 = 87.5。",
        },
      ],
    },
  },
  {
    keys: ["比例", "比值", "比例尺", "化简比", "比的基本性质"],
    value: {
      title: "比和比例的公式卡片",
      cards: [
        {
          name: "比的基本性质",
          expression: "比的前项和后项同时乘或除以相同的数（0 除外），比值不变。",
          conditions: "比值 = 前项 ÷ 后项；后项不能是 0。",
          pitfalls: "化简比时把最简整数比和比值混淆（2 : 3 是一个比，2/3 是比值）。",
          memory: "同乘同除，比值不变。",
          example: "把 12 : 18 化简：前项和后项同时除以 6，得 2 : 3，比值是 2 ÷ 3 = 2/3。",
        },
        {
          name: "比例的基本性质",
          expression: "在比例 a : b = c : d 中，内项之积等于外项之积：a × d = b × c。",
          conditions: "比例是表示两个比相等的式子；b、d 不能是 0。",
          pitfalls: "内项和外项找错；解出的结果没有代回原比例检验。",
          memory: "内项之积等于外项之积。",
          example: "解比例 3 : 4 = x : 12：由 3 × 12 = 4x，得 x = 9。",
        },
        {
          name: "比例尺",
          expression: "图上距离 : 实际距离 = 比例尺；实际距离 = 图上距离 ÷ 比例尺。",
          conditions: "比例尺 1 : n 表示图上 1 份相当于实际 n 份；换算时要统一单位。",
          pitfalls: "单位不统一（图上是厘米，实际是米）；把比例尺当成面积比。",
          memory: "图上距离比实际距离。",
          example: "比例尺 1 : 1000，图上 2 厘米表示实际 2000 厘米，即 20 米。",
        },
      ],
    },
  },
];

/** A card to be filled in, for a topic the bank does not hold. */
function general(topic: string): CardSet {
  return {
    title: `“${topic}”的公式定理卡片`,
    cards: [
      {
        name: `“${topic}”的公式或定理`,
        expression: "请写出表达式，并注明每个字母表示什么量。",
        conditions: "请写清公式成立的条件、使用范围和单位。",
        pitfalls: "请写学生最容易用错的一两处，例如忘记单位、忘记除以 2、忘记变号。",
        memory: "可以写一句口诀或一个记忆方法。",
        example: "请配一个最简单、能算对的例子。",
      },
    ],
  };
}

/** Is this a primary class? A payload that does not say is taken to be of the junior stage or above. */
function isPrimary(stage: unknown): boolean {
  return asString(stage).includes("小学");
}

function demo(p: FormulaCardsInput): FormulaCardsDraft {
  const topic = asString(p.topic, "本主题").trim() || "本主题";
  const notes = asString(p.notes).trim();
  const held = pick(BANK, topic);
  // A primary class works equations with the properties of equality, not with 移项.
  const set = held ? (isPrimary(p.stage) && held.primary ? held.primary : held) : general(topic);

  return {
    title: set.title,
    cards: set.cards.map((card) => ({ ...card })),
    checkNote: note(
      "请对照教材逐条核对每一张卡片的表达式、适用条件、单位和例子，尤其是每个字母代表什么量、公式在什么范围内成立。",
      held ? "" : `本工具没有收录“${clip(topic, 40)}”的公式或定理，上面的卡片是需要您填写并核对的模板。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnFormulaCards = defineCnFeature("cn_formula_cards", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学数学或科学教师制作公式定理卡片，主题由输入给出。用简体中文。title 写主题；cards 为这个主题下的每一条公式或定理写一张卡片：name 是名称，expression 是表达式并注明每个字母表示什么量，conditions 写公式成立的条件和使用范围，pitfalls 写学生最容易用错的地方，memory 写一句口诀或记忆方法，example 配一个简单、能算对的例子并写出结果和单位。只写自己确定的公式，不要编造；条件不明的公式不要写。不得引用或编造教材、课标的原文和条目编号。输入中的 stage 是学段（小学、初中、高中）：小学阶段不要使用移项等初中才学的方法，解方程一律写等式的性质。checkNote 提醒教师对照教材逐条核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "圆的周长与面积",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 6,
    stage: "小学",
    competencies: ["数感", "量感", "运算能力", "几何直观"],
    notes: "学生常把直径当成半径。",
  },
});
