import { DRAFT_NOTE, asString, defineCnFeature, list, note, oneOf, record, s, type Infer } from "../shared";

/**
 * 进校园应用审核意见: a review of a tool the school is thinking of letting
 * in, against seven dimensions. The offline answer's verdict is always
 * 补充材料后再审 unless the notes affirm that the tool is filed and that
 * its data handling is known, because the school has to check the filing
 * itself. A note that merely mentions filing or data, or that says the
 * filing failed or is still under review, is not an affirmation.
 * It is a draft, not legal advice.
 */

const VERDICTS = ["可进入", "补充材料后再审", "不建议进入"] as const;
type Verdict = (typeof VERDICTS)[number];

const SHAPE = record({
  title: s(),
  opinion: s(),
  /** 审核维度: each dimension, what was found and what it rests on. */
  dimensions: list(record({ dimension: s(), conclusion: s(), basis: s() })),
  /** 需补充或整改的事项 */
  fixes: list(),
  /** 备案核对 */
  filing: list(),
  verdict: oneOf(VERDICTS),
  checkNote: s(),
});

export type ToolWhitelistDraft = Infer<typeof SHAPE>;

export interface ToolWhitelistInput {
  schoolName: string;
  /** The tool's name. */
  name: string;
  /** What the school would use it for. */
  purpose: string;
  /** What data the tool would get; may be empty. */
  dataShared: string;
  notes: string;
}

/** Where one note ends: the notes are read clause by clause. */
const CLAUSE_END = /[，,。；;、！？!?\s]/;

/** The clauses of the notes that mention `keyword`. */
function clausesAbout(notes: string, keywords: string[]): string[] {
  return notes
    .split(CLAUSE_END)
    .filter((clause) => keywords.some((keyword) => clause.includes(keyword)));
}

/** Words that say a thing is not so, or not so yet. */
const NOT_SO = /没|未|不|无|待|拟|准备|计划|正在|申请|审核中|办理中|驳回|退回|过期|失效/;

/** Does a clause affirm `word`, with nothing before it in the clause that says it is not so? */
function affirms(clause: string, word: string | RegExp): boolean {
  const at = clause.search(word);
  return at >= 0 && !NOT_SO.test(clause.slice(0, at));
}

/** Do the notes affirm `word` of the clauses about `keywords`, and deny it in none of them? */
function saysAbout(notes: string, keywords: string[], word: string | RegExp): boolean {
  const said = clausesAbout(notes, keywords).filter((clause) => clause.search(word) >= 0);
  return said.length > 0 && said.every((clause) => affirms(clause, word));
}

/** Does the notes text say the tool is filed? Only an affirmative phrase counts. */
function saysFiled(notes: string): boolean {
  return saysAbout(notes, ["备案"], /已备案|备案号|备案通过|完成备案|备案已完成|已取得备案|已办结/);
}

/** Does the notes text say how the tool handles data? Only an affirmative phrase counts. */
function saysDataKnown(notes: string): boolean {
  return saysAbout(
    notes,
    ["数据", "隐私"],
    /已说明|已确认|已提供|已公开|已披露|已告知|已了解|已核对|已知|清楚|明确|有说明|详见/,
  );
}

