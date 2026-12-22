import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 课后服务方案: the programme a school runs after classes. The timetable
 * names roles, never people, and the rule on fees is the same in every draft:
 * taking part is voluntary, any charge follows the local rules, and taking
 * part is never tied to marks or prizes.
 */

const SHAPE = record({
  title: s(),
  goals: list(),
  /** 课表: each slot, the course, what it does and which role teaches it. */
  schedule: list(record({ slot: s(), course: s(), content: s(), staff: s() })),
  safety: list(),
  fees: s(),
  assessment: s(),
  checkNote: s(),
});

export type AfterSchoolServiceDraft = Infer<typeof SHAPE>;

export interface AfterSchoolServiceInput {
  /** The kind of service the school wants to run, in the teacher's words. */
  topic: string;
  notes: string;
}

interface Course {
  match: RegExp;
  course: string;
  content: string;
  staff: string;
}

const COURSES: Course[] = [
  { match: /体育|运动|足球|篮球|跳绳|体能|武术/, course: "体育活动", content: "基本体能训练和球类活动，练习规则意识和团队合作。", staff: "外聘教师" },
  { match: /艺术|音乐|美术|合唱|书法|绘画|舞蹈/, course: "艺术活动", content: "合唱、绘画或书法练习，学期末安排一次展示。", staff: "本校教师" },
  { match: /科技|科学|机器人|编程|创客|实验/, course: "科技活动", content: "动手做科学实验或编程入门，完成一个小作品。", staff: "外聘教师" },
  { match: /阅读|读书|绘本|整本书|文学/, course: "阅读活动", content: "整本书阅读和交流，读完一本书后和同伴分享。", staff: "志愿者" },
  { match: /劳动|手工|种植|烹饪|园艺/, course: "劳动实践", content: "种植、手工或简单的烹饪，练习动手能力和安全操作。", staff: "本校教师" },
  { match: /英语|口语|听说/, course: "英语听说", content: "英语听说练习和情景对话，鼓励大胆开口。", staff: "本校教师" },
  { match: /数学|思维|奥数|计算/, course: "数学思维", content: "趣味数学题和计算练习，强调说清解题思路。", staff: "本校教师" },
];

const GENERAL_COURSES: Omit<Course, "match">[] = [
  { course: "兴趣活动", content: "由学生自选兴趣小组开展活动，学期末展示成果。", staff: "本校教师" },
  { course: "体育活动", content: "基本体能训练和球类活动，练习规则意识和团队合作。", staff: "外聘教师" },
  { course: "阅读活动", content: "整本书阅读和交流，读完一本书后和同伴分享。", staff: "志愿者" },
];

const SLOTS = ["周一 16:00—16:40", "周二 16:00—16:40", "周三 16:00—16:40", "周四 16:00—16:40", "周五 16:00—16:40"];

const SAFETY = [
  "每次活动前点名，结束时清点人数，与家长交接后再放学。",
  "活动前检查场地和器材，体育活动先做好热身。",
  "学生有事提前离校，须有家长或监护人确认并登记。",
  "如遇身体不适，先安排休息并联系家长，必要时及时送医。",
];

function demo(p: AfterSchoolServiceInput): AfterSchoolServiceDraft {
  const topic = asString(p.topic, "课后服务").trim() || "课后服务";
  const notes = asString(p.notes).trim();
  const matched = COURSES.filter((entry) => entry.match.test(topic)).slice(0, 3);
  const courses = matched.length > 0 ? matched : GENERAL_COURSES;

  const schedule = [
    { slot: SLOTS[0], course: "作业辅导", content: "学生在教室完成作业，教师答疑，不代写、不加量。", staff: "本校教师" },
    ...SLOTS.slice(1).map((slot, index) => {
      const course = courses[index % courses.length];
      return { slot, course: course.course, content: course.content, staff: course.staff };
    }),
  ];

  return {
    title: topic.includes("课后") ? `${topic}方案` : `${topic}课后服务方案`,
    goals: [
      "帮助学生在校内完成作业，减轻家庭的辅导负担。",
      "发展学生的兴趣和特长，丰富校园生活。",
      `围绕“${topic}”开展活动，让学生在参与中有所收获。`,
    ],
    schedule,
    safety: SAFETY,
    fees: "课后服务坚持自愿参加，学生和家长自主选择是否参加；如需收费，严格按照当地教育部门和物价部门的规定执行并公示；参加课后服务不得与学业成绩、评优评先和各类奖励挂钩。",
    assessment: "每学期末通过出勤情况、成果展示和家长反馈了解开展情况，不把参加课后服务的情况计入学科成绩。",
    checkNote: note(
      "请结合学校的场地、师资和时间安排核对课表；课后服务的收费和课程安排以当地教育部门的规定为准。",
      matched.length > 0 ? "" : `离线提供方没有收录“${topic}”这类课程的现成内容，课表是通用写法，请按学校实际补充。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnAfterSchoolService = defineCnFeature("cn_after_school_service", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份课后服务方案，主题由输入的 topic 给出。用简体中文，语气务实。title 写方案名称；goals 写三条目标；schedule 写五到六个时间段的课表，每段给出时间段、课程名称、具体内容和授课人员，staff 只能写本校教师、外聘教师或志愿者，不得写任何人的姓名；safety 写四条安全措施；fees 必须说明课后服务自愿参加、如需收费按当地规定执行并公示、参加课后服务不得与学业成绩和评优评先及各类奖励挂钩；assessment 用一两句话说明怎样了解开展情况，并说明不计入学科成绩。不得引用法律法规或文件的条款编号；checkNote 提醒教师结合学校实际核对课表，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "体育和科技",
    notes: "学校操场和科学实验室可以用，周五下午有外聘教师。",
  },
});
