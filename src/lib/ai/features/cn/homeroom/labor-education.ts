import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { NOTES_UNUSED, pick, topicOf } from "./offline";

/**
 * 劳动教育任务: what a class does in a labour-education task, with the steps
 * of each task, what it produces, how it is judged, the safety notes and a
 * link to what the family can do at home. The offline answer holds the tasks
 * a school usually sets and composes a general task from the topic for
 * anything else. The safety notes are never empty: they are the same in
 * every answer, with one line for the stage of the class.
 */

const SHAPE = record({
  title: s(),
  /** 任务: each task with its steps, what it produces and how it is judged. */
  tasks: list(record({ task: s(), steps: list(), product: s(), criteria: list() })),
  safety: list(),
  familyLink: s(),
  checkNote: s(),
});

export type LaborEducationDraft = Infer<typeof SHAPE>;

export interface LaborEducationInput {
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  /** The subject's core competencies, worked out by rule. Empty when the subject is not in the table. */
  competencies: string[];
  notes: string;
}

interface Work {
  keys: string[];
  task: string;
  steps: string[];
  product: string;
  criteria: string[];
  safety: string[];
  /** What the family can do at home with the same skill. */
  home: string;
}

const WORKS: Work[] = [
  {
    keys: ["值日", "保洁", "打扫", "卫生", "教室", "清洁"],
    task: "教室值日",
    steps: [
      "课前分工：扫地、擦黑板、摆桌椅、倒垃圾、关灯关窗，各认领一项。",
      "按顺序打扫：先擦黑板和讲台，再扫地、拖地，最后整理桌椅和书架。",
      "把垃圾分类投放到指定的垃圾桶，可回收物单独放。",
      "检查门窗、电灯和电扇，全部关好再离开。",
      "在班级记录本上写下今天完成的情况和需要改进的地方。",
    ],
    product: "一间干净整齐的教室和一份值日记录。",
    criteria: [
      "地面没有纸屑和灰尘，桌椅摆放整齐。",
      "黑板、讲台和书架干净，工具放回原处。",
      "垃圾分类投放，门窗和电灯按要求关好。",
      "值日记录写明了完成情况和改进建议。",
    ],
    safety: ["擦高处玻璃或搬动桌椅时，先请同学帮忙，不要独自攀爬。", "使用清洁剂时戴手套，不把不同的清洁剂混在一起使用。"],
    home: "请家长让孩子在家里负责一项固定的家务（如饭后洗碗、倒垃圾），坚持一周。",
  },
  {
    keys: ["整理", "收纳", "书包", "书桌", "衣柜", "抽屉"],
    task: "整理书包和书桌",
    steps: [
      "把书包里的东西全部拿出来，按学科分类。",
      "对照课程表，只带当天要用的课本、作业本和文具。",
      "把作业本按科目和日期整理好，卷子装进文件袋。",
      "清理书桌：只留当前要用的东西，文具归位，废纸扔进垃圾桶。",
      "每周末检查一次，把不需要的东西清理掉。",
    ],
    product: "一个整理好的书包和书桌，以及一张物品清单。",
    criteria: [
      "书包里的物品按学科分类，没有多余的东西。",
      "作业本和卷子整齐有序，能很快找到要用的那一本。",
      "书桌桌面干净，文具归位。",
      "能说出自己的整理方法和检查时间。",
    ],
    safety: ["清理出来的尖锐物品（剪刀、裁纸刀）要交给老师或家长保管。", "不攀爬高处取物，需要时请大人帮忙。"],
    home: "请家长和孩子一起整理家里的书桌或衣柜，让孩子负责其中的一格。",
  },
  {
    keys: ["种植", "植物", "菜园", "花园", "养护", "浇水", "农耕", "除草", "播种"],
    task: "班级植物角的养护",
    steps: [
      "先认识植物：看标签或问老师，了解它的名字、习性和需要的水量。",
      "按分工养护：浇水、晒太阳、松土、摘除枯叶。",
      "每天观察并记录：叶子的颜色、是否长出新芽、土壤的干湿。",
      "发现病虫害或枯萎，及时告诉老师，一起查找原因。",
      "收获或换盆时，把成果展示给全班。",
    ],
    product: "一盆长势良好的植物和一本养护观察记录。",
    criteria: [
      "按植物的需要浇水，没有浇多或浇少。",
      "观察记录连续、真实，写明了日期和看到的现象。",
      "能说出植物生长需要的条件。",
      "工具用完清洗并放回原处。",
    ],
    safety: ["不采摘、不品尝不认识的植物；接触土壤后要洗手。", "使用剪刀、小铲子时注意周围同学，不拿着工具追逐。"],
    home: "请家长和孩子一起在阳台或院子里种一盆小植物，让孩子负责浇水。",
  },
  {
    keys: ["烹饪", "做饭", "厨房", "美食", "烘焙", "煮", "菜"],
    task: "学做一道家常菜",
    steps: [
      "先确定菜谱和用量，和老师、家长一起列出需要的食材。",
      "清洗食材，切配时注意安全，用完的刀和砧板立即收好。",
      "按步骤烹调，注意火候和时间，不离开灶台。",
      "装盘，品尝，并请同学或家人评价。",
      "清理灶台和餐具，把剩余食材妥善保存。",
    ],
    product: "一道做好的菜和一份做菜记录（步骤、火候、改进想法）。",
    criteria: [
      "食材清洗干净，步骤按菜谱完成。",
      "注意了火候，菜的味道和外观可以接受。",
      "操作过程安全，用完的工具和灶台清理干净。",
      "能说出这次做菜中学到了什么、下次怎么改进。",
    ],
    safety: [
      "用刀、用火、用热水时必须有成年人或教师在场；不独自使用燃气灶。",
      "锅柄朝里放；热油和热水不端给低年级同学。烫伤时立即用冷水冲洗并告诉大人。",
      "不吃生肉、生蛋和来源不明的食材。",
    ],
    home: "请家长在厨房里和孩子一起做一道菜，让孩子负责洗菜和摆盘。",
  },
  {
    keys: ["手工", "木艺", "缝纫", "编织", "陶艺", "制作", "修理", "维修"],
    task: "做一件实用的手工小物件",
    steps: [
      "确定要做什么、用来做什么，画一张简单的草图，列出材料和工具。",
      "认识工具的正确用法，听教师示范后再动手。",
      "按步骤制作，遇到困难先自己想，再请同学或老师帮忙。",
      "完成后检查是否牢固、是否好用，并做必要的修整。",
      "把作品展示出来，说说制作过程和遇到的困难。",
    ],
    product: "一件手工小物件（如笔筒、书签、布袋，或一件修补好的物品）。",
    criteria: [
      "按草图完成，尺寸和结构基本合理。",
      "工具使用正确，操作过程没有受伤。",
      "作品牢固、实用，边角整齐。",
      "能说出制作步骤和一处可以改进的地方。",
    ],
    safety: [
      "使用剪刀、美工刀、针线、胶枪等工具前，先听教师讲解和示范，用完立即归位。",
      "针和刀不放在口袋里，不对着同学传递；不拿着工具追逐打闹。",
    ],
    home: "请家长和孩子一起修补一件家里的物品（如松动的椅子、脱线的衣服）。",
  },
  {
    keys: ["志愿", "服务", "社区", "公益", "敬老", "环保"],
    task: "社区志愿服务",
    steps: [
      "先和社区或学校联系，确定服务内容、人数和时间，由教师带队。",
      "出发前明确分工和安全要求，约定集合地点和时间。",
      "按分工完成服务（如清理小广告、陪伴老人、分类回收）。",
      "记录服务过程和感受，注意保护服务对象的隐私。",
      "回校后交流分享，把发现的问题整理成建议。",
    ],
    product: "一次志愿服务和一份服务记录与感受。",
    criteria: [
      "按分工完成任务，态度认真、有礼貌。",
      "遵守安全要求和时间，集合不迟到。",
      "尊重服务对象，不泄露他人的个人信息。",
      "能说出这次服务中看到的需要和自己的想法。",
    ],
    safety: [
      "外出必须有教师或家长带队，集体行动，不单独离队。",
      "不进入陌生人的家中，不接受陌生人的食物和礼物；遇到不舒服的情况立即告诉带队老师。",
    ],
    home: "请家长和孩子一起参加一次社区活动，或让孩子为家里做一件服务性的事。",
  },
  {
    keys: ["垃圾分类", "回收", "分类"],
    task: "班级垃圾分类与回收",
    steps: [
      "学习分类标准：可回收物、有害垃圾、厨余垃圾、其他垃圾。",
      "在教室设置分类垃圾桶，张贴分类指引。",
      "每天由环保小组检查投放情况，记录分错的几类。",
      "对分错的情况在班会上讲解，不点名批评个人。",
      "定期把可回收物整理好，交给学校或回收机构。",
    ],
    product: "一套分类投放的记录和一份分类指引。",
    criteria: [
      "四类垃圾能正确区分和投放。",
      "记录真实，能说出最常分错的是哪一类。",
      "分类桶和指引保持整洁、清楚。",
      "可回收物整理干净，没有混入其他垃圾。",
    ],
    safety: ["不接触医疗废物和来历不明的化学品；处理完垃圾要洗手。", "尖锐物品（玻璃、图钉）要单独包好并告诉老师。"],
    home: "请家长和孩子一起检查家里的垃圾分类情况，约定一个固定的投放时间。",
  },
  {
    keys: ["图书", "修补", "装订", "书"],
    task: "修补图书角的图书",
    steps: [
      "清点破损的图书，按破损情况分类（掉页、散页、封面破损）。",
      "准备工具：胶水、胶带、剪刀、白纸、夹子。",
      "按步骤修补：把掉页对齐、涂胶、压平、晾干。",
      "修补后登记在图书角的记录本上，写明修补人和日期。",
      "把修补好的图书放回原位，向同学介绍爱书的方法。",
    ],
    product: "修补好的图书和一份修补记录。",
    criteria: [
      "修补后的图书牢固、平整，可以正常翻阅。",
      "没有损坏图书的其他部分。",
      "工具用完归位，桌面清理干净。",
      "记录写明了修补的书名、方法和日期。",
    ],
    safety: ["使用剪刀和胶水时注意周围同学，不把工具含在嘴里。", "不修补被污染或有异味的图书，交给老师处理。"],
    home: "请家长和孩子一起修补一本家里的书或一本旧相册。",
  },
];

