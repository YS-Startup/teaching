import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { joinLines, recordLines } from "./notes";

/**
 * 职称述职报告: the statement a teacher makes when applying for a
 * professional title or a post, drafted from the teacher's own account of
 * their work. Every line of the draft comes from the notes: nothing is added
 * that the notes do not state, because a claim in a title application has to
 * be true and has to be backed by evidence.
 */

const SHAPE = record({
  title: s(),
  statement: s(),
  /** 教学工作 */
  teaching: list(),
  /** 教研工作 */
  research: list(),
  /** 服务与育人工作 */
  service: list(),
  /** 不足 */
  shortcomings: list(),
  outlook: s(),
  checkNote: s(),
});

export type TitleStatementDraft = Infer<typeof SHAPE>;

export interface TitleStatementInput {
  /** 申报的职称、岗位或任教学科。 */
  topic: string;
  /** 本人工作的事实：教学、教研、服务、不足和今后打算。 */
  notes: string;
}

/** How the opening of a statement is usually worded for a post or title. */
const POSTS: { match: RegExp; label: string; opening: string }[] = [
  { match: /正高级|高级教师|副高级|高级/, label: "高级教师", opening: "本人申报高级教师，现就任职以来的教育教学工作作述职报告。" },
  { match: /一级教师|一级/, label: "一级教师", opening: "本人申报一级教师，现就任职以来的教育教学工作作述职报告。" },
  { match: /二级教师|二级|初级/, label: "二级教师", opening: "本人申报二级教师，现就任职以来的教育教学工作作述职报告。" },
  { match: /骨干教师|骨干/, label: "骨干教师", opening: "本人申报骨干教师，现就任职以来的教育教学工作作述职报告。" },
  { match: /学科带头人|带头人|名师|工作室/, label: "学科带头人", opening: "本人申报学科带头人，现就任职以来的教育教学工作作述职报告。" },
  { match: /班主任/, label: "班主任", opening: "本人就班主任工作作述职报告。" },
  { match: /教研组长|备课组长|年级组长/, label: "教研组长", opening: "本人就教研组工作作述职报告。" },
];

const SHORTCOMING = /不足|欠缺|有待|仍需|存在问题|困难|不够|尚需|需要改进|薄弱/;
const OUTLOOK = /今后|下一步|接下来|计划|打算|将继续|继续|努力方向|展望|争取|今后工作/;
const RESEARCH = /课题|论文|教研|公开课|示范课|竞赛|比赛|获奖|成果|案例|文章|发表|立项|结题|研究|讲座/;
const SERVICE =
  /班主任|年级组|社团|值周|帮扶|指导.{0,4}青年|家校|家长|培训|公益|志愿|行政|教务|德育|少先队|团支部|实验室|图书|课外活动|课后服务|带教|师徒/;

function demo(payload: TitleStatementInput): TitleStatementDraft {
  const p = (payload ?? {}) as TitleStatementInput;
  const topic = asString(p.topic, "本次述职").trim() || "本次述职";
  const record = recordLines(asString(p.notes));

  const teaching: string[] = [];
  const research: string[] = [];
  const service: string[] = [];
  const shortcomings: string[] = [];
  const outlook: string[] = [];
  let unclassified = 0;

  for (const line of record) {
    if (SHORTCOMING.test(line)) shortcomings.push(line);
    else if (OUTLOOK.test(line)) outlook.push(line);
    else if (RESEARCH.test(line)) research.push(line);
    else if (SERVICE.test(line)) service.push(line);
    else {
      teaching.push(line);
      unclassified += 1;
    }
  }

  const post = POSTS.find((entry) => entry.match.test(topic));

  return {
    title: `述职报告：${topic}`,
    statement: note(
      post ? post.opening : `本人现就“${topic}”作述职报告。`,
      "本报告依据本人提供的事实整理，述职内容以备注中写明的为准。",
    ),
    teaching,
    research,
    service,
    shortcomings,
    outlook: outlook.length > 0 ? joinLines(outlook) : "备注中未写今后打算，请补充。",
    checkNote: note(
      "述职报告中的每一项陈述都必须真实，并有材料佐证（文件、证书、课表、获奖通知、论文或课题材料等）；本草稿没有增加备注中没有的成果。",
      record.length > 0
        ? "离线提供方只能把备注逐行归入各类别，无法核实内容，也无法润色表述，请逐条核对事实和归类。"
        : "备注为空，各栏目没有内容可整理。",
      unclassified > 0 ? `备注中有 ${unclassified} 条未写明类别，已列入“教学工作”，请核对。` : "",
      shortcomings.length === 0 ? "备注中未写不足，述职报告通常需要写明，请补充。" : "",
      post ? `开头按“${post.label}”的常见写法起草，请核对申报的系列和岗位是否准确。` : `离线提供方没有“${topic}”的常见开头写法，开头为通用写法，请按申报要求改写。`,
      DRAFT_NOTE,
    ),
  };
}

export const cnTitleStatement = defineCnFeature("cn_title_statement", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份职称或岗位述职报告，输入是申报的职称、岗位或学科，以及本人工作的事实。用简体中文，语言平实、得体。statement 写开头；teaching 写教学工作；research 写教研工作；service 写服务和育人工作；shortcomings 写存在的不足；outlook 写今后打算。只能整理输入中写明的事实，不得增加输入中没有的工作、成果、荣誉和数据，不得夸大表述；输入中没有写明不足或今后打算时，相应栏目写明“备注中未写”，不要替教师编造。checkNote 提醒每一项陈述都必须真实并有材料佐证，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "一级教师",
    notes: [
      "近三年承担五年级两个班的语文教学，每周 12 课时，作业全批全改。",
      "指导学生参加区级作文竞赛，有两名学生获奖。",
      "参与区级课题《小学语文读写结合的实践研究》，已结题。",
      "在区级教研活动中执教公开课一节。",
      "担任班主任五年，组织班级读书会和文化活动。",
      "指导两名青年教师备课和上课。",
      "不足：教学论文写得少，课题成果的整理不够及时。",
      "今后：继续做好读写结合的研究，争取形成可推广的做法。",
    ].join("\n"),
  },
});
