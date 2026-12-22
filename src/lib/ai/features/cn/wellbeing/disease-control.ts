import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 传染病防控: what a school does when an infectious disease turns up,
 * stage by stage, and which of the school's own standing measures each step
 * rests on. `basis` names that measure in words — 晨午检, 因病缺勤追踪,
 * 消毒通风, 报告疾控和教育局 — and never an article of a law or a
 * regulation. The frequencies and concentrations belong to the local health
 * authority, so the draft says so rather than deciding them.
 */

const SHAPE = record({
  title: s(),
  /** 分阶段措施: each measure with the stage it belongs to and the school measure it rests on. */
  measures: list(record({ stage: s(), measure: s(), basis: s() })),
  /** 晨午检与因病缺勤追踪 */
  morningCheck: list(),
  /** 消毒通风 */
  disinfection: list(),
  /** 报告 */
  reporting: list(),
  /** 家校沟通 */
  family: list(),
  checkNote: s(),
});

export type DiseaseControlDraft = Infer<typeof SHAPE>;

export interface DiseaseControlInput {
  schoolName: string;
  /** The disease or the situation, in the leader's words. */
  scenario: string;
  notes: string;
}

interface Disease {
  name: string;
  keywords: string[];
  measures: { stage: string; measure: string; basis: string }[];
  morningCheck: string[];
  disinfection: string[];
  reporting: string[];
  family: string[];
}

const MORNING_CHECK: string[] = [
  "每日晨检、午检由班主任负责，发现发热、咳嗽、皮疹、呕吐等症状立即报告校医或保健老师。",
  "因病缺勤追踪：缺勤当天联系家长了解原因，登记症状、就诊医院和诊断；连续缺勤的持续跟进。",
  "症状登记使用统一表格，记录日期、班级、症状和处理，不记录与防控无关的信息。",
  "复课：凭医疗机构出具的证明返校，证明由校医或保健老师核对留存。",
];

const DISINFECTION: string[] = [
  "教室每日通风，课间和放学后各开窗通风，保持空气流通。",
  "课桌椅、门把手、楼梯扶手和卫生间按当地疾控部门指导的频次和浓度清洁消毒，记录时间和方法。",
  "呕吐物、排泄物由专人按规范处理，先覆盖消毒再清理，不直接清扫。",
  "消毒剂由专人保管、专柜存放，配置和使用有记录，不与食品和药品混放。",
];

const REPORTING: string[] = [
  "发现聚集性症状或达到当地规定的报告标准，立即向疾控中心和教育局报告，不隐瞒、不迟报。",
  "报告内容：发病时间、班级和人数、主要症状、已采取的措施和联系人。",
  "按疾控部门要求开展病例搜索和排查，配合采样和流调。",
  "每日向教育局和疾控部门报告疫情变化，直至解除。",
];

const FAMILY: string[] = [
  "通过班级群或家长信说明防控措施和症状提示，不点名、不泄露学生个人信息和诊断。",
  "出现症状的学生居家休息并及时就医，告知家长复课所需的证明。",
  "提醒家长不自行用药、不带病上学，不信谣、不传谣。",
  "对居家观察的学生安排学习材料和学习伙伴支持，关注情绪变化。",
];

