import { DRAFT_NOTE, asString, defineCnFeature, lines, list, note, record, s, type Infer } from "../shared";

/**
 * 班级群通知: a notice for the class group. The notes are the matter to be
 * announced; the offline provider lists them as they were typed and says so,
 * so nothing is invented. The etiquette list is the same five rules every
 * time: it is what keeps a class group from hurting a child.
 */

const SHAPE = record({
  notice: s(),
  shortVersion: s(),
  /** 给家长的提醒 */
  reminders: list(),
  /** 班级群礼仪 */
  etiquette: list(),
  checkNote: s(),
});

export type GroupNoticeDraft = Infer<typeof SHAPE>;

export interface GroupNoticeInput {
  /** The matter the notice is about, in the teacher's words. */
  topic: string;
  /** What to announce: time, place, what the family must do. */
  notes: string;
}

/** The one-line version, kept within the 50 characters its instruction allows. */
function shortNotice(topic: string, items: string[]): string {
  const TAIL = "，详见群通知，请回复“已收到”。";
  const head = `【${topic.length > 30 ? `${topic.slice(0, 29)}…` : topic}】`;
  if (items.length === 0) return `${head}${TAIL}`;
  const tail = items.length > 1 ? `等${TAIL}` : TAIL;
  const room = 50 - head.length - tail.length;
  if (room < 6) return `${head}${TAIL}`;
  const first = items[0];
  return `${head}${first.length > room ? `${first.slice(0, room - 1)}…` : first}${tail}`;
}

function demo(p: GroupNoticeInput): GroupNoticeDraft {
  const topic = asString(p.topic, "班级通知").trim() || "班级通知";
  const all = lines(asString(p.notes));
  const items = all.slice(0, 12).map((line) => line.slice(0, 300));
  const dropped = all.length - items.length;
  const cut = all.slice(0, 12).some((line) => line.length > 300);
  const hasMatter = items.length > 0;
  const body = hasMatter
    ? items.map((line, index) => `${index + 1}. ${line}`).join("\n")
    : "（请在此补充通知的具体内容：时间、地点和需要家长配合的事项。）";

  return {
    notice: `各位家长：\n关于“${topic}”，现将有关事项通知如下：\n${body}\n请各位家长查看并按要求配合。如有疑问，请私信班主任。`,
    shortVersion: shortNotice(topic, items),
    reminders: [
      "重要通知请在当天查看，并按要求回复“已收到”，方便老师统计。",
      "通知中如有时间、地点或需要准备的物品，请和孩子一起确认。",
      "如孩子有特殊情况不能参加，请提前私信班主任说明。",
    ],
    etiquette: [
      "不在群里发布成绩排名，也不转发带有排名或分数的表格。",
      "不在群里点名批评孩子；个别孩子的问题请私信沟通。",
      "不在群里刷屏、发表情或发与通知无关的内容，以免重要通知被淹没。",
      "涉及孩子或家庭隐私的事不在群里说，需要沟通请私信或电话联系。",
      "收到重要通知请回复“已收到”，让老师知道您已经看到。",
    ],
    checkNote: note(
      "发布前请核对时间、地点和需要家长配合的事项；通知中不要出现孩子的姓名。",
      hasMatter
        ? "离线提供方无法使用您填写的备注起草通知，只把备注按原文逐条列出，请改写后再发布。"
        : "尚未填写要通知的具体事项，通知正文中的提示需要替换成实际内容。",
      dropped > 0 ? `备注共有 ${all.length} 行，这里只列出了前 ${items.length} 行，其余 ${dropped} 行没有列出，请补充。` : "",
      cut ? "有较长的条目被截断到 300 个字，请核对原文。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnGroupNotice = defineCnFeature("cn_group_notice", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一条发到班级群里的通知，topic 是通知的事项，notes 是要通知的具体内容。用简体中文，语气礼貌、简洁。notice 写完整的通知正文：称呼、事项、逐条内容、结尾的配合要求，不要写孩子的姓名；shortVersion 写一条不超过 50 个字的简短版本；reminders 写三条给家长的提醒；etiquette 写五条班级群礼仪，必须分别说明：不在群里发布成绩排名、不在群里点名批评孩子、不在群里刷屏、不在群里说孩子或家庭的隐私、收到重要通知请回复。不得出现孩子的姓名、成绩排名或对孩子的评价；checkNote 提醒教师核对时间、地点等内容，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "周五运动会",
    notes: "周五上午 8:30 在学校操场举行秋季运动会。\n请给孩子穿运动鞋，带水壶和遮阳帽。\n家长可以自愿到场观看，请在群里接龙报名。",
  },
});
