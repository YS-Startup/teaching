import { DRAFT_NOTE, asString, defineCnFeature, list, note, oneOf, record, s, type Infer } from "../shared";

/**
 * 教育APP备案材料: the list of materials a school needs to file an
 * education app, each with what to prepare and whether the notes say it is
 * ready. The offline answer marks everything 需补充 unless the notes say
 * otherwise, because a school must check the materials itself; a ready word
 * that is denied ("没有准备好") does not count, and a material the notes
 * call 不适用 stays 不适用 even when the notes say everything else is
 * ready. It is a draft, not legal advice.
 */

const STATUSES = ["已具备", "需补充", "不适用"] as const;
type Status = (typeof STATUSES)[number];

const SHAPE = record({
  title: s(),
  /** 备案材料: each material, what to prepare, and whether it is ready. */
  materials: list(record({ material: s(), points: s(), status: oneOf(STATUSES) })),
  statement: s(),
  /** 常见问题: what the school should ask the operator or the authority. */
  questions: list(),
  checkNote: s(),
});

export type AppFilingDraft = Infer<typeof SHAPE>;

export interface AppFilingInput {
  schoolName: string;
  /** The app's name, as it is filed. */
  name: string;
  /** What the school uses the app for. */
  purpose: string;
  notes: string;
}

interface Material {
  material: string;
  points: string;
  /** Words that show the notes are talking about this material. */
  keys: string[];
}

const MATERIALS: Material[] = [
  {
    material: "备案申请表",
    points: "填写应用名称、版本号、主办单位、负责人和联系方式，与实际使用的情况一致。",
    keys: ["申请表", "备案表"],
  },
  {
    material: "主办单位资质证明",
    points: "营业执照或事业单位法人证书复印件，按要求盖章。",
    keys: ["资质", "营业执照", "法人证书", "主体资格"],
  },
  {
    material: "著作权或知识产权证明",
    points: "软件的著作权登记证书，或平台运营方的授权使用证明。",
    keys: ["著作权", "知识产权", "授权"],
  },
  {
    material: "网络安全等级保护测评报告",
    points: "按定级结果提供测评报告或备案证明；尚未测评的，先说明计划。",
    keys: ["等保", "等级保护", "测评"],
  },
  {
    material: "个人信息保护材料",
    points: "隐私政策、用户协议、个人信息处理规则，以及面向监护人的同意书。",
    keys: ["隐私", "个人信息", "用户协议"],
  },
  {
    material: "未成年人保护措施说明",
    points: "防沉迷和青少年模式、内容审核、投诉举报渠道的说明。",
    keys: ["未成年人", "防沉迷", "青少年模式"],
  },
  {
    material: "应用功能与内容说明",
    points: "面向的学段、功能清单、是否含生成式人工智能功能及其用途。",
    keys: ["功能", "内容说明"],
  },
  {
    material: "备案系统填报信息",
    points: "在省级教育移动互联网应用程序备案系统在线填报，并上传上述材料。",
    keys: ["填报", "备案系统"],
  },
];

/** Words that say a material is in hand. */
const READY = ["已具备", "已有", "已备", "已取得", "已完成", "准备好", "齐备"];

/** Words that say every material is in hand. */
const ALL_READY = ["全部具备", "均已具备", "材料齐全"];

/** Words written before a ready word that say it is not so, or not so yet. */
const NOT_YET = /没|未|不/;

/** Where one note about a material ends: the notes are read clause by clause. */
const CLAUSE_END = /[，,。；;、\n]/;

/** Is `word` written in a clause, with nothing before it in that clause that says it is not so? */
function affirms(clause: string, word: string): boolean {
  const at = clause.indexOf(word);
  return at >= 0 && !NOT_YET.test(clause.slice(0, at));
}

/**
 * Is `word` written of this material: in a clause that mentions one of its
 * keys, and denied in no clause that mentions them?
 */
function saysAbout(notes: string, keys: string[], word: string): boolean {
  const said = notes
    .split(CLAUSE_END)
    .filter((clause) => keys.some((key) => clause.includes(key)) && clause.includes(word));
  return said.length > 0 && said.every((clause) => affirms(clause, word));
}

function statusOf(material: Material, notes: string): Status {
  if (!notes) return "需补充";
  if (saysAbout(notes, material.keys, "不适用")) return "不适用";
  if (notes.split(CLAUSE_END).some((clause) => ALL_READY.some((word) => affirms(clause, word)))) return "已具备";
  if (READY.some((word) => saysAbout(notes, material.keys, word))) return "已具备";
  return "需补充";
}

function demo(p: AppFilingInput): AppFilingDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const name = asString(p.name, "本应用").trim() || "本应用";
  const purpose = asString(p.purpose, "教学管理").trim() || "教学管理";
  const notes = asString(p.notes).trim();

  return {
    title: `${name}教育移动互联网应用程序备案材料清单`,
    materials: MATERIALS.map((material) => ({
      material: material.material,
      points: material.points,
      status: statusOf(material, notes),
    })),
    statement: `${schoolName}拟将“${name}”用于${purpose}。本校承诺所填报的信息和提交的材料真实、准确，并按备案要求落实个人信息保护和未成年人保护措施。`,
    questions: [
      "备案主体是学校还是平台运营方？由谁作为主办单位填报？",
      "应用名称和版本号是否与实际使用的版本一致？",
      "应用是否含有生成式人工智能功能？如有，是否需要另行办理算法备案？",
      "应用是否涉及收费？收费项目、标准和退费方式是什么？",
      "数据存放在哪里？是否使用境外服务？",
      "备案后更新版本是否需要重新备案？",
    ],
    checkNote: note(
      "备案在省级教育移动互联网应用程序备案系统办理，本清单为草稿，须对照《教育移动互联网应用程序备案管理办法》和主管部门的最新要求核对，并请具备法律专业知识的人员审核。",
      notes ? "离线提供方只识别备注中材料是否已具备或不适用的字样；写有否定或尚未字样的，一律按未具备处理，无法使用备注的其他内容。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnAppFiling = defineCnFeature("cn_app_filing", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长起草一份教育移动互联网应用程序的备案材料清单。用简体中文，条理清楚。materials 逐项写明材料名称、要点和状态，状态只能是“已具备”“需补充”或“不适用”，没有把握的写“需补充”；statement 写一段学校对填报信息真实性和落实保护措施的承诺；questions 写四到六条应向平台运营方或主管部门确认的常见问题。不得引用具体法条编号；checkNote 提醒备案在省级教育移动互联网应用程序备案系统办理、本清单为草稿，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    name: "BrightPath 学习平台",
    purpose: "作业布置与批改、出勤记录和家校沟通",
    notes: "",
  },
});
