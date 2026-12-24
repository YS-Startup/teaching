import { DRAFT_NOTE, asCount, asString, asStringArray, defineTool, list, note, record, s, type Infer } from "../tool";

/**
 * AI生成内容标识方案: where AI-generated content appears in this school and
 * how it is labelled. The features the audit log shows in use are sent as
 * facts, so the scheme names the places where a label is actually needed.
 * It is a draft for a person to decide, not legal advice.
 */

const SHAPE = record({
  title: s(),
  plan: s(),
  /** 显式标识: where a visible label is put. */
  explicit: list(),
  /** 隐式标识 */
  implicit: s(),
  /** 标识用语 */
  wording: list(),
  /** 核对清单 */
  checklist: list(),
  checkNote: s(),
});

export type AiLabelingDraft = Infer<typeof SHAPE>;

export interface AiLabelingInput {
  schoolName: string;
  /** The AI features the audit log shows a model call for, most used first. */
  featuresInUse: string[];
  /** How many model calls the audit log records for the period: not every audit row is a call. */
  totalCalls: number;
  /** Days the figures cover. */
  periodDays: number;
  notes: string;
}

/** The Chinese name of each feature, so the scheme reads like a school's own document. */
export const FEATURE_NAMES: Record<string, string> = {
  // An agent's own two model calls. Its drafting steps are recorded under the tools they call.
  agent_start: "智能体启动",
  agent_finish: "智能体小结",
  tutor: "学习伙伴",
  lesson_plan: "课时计划",
  quiz: "测验",
  feedback: "作业反馈",
  improve_message: "消息润色",
  translate: "翻译",
  explain: "解释",
  announcement: "公告",
  session_summary: "会话总结",
  assignment_report: "作业报告",
  feedback_check: "反馈检查",
  check_in: "每日签到",
  child_summary: "孩子小结",
  differentiate: "分层材料",
  support_plan: "支持计划",
  session_recap: "会话回顾",
  self_explain: "自我解释",
  rephrase: "换个说法",
  word_help: "词语帮助",
  session_reflection: "会话反思",
  stuck_starter: "卡住时的提示",
  standard_alignment: "课标对齐",
  unit_design: "大单元整体设计",
  lesson_design: "课时教学设计",
  learning_objectives: "学习目标与评价标准",
  key_points: "重难点突破",
  situational_task: "情境与驱动任务",
  interdisciplinary: "跨学科主题学习",
  inquiry_lab: "实验探究设计",
  lesson_reflection: "教学反思",
  homework_time: "作业时长估算",
  homework_tiered: "分层作业设计",
  homework_weekly: "周作业计划",
  homework_quality: "作业质量检查",
  wrong_answer_analysis: "错题归因",
  variant_practice: "变式练习",
  holiday_homework: "假期实践作业",
  homework_review: "作业讲评稿",
  poetry_teaching: "古诗词教学",
  classical_text: "文言文疏通",
  essay_rubric: "作文评分量表",
  essay_feedback: "作文批改建议",
  essay_prompt: "作文命题",
  hanzi_teaching: "汉字书写指导",
  words_review: "字词句基础",
  whole_book: "整本书阅读",
  oral_communication: "口语交际",
  math_solutions: "一题多解",
  math_modeling: "数学建模与综合实践",
  concept_map: "知识结构梳理",
  formula_cards: "公式定理卡片",
  science_phenomenon: "生活中的科学",
  calculation_format: "计算题规范与验算",
  question_types: "题型归纳",
  listening_script: "听力材料",
  speaking_task: "听说任务",
  reading_material: "阅读理解材料",
  grammar_focus: "语法专项",
  writing_guide: "书面表达指导",
  vocab_memory: "词汇助记",
  exam_blueprint: "双向细目表",
  exam_paper_plan: "试卷结构设计",
  score_analysis: "成绩质量分析",
  exam_review: "试卷讲评设计",
  holistic_comment: "综合素质评价评语",
  exam_prep_plan: "中高考备考计划",
  exam_stress: "考前心理辅导",
  collective_prep: "集体备课纪要",
  lesson_observation: "听评课记录",
  research_topic: "小课题研究方案",
  title_statement: "职称述职报告",
  ethics_prompt: "师德师风自查",
  teacher_ai_literacy: "教师 AI 素养自评",
  class_meeting: "主题班会设计",
  flag_speech: "国旗下讲话",
  class_rules: "班级公约",
  home_visit_outline: "家访提纲",
  bullying_lesson: "防欺凌教育",
  mental_health_lesson: "心理健康教育课",
  safety_lesson: "安全教育课",
  labor_education: "劳动教育任务",
  aesthetic_activity: "美育活动",
  culture_education: "中华优秀传统文化教育",
  parent_meeting: "家长会方案",
  group_notice: "班级群通知",
  parent_talk: "家长沟通话术",
  family_edu_advice: "家庭教育指导",
  care_plan: "特殊家庭关爱",
  after_school_service: "课后服务方案",
  homework_coach: "家庭作业辅导",
  screen_time_pact: "电子产品使用约定",
  sleep_eye_care: "睡眠与护眼",
  parent_child_talk: "亲子沟通",
  exam_family_support: "备考期家庭支持",
  family_edu_duties: "监护人责任清单",
  coach_poetry: "古诗品读",
  coach_essay: "作文修改",
  coach_wrong_answer: "错题反思",
  coach_speaking: "英语口语",
  coach_hanzi: "汉字书写",
  coach_review_plan: "复习计划",
  privacy_notice: "个人信息保护告知书",
  guardian_consent: "监护人同意书",
  privacy_impact_assessment: "个人信息保护影响评估",
  app_filing: "教育 APP 备案材料",
  ai_labeling: "AI 生成内容标识方案",
  algorithm_filing: "算法与生成式 AI 备案",
  data_security: "数据安全与出境",
  minor_audit: "未成年人保护合规审计",
  anti_addiction: "防沉迷与青少年模式",
  tool_whitelist: "进校园应用审核意见",
  ai_use_rules: "生成式 AI 使用规范",
  exam_material_check: "试题保密检查",
  emergency_plan: "突发事件应急预案",
  food_safety: "食品安全与营养",
  disease_control: "传染病防控",
  psych_crisis_plan: "心理危机干预预案",
  school_group_plan: "集团化办学帮扶",
  rural_support: "乡村教育支持",
  ai_divide: "数字鸿沟评估",
  mobile_students_report: "随迁子女与留守儿童专项",
};

