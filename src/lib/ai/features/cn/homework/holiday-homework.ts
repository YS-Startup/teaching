import { DRAFT_NOTE, asNumber, asString, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";
import { findHoliday } from "./holidays";
import { findTopic } from "./topics";

/**
 * 假期实践作业: practice tasks for a holiday or a theme, each with what the
 * child makes, what good work looks like and how long it should take, with
 * the safety notes that go home with it and a note for the family. Grades 1
 * and 2 have no written homework at all, so for them the offline answer sets
 * practice and talking tasks and says that nothing is to be written down.
 */

const SHAPE = record({
  title: s(),
  /** 任务: the task, what the child makes, what good work looks like and how long it takes. */
  tasks: list(record({ task: s(), product: s(), criteria: list(), minutes: int() })),
  /** 安全提示 */
  safety: list(),
  /** 给家长的话 */
  familyNote: s(),
  checkNote: s(),
});

export type HolidayHomeworkDraft = Infer<typeof SHAPE>;

export interface HolidayHomeworkInput {
  /** The holiday or the theme. */
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  /** The subject's core competencies, worked out by rule. */
  competencies: string[];
  notes: string;
}

const GENERAL_SAFETY = [
  "使用工具、电器，或接触水、火时要有家长在场。",
  "外出活动注意交通安全，和家人同行。",
  "身体不适时停止活动，并告诉家长或老师。",
];

function demo(p: HolidayHomeworkInput): HolidayHomeworkDraft {
  const topic = asString(p.topic, "假期").trim() || "假期";
  const grade = Math.max(1, Math.round(asNumber(p.gradeLevel, 5)));
  const notes = asString(p.notes).trim();
  const theme = findHoliday(topic);
  const bank = theme ? undefined : findTopic(topic);
  const noWritten = grade <= 2;

  const tasks = noWritten
    ? [
        {
          task: `围绕“${topic}”，和家人一起做一件动手、观察或调查的事，做完讲给家人听。`,
          product: "口头讲述，或拍一张照片",
          criteria: ["能说出自己做了什么、怎么做的", "过程注意安全"],
          minutes: 20,
        },
        {
          task: `把“${topic}”里印象最深的一样东西讲给家人听，并说说为什么。`,
          product: "口头讲述",
          criteria: ["说清楚", "有自己的想法"],
          minutes: 15,
        },
      ]
    : (theme?.tasks ??
      (bank
        ? [
            {
              task: `围绕“${bank.name}”完成一组练习：${bank.basic[0]}`,
              product: "练习纸或照片",
              criteria: ["过程写清楚", "结果正确", "自己检查一遍"],
              minutes: 20,
            },
            {
              task: `把“${bank.name}”用在一个生活情境里：${bank.intermediate[0]}`,
              product: "一段记录或照片",
              criteria: ["情境真实", "写出做法", "能讲给家人听"],
              minutes: 25,
            },
            {
              task: `拓展任务：${bank.extension[0]}`,
              product: "一份作品或一段话",
              criteria: ["内容完整", "有自己的想法"],
              minutes: 30,
            },
          ]
        : [
            {
              task: `围绕“${topic}”完成一项实践任务：观察、动手或调查一件与它有关的事。`,
              product: "一份记录、照片或作品",
              criteria: ["记录真实", "过程写清楚", "能讲给家人听"],
              minutes: 30,
            },
            {
              task: `把“${topic}”和家人说一说，请他们提一条建议。`,
              product: "一段口头讲述，或一条建议记录",
              criteria: ["说清楚", "建议具体"],
              minutes: 15,
            },
          ]));

  return {
    title: `“${topic}”假期实践作业`,
    tasks,
    safety: theme?.safety ?? GENERAL_SAFETY,
    familyNote: note(
      noWritten ? "一、二年级不布置书面作业：请让孩子把做过的事讲给您听，不需要写下来。" : "",
      theme?.familyNote ?? "请家长帮孩子安排时间，注意安全；孩子做完后，请让他讲给您听。",
    ),
    checkNote: note(
      "任务的时间是估计值；涉及习俗、科学原理和数据的表述请对照教材或向家长核实。",
      noWritten ? "一、二年级不布置书面作业：本草案只安排实践和口头任务，没有书面练习。" : "",
      theme || bank ? "" : "离线提供方没有收录这个主题，草案是按主题名称套用的通用写法，请结合实际情况改写。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHolidayHomework = defineCnFeature("cn_holiday_homework", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师设计假期实践作业，主题是输入里的假期或主题。用简体中文。tasks 写两到四项任务：task 写任务本身，product 写学生要交出的成果，criteria 写两到三条评价标准，minutes 写预计用时（整数）。一、二年级不布置书面作业：这个年级的任务只能是实践和口头任务，不要求写下来。safety 写两到四条安全提示，familyNote 用一两句话写给家长。不得引用或编造课标、文件原文和条目编号；checkNote 提醒教师核对时间、习俗和科学表述，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "暑假",
    subject: "Math",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "空间观念", "推理意识", "数据意识", "模型意识", "应用意识", "创新意识"],
    notes: "",
  },
});
