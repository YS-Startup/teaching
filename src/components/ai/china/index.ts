import { CHINESE_TOOLS } from "./chinese";
import { COMPLIANCE_TOOLS } from "./compliance";
import { ENGLISH_TOOLS } from "./english";
import { EXAM_TOOLS } from "./exam";
import { FAMILY_TOOLS } from "./family";
import { HOMEROOM_TOOLS } from "./homeroom";
import { HOMEWORK_TOOLS } from "./homework";
import { PARENT_TOOLS } from "./parent";
import { PREP_TOOLS } from "./prep";
import { REGION_TOOLS } from "./region";
import { RESEARCH_TOOLS } from "./research";
import { STEM_TOOLS } from "./stem";
import { WELLBEING_TOOLS } from "./wellbeing";
import type { ChinaTool } from "./types";
import type { DictKey } from "@/lib/i18n/translate";

/** One area of China tools: what the studio shows, and the words of its page. */
export interface CnArea {
  tools: ChinaTool[];
  titleKey: DictKey;
  descKey: DictKey;
}

/** Every area, by the name used in its address. */
export const CN_AREAS = {
  prep: { tools: PREP_TOOLS, titleKey: "china.area.prep", descKey: "china.area.prep.desc" },
  homework: { tools: HOMEWORK_TOOLS, titleKey: "china.area.homework", descKey: "china.area.homework.desc" },
  chinese: { tools: CHINESE_TOOLS, titleKey: "china.area.chinese", descKey: "china.area.chinese.desc" },
  stem: { tools: STEM_TOOLS, titleKey: "china.area.stem", descKey: "china.area.stem.desc" },
  english: { tools: ENGLISH_TOOLS, titleKey: "china.area.english", descKey: "china.area.english.desc" },
  exam: { tools: EXAM_TOOLS, titleKey: "china.area.exam", descKey: "china.area.exam.desc" },
  research: { tools: RESEARCH_TOOLS, titleKey: "china.area.research", descKey: "china.area.research.desc" },
  homeroom: { tools: HOMEROOM_TOOLS, titleKey: "china.area.homeroom", descKey: "china.area.homeroom.desc" },
  family: { tools: FAMILY_TOOLS, titleKey: "china.area.family", descKey: "china.area.family.desc" },
  compliance: { tools: COMPLIANCE_TOOLS, titleKey: "china.area.compliance", descKey: "china.area.compliance.desc" },
  wellbeing: { tools: WELLBEING_TOOLS, titleKey: "china.area.wellbeing", descKey: "china.area.wellbeing.desc" },
  region: { tools: REGION_TOOLS, titleKey: "china.area.region", descKey: "china.area.region.desc" },
} as const satisfies Record<string, CnArea>;

export type CnAreaId = keyof typeof CN_AREAS;

/** The areas a teacher's hub lists, in the order of the school year. */
export const TEACHER_AREAS: CnAreaId[] = [
  "prep",
  "homework",
  "chinese",
  "stem",
  "english",
  "exam",
  "research",
  "homeroom",
  "family",
];

/** The areas a leader's hub lists. */
export const LEADER_AREAS: CnAreaId[] = ["compliance", "wellbeing", "region"];

export { PARENT_TOOLS };
export type { ChinaTool } from "./types";