/** How many of the features in use the plan names. */
const NAMED_FEATURES = 12;

function demo(p: AiLabelingInput): AiLabelingDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const inUse = asStringArray(p.featuresInUse);
  const features = inUse.slice(0, NAMED_FEATURES);
  const cut = inUse.length > features.length;
  const totalCalls = asCount(p.totalCalls);
  const periodDays = Math.max(1, asCount(p.periodDays) || 30);
  const notes = asString(p.notes).trim();
  const names = features.map((feature) => FEATURE_NAMES[feature] ?? feature);

  return {
    title: `${schoolName}人工智能生成内容标识方案`,
    plan:
      names.length > 0
        ? `平台记录显示，本校近 ${periodDays} 天使用过的 AI 功能共 ${inUse.length} 项${cut ? `，下面只列出使用最多的 ${features.length} 项` : ""}：${names.join("、")}；这些功能共调用 ${totalCalls} 次。这些功能生成的内容，在发给学生、家长或对外发布之前，须在显著位置标注为 AI 生成；经教师修改后发出的，保留“AI 起草、教师审核”的说明。`
        : `平台记录中没有本校近 ${periodDays} 天的 AI 使用记录。请按本校实际使用的 AI 功能补充标识范围：凡是由 AI 起草、再由人审核后发出的内容，都应在显著位置标注。`,
    explicit: [
      "AI 起草的作业反馈、评语和家校消息，在正文的开头或结尾标注“AI 生成”。",
      "学习伙伴的对话界面常驻说明：回答由 AI 生成，可能出错，请和老师、同学核对。",
      "教师审核后发出的内容保留标注，不因人工修改而删除。",
      "对外发布的通知、公告如含 AI 生成内容，在文末注明。",
      "图片、音频、视频等合成内容，在画面或开头标注。",
    ],
    implicit:
      "在文件元数据中保留生成信息（生成工具、生成时间），导出、打印和转发时尽量保留。平台是否支持隐式标识，须向平台运营方确认；不支持的，应在文件或页面中用文字说明。",
    wording: [
      "作业反馈：本反馈由 AI 起草，经教师审核后发出。",
      "学习伙伴：我是 AI 学习伙伴，回答可能出错，请和老师、同学核对。",
      "家校消息：本消息由 AI 起草，经教师审核后发出。",
      "公告与通知：本文含 AI 生成内容，已由学校审核。",
      "图片与音视频：本图（音频、视频）由 AI 生成。",
    ],
    checklist: [
      "所有 AI 生成的内容在发出前是否都有显式标识？",
      "标识是否在显著位置、清晰可辨？",
      "学生和家长的界面上是否能看到标识？",
      "导出、打印和转发的内容是否保留标识？",
      "隐式标识是否可用？不可用时是否有替代说明？",
      "教师是否知道哪些内容需要标注、由谁标注？",
    ],
    checkNote: note(
      "本方案为 AI 草稿，须对照《人工智能生成合成内容标识办法》《生成式人工智能服务管理暂行办法》和主管部门的最新要求核对，并请具备法律专业知识的人员审核；平台各页面是否支持标识，须向平台运营方确认。",
      names.length === 0 ? "平台记录中没有 AI 使用记录，草案未列出具体功能，请按本校实际补充。" : "",
      cut ? `平台记录中在用的功能超过 ${NAMED_FEATURES} 项，草案只列出了使用最多的 ${NAMED_FEATURES} 项，其余功能请一并纳入标识范围。` : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const aiLabeling = defineTool("ai_labeling", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《人工智能生成内容标识方案》。用简体中文，条理清楚。plan 说明本校哪些 AI 功能生成的内容需要标识，只使用输入给出的功能名称，输入功能多于十二项时只列前十二项并写明未全部列出；explicit 写明在哪些位置做显式标识；implicit 说明隐式标识的做法和需要向平台确认的地方；wording 给出五条约定的标识用语；checklist 写六条核对清单。不得引用具体法条编号；checkNote 提醒须对照标识办法和学校实际审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    featuresInUse: ["feedback", "tutor", "homework_time"],
    totalCalls: 42,
    periodDays: 30,
    notes: "",
  },
});