/** The task that follows every kind of work: putting the tools and the place back in order. */
const TIDY = {
  task: "整理工具和场地",
  steps: [
    "清点所用的物品和工具，损坏的单独放。",
    "把工具清洗、擦干，按种类放回原位。",
    "清理场地：把废弃物分类投放，把桌椅摆回原样。",
    "检查电源、水龙头和门窗，全部关好。",
    "在劳动记录本上写下今天的收获和需要改进的地方。",
  ],
  product: "整洁的劳动场地和一份劳动记录。",
  criteria: [
    "物品和工具数量齐全、完好，并放回原位。",
    "场地清理干净，桌椅和设施恢复原样。",
    "电源、水龙头和门窗按要求关好。",
    "记录写明了收获和改进想法。",
  ],
};

const COMMON_SAFETY = [
  "使用工具前先听教师讲解和示范，检查工具是否完好；不会用的工具不逞强。",
  "劳动时穿便于活动的衣服和鞋，长发扎好，不佩戴容易钩挂的饰物。",
  "注意周围同学的位置，传递工具时把工具柄朝向对方，不拿着工具追逐打闹。",
  "不接触电源、燃气和热水；需要用电、用火、用水的环节由教师或家长在场指导。",
  "感到疲劳、头晕或身体不适，立即停下并告诉老师。",
];

