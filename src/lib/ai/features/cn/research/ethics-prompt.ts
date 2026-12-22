import { DRAFT_NOTE, asString, defineCnFeature, list, note, oneOf, record, s, type Infer } from "../shared";
import { recordLines } from "./notes";

/**
 * 师德师风自查: the self-check a teacher makes against the professional
 * ethics expected of a Chinese teacher. The checklist is the school's own
 * code in practice: the items, the reminder for each, and where the teacher
 * says they stand. An item the notes do not speak of is written 需改进, never
 * 已做到: a self-check that passes itself is worth nothing. The prohibitions
 * are always listed, because they are what the teacher must not do.
 */

const SHAPE = record({
  title: s(),
  /** 自查项目: the item, what to remember, and where the teacher says they stand. */
  checklist: list(record({ item: s(), reminder: s(), status: oneOf(["已做到", "需改进", "不适用"]) })),
  /** 风险点 */
  risks: list(),
  /** 承诺 */
  commitments: list(),
  /** 禁止性要求 */
  prohibitions: list(),
  checkNote: s(),
});

export type EthicsPromptDraft = Infer<typeof SHAPE>;

export interface EthicsPromptInput {
  /** 岗位或时段，如“班主任”“2026 年春季学期”。 */
  topic: string;
  /** 本人对照师德要求的实际情况、风险和承诺。 */
  notes: string;
}

interface Item {
  item: string;
  keys: RegExp;
  reminder: string;
}

const ITEMS: Item[] = [
  {
    item: "爱岗敬业",
    keys: /备课|上课|到岗|调课|出勤|值班|批改|课时/,
    reminder: "按时到岗，认真备课、上课和批改作业，不随意调课、缺课。",
  },
  {
    item: "关爱学生",
    keys: /关爱|关心|尊重|体罚|讽刺|挖苦|歧视|情绪|谈心|家访|冷落/,
    reminder: "关注学生的身体和情绪状况，尊重学生人格，不讽刺、挖苦、歧视学生。",
  },
  {
    item: "为人师表",
    keys: /着装|衣着|语言|言行|仪表|教态|手机|吸烟|饮酒|酒后|私人事务/,
    reminder: "衣着得体，语言文明，言行一致，不在学生面前做与教学无关的事。",
  },
  {
    item: "教书育人",
    keys: /育人|德育|价值观|思想|品德|引导|分数|唯分数/,
    reminder: "结合学科特点进行德育和价值观引导，不只关注分数。",
  },
  {
    item: "终身学习",
    keys: /学习|教研|培训|进修|读书|业务|提升|学历|研修/,
    reminder: "坚持教研和业务学习，及时更新教育理念和教学方法。",
  },
  {
    item: "廉洁从教",
    keys: /有偿|补课|礼品|礼金|购物卡|红包|宴请|请客|回扣|推销|教辅|收费/,
    reminder: "不组织、不参与有偿补课，不收受学生或家长的礼品、礼金和购物卡。",
  },
  {
    item: "公平对待学生",
    keys: /公平|排座|座位|评优|评先|干部|选拔|一视同仁|区别对待|照顾/,
    reminder: "排座位、评优评先、选拔干部和分配机会时一视同仁，不因家庭背景区别对待。",
  },
  {
    item: "保护学生隐私",
    keys: /隐私|家庭情况|成绩|排名|点名|照片|视频|群|公开|健康状况/,
    reminder: "不公开学生的家庭情况、健康状况和成绩排名，不在群里点名批评学生。",
  },
  {
    item: "规范使用网络和人工智能工具",
    keys: /AI|人工智能|网络|工具|平台|信息|生成|标注|上传|截图/,
    reminder: "使用工具时不输入学生姓名等个人信息，人工智能生成的内容须经本人审核后再使用。",
  },
  {
    item: "家校沟通",
    keys: /家长|沟通|家校|微信|电话|家访|通知/,
    reminder: "与家长沟通时客观、平和，不要求家长承担本应由教师完成的教学任务。",
  },
];

