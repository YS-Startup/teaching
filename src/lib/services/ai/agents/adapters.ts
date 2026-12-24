import type { FeatureToolName } from "@/lib/ai/features";
import type { ActionKind, AgentId } from "@/lib/ai/agents/registry";
import { getDb } from "@/lib/db/connection";
import { addDays, todayInZone } from "@/lib/domain/dates";
import type { User } from "@/lib/types";
import { getSchool } from "../../school";
import { draftClassUpdate } from "../teacher-classroom";
import {
  draftAiLabeling,
  draftAiUseRules,
  draftAntiAddiction,
  draftDataSecurity,
  draftGuardianConsent,
  draftMinorAudit,
  draftPrivacyImpactAssessment,
  draftPrivacyNotice,
} from "../tools/compliance";
import {
  draftExamBlueprint,
  draftExamPaperPlan,
  draftExamPrepPlan,
  draftExamReview,
  draftExamStress,
  draftScoreAnalysis,
  EXAM_MINUTES,
} from "../tools/exam";
import {
  draftExamFamilySupport,
  draftHomeworkCoach,
  draftParentChildTalk,
  draftSleepEyeCare,
} from "../tools/family-education";
import { draftCarePlan, draftFamilyEduAdvice, draftGroupNotice, draftParentTalk } from "../tools/home-school";
import { analyzeWrongAnswers, draftHomeworkTiered, draftVariantPractice } from "../tools/homework";
import { draftHomeVisitOutline } from "../tools/homeroom";
import { draftKeyPoints, draftLearningObjectives, draftLessonDesign, draftStandardAlignment } from "../tools/prep";
import { draftAiDivide, draftMobileStudentsReport, draftRuralSupport, draftSchoolGroupPlan } from "../tools/region";
import {
  alertSummary,
  assignmentStats,
  auditSummary,
  consentSummary,
  ownAssignment,
  ownChild,
  ownClass,
  ownStudent,
  requireLeader,
  requireParent,
  requireTeacher,
  schoolFacts,
  schoolUsage,
  systemOf,
  type ToolAssignmentStats,
  type ToolClass,
  type ToolQuestionStat,
} from "../tools/shared";
import { draftDiseaseControl, draftEmergencyPlan, draftPsychCrisisPlan } from "../tools/wellbeing";
import { AiFeatureError } from "../core";
import { modelTextScrubber } from "../names";
import type { AgentTarget } from "./store";

/**
 * What each agent does with the school's data: which of its tools fit a
 * run, the facts its plan is made from, how each tool is called, and what it
 * proposes when it has finished.
 *
 * An agent has no tool of its own. Every step calls one of the school's
 * existing drafting services, which check who may ask, gather the smallest
 * set of facts the tool needs, run the tool and write its audit row. The
 * agent adds three things around those calls:
 *
 * - a rule that decides which tools fit this run, so that a step is never
 *   taken because a model thought it would be nice;
 * - one line of facts, with nothing personal in it, for the model's brief;
 * - the proposal it ends with, which a person approves or rejects.
 */

export interface AgentInput {
  topic: string;
  notes: string;
  scenario: string;
}

export interface AgentContext {
  user: User;
  target: AgentTarget;
  input: AgentInput;
  /** The latest draft of each tool the run has finished. */
  outputs: Map<string, unknown>;
  figures: Map<string, Record<string, unknown>>;
}

export interface AgentToolResult {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  figures?: Record<string, unknown>;
}

export interface ProposedAction {
  kind: ActionKind;
  payload: Record<string, unknown>;
}

