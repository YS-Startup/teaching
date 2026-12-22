import { DRAFT_NOTE, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 生成式AI使用规范: the school rule on generative AI, for students and
 * teachers. The stage rules of the 2025 guideline and the school's own
 * approved statement are sent as facts, so the rule is drafted from what the
 * school has already decided. It is a draft for the school to publish, not
 * legal advice.
 */

const SHAPE = record({
  title: s(),
  /** 总则 */
  rules: s(),
  /** 学生守则 */
  studentRules: list(),
  /** 教师守则 */
  teacherRules: list(),
  /** 禁止事项 */
  prohibitions: list(),
  /** AI 使用声明 */
  declaration: s(),
  /** 依据 */
  bases: list(),
  checkNote: s(),
});

export type AiUseRulesDraft = Infer<typeof SHAPE>;

export interface AiUseRulesInput {
  schoolName: string;
  /** The grades the study partner is open to. */
  tutorGrades: number[];
  /** The school's approved statement on the use of AI; may be empty. */
  statement: string;
  /** What the 2025 guideline says each stage may do, in its own words. */
  stageRules: string[];
  notes: string;
}

function demo(p: AiUseRulesInput): AiUseRulesDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const notes = asString(p.notes).trim();
  const grades = (Array.isArray(p.tutorGrades) ? p.tutorGrades : []).map((grade) => String(grade)).filter(Boolean);
  const statement = asString(p.statement).trim();
  const stageRules = asStringArray(p.stageRules);
  const short = statement.length > 200 ? `${statement.slice(0, 200)}……` : statement;

  return {
    title: `${schoolName}生成式人工智能使用规范`,
    rules: `${schoolName}在教学和管理中使用生成式人工智能工具，遵循教师指导、学生主体、人工审核、留痕可查的原则。本规范适用于本校教师和学生在使用平台及其他生成式工具时的行为。${
      grades.length > 0 ? `学习伙伴目前向 ${grades.join("、")} 年级开放。` : ""
    }${short ? `本校已发布的使用说明为：${short}` : ""}`,
    studentRules: [
      "在教师发布的学习空间内使用学习伙伴，按教师的要求完成任务。",
      "把 AI 当作提示和追问的对象，自己完成思考和作答，不直接抄写生成内容。",
      "对 AI 给出的信息先核对再使用，发现错误或不当内容及时告诉老师。",
      "提交作业时填写 AI 使用声明，说明是否使用、用在哪个环节。",
      "不把姓名、住址、联系方式等个人信息输入 AI 工具。",
      "不同年级按《中小学生生成式人工智能使用指南（2025年版）》分阶段使用：小学阶段在教师指导下使用，初中阶段适度探索并分析生成内容，高中阶段可在探究式、项目式学习中较广泛使用。",
    ],
    teacherRules: [
      "使用 AI 起草的教学材料、作业反馈和家校沟通内容，须先审核再发给学生或家长。",
      "不把考试材料和学生的个人信息输入 AI 工具。",
      "不直接用 AI 的输出来评价学生，评价由教师作出。",
      "向学生说明哪些内容是 AI 生成的，并在显著位置标注。",
      "要求学生填写 AI 使用声明，并核对声明与作业内容是否一致。",
      "发现学生不当使用 AI 时，以教育和引导为主，按学校规定处理。",
    ],
    prohibitions: [
      "不得复制生成内容直接作为作业或考试答案。",
      "不得在考试中使用生成式工具。",
      "不得把考试材料或学生的个人信息输入 AI 工具。",
      "不得用 AI 生成的内容冒充自己的作品。",
      "不得利用 AI 制作、传播违法和不良信息，或侵害他人权益。",
    ],
    declaration:
      "学生在提交作业时须填写《AI 使用声明》：是否使用生成式工具；使用了哪个工具；用在哪个环节（如查找资料、梳理思路、修改语句）；哪些内容由 AI 生成。未使用的，写明“未使用”。声明由学生本人填写，教师核对后与作业一并保存。",
    bases: [
      ...stageRules,
      "《未成年人网络保护条例》关于未成年人保护的要求，学校在组织学生使用 AI 工具时一并遵守。",
      "《生成式人工智能服务管理暂行办法》关于服务提供者责任的要求，学校在使用生成式人工智能服务时一并遵守。",
    ],
    checkNote: note(
      "本规范为 AI 草稿，须由学校结合《中小学生生成式人工智能使用指南（2025年版）》《未成年人网络保护条例》和本校实际审核，并请具备法律专业知识的人员把关。",
      statement ? "" : "平台设置中没有本校已批准的 AI 使用说明，草案中的相关表述为通用写法。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnAiUseRules = defineCnFeature("cn_ai_use_rules", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《生成式人工智能使用规范》。用简体中文，条理清楚。rules 写总则；studentRules 写六条学生守则；teacherRules 写六条教师守则；prohibitions 必须包含不得复制生成内容直接作为作业或考试答案、不得在考试中使用生成式工具、不得把考试材料或学生个人信息输入 AI 工具；declaration 写明学生在提交作业时须如何声明 AI 的使用；bases 写明依据，输入给出的分阶段要求要原样列入。不得引用具体法条编号；checkNote 提醒须由学校和法律专业人士审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    tutorGrades: [4, 5, 6, 7],
    statement: "BrightPath's AI study partner may be used only inside spaces a teacher has published.",
    stageRules: [
      "《中小学生生成式人工智能使用指南（2025年版）》：小学阶段学生不应独立使用开放式内容生成功能，应在教师指导下使用。",
      "《中小学生生成式人工智能使用指南（2025年版）》：初中阶段学生可适度探索生成式工具，重点分析生成内容的合理性与准确性。",
      "《中小学生生成式人工智能使用指南（2025年版）》：高中阶段学生可在探究式、项目式学习中较广泛使用生成式工具。",
    ],
    notes: "",
  },
});