/** One more item to check, for a post or a period of the year that brings its own expectations. */
const EXTRA: { match: RegExp; label: string; item: string; keys: RegExp; reminder: string }[] = [
  {
    match: /班主任/,
    label: "班主任",
    item: "班级管理中的公平与隐私",
    keys: /班级|班务|座位|评优|群|家长/,
    reminder: "处理班级事务时注意方式方法，涉及学生隐私的事项不在群里公开讨论。",
  },
  {
    match: /科任|任课|学科/,
    label: "科任教师",
    item: "学科教学中的规范",
    keys: /课表|课时|占课|排名|练习|作业/,
    reminder: "按课表上课，不挤占其他学科课时，不以成绩给学生排名。",
  },
  {
    match: /行政|教务|德育|年级|主任|校长/,
    label: "管理岗位",
    item: "管理岗位的权责边界",
    keys: /职务|便利|信息|评优|考试|招生|名额/,
    reminder: "不利用职务便利为学生或家长谋取不正当利益，不泄露尚未公开的评优、评先和考试信息。",
  },
  {
    match: /实习|新教师|青年|入职/,
    label: "新教师",
    item: "带教与学习",
    keys: /带教|师傅|老教师|材料|教案|抄袭|代签/,
    reminder: "虚心向老教师学习，不代签、不抄袭他人的教学材料。",
  },
  {
    match: /期末|评优|评先|职称|考核|述职/,
    label: "评优评先与考核",
    item: "申报材料的真实性",
    keys: /材料|申报|成果|证书|论文|课题|考核/,
    reminder: "申报材料真实，不夸大成果，不弄虚作假。",
  },
  {
    match: /寒假|暑假|假期|周末|节假日|春节/,
    label: "假期与节假日",
    item: "假期与节假日的廉洁要求",
    keys: /补课|礼品|礼金|宴请|收费|培训/,
    reminder: "假期不组织有偿补课，不接受家长的宴请和礼品。",
  },
  {
    match: /公开课|竞赛|比赛|展示|汇演/,
    label: "公开课与竞赛",
    item: "公开课与竞赛的准备",
    keys: /排练|休息|占用|时间|比赛|准备/,
    reminder: "不占用学生的休息时间排练，不为比赛影响正常教学秩序。",
  },
  {
    match: /体育|实验|劳动|实践|游泳|外出/,
    label: "安全看护",
    item: "安全教育与看护",
    keys: /安全|器材|场地|看护|离开|防护|检查/,
    reminder: "课前检查场地器材和防护措施，学生操作时不得离开。",
  },
];

const PROHIBITIONS = [
  "不得组织、参与有偿补课，或向学生及家长推荐、推销教辅材料并从中获利。",
  "不得体罚或变相体罚学生，不得讽刺、挖苦、歧视学生。",
  "不得收受学生或家长的礼品、礼金、购物卡和宴请。",
  "不得泄露学生隐私，不得公开学生的家庭情况、健康状况和成绩排名。",
  "不得在评优评先、职称申报和考核材料中弄虚作假。",
  "不得要求家长承担本应由教师完成的教学任务。",
  "不得在课堂上处理与教学无关的私人事务，不得酒后上课。",
  "不得强制学生参加与教学无关的收费活动。",
];

const NOT_APPLICABLE = /不适用|未涉及|没有这种情况|无此情况|不涉及/;
const NEEDS_WORK = /不足|欠缺|有时|偶尔|曾|出现过|还不|有待|需要改进|做得不够|不够|容易/;
const DONE = /已做到|已落实|做到了|一直|坚持|始终|均已|均能|从未|按时|按课表|全批全改|没有违反|未发现/;
const NEGATED =
  /(没有|不|未|从不|从未|杜绝)[^，。；]{0,12}(区别对待|排名|公开|点名|补课|收受|送礼|礼金|调课|体罚|歧视|讽刺|挖苦|推销|收费|手机|私人事务|随意)/;
// "没有按时批改作业" and "没有全批全改" are failures, not the positive words they contain.
const NEGATED_DONE =
  /(?:没有|没|未|不|从未|从不)[^，。；]{0,12}(?:按时|按课表|全批全改|坚持|始终|均已|均能|一直|做到|落实)/;

const RISK = /风险|担心|容易|出现过|曾|苗头|隐患|不足|需要注意|警惕/;
const COMMITMENT = /承诺|今后|下一步|将|保证|杜绝|不再|努力做到|争取/;

