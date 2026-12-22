import { DRAFT_NOTE, asString, defineCnFeature, lines, list, note, record, s, type Infer } from "../shared";

/**
 * 食品安全与营养: a review of a menu, or of a concern about the food, with
 * what to look at on nutrition and on safety and what to change in the
 * kitchen. The offline answer reads the dishes it can recognise from the
 * text and composes its points from them; what it cannot judge, it says it
 * cannot judge. The numbers a school must meet (how long samples are kept,
 * how often things are disinfected) belong to the local authorities, so the
 * check note names them rather than the draft deciding them.
 */

const SHAPE = record({
  title: s(),
  /** 总体意见 */
  opinion: s(),
  /** 营养搭配 */
  nutrition: list(),
  /** 食品安全要点 */
  safety: list(),
  /** 改进建议 */
  improvements: list(),
  checkNote: s(),
});

export type FoodSafetyDraft = Infer<typeof SHAPE>;

export interface FoodSafetyInput {
  schoolName: string;
  /** The menu, or the concern the leader wants reviewed. */
  menu: string;
}

interface Group {
  name: string;
  keywords: string[];
  advice: string;
}

/** The kinds of food a menu line can be, and what a school usually does about each. */
const GROUPS: Group[] = [
  {
    name: "主食",
    keywords: ["米饭", "馒头", "面条", "饺子", "包子", "粥", "杂粮", "玉米", "红薯", "土豆"],
    advice: "主食是能量的主要来源，建议粗细搭配，适当加入杂粮和薯类。",
  },
  {
    name: "蛋白质类",
    keywords: ["肉", "鱼", "蛋", "鸡", "鸭", "鹅", "牛", "猪", "虾", "豆腐", "豆干", "豆浆"],
    advice: "每天应有适量的优质蛋白，来源可以轮换，不长期只吃一种。",
  },
  {
    name: "蔬菜",
    keywords: [
      "青菜",
      "菠菜",
      "白菜",
      "油菜",
      "芹菜",
      "韭菜",
      "生菜",
      "菜心",
      "西兰花",
      "豆角",
      "黄瓜",
      "茄子",
      "萝卜",
      "番茄",
      "西红柿",
      "蘑菇",
      "香菇",
      "木耳",
      "海带",
      "竹笋",
      "冬瓜",
      "南瓜",
      "丝瓜",
      "苦瓜",
    ],
    advice: "每餐都应有蔬菜，深色蔬菜占一半左右，种类要轮换。",
  },
  {
    name: "水果",
    keywords: ["水果", "苹果", "香蕉", "橙", "梨", "桃", "葡萄", "西瓜"],
    advice: "每天安排一次水果，洗净后供应，不以果汁代替。",
  },
  {
    name: "奶类",
    keywords: ["牛奶", "酸奶"],
    advice: "每天安排牛奶或酸奶，乳糖不耐受的学生可用豆浆或无乳糖奶替代。",
  },
];

/** Ways of cooking that a review usually flags. */
const COOKING: { keywords: string[]; advice: string }[] = [
  { keywords: ["炸", "酥", "脆"], advice: "菜单中有油炸类菜品，建议减少频次，改为蒸、煮、炖或快炒。" },
  { keywords: ["红烧", "糖醋", "酱"], advice: "菜单中有重口味菜品，注意控制盐、糖和酱油用量，汤菜少放盐。" },
  { keywords: ["腌", "咸菜", "泡菜"], advice: "菜单中有腌制食品，建议控制供应频次，注意盐分。" },
  { keywords: ["凉拌", "冷盘", "沙拉", "刺身"], advice: "菜单中有凉菜或生食，注意加工卫生和保存温度，夏季尤其要谨慎。" },
];

const SAFETY: string[] = [
  "留样：每餐每样食品按当地规定留样并冷藏保存，留样时间、数量和责任人记录在册。",
  "索证索票：肉类、食用油、调味品等进货时查验并留存票据和检验报告，来源可追溯。",
  "生熟分开：加工、存放和取用分开，刀具、案板和容器不混用。",
  "餐具消毒：餐具按规范清洗消毒，消毒记录完整，消毒后存放有防尘措施。",
  "从业人员：持有效健康证明上岗，每日晨检；有发热、腹泻、皮肤破损等症状的暂停接触食品。",
  "饮水：开水或直饮水供应，滤芯更换和水质检测按期进行并有记录。",
  "过敏原：对花生、牛奶、鸡蛋、海鲜等常见过敏原在菜单上提示，并备有替代菜品。",
  "校外配餐：核查配送单位资质、送达温度、留样和分餐过程。",
];

