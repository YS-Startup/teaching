/**
 * Deterministic checks on the language of a Chinese draft about a student's
 * work, before a teacher uses it. The same idea as
 * `src/lib/domain/feedback-language.ts`, which is English-only: wording that
 * describes the student instead of the work, labels them, compares them with
 * other students, or states an absolute the evidence is unlikely to support.
 *
 * Pure functions: no database, no model. A match is put in square brackets
 * for the teacher to rewrite; nothing is silently reworded.
 */
import type { FeedbackFlag, FeedbackFlagKind } from "./feedback-language";

interface Rule {
  kind: FeedbackFlagKind;
  pattern: RegExp;
  why: string;
  suggestion: string;
}

const RULES: Rule[] = [
  {
    kind: "deficit_language",
    pattern: /(懒惰|懒散|粗心|马虎|笨|蠢|不努力|不认真|不用心|敷衍|态度不端正|学习态度差)/,
    why: "描述的是学生而不是作业。",
    suggestion: "写明作业呈现了什么，例如“这一部分没有写出步骤”。",
  },
  {
    kind: "label",
    pattern: /(差生|后进生|学困生|问题学生|坏学生|捣蛋鬼|刺头|拖后腿)/,
    why: "给学生贴标签。",
    suggestion: "写明具体的技能和下一步。",
  },
  {
    kind: "label",
    pattern: /(该生|这个学生|这个孩子)(很|非常|比较|太|特别)?(差|弱|懒|笨|不认真|不行|不好)/,
    why: "评价的是学生本人。",
    suggestion: "改为对作业或行为的客观描述。",
  },
  {
    kind: "comparison",
    pattern: /(不如|比不上|比其他(同学|学生|人)|比别的(同学|学生)|全班最|年级最|倒数|名次靠后|别人都|其他同学都)/,
    why: "把学生与其他学生作比较。",
    suggestion: "与评分标准比较，而不是与同学比较。",
  },
  {
    kind: "absolute",
    pattern: /(总是|老是|从来(不|都|没有)|每次都|一直都|完全不|根本不|从来没有)/,
    why: "一次作业难以支持这样的绝对判断。",
    suggestion: "写出这次作业中具体的一处。",
  },
  {
    kind: "tone",
    pattern: /(你给我|不许|必须给我|否则后果|再这样就|罚你)/,
    why: "语气像训斥。",
    suggestion: "用平静、具体的句子说明要求。",
  },
];

/** Every wording rule the text breaks, in the order the rules are listed. */
export function findFeedbackFlagsZh(text: string): FeedbackFlag[] {
  const flags: FeedbackFlag[] = [];
  for (const rule of RULES) {
    const match = text.match(rule.pattern);
    if (match) flags.push({ kind: rule.kind, phrase: match[0], why: rule.why, suggestion: rule.suggestion });
  }
  return flags;
}

/** Put every flagged phrase in square brackets, so the teacher rewrites it. */
export function reviseFeedbackZh(text: string): string {
  let revised = text;
  for (const rule of RULES) {
    revised = revised.replace(new RegExp(rule.pattern.source, "g"), (match) => `【${match}】`);
  }
  return revised;
}