/** Where the teacher's own record puts an item. */
function statusOf(matching: string[]): "已做到" | "需改进" | "不适用" {
  if (matching.length === 0) return "需改进";
  if (matching.some((line) => NOT_APPLICABLE.test(line))) return "不适用";
  if (matching.some((line) => NEEDS_WORK.test(line))) return "需改进";
  if (matching.some((line) => (DONE.test(line) && !NEGATED_DONE.test(line)) || NEGATED.test(line))) return "已做到";
  return "需改进";
}

function demo(payload: EthicsPromptInput): EthicsPromptDraft {
  const p = (payload ?? {}) as EthicsPromptInput;
  const topic = asString(p.topic, "本次自查").trim() || "本次自查";
  const record = recordLines(asString(p.notes));

  const extra = EXTRA.find((entry) => entry.match.test(topic));
  const items = extra ? [...ITEMS, { item: extra.item, keys: extra.keys, reminder: extra.reminder }] : ITEMS;

  const matched = items.map((entry) => record.filter((line) => entry.keys.test(line)));
  const checklist = items.map((entry, index) => ({
    item: entry.item,
    reminder: entry.reminder,
    status: statusOf(matched[index]),
  }));

  const risks: string[] = [];
  const commitments: string[] = [];
  for (const line of record) {
    if (RISK.test(line)) risks.push(line);
    else if (COMMITMENT.test(line)) commitments.push(line);
  }

  const silent = items.filter((_, index) => matched[index].length === 0).map((entry) => entry.item);

  return {
    title: `师德师风自查：${topic}`,
    checklist,
    risks,
    commitments,
    prohibitions: PROHIBITIONS,
    checkNote: note(
      "本清单为自查参考，请逐项对照学校的《师德师风承诺书》和学校规定核对后修改；学校的要求与本清单不一致时，以学校规定为准。",
      "离线提供方无法判断各项的实际情况，备注中没有写明的项目一律写“需改进”，请逐项核实后修改。",
      record.length > 0 ? "离线提供方只能按关键词识别备注中的“已做到”“需改进”“不适用”，无法理解内容，请核对每一项的状态。" : "备注为空，所有项目均按“需改进”填写。",
      silent.length > 0 ? `备注中未涉及${silent.join("、")}，这些项目已按“需改进”填写。` : "",
      risks.length === 0 ? "备注中未写风险点。" : "",
      commitments.length === 0 ? "备注中未写承诺。" : "",
      extra ? `已按“${extra.label}”补充一项自查项目，请确认是否适用。` : "清单为通用版本，未按具体岗位或时段补充项目。",
      DRAFT_NOTE,
    ),
  };
}

export const cnEthicsPrompt = defineCnFeature("cn_ethics_prompt", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份师德师风自查清单，输入是岗位或时段，以及本人对照师德要求的实际情况。用简体中文，语言平实。checklist 逐项列出自查项目、提醒和状态，状态只能写“已做到”“需改进”“不适用”，输入中没有写明的项目一律写“需改进”，不得替教师判定为“已做到”；risks 写输入中提到的风险点；commitments 写输入中提到的承诺；prohibitions 列出教师不得做的事，如有偿补课、体罚或变相体罚、收受礼品礼金、歧视学生、泄露学生隐私、弄虚作假等。不得引用法律法规的条目编号，不得对教师本人作评价。checkNote 提醒对照学校的师德师风承诺书核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "2026 年春季学期 班主任",
    notes: [
      "本学期承担三年级班主任和语文教学，按课表上课，没有随意调课。",
      "有偿补课和收受礼品礼金的情况没有发生，一直坚持廉洁从教。",
      "坚持在语文课中进行德育引导，不只关注分数。",
      "衣着得体，课堂上不使用手机处理私人事务。",
      "坚持参加教研组活动和业务学习，本学期完成两次培训。",
      "班里排座位和评优评先按学生表现和民主评议，没有因家庭背景区别对待。",
      "学生信息和家庭情况只在必要范围内使用，不在群里公开成绩排名。",
      "曾在家长群里点名批评过一名学生，事后意识到不妥，已向家长和学生道歉。",
      "风险：期末工作忙的时候，容易在家长沟通中急躁。",
      "承诺：今后在班级群里只表扬具体表现，问题个别沟通。",
    ].join("\n"),
  },
});