/** How many menu lines are read; the rest are counted but not read. */
const READ_LINES = 40;

function demo(p: FoodSafetyInput): FoodSafetyDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const menu = asString(p.menu).trim();
  const all = lines(menu);
  const items = all.slice(0, READ_LINES);
  const cut = all.length > items.length ? `，只读取了前 ${items.length} 项` : "";
  const found = GROUPS.map((group) => ({
    ...group,
    dishes: items.filter((item) => group.keywords.some((keyword) => item.includes(keyword))).slice(0, 6),
  })).filter((group) => group.dishes.length > 0);
  const cooking = COOKING.filter((entry) => items.some((item) => entry.keywords.some((keyword) => item.includes(keyword))));

  const opinion =
    items.length === 0
      ? `${schoolName}本次没有填写菜单或具体情况，以下为通用审阅要点，供学校食堂和营养师参考。`
      : found.length === 0
        ? `${schoolName}本次填写的内容共 ${all.length} 项${cut}，未能从中识别出具体菜品，以下为通用审阅要点，供学校食堂和营养师参考。`
        : `${schoolName}本次菜单共 ${all.length} 项${cut}，其中${found.map((group) => `${group.name}类 ${group.dishes.length} 项`).join("、")}。以下意见供学校食堂和营养师参考，不能替代专业审阅。`;

  const nutrition =
    found.length === 0
      ? ["本次未能识别出具体菜品，无法逐类评估；建议由营养师对照膳食指南核对菜谱。"]
      : found.map((group) => `${group.name}：本次菜单中的${group.dishes.join("、")}。${group.advice}`);
  nutrition.push("每餐的能量和营养素搭配应由营养师核算，本工具不计算份量和热量。");

  const improvements = [
    ...cooking.map((entry) => entry.advice),
    "粗细搭配：主食中适当搭配杂粮和薯类，不长期只吃精米白面。",
    "控盐控糖：汤菜和调味品减盐减糖，不提供含糖饮料。",
    "公示与反馈：每周公示菜单，听取学生意见，对剩菜剩饭情况做记录和分析。",
    "特殊需要：对过敏、贫血、肥胖等有特殊需要的学生，按医疗机构建议安排餐食，不在公开场合点名。",
  ];

  return {
    title: `${schoolName}食品安全与营养审阅意见`,
    opinion,
    nutrition,
    safety: SAFETY,
    improvements,
    checkNote: note(
      "请对照当地市场监督管理部门和卫生健康部门的要求核对：留样、消毒、索证索票和从业人员健康管理的具体要求以当地规定为准。",
      "菜品的营养评价须由营养师或有资质的专业人员审核。",
      items.length > 0 && found.length === 0 ? "离线提供方未能从填写内容中识别出具体菜品，以上为通用要点。" : "",
      cut ? `填写内容超过 ${READ_LINES} 项，只读取了前 ${READ_LINES} 项，其余部分未审阅，请分段填写后再审阅。` : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnFoodSafety = defineCnFeature("cn_food_safety", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学校管理者审阅学校食堂的菜单或食品安全方面的疑问。用简体中文，语言平实、可执行。opinion 用两三句话给出总体意见；nutrition 按主食、蛋白质类、蔬菜、水果和奶类说明搭配是否合理；safety 写留样、索证索票、生熟分开、餐具消毒、从业人员健康、饮水、过敏原和校外配餐等要点；improvements 给出三到五条具体改进建议。不要编造具体的营养数值、克数或检验标准，不得引用法律法规的条文编号；不确定的地方写成“按当地规定”。checkNote 提醒对照当地市场监督管理部门和卫生健康部门的要求核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    menu: ["周一：米饭、红烧鸡腿、炒青菜、紫菜蛋花汤", "周二：馒头、油炸小酥肉、凉拌黄瓜、牛奶", "周三：米饭、清蒸鱼、炒豆角、苹果"].join("\n"),
  },
});