export interface AgentAdapter {
  /**
   * The tools that fit this run, by rule, in the order the agent lists them.
   * Throws when the run cannot start: a class that is not the person's own,
   * an assignment nobody has turned in.
   */
  allowed(ctx: AgentContext): readonly FeatureToolName[];
  /** The facts the plan is made from, in the language of the school's system. Nothing personal. */
  facts(ctx: AgentContext): string;
  /** Call one of the agent's tools with these notes. */
  runTool(tool: string, ctx: AgentContext, notes: string): Promise<AgentToolResult>;
  /** What the agent proposes once every step is done. */
  propose(ctx: AgentContext): ProposedAction[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function text(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function percent(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

/** What a drafting service returned, read without trusting its type. */
function pick(result: unknown): AgentToolResult {
  const value = record(result);
  return {
    data: value.data,
    provider: text(value.provider, 60),
    model: text(value.model, 120),
    fallback: value.fallback === true,
    figures: isRecord(value.figures) ? value.figures : undefined,
  };
}

/** A tool of the hundred that takes the class, the topic and notes. */
type TopicTool = (teacher: User, input: { classId: string; topic: string; notes: string }) => Promise<unknown>;
/** A leader's tool that takes notes. */
type NotesTool = (actor: User, input: { notes: string }) => Promise<unknown>;

function callTopicTool(tools: Record<string, TopicTool>) {
  return async (tool: string, ctx: AgentContext, notes: string): Promise<AgentToolResult> => {
    const run = Object.hasOwn(tools, tool) ? tools[tool] : undefined;
    if (!run) throw new Error(`${tool} is not a tool of this agent`);
    return pick(await run(ctx.user, { classId: ctx.target.classId ?? "", topic: ctx.input.topic, notes }));
  };
}

function callNotesTool(tools: Record<string, NotesTool>) {
  return async (tool: string, ctx: AgentContext, notes: string): Promise<AgentToolResult> => {
    const run = Object.hasOwn(tools, tool) ? tools[tool] : undefined;
    if (!run) throw new Error(`${tool} is not a tool of this agent`);
    return pick(await run(ctx.user, { notes }));
  };
}

function classLine(user: User, classId: string): { cls: ToolClass; line: string } {
  const cls = ownClass(user, classId);
  const system = systemOf(user.schoolId);
  return {
    cls,
    line: `${cls.gradeLevel} 年级${cls.subjectZh}（${cls.stageName}），课时 ${system.periodMinutes(cls.stage)} 分钟。`,
  };
}

/* ------------------------------------------------------------- lesson prep */

const LESSON_PREP_TOOLS: Record<string, TopicTool> = {
  standard_alignment: draftStandardAlignment,
  learning_objectives: draftLearningObjectives,
  key_points: draftKeyPoints,
  lesson_design: draftLessonDesign,
  homework_tiered: draftHomeworkTiered,
};

const lessonPrep: AgentAdapter = {
  allowed(ctx) {
    requireTeacher(ctx.user, "运行备课智能体");
    const { cls } = classLine(ctx.user, ctx.target.classId ?? "");
    const tools: FeatureToolName[] = ["standard_alignment", "learning_objectives", "key_points", "lesson_design"];
    // A grade whose system sets no written homework gets no homework draft: the lesson's own
    // homework line is practice done in class.
    if (systemOf(ctx.user.schoolId).homeworkCapMinutes(cls.gradeLevel) !== 0) tools.push("homework_tiered");
    return tools;
  },
  facts(ctx) {
    const { cls, line } = classLine(ctx.user, ctx.target.classId ?? "");
    return `${line}${systemOf(ctx.user.schoolId).homeworkCapRule(cls.gradeLevel)}`;
  },
  runTool: callTopicTool(LESSON_PREP_TOOLS),
  propose: () => [],
};

/* ------------------------------------------------------- assignment review */

/** A question the class got wrong, with the wrong choices on record, that most needs going over. */
function weakestWrong(stats: ToolAssignmentStats): ToolQuestionStat | null {
  const candidates = stats.questions.filter(
    (question) => question.correctRate !== null && question.commonWrong.length > 0,
  );
  candidates.sort((a, b) => (a.correctRate as number) - (b.correctRate as number));
  return candidates[0] ?? null;
}

function reviewOf(ctx: AgentContext): { classId: string; title: string; stats: ToolAssignmentStats } {
  const assignment = ownAssignment(ctx.user, ctx.target.assignmentId ?? "");
  return { classId: assignment.classId, title: assignment.title, stats: assignmentStats(assignment) };
}

const assignmentReview: AgentAdapter = {
  allowed(ctx) {
    requireTeacher(ctx.user, "运行作业讲评智能体");
    const { stats } = reviewOf(ctx);
    if (stats.submitted === 0) throw new AiFeatureError("invalid", "还没有学生提交这份作业。");
    const tools: FeatureToolName[] = ["score_analysis", "exam_review"];
    // The two steps about one question are taken only when the marks show a question the class
    // got wrong and the wrong choices are on record.
    if (weakestWrong(stats)) tools.push("wrong_answer_analysis", "variant_practice");
    return tools;
  },
  facts(ctx) {
    const { title, stats } = reviewOf(ctx);
    const weak = stats.questions.filter((question) => question.correctRate !== null && question.correctRate < 0.7).length;
    const question = weakestWrong(stats);
    // The title and the question are the teacher's own words and may name a student; the facts
    // line names none. Scrub first, then cut to length, so a name cannot be cut in half and kept.
    const scrub = modelTextScrubber(ctx.user.schoolId);
    const lines = [
      `作业《${scrub(title).slice(0, 60)}》：${stats.submitted}/${stats.assigned} 人已提交，平均得分率 ${percent(stats.averagePct)}，及格率 ${percent(stats.passRate)}；${weak} 道题正确率低于 70%。`,
      question
        ? `最需要讲评的题是“${scrub(question.prompt).slice(0, 60)}”，正确率 ${percent(question.correctRate)}。`
        : "没有记录到选择题的错误选项。",
    ];
    return lines.join("");
  },
  async runTool(tool, ctx, notes) {
    const { classId, stats } = reviewOf(ctx);
    const question = weakestWrong(stats);
    const assignmentId = ctx.target.assignmentId ?? "";
    switch (tool) {
      case "score_analysis":
        return pick(await draftScoreAnalysis(ctx.user, { assignmentId, notes }));
      case "exam_review":
        return pick(await draftExamReview(ctx.user, { assignmentId, notes }));
      case "wrong_answer_analysis":
        if (!question) throw new Error("no question to analyse");
        return pick(
          await analyzeWrongAnswers(ctx.user, {
            classId,
            question: question.prompt,
            wrongAnswers: question.commonWrong.map((entry) => entry.answer).join("；"),
            notes,
          }),
        );
      case "variant_practice":
        if (!question) throw new Error("no question to vary");
        return pick(await draftVariantPractice(ctx.user, { classId, question: question.prompt, notes }));
      default:
        throw new Error(`${tool} is not a tool of this agent`);
    }
  },
  propose: () => [],
};

/* --------------------------------------------------------------- exam prep */

const EXAM_PREP_TOOLS: Record<string, TopicTool> = {
  exam_blueprint: draftExamBlueprint,
  exam_paper_plan: draftExamPaperPlan,
  exam_prep_plan: draftExamPrepPlan,
  exam_stress: draftExamStress,
};

const examPrep: AgentAdapter = {
  allowed(ctx) {
    requireTeacher(ctx.user, "运行备考智能体");
    classLine(ctx.user, ctx.target.classId ?? "");
    return ["exam_blueprint", "exam_paper_plan", "exam_prep_plan", "exam_stress"];
  },
  facts(ctx) {
    const { cls, line } = classLine(ctx.user, ctx.target.classId ?? "");
    return `${line}考试时长按学段为 ${EXAM_MINUTES[cls.stage]} 分钟，满分 100 分。`;
  },
  runTool: callTopicTool(EXAM_PREP_TOOLS),
  propose: () => [],
};

/* --------------------------------------------------------- family outreach */

const familyOutreach: AgentAdapter = {
  allowed(ctx) {
    requireTeacher(ctx.user, "运行家校沟通智能体");
    classLine(ctx.user, ctx.target.classId ?? "");
    return ["class_update", "group_notice"];
  },
  facts(ctx) {
    const { line } = classLine(ctx.user, ctx.target.classId ?? "");
    const row = getDb()
      .prepare("SELECT COUNT(*) AS n FROM enrollments WHERE class_id = ?")
      .get(ctx.target.classId ?? "") as { n: number };
    return `${line}班级有 ${row.n} 名学生。`;
  },
  async runTool(tool, ctx, notes) {
    switch (tool) {
      case "class_update":
        return pick(await draftClassUpdate(ctx.user, { classId: ctx.target.classId ?? "", notes }));
      case "group_notice":
        return pick(await draftGroupNotice(ctx.user, { topic: ctx.input.topic, notes }));
      default:
        throw new Error(`${tool} is not a tool of this agent`);
    }
  },
  propose(ctx) {
    const update = record(ctx.outputs.get("class_update"));
    const body = record(update.body);
    if (!text(update.subject) || !text(body.en) || !text(body.es) || !text(body.zh)) return [];
    return [
      {
        kind: "send_class_update",
        payload: {
          classId: ctx.target.classId ?? "",
          subject: text(update.subject, 200),
          body: { en: text(body.en, 4000), es: text(body.es, 4000), zh: text(body.zh, 4000) },
        },
      },
    ];
  },
};

/* --------------------------------------------------------- student support */

function studentLine(ctx: AgentContext): string {
  const student = ownStudent(ctx.user, ctx.target.classId ?? "", ctx.target.studentId ?? "");
  return `${student.gradeLevel} 年级（${student.stage}）；近 30 天出勤记录 ${student.attendance.days} 天，缺勤 ${student.attendance.absent}，迟到 ${student.attendance.late}；缺交 ${student.work.missing}，待交 ${student.work.dueSoon}。`;
}

const studentSupport: AgentAdapter = {
  allowed(ctx) {
    requireTeacher(ctx.user, "运行学生支持智能体");
    studentLine(ctx);
    return ["care_plan", "family_edu_advice", "parent_talk", "home_visit_outline"];
  },
  facts: studentLine,
  async runTool(tool, ctx, notes) {
    const target = { classId: ctx.target.classId ?? "", studentId: ctx.target.studentId ?? "", notes };
    switch (tool) {
      case "care_plan":
        return pick(await draftCarePlan(ctx.user, target));
      case "family_edu_advice":
        return pick(await draftFamilyEduAdvice(ctx.user, target));
      case "parent_talk":
        return pick(await draftParentTalk(ctx.user, { topic: ctx.input.topic, notes }));
      case "home_visit_outline":
        return pick(await draftHomeVisitOutline(ctx.user, { topic: ctx.input.topic, notes }));
      default:
        throw new Error(`${tool} is not a tool of this agent`);
    }
  },
  propose(ctx) {
    // The proposal is about a student of the teacher's own class: the relationship is checked
    // again now, and nothing about another student is read or proposed.
    ownStudent(ctx.user, ctx.target.classId ?? "", ctx.target.studentId ?? "");
    const clean = modelTextScrubber(ctx.user.schoolId, ctx.target.studentId ?? null);
    const care = record(ctx.outputs.get("care_plan"));
    // What the school will do, from the care plan's own measures. The goal is left for the
    // educator to write: a goal for a student is a person's decision, not a draft's.
    const strategy = records(care.measures)
      .slice(0, 5)
      .map((measure) => `${text(measure.measure)}（${text(measure.frequency)}，${text(measure.owner)}）`)
      .filter((line) => line.length > 4)
      .join("；")
      .slice(0, 600);
    // A student who already has a plan that is not closed: the proposal says so, and carries the
    // plan it would replace, so that the teacher decides with it in view.
    const existing = getDb()
      .prepare(
        "SELECT tier, goal, strategy FROM interventions WHERE student_id = ? AND status != 'closed' ORDER BY updated_at DESC LIMIT 1",
      )
      .get(ctx.target.studentId ?? "") as { tier: number; goal: string; strategy: string } | undefined;
    return [
      {
        kind: "save_support_plan",
        payload: {
          studentId: ctx.target.studentId ?? "",
          tier: 1,
          goal: "",
          strategy,
          replaces: existing
            ? {
                tier: existing.tier,
                goal: clean(typeof existing.goal === "string" ? existing.goal : "").slice(0, 300),
                strategy: clean(typeof existing.strategy === "string" ? existing.strategy : "").slice(0, 1000),
              }
            : null,
        },
      },
    ];
  },
};

/* --------------------------------------------------------- compliance pack */

const COMPLIANCE_TOOLS: Record<string, NotesTool> = {
  privacy_notice: draftPrivacyNotice,
  guardian_consent: draftGuardianConsent,
  privacy_impact_assessment: draftPrivacyImpactAssessment,
  minor_audit: draftMinorAudit,
};

const compliancePack: AgentAdapter = {
  allowed(ctx) {
    requireLeader(ctx.user, "运行合规智能体");
    schoolFacts(ctx.user);
    return ["privacy_notice", "guardian_consent", "privacy_impact_assessment", "minor_audit"];
  },
  facts(ctx) {
    const school = schoolFacts(ctx.user);
    return `${school.name}：学习伙伴对话保留 ${school.retentionDays} 天；${school.hasUnder14 ? "有" : "没有"} 14 岁以下的学生；AI 功能${school.aiEnabled ? "已" : "未"}启用。`;
  },
  runTool: callNotesTool(COMPLIANCE_TOOLS),
  propose(ctx) {
    const consent = record(ctx.outputs.get("guardian_consent"));
    const items = records(consent.items);
    if (items.length === 0) return [];
    // The consent form's own items become the tick boxes a guardian answers.
    const description = [
      text(consent.opening),
      ...items.map((item) => `· ${text(item.item)}：${text(item.purpose)}；${text(item.scope)}；${text(item.period)}`),
      text(consent.withdrawal),
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 2000);
    const fields = items
      .slice(0, 10)
      .map((item) => ({ label: `同意：${text(item.item)}`.slice(0, 200), type: "checkbox", required: true }));
    return [
      {
        kind: "create_form_draft",
        payload: {
          title: text(consent.title, 200) || "监护人同意书",
          description,
          dueDate: addDays(todayInZone(getSchool(ctx.user.schoolId).timezone), 14),
          fields,
        },
      },
    ];
  },
};

/* ------------------------------------------------------------ ai governance */

const AI_GOVERNANCE_TOOLS: Record<string, NotesTool> = {
  ai_use_rules: (actor, input) => draftAiUseRules(actor, { statement: "", notes: input.notes }),
  ai_labeling: draftAiLabeling,
  anti_addiction: draftAntiAddiction,
  data_security: draftDataSecurity,
};

const aiGovernance: AgentAdapter = {
  allowed(ctx) {
    requireLeader(ctx.user, "运行 AI 治理智能体");
    schoolFacts(ctx.user);
    return ["ai_use_rules", "ai_labeling", "anti_addiction", "data_security"];
  },
  facts(ctx) {
    const school = schoolFacts(ctx.user);
    const audit = auditSummary(ctx.user.schoolId, school.since);
    const features = audit.byFeature.map((entry) => entry.feature).join("、");
    return `${school.name}：近 ${school.periodDays} 天 AI 审计记录 ${audit.total} 条，其中模型调用 ${audit.calls} 次（${audit.ok} 次正常，${audit.fallback} 次由离线提供方回答）；调用过的功能：${features || "无"}。`;
  },
  runTool: callNotesTool(AI_GOVERNANCE_TOOLS),
  propose: () => [],
};

/* -------------------------------------------------------- safety readiness */

const safetyReadiness: AgentAdapter = {
  allowed(ctx) {
    requireLeader(ctx.user, "运行安全与健康智能体");
    schoolFacts(ctx.user);
    return ["psych_crisis_plan", "emergency_plan", "disease_control"];
  },
  facts(ctx) {
    const school = schoolFacts(ctx.user);
    const alerts = alertSummary(ctx.user.schoolId, school.since);
    return `${school.name}：近 ${school.periodDays} 天安全提醒 ${alerts.total} 条（高风险 ${alerts.high} 条，未处理 ${alerts.unresolved} 条）。只有数量，没有学生信息。`;
  },
  async runTool(tool, ctx, notes) {
    const input = { scenario: ctx.input.scenario, notes };
    switch (tool) {
      case "psych_crisis_plan":
        return pick(await draftPsychCrisisPlan(ctx.user, { notes }));
      case "emergency_plan":
        return pick(await draftEmergencyPlan(ctx.user, input));
      case "disease_control":
        return pick(await draftDiseaseControl(ctx.user, input));
      default:
        throw new Error(`${tool} is not a tool of this agent`);
    }
  },
  propose: () => [],
};

/* ------------------------------------------------------------ equity report */

const EQUITY_TOOLS: Record<string, NotesTool> = {
  ai_divide: draftAiDivide,
  mobile_students_report: draftMobileStudentsReport,
  rural_support: draftRuralSupport,
  school_group_plan: draftSchoolGroupPlan,
};

const equityReport: AgentAdapter = {
  allowed(ctx) {
    requireLeader(ctx.user, "运行区域与公平智能体");
    schoolFacts(ctx.user);
    return ["ai_divide", "mobile_students_report", "rural_support", "school_group_plan"];
  },
  facts(ctx) {
    const school = schoolFacts(ctx.user);
    const usage = schoolUsage(ctx.user.schoolId, school.since);
    const consent = consentSummary(ctx.user.schoolId);
    return `${school.name}：近 ${school.periodDays} 天学习伙伴使用 ${usage.sessions} 次，涉及 ${usage.students} 名学生，共 ${usage.minutes} 分钟；全校学生 ${consent.students} 人，监护人已同意 ${consent.granted} 人，已撤回 ${consent.revoked} 人，未答复 ${consent.none} 人。`;
  },
  runTool: callNotesTool(EQUITY_TOOLS),
  propose: () => [],
};

/* ---------------------------------------------------------- family support */

/** What a parent typed is about exams, in the three languages the interface is read in. */
const ABOUT_EXAMS = /考试|备考|复习|期中|期末|模拟考|测验|\b(?:exam|exams|test|tests|revision|finals?|midterms?)\b|\b(?:examen|exámenes|repaso|prueba|pruebas)\b/i;

function childLine(ctx: AgentContext): string {
  const child = ownChild(ctx.user, ctx.target.studentId ?? "");
  const cap = child.capMinutes === null ? "这个学段没有规定书面作业时长" : `书面作业上限每天 ${child.capMinutes} 分钟`;
  return `${child.gradeLevel} 年级（${child.stage}）；${cap}；待交作业 ${child.work.length} 项。`;
}

const familySupport: AgentAdapter = {
  allowed(ctx) {
    requireParent(ctx.user);
    childLine(ctx);
    const tools: FeatureToolName[] = ["homework_coach", "parent_child_talk", "sleep_eye_care"];
    if (ABOUT_EXAMS.test(ctx.input.topic)) tools.push("exam_family_support");
    return tools;
  },
  facts: childLine,
  async runTool(tool, ctx, notes) {
    const studentId = ctx.target.studentId ?? "";
    switch (tool) {
      case "homework_coach":
        return pick(await draftHomeworkCoach(ctx.user, { studentId, notes }));
      case "parent_child_talk":
        return pick(await draftParentChildTalk(ctx.user, { studentId, topic: ctx.input.topic, notes }));
      case "sleep_eye_care":
        return pick(await draftSleepEyeCare(ctx.user, { studentId, notes }));
      case "exam_family_support":
        return pick(await draftExamFamilySupport(ctx.user, { studentId, notes }));
      default:
        throw new Error(`${tool} is not a tool of this agent`);
    }
  },
  propose: () => [],
};

export const ADAPTERS: Record<AgentId, AgentAdapter> = {
  lesson_prep: lessonPrep,
  assignment_review: assignmentReview,
  exam_prep: examPrep,
  family_outreach: familyOutreach,
  student_support: studentSupport,
  compliance_pack: compliancePack,
  ai_governance: aiGovernance,
  safety_readiness: safetyReadiness,
  equity_report: equityReport,
  family_support: familySupport,
};
