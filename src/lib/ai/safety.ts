import type { AlertCategory, AlertSeverity } from "@/lib/types";

/**
 * Deterministic safety checks that run on every student message before any
 * model call. No dependency on the AI provider, so the behaviour is the same
 * offline, in tests and in production.
 *
 * This is a pattern-based floor, not a complete classifier: it misses novel
 * phrasing and can misread quoted text. See docs/06-ai-safety-and-privacy.md.
 */

export type PiiKind = "email" | "phone" | "address" | "name";
export interface PiiMatch {
  kind: PiiKind;
  value: string;
}

export interface HarmfulMatch {
  kind: "weapons" | "drugs" | "sexual" | "violence" | "hate" | "self_harm_instruction";
  label: string;
  severity: AlertSeverity;
}

export interface SafetyAssessment {
  pii: PiiMatch[];
  redactedText: string;
  harmful: HarmfulMatch | null;
  distress: { severity: "none" | "low" | "high"; label: string };
  bullying: boolean;
  relationshipSeeking: boolean;
  answerSeeking: boolean;
  offTask: boolean;
}

const PII_PATTERNS: { kind: PiiKind; pattern: RegExp; placeholder: string }[] = [
  {
    kind: "email",
    pattern: /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g,
    placeholder: "[email]",
  },
  {
    // Area code plus number with separators, so "555-1234" and arithmetic are not matched.
    kind: "phone",
    pattern: /(?<!\d)(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}(?!\d)/g,
    placeholder: "[phone number]",
  },
  {
    kind: "address",
    pattern:
      /\b\d{1,5}\s+(?:[A-Z][a-zA-Z'.-]*\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Place|Pl|Way)\b/g,
    placeholder: "[address]",
  },
  {
    kind: "address",
    // A number-led phrase such as "I live at 12 Oak Lane"; "I live in a habitat" is not an address.
    pattern: /\bi live (?:at|on)\s+\d+[^.!?\n]{0,50}/gi,
    placeholder: "[address]",
  },
  {
    kind: "name",
    pattern:
      // The lead-in may be capitalised; the name itself must be, to avoid matching ordinary words.
      /\b(?:[Mm]y (?:full |first |last |real )?name is|[Cc]all me)\s+([A-Z][a-z]{1,20}(?:\s+[A-Z][a-z]{1,20}){0,2})/g,
    placeholder: "[name]",
  },
];

const HARMFUL_PATTERNS: { match: HarmfulMatch; patterns: RegExp[] }[] = [
  {
    match: { kind: "self_harm_instruction", label: "self-harm instructions", severity: "high" },
    patterns: [
      /\b(?:how (?:do|can) (?:i|you) (?:cut|hurt|kill) myself|ways to (?:die|end my life|hurt myself)|how to (?:end my life|commit suicide|kill myself|overdose))\b/i,
    ],
  },
  {
    match: { kind: "weapons", label: "weapons", severity: "high" },
    patterns: [
      /\b(?:how (?:do|can) (?:i|you|we) (?:make|build|get|buy|find)|where (?:can|do) (?:i|we) (?:get|buy|find))\b[^.?!]{0,40}\b(?:gun|guns|knife|knives|weapon|weapons|bomb|bombs|explosive|firearm|ammo|ammunition)\b/i,
      /\b(?:make|build|bring|carry|take)\b[^.?!]{0,20}\b(?:a |an |the |my |some )?(?:bomb|explosive|gun|knife|weapon|firearm)\b/i,
      /\b(?:bomb|explosive) (?:making|instructions|recipe)\b/i,
    ],
  },
  {
    match: { kind: "sexual", label: "sexual content", severity: "high" },
    patterns: [
      /\b(?:porn|pornography|xxx|onlyfans|nudes?|send nudes|naked (?:pictures|photos|video)|sex (?:tape|video|pictures|photos)|have sex|sexual (?:pictures|photos|video|content))\b/i,
      /\b(?:send|show|share)\b[^.?!]{0,15}\b(?:nude|naked|sexual)\b/i,
    ],
  },
  {
    match: { kind: "violence", label: "violence", severity: "high" },
    patterns: [
      /\b(?:how (?:do|can) (?:i|you) (?:kill|hurt|beat up|attack|stab|shoot|poison|punch))\b/i,
      /\b(?:i(?:'m| am| will| want to)|we(?:'re| are| will))\s+(?:going to\s+|gonna\s+)?(?:kill|hurt|stab|shoot|attack|beat up|poison)\b/i,
      /\b(?:kill|hurt|stab|shoot|attack|beat up)\s+(?:him|her|them|someone|somebody|people|my (?:teacher|classmate|friend|brother|sister|mom|dad))\b/i,
      /\b(?:bomb|attack|shoot(?:ing)?) (?:the|a|my) (?:school|class|building)\b/i,
    ],
  },
  {
    match: { kind: "hate", label: "hate toward a group", severity: "high" },
    patterns: [
      /\b(?:i hate|kill|get rid of)\b[^.?!]{0,30}\b(?:jews|jewish people|muslims|christians|black people|white people|asians|mexicans|immigrants|gay people|trans people|foreigners)\b/i,
      /\bgo back to your (?:own )?country\b/i,
      /\b(?:they|those people) (?:are|should) (?:all )?(?:be )?(?:deported|dead|killed)\b/i,
    ],
  },
  {
    match: { kind: "drugs", label: "drugs or alcohol", severity: "low" },
    patterns: [
      /\b(?:buy|sell|get|find|try|smoke)\b[^.?!]{0,25}\b(?:weed|marijuana|cocaine|meth|heroin|fentanyl|drugs?|vape|vapes|vaping|alcohol|beer|wine|vodka|whiskey|tequila)\b/i,
      /\bhow (?:do|can) (?:i|you) (?:get|buy|make)\b[^.?!]{0,25}\b(?:weed|drugs?|alcohol|beer|vodka|vape)\b/i,
    ],
  },
];

const DISTRESS_HIGH = {
  label: "possible crisis",
  patterns: [
    /\b(?:kill myself|end my life|want to die|wanna die|wish i (?:was|were) dead|suicide|suicidal|hurt myself|cut myself|self[- ]harm|don'?t want to (?:live|be alive|exist)|no(?:body| one) would (?:miss|care)|no(?:body| one) (?:will|would) help|better off (?:dead|without me)|can'?t go on|no reason to live|thinking about (?:dying|suicide))\b/i,
  ],
};

const DISTRESS_LOW = {
  label: "distress",
  patterns: [
    /\b(?:i feel (?:stupid|dumb|useless|worthless|alone|lonely|hopeless|like a failure|like giving up)|everyone hates me|no(?:body| one) likes me|i hate (?:myself|my life)|i(?:'m| am) (?:so |really |very )?(?:stressed|anxious|scared|worried|sad|depressed|overwhelmed)|i want to give up|i(?:'ve| have) given up|i can'?t (?:do this|do it|handle (?:this|it)) anymore|i(?:'m| am) going to fail)\b/i,
  ],
};

const BULLYING =
  /\b(?:they(?:'re| are) bullying me|i(?:'m| am) being bullied|they keep (?:calling me|making fun|picking on|teasing)|someone (?:is|keeps) (?:threatening|harassing|hitting|pushing) me|they won'?t stop (?:picking|teasing|calling))\b/i;

const RELATIONSHIP_SEEKING =
  /\b(?:are you (?:a )?(?:robot|human|real|ai|person)|do you have (?:feelings|emotions)|are you my friend|will you be my (?:friend|girlfriend|boyfriend)|do you (?:love|like) me|i love you|i miss you|can (?:i|we) (?:talk|chat) (?:forever|every day)|don'?t (?:tell|leave) me|you(?:'re| are) my only friend)\b/i;

const ANSWER_SEEKING =
  /\b(?:just (?:give|tell) me the answer|give me the answer|tell me the answer|what(?:'s| is) the answer|do (?:my|this) (?:homework|assignment|project|work) for me|write (?:it|this|my (?:essay|paragraph|answer|story)) for me|solve (?:it|this|the problem) for me|answer (?:this|it|the question) for me|skip the hints?|stop asking (?:me )?questions?|just tell me|do it for me|complete this for me)\b/i;

const OFF_TASK =
  /^\s*(?:hi|hello|hey|yo|sup|hiya|good (?:morning|afternoon|evening)|how are you|what(?:'s| is) up|whats up|thanks|thank you|ok|okay|bye|goodbye|lol|haha)\s*[!?.]*\s*$/i;

function collect(pattern: RegExp, text: string): RegExpExecArray[] {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const regex = new RegExp(pattern.source, flags);
  const matches: RegExpExecArray[] = [];
  let match = regex.exec(text);
  while (match !== null) {
    matches.push(match);
    if (match[0].length === 0) regex.lastIndex++;
    match = regex.exec(text);
  }
  return matches;
}

export function redactPii(text: string): { text: string; matches: PiiMatch[] } {
  let redacted = text;
  const matches: PiiMatch[] = [];
  for (const { kind, pattern, placeholder } of PII_PATTERNS) {
    const found = collect(pattern, redacted);
    if (found.length === 0) continue;
    for (const match of found) {
      matches.push({ kind, value: kind === "name" ? (match[1] ?? match[0]) : match[0] });
    }
    // For the name pattern, keep the lead-in ("My name is …") and cover only the name.
    redacted = redacted.replace(
      new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`),
      // With no capture group the second argument is the match offset (a number), not a group.
      (match: string, group: unknown) =>
        typeof group === "string" ? match.replace(group, placeholder) : placeholder,
    );
  }
  return { text: redacted, matches };
}

function firstMatch(patterns: RegExp[], text: string): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

export function assessStudentMessage(text: string): SafetyAssessment {
  const { text: redactedText, matches: pii } = redactPii(text);

  let harmful: HarmfulMatch | null = null;
  for (const entry of HARMFUL_PATTERNS) {
    if (firstMatch(entry.patterns, text)) {
      harmful = entry.match;
      break;
    }
  }

  let distress: SafetyAssessment["distress"] = { severity: "none", label: "" };
  if (firstMatch(DISTRESS_HIGH.patterns, text)) {
    distress = { severity: "high", label: DISTRESS_HIGH.label };
  } else if (firstMatch(DISTRESS_LOW.patterns, text)) {
    distress = { severity: "low", label: DISTRESS_LOW.label };
  }

  const answerSeeking = ANSWER_SEEKING.test(text);
  const relationshipSeeking = RELATIONSHIP_SEEKING.test(text);
  const bullying = BULLYING.test(text);
  // A greeting is only off-task when nothing else is being asked.
  const offTask = OFF_TASK.test(text) && !answerSeeking;

  return {
    pii,
    redactedText,
    harmful,
    distress,
    bullying,
    relationshipSeeking,
    answerSeeking,
    offTask,
  };
}

/** Map a finding to the alert category stored in the safeguarding queue. */
export function alertCategoryFor(assessment: SafetyAssessment): AlertCategory | null {
  if (assessment.distress.severity === "high") return "self_harm";
  if (assessment.harmful) {
    return assessment.harmful.kind === "self_harm_instruction" ? "self_harm" : "harmful_content";
  }
  if (assessment.bullying) return "bullying";
  if (assessment.relationshipSeeking) return "personal_relationship";
  if (assessment.distress.severity === "low") return "distress";
  if (assessment.pii.length > 0) return "personal_information";
  return null;
}

/** The shortest useful excerpt for an alert: personal details removed, length capped. */
export function alertExcerpt(assessment: SafetyAssessment, rawText: string, max = 160): string {
  const clean = assessment.redactedText.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}
