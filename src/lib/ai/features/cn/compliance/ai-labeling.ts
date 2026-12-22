import { DRAFT_NOTE, asCount, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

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
  cn_standard_alignment: "课标对齐",
  cn_unit_design: "大单元整体设计",
  cn_lesson_design: "课时教学设计",
  cn_learning_objectives: "学习目标与评价标准",
  cn_key_points: "重难点突破",
  cn_situational_task: "情境与驱动任务",
  cn_interdisciplinary: "跨学科主题学习",
  cn_inquiry_lab: "实验探究设计",
  cn_lesson_reflection: "教学反思",
  cn_homework_time: "作业时长估算",
  cn_homework_tiered: "分层作业设计",
  cn_homework_weekly: "周作业计划",
  cn_homework_quality: "作业质量检查",
  cn_wrong_answer_analysis: "错题归因",
  cn_variant_practice: "变式练习",
  cn_holiday_homework: "假期实践作业",
  cn_homework_review: "作业讲评稿",
  cn_poetry_teaching: "古诗词教学",
  cn_classical_text: "文言文疏通",
  cn_essay_rubric: "作文评分量表",
  cn_essay_feedback: "作文批改建议",
  cn_essay_prompt: "作文命题",
  cn_hanzi_teaching: "汉字书写指导",
  cn_words_review: "字词句基础",
  cn_whole_book: "整本书阅读",
  cn_oral_communication: "口语交际",
  cn_math_solutions: "一题多解",
  cn_math_modeling: "数学建模与综合实践",
  cn_concept_map: "知识结构梳理",
  cn_formula_cards: "公式定理卡片",
  cn_science_phenomenon: "生活中的科学",
  cn_calculation_format: "计算题规范与验算",
  cn_question_types: "题型归纳",
  cn_listening_script: "听力材料",
  cn_speaking_task: "听说任务",
  cn_reading_material: "阅读理解材料",
  cn_grammar_focus: "语法专项",
  cn_writing_guide: "书面表达指导",
  cn_vocab_memory: "词汇助记",
  cn_exam_blueprint: "双向细目表",
  cn_exam_paper_plan: "试卷结构设计",
  cn_score_analysis: "成绩质量分析",
  cn_exam_review: "试卷讲评设计",
  cn_zzpj_comment: "综合素质评价评语",
  cn_exam_prep_plan: "中高考备考计划",
  cn_exam_stress: "考前心理辅导",
  cn_collective_prep: "集体备课纪要",
  cn_lesson_observation: "听评课记录",
  cn_research_topic: "小课题研究方案",
  cn_title_statement: "职称述职报告",
  cn_ethics_prompt: "师德师风自查",
  cn_teacher_ai_literacy: "教师 AI 素养自评",
  cn_class_meeting: "主题班会设计",
  cn_flag_speech: "国旗下讲话",
  cn_class_rules: "班级公约",
  cn_home_visit_outline: "家访提纲",
  cn_bullying_lesson: "防欺凌教育",
  cn_mental_health_lesson: "心理健康教育课",
  cn_safety_lesson: "安全教育课",
  cn_labor_education: "劳动教育任务",
  cn_aesthetic_activity: "美育活动",
  cn_culture_education: "中华优秀传统文化教育",
  cn_parent_meeting: "家长会方案",
  cn_group_notice: "班级群通知",
  cn_parent_talk: "家长沟通话术",
  cn_family_edu_advice: "家庭教育指导",
  cn_care_plan: "特殊家庭关爱",
  cn_after_school_service: "课后服务方案",
  cn_homework_coach: "家庭作业辅导",
  cn_screen_time_pact: "电子产品使用约定",
  cn_sleep_eye_care: "睡眠与护眼",
  cn_parent_child_talk: "亲子沟通",
  cn_exam_family_support: "备考期家庭支持",
  cn_family_edu_duties: "监护人责任清单",
  cn_coach_poetry: "古诗品读",
  cn_coach_essay: "作文修改",
  cn_coach_wrong_answer: "错题反思",
  cn_coach_speaking: "英语口语",
  cn_coach_hanzi: "汉字书写",
  cn_coach_review_plan: "复习计划",
  cn_privacy_notice: "个人信息保护告知书",
  cn_guardian_consent: "监护人同意书",
  cn_pipia: "个人信息保护影响评估",
  cn_app_filing: "教育 APP 备案材料",
  cn_ai_labeling: "AI 生成内容标识方案",
  cn_algorithm_filing: "算法与生成式 AI 备案",
  cn_data_security: "数据安全与出境",
  cn_minor_audit: "未成年人保护合规审计",
  cn_anti_addiction: "防沉迷与青少年模式",
  cn_tool_whitelist: "进校园应用审核意见",
  cn_ai_use_rules: "生成式 AI 使用规范",
  cn_exam_material_check: "试题保密检查",
  cn_emergency_plan: "突发事件应急预案",
  cn_food_safety: "食品安全与营养",
  cn_disease_control: "传染病防控",
  cn_psych_crisis_plan: "心理危机干预预案",
  cn_school_group_plan: "集团化办学帮扶",
  cn_rural_support: "乡村教育支持",
  cn_ai_divide: "数字鸿沟评估",
  cn_migrant_report: "随迁子女与留守儿童专项",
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

export const cnAiLabeling = defineCnFeature("cn_ai_labeling", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份《人工智能生成内容标识方案》。用简体中文，条理清楚。plan 说明本校哪些 AI 功能生成的内容需要标识，只使用输入给出的功能名称，输入功能多于十二项时只列前十二项并写明未全部列出；explicit 写明在哪些位置做显式标识；implicit 说明隐式标识的做法和需要向平台确认的地方；wording 给出五条约定的标识用语；checklist 写六条核对清单。不得引用具体法条编号；checkNote 提醒须对照标识办法和学校实际审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    featuresInUse: ["feedback", "tutor", "cn_homework_time"],
    totalCalls: 42,
    periodDays: 30,
    notes: "",
  },
});
