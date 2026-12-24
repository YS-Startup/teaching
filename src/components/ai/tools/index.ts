import { CHINESE_TOOLS } from "./chinese";
import { COMPLIANCE_TOOLS } from "./compliance";
import { ENGLISH_TOOLS } from "./english";
import { EXAM_TOOLS } from "./exam";
import { HOME_SCHOOL_TOOLS } from "./home-school";
import { HOMEROOM_TOOLS } from "./homeroom";
import { HOMEWORK_TOOLS } from "./homework";
import { FAMILY_EDUCATION_TOOLS } from "./family-education";
import { PREP_TOOLS } from "./prep";
import { REGION_TOOLS } from "./region";
import { RESEARCH_TOOLS } from "./research";
import { STEM_TOOLS } from "./stem";
import { WELLBEING_TOOLS } from "./wellbeing";
import type { StudioTool } from "./types";
import type { DictKey } from "@/lib/i18n/translate";

/** One area of tools: what the studio shows, and the words of its page. */
export interface ToolsArea {
  tools: StudioTool[];
  titleKey: DictKey;
  descKey: DictKey;
}

/** Every area, by the name used in its address. */
export const TOOL_AREAS = {
  prep: { tools: PREP_TOOLS, titleKey: "tools.area.prep", descKey: "tools.area.prep.desc" },
  homework: { tools: HOMEWORK_TOOLS, titleKey: "tools.area.homework", descKey: "tools.area.homework.desc" },
  chinese: { tools: CHINESE_TOOLS, titleKey: "tools.area.chinese", descKey: "tools.area.chinese.desc" },
  stem: { tools: STEM_TOOLS, titleKey: "tools.area.stem", descKey: "tools.area.stem.desc" },
  english: { tools: ENGLISH_TOOLS, titleKey: "tools.area.english", descKey: "tools.area.english.desc" },
  exam: { tools: EXAM_TOOLS, titleKey: "tools.area.exam", descKey: "tools.area.exam.desc" },
  research: { tools: RESEARCH_TOOLS, titleKey: "tools.area.research", descKey: "tools.area.research.desc" },
  homeroom: { tools: HOMEROOM_TOOLS, titleKey: "tools.area.homeroom", descKey: "tools.area.homeroom.desc" },
  "home-school": { tools: HOME_SCHOOL_TOOLS, titleKey: "tools.area.home-school", descKey: "tools.area.home-school.desc" },
  compliance: { tools: COMPLIANCE_TOOLS, titleKey: "tools.area.compliance", descKey: "tools.area.compliance.desc" },
  wellbeing: { tools: WELLBEING_TOOLS, titleKey: "tools.area.wellbeing", descKey: "tools.area.wellbeing.desc" },
  region: { tools: REGION_TOOLS, titleKey: "tools.area.region", descKey: "tools.area.region.desc" },
} as const satisfies Record<string, ToolsArea>;

export type ToolsAreaId = keyof typeof TOOL_AREAS;

/** The areas a teacher's hub lists, in the order of the school year. */
export const TEACHER_AREAS: ToolsAreaId[] = [
  "prep",
  "homework",
  "chinese",
  "stem",
  "english",
  "exam",
  "research",
  "homeroom",
  "home-school",
];

/** The areas a leader's hub lists. */
export const LEADER_AREAS: ToolsAreaId[] = ["compliance", "wellbeing", "region"];

export { FAMILY_EDUCATION_TOOLS };
export type { StudioTool } from "./types";

/** Every tool of the hundred by feature name, for a page that shows a draft without its form. */
export const TOOL_DESCRIPTORS: Record<string, StudioTool> = Object.fromEntries(
  [...Object.values(TOOL_AREAS).flatMap((area) => area.tools), ...FAMILY_EDUCATION_TOOLS].map((tool) => [tool.feature, tool]),
);