const DISEASES: Disease[] = [
  {
    name: "流感",
    keywords: ["流感", "甲流", "乙流"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检和因病缺勤追踪，登记发热、咳嗽、咽痛等症状。", basis: "晨午检" },
      { stage: "发现病例", measure: "发热学生到保健室休息，联系家长接回就医，不带病上学。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "同一班级短时间内出现多例发热咳嗽病例，立即向疾控中心和教育局报告。", basis: "报告疾控和教育局" },
      { stage: "疫情处置", measure: "教室每日通风，课桌椅和门把手按当地要求清洁消毒。", basis: "消毒通风" },
      { stage: "恢复与复课", measure: "症状消失后凭医疗机构证明复课，复课前由校医核对。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["流感样症状（发热、咳嗽、咽痛）由班主任每日登记，体温异常的学生复测一次。"],
    disinfection: ["教室和办公室每日通风，课间和放学后各一次。"],
    reporting: [],
    family: ["向家长说明流感主要通过飞沫传播，居家休息期间多饮水、注意通风。"],
  },
  {
    name: "手足口病",
    keywords: ["手足口"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检，重点检查手、足、口和臀部皮疹及口腔疱疹。", basis: "晨午检" },
      { stage: "日常预防", measure: "玩具、餐具和课桌表面每日清洁消毒，保持教室通风。", basis: "消毒通风" },
      { stage: "发现病例", measure: "出现皮疹或口腔疱疹的学生到保健室隔离，联系家长接回，缺勤原因当天追踪。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "同一班级一周内出现多例，立即向疾控中心和教育局报告，配合排查。", basis: "报告疾控和教育局" },
      { stage: "恢复与复课", measure: "症状消失后凭医疗机构证明复课，由校医核对。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["晨检时先看口腔和手部，发现疱疹立即报告校医。"],
    disinfection: ["玩具、教具和餐具每日消毒，卫生间和洗手池重点清洁。"],
    reporting: [],
    family: ["向家长说明手足口病的传播途径，提醒回家后洗手、玩具定期消毒。"],
  },
  {
    name: "水痘",
    keywords: ["水痘"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检，发现躯干、面部皮疹或发热立即报告校医。", basis: "晨午检" },
      { stage: "发现病例", measure: "水痘学生立即离校居家隔离，联系家长并追踪缺勤原因。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "出现聚集性病例立即向疾控中心和教育局报告，配合疾控部门评估后续措施。", basis: "报告疾控和教育局" },
      { stage: "疫情处置", measure: "教室通风，课桌椅和公共用品按当地要求消毒。", basis: "消毒通风" },
      { stage: "恢复与复课", measure: "疱疹全部结痂后凭医疗机构证明复课，由校医核对。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["晨检时注意躯干和面部皮疹，不因症状轻而漏报。"],
    disinfection: ["患病学生的课桌和用品单独处理，按当地要求消毒。"],
    reporting: [],
    family: ["向家长说明水痘的传染期和隔离要求，居家期间避免与其他儿童接触。"],
  },
  {
    name: "诺如病毒感染",
    keywords: ["诺如", "呕吐", "腹泻"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检和因病缺勤追踪，登记呕吐、腹泻、恶心等症状。", basis: "晨午检" },
      { stage: "发现病例", measure: "出现呕吐或腹泻的学生立即到保健室，联系家长接回就医，登记就餐和饮水情况。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "呕吐物由专人按规范先覆盖消毒再清理，教室和卫生间加强消毒通风。", basis: "消毒通风" },
      { stage: "疫情处置", measure: "同一班级或食堂短时间内出现多例，立即向疾控中心和教育局报告，配合采样和流调。", basis: "报告疾控和教育局" },
      { stage: "恢复与复课", measure: "症状消失后按当地要求复课，期间持续追踪缺勤。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["晨检时询问是否有呕吐、腹泻，症状轻微的也要登记。"],
    disinfection: [
      "呕吐物和排泄物先覆盖消毒再清理，处理人员戴手套和口罩，处理后洗手。",
      "被污染的教室和卫生间暂停使用，清洁消毒后再开放。",
    ],
    reporting: ["同一班级或同一餐次出现多例症状，报告时说明就餐时间和共同食物。"],
    family: ["向家长说明诺如病毒主要经口传播，注意饮食卫生和手卫生，居家期间补充水分。"],
  },
  {
    name: "肺结核",
    keywords: ["结核"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检，关注持续咳嗽、咳痰两周以上、低热、盗汗等症状。", basis: "晨午检" },
      { stage: "发现病例", measure: "疑似学生到医疗机构检查，缺勤原因当天追踪并登记。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "确诊后立即向疾控中心和教育局报告，配合疾控部门开展密切接触者筛查。", basis: "报告疾控和教育局" },
      { stage: "疫情处置", measure: "教室和宿舍通风，课桌椅和公共用品按当地要求消毒。", basis: "消毒通风" },
      { stage: "恢复与复课", measure: "按疾控部门和医疗机构意见确定复课时间，由校医核对。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["对持续咳嗽两周以上的学生提醒就医，不在班级公开病情。"],
    disinfection: ["教室和宿舍每日通风，患病学生所在班级按疾控部门指导加强消毒。"],
    reporting: ["配合疾控部门开展密切接触者筛查，按要求组织检查。"],
    family: ["向家长说明结核病的检查和防治政策，学生信息严格保密，不在班级群讨论病情。"],
  },
  {
    name: "流行性腮腺炎",
    keywords: ["腮腺炎"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检，发现耳垂周围肿痛、发热立即报告校医。", basis: "晨午检" },
      { stage: "发现病例", measure: "患病学生离校居家隔离，联系家长并追踪缺勤原因。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "出现聚集性病例立即向疾控中心和教育局报告。", basis: "报告疾控和教育局" },
      { stage: "疫情处置", measure: "教室通风，课桌椅和公共用品按当地要求消毒。", basis: "消毒通风" },
      { stage: "恢复与复课", measure: "症状消失后凭医疗机构证明复课，由校医核对。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["晨检时询问耳垂周围是否肿痛，咀嚼疼痛的也要登记。"],
    disinfection: ["教室每日通风，患病学生所在班级按当地要求加强消毒。"],
    reporting: [],
    family: ["向家长说明腮腺炎的隔离要求和复课所需的证明。"],
  },
  {
    name: "猩红热",
    keywords: ["猩红热"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检，发现发热、咽痛和全身皮疹立即报告校医。", basis: "晨午检" },
      { stage: "发现病例", measure: "患病学生离校就医，联系家长并追踪缺勤原因。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "出现聚集性病例立即向疾控中心和教育局报告，配合疾控部门排查。", basis: "报告疾控和教育局" },
      { stage: "疫情处置", measure: "教室通风，课桌椅和公共用品按当地要求消毒。", basis: "消毒通风" },
      { stage: "恢复与复课", measure: "按医疗机构意见复课，由校医核对。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["晨检时注意咽痛和皮疹，症状不典型的也要登记。"],
    disinfection: ["教室每日通风，公共用品按当地要求消毒。"],
    reporting: [],
    family: ["向家长说明猩红热的治疗和隔离要求，居家期间按医嘱用药。"],
  },
  {
    name: "呼吸道传染病",
    keywords: ["新冠", "冠状", "呼吸道"],
    measures: [
      { stage: "日常预防", measure: "每日晨午检和因病缺勤追踪，登记发热、咳嗽、乏力等症状。", basis: "晨午检" },
      { stage: "发现病例", measure: "出现症状的学生到保健室休息，联系家长接回并按当地要求就医或检测。", basis: "因病缺勤追踪" },
      { stage: "疫情处置", measure: "达到当地规定的报告标准时，立即向疾控中心和教育局报告。", basis: "报告疾控和教育局" },
      { stage: "疫情处置", measure: "教室通风，课桌椅、门把手和公共区域按当地要求清洁消毒。", basis: "消毒通风" },
      { stage: "恢复与复课", measure: "按当地规定和医疗机构意见复课，由校医核对。", basis: "因病缺勤追踪" },
    ],
    morningCheck: ["晨午检时登记发热和呼吸道症状，症状轻微的也要记录。"],
    disinfection: ["教室和办公室每日通风，公共区域按当地要求消毒。"],
    reporting: ["按当地规定报告检测结果和疫情变化。"],
    family: ["向家长说明防控措施和就医途径，不在班级群传播未经核实的信息。"],
  },
];

const GENERAL: Disease = {
  name: "传染病",
  keywords: [],
  measures: [
    { stage: "日常预防", measure: "每日晨午检和因病缺勤追踪，登记发热、皮疹、呕吐、腹泻等症状。", basis: "晨午检" },
    { stage: "发现病例", measure: "出现症状的学生到保健室或临时观察室，联系家长接回就医，缺勤原因当天追踪。", basis: "因病缺勤追踪" },
    { stage: "疫情处置", measure: "达到当地规定的报告标准时，立即向疾控中心和教育局报告。", basis: "报告疾控和教育局" },
    { stage: "疫情处置", measure: "教室通风，课桌椅、门把手和卫生间按当地要求清洁消毒。", basis: "消毒通风" },
    { stage: "恢复与复课", measure: "按医疗机构意见和当地规定复课，由校医核对。", basis: "因病缺勤追踪" },
  ],
  morningCheck: [],
  disinfection: [],
  reporting: [],
  family: [],
};

function demo(p: DiseaseControlInput): DiseaseControlDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const scenario = asString(p.scenario, "传染病").trim() || "传染病";
  const notes = asString(p.notes).trim();
  const disease = DISEASES.find((entry) => entry.keywords.some((keyword) => scenario.includes(keyword)));
  const chosen = disease ?? GENERAL;

  return {
    title: `${schoolName}${chosen.name}防控方案`,
    measures: chosen.measures,
    morningCheck: [...MORNING_CHECK, ...chosen.morningCheck],
    disinfection: [...DISINFECTION, ...chosen.disinfection],
    reporting: [...REPORTING, ...chosen.reporting],
    family: [...FAMILY, ...chosen.family],
    checkNote: note(
      "当地卫生健康部门和疾控中心的指令优先；本草案的频次、浓度和报告时限以当地要求为准。学校发现疫情按规定向疾控中心和教育局报告。",
      disease ? "" : `离线提供方没有收录“${scenario}”的专项措施，以上为通用写法，请以当地疾控部门的意见为准。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnDiseaseControl = defineCnFeature("cn_disease_control", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学校管理者起草一份传染病防控方案，疾病或情况由输入给出。用简体中文，语言简洁、可执行。measures 按日常预防、发现病例、疫情处置、恢复与复课等阶段列出措施，每条写明阶段（stage）、具体做法（measure）和依据（basis）；basis 只写学校日常采取的措施，如晨午检、因病缺勤追踪、消毒通风、报告疾控和教育局，不得引用法律法规的条文编号。morningCheck 写晨午检和因病缺勤追踪的要求；disinfection 写通风和消毒的要求；reporting 写向谁报告、报告什么；family 写与家长沟通的内容。消毒频次、浓度和报告时限写成“按当地规定”，不得编造；不得点名或写出任何学生的姓名。checkNote 说明当地卫生健康部门的指令优先、学校按规定向疾控中心和教育局报告，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    scenario: "五年级两个班一周内出现多例流感样症状",
    notes: "家长群里有人转发未经核实的消息，需要统一口径。",
  },
});