function demo(p: LaborEducationInput): LaborEducationDraft {
  const topic = topicOf(p.topic);
  const stage = asString(p.stage).trim() || "小学";
  const notes = asString(p.notes).trim();
  const work = pick(topic, WORKS);
  const older = stage === "初中" || stage === "高中";

  const main = work ?? {
    keys: [],
    task: `围绕“${topic}”的班级劳动任务`,
    steps: [
      "明确任务的要求和完成标准，和同学一起商量怎么做。",
      "在小组内分工，每人都有一项具体的任务。",
      "按步骤完成，过程中记录遇到的问题。",
      "完成后整理工具、清理场地，把成果展示给全班。",
      "互相评议，说说哪里做得好、下次可以怎么改。",
    ],
    product: `一份“${topic}”的劳动成果（实物或记录）和一次展示。`,
    criteria: [
      "完成了任务要求，成果可以使用或展示。",
      "分工清楚，每人都参与了劳动。",
      "工具和场地整理干净。",
      "能说出劳动过程中的一个困难和解决办法。",
    ],
    safety: ["不熟悉的工具和材料先问老师，不自己摸索。"],
    home: `请家长在家里让孩子继续练习与“${topic}”有关的劳动，并请孩子说一说过程。`,
  };

  return {
    title: /劳动/.test(topic) ? topic : `“${topic}”劳动任务`,
    tasks: [
      { task: main.task, steps: main.steps, product: main.product, criteria: main.criteria },
      { task: TIDY.task, steps: TIDY.steps, product: TIDY.product, criteria: TIDY.criteria },
    ],
    safety: [
      ...main.safety,
      ...COMMON_SAFETY,
      older
        ? "使用刀具、电器、燃气等工具前，先由教师示范并检查防护措施。"
        : "小学生使用工具须有教师在场指导；刀具、热水、电器等不单独操作。",
    ],
    familyLink: `${main.home}家长只需提醒和鼓励，不代劳。`,
    checkNote: note(
      `任务按${stage}学段设计，请结合本班学生的年龄和实际能力调整难度，并在使用工具前逐一确认安全措施；涉及用电、用火、登高、涉水或校外活动的环节，请按学校的安全规定审批。`,
      work ? "" : `离线提供方没有“${topic}”的现成任务，以上是通用框架，请按本校条件补充。`,
      notes ? NOTES_UNUSED : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnLaborEducation = defineCnFeature("cn_labor_education", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份劳动教育任务，主题、班级学科和学段由输入给出。用简体中文，步骤具体、可操作。tasks 写两项任务，第一项是主题任务，第二项是整理工具和场地；每项任务写明名称、分步骤的做法、最终的成果和评价要点（评价的是任务完成情况，不给任何学生打分）。safety 写五到八条安全要求，必须结合学段说明工具和材料的使用要求；familyLink 用一两句话写家里可以怎样配合。不得安排有危险或不适合学生年龄的任务，不得引用或编造文件原文和条目编号；checkNote 提醒教师结合本班实际调整难度、确认安全措施，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "整理书包",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["数感", "量感", "符号意识", "运算能力"],
    notes: "班里很多同学书包很乱，经常找不到作业本。",
  },
}
);