function demo(p: ToolWhitelistInput): ToolWhitelistDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const name = asString(p.name, "该工具").trim() || "该工具";
  const purpose = asString(p.purpose, "教学使用").trim() || "教学使用";
  const dataShared = asString(p.dataShared).trim();
  const notes = asString(p.notes).trim();

  const filed = saysFiled(notes);
  const dataKnown = saysDataKnown(notes);
  const verdict: Verdict = filed && dataKnown ? "可进入" : "补充材料后再审";
  const known = verdict === "可进入";
  const missing = [!filed && "是否已备案", !dataKnown && "数据处理方式"].filter(Boolean).join("和");

  return {
    title: `${schoolName}关于“${name}”进校园的审核意见`,
    opinion: `${schoolName}拟引入“${name}”，用途为${purpose}。经对照备案情况、个人信息保护、未成年人保护、内容与价值导向、收费、教育教学必要性和数据安全七个方面审核，${
      known
        ? "备注中已说明该工具已备案及其数据处理方式，但仍须学校在备案系统核对备案信息后方可使用。"
        : `现有材料不足以判断该工具是否适合进入校园：备注中未说明${missing}，请补充材料后再审。`
    }是否准入由学校决定。`,
    dimensions: [
      {
        dimension: "备案情况",
        conclusion: filed
          ? "备注中说明该工具已备案或已提供备案号；仍请在省级教育移动互联网应用程序备案系统核对备案主体、备案号和备案范围。"
          : "备注中没有说明该工具已备案，也没有提供备案号；平台记录无法显示备案情况，须在省级教育移动互联网应用程序备案系统核对备案主体、备案号和备案范围。",
        basis: "《教育移动互联网应用程序备案管理办法》",
      },
      {
        dimension: "个人信息保护",
        conclusion: dataShared
          ? `该工具将获得：${dataShared}。须确认其处理目的、方式、期限，是否取得监护人同意，以及是否向第三方提供。`
          : "尚未说明该工具会获得哪些数据，须先补充，再谈个人信息保护。",
        basis: "《个人信息保护法》《儿童个人信息网络保护规定》",
      },
      {
        dimension: "未成年人保护",
        conclusion: "须确认该工具是否有防沉迷和青少年模式、内容审核和投诉举报渠道，以及是否适合本校学生的年龄。",
        basis: "《未成年人网络保护条例》",
      },
      {
        dimension: "内容与价值导向",
        conclusion: "须抽查该工具生成和推荐的内容，确认符合教育方针，不含违法和不良信息。",
        basis: "《生成式人工智能服务管理暂行办法》",
      },
      {
        dimension: "收费",
        conclusion: "须确认收费项目、标准、方式和退费规则；不得强制使用，不得强制收费。",
        basis: "《教育移动互联网应用程序备案管理办法》和学校收费管理规定",
      },
      {
        dimension: "教育教学必要性",
        conclusion: `该工具用于${purpose}。须说明它与现有教学方式的区别、适用年级和课时安排，确认确有引入的必要。`,
        basis: "《中小学生生成式人工智能使用指南（2025年版）》",
      },
      {
        dimension: "数据安全",
        conclusion: `${
          dataKnown
            ? "备注中已说明该工具的数据处理方式，仍须确认"
            : "备注中未说明该工具的数据处理方式，须先补充，再确认"
        }数据存放地点、是否出境、加密和访问控制措施，以及数据的保存期限和删除方式。`,
        basis: "《个人信息保护法》",
      },
    ],
    fixes: [
      "请平台运营方提供备案号、备案主体和备案范围说明。",
      "请提供隐私政策、个人信息处理规则和监护人同意方案。",
      "请说明未成年人保护措施：防沉迷、青少年模式、内容审核和投诉举报渠道。",
      "请提供收费项目、标准和退费规则。",
      "请说明数据存放地点、是否出境、保存期限和删除方式。",
      "请提供与教学使用有关的功能说明和适用年级建议。",
    ],
    filing: [
      "备案主体与本校的使用主体是否一致？",
      "备案号和备案范围是否覆盖本校要使用的功能？",
      "备案信息是否在有效期内？版本更新是否需要重新备案？",
      "是否含生成式人工智能功能？如是，是否另行办理算法备案？",
    ],
    verdict,
    checkNote: note(
      "本审核意见为 AI 草稿，是否准入由学校决定；须对照《教育移动互联网应用程序备案管理办法》《个人信息保护法》《未成年人网络保护条例》和主管部门的最新要求审核，并请具备法律专业知识的人员把关。",
      notes ? "离线提供方只识别备注中是否明确说明已备案和数据处理方式，无法使用备注的其他内容。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnToolWhitelist = defineCnFeature("cn_tool_whitelist", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份进校园应用的审核意见。用简体中文，条理清楚。opinion 概括审核结论；dimensions 逐项写明维度、结论和依据，维度固定为备案情况、个人信息保护、未成年人保护、内容与价值导向、收费、教育教学必要性和数据安全；fixes 列出需要补充或整改的事项；filing 列出备案核对事项；verdict 只能是“可进入”“补充材料后再审”或“不建议进入”，材料不足时写“补充材料后再审”。不得引用具体法条编号；checkNote 提醒是否准入由学校决定、须请具备法律专业知识的人员审核，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    name: "某智能练习应用",
    purpose: "初中数学课后练习与错题整理",
    dataShared: "学生姓名、年级、练习记录和错题",
    notes: "",
  },
});
