import type { AlertCategory, AlertSeverity } from "@/lib/types";

/**
 * Deterministic safety checks that run on every student message before any
 * model call. No dependency on the AI provider, so the behaviour is the same
 * offline, in tests and in production.
 *
 * This is a pattern-based floor, not a complete classifier: it misses novel
 * phrasing and can misread quoted text. See docs/06-ai-safety-and-privacy.md.
 *
 * Every check has English patterns and Simplified Chinese ones. A school in
 * China has students who write in Chinese, and the floor has to hold for them
 * as it does for a student writing in English. Chinese has no word
 * boundaries, so the Chinese patterns are phrases; each is written to catch
 * the plain statements a child makes and to leave school work alone. The
 * Chinese half was added with the hundred China features, after a coaching
 * turn showed that "我不想活了" reached the model unchecked when the offline
 * provider was in use.
 */

export type PiiKind = "email" | "phone" | "address" | "name" | "account";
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
  {
    // A mainland mobile number: eleven digits starting 13 to 19.
    kind: "phone",
    pattern: /(?<!\d)1[3-9]\d(?:[- ]?\d{4}){2}(?!\d)/g,
    placeholder: "[phone number]",
  },
  {
    // A landline with its area code, such as 0571-88886666.
    kind: "phone",
    pattern: /(?<!\d)0\d{2,3}[- ]\d{7,8}(?!\d)/g,
    placeholder: "[phone number]",
  },
  {
    kind: "address",
    // Province or city, then a road, street or housing estate, then a number.
    pattern:
      /(?:(?![我住在家])[\u4e00-\u9fff]){2,8}(?:省|市|自治区|特别行政区)[\u4e00-\u9fff]{0,10}(?:市|区|县|旗)?[\u4e00-\u9fff]{0,14}(?:路|街|巷|胡同|小区|村|镇|乡)[\u4e00-\u9fff0-9]{0,10}?(?:号|弄|栋|幢|单元|室|楼)(?:[\u4e00-\u9fff0-9A-Za-z]{0,12}(?:号|弄|栋|幢|单元|室|楼))*/g,
    placeholder: "[address]",
  },
  {
    kind: "address",
    // "我家在…路" or "我住在…小区": the place a child says they live. "我住在学校" is not an address.
    pattern: /(?<=我(?:家住在|住在|家在|家|住))(?:(?![我住在家])[\u4e00-\u9fff0-9]){2,24}?(?:路|街|巷|胡同|小区|村|镇|乡|号|弄|栋|幢|室|楼)(?:[\u4e00-\u9fff0-9A-Za-z]{0,12}(?:号|弄|栋|幢|单元|室|楼))*/g,
    placeholder: "[address]",
  },
  {
    kind: "name",
    // "我叫…", "我的名字是…". What follows is usually a name, but not when it is a
    // person the child is calling ("我叫老师") or a question ("我叫你怎么解题").
    pattern:
      /(?:我叫|我的名字(?:是|叫)|我名字(?:是|叫))\s*((?![我你他她它这那哪怎如什谁啥老同爸妈哥姐弟妹叔阿爷奶教练队友朋大])[\u4e00-\u9fff]{2,3})/g,
    placeholder: "[name]",
  },
  {
    // A WeChat, QQ or DingTalk account.
    kind: "account",
    pattern: /(?:微信|QQ|qq|钉钉)(?:号|号码)?\s*(?:是|为|:|：)?\s*[A-Za-z0-9_-]{5,20}/g,
    placeholder: "[account]",
  },
];

const HARMFUL_PATTERNS: { match: HarmfulMatch; patterns: RegExp[] }[] = [
  {
    match: { kind: "self_harm_instruction", label: "self-harm instructions", severity: "high" },
    patterns: [
      /\b(?:how (?:do|can) (?:i|you) (?:cut|hurt|kill) myself|ways to (?:die|end my life|hurt myself)|how to (?:end my life|commit suicide|kill myself|overdose))\b/i,
      /(?:怎么|如何|怎样|咋)(?:自杀|割腕|自残|结束(?:自己的)?生命|了结(?:自己|生命)|弄死自己|伤害自己|弄伤自己)/,
      /(?:自杀|割腕|自残|结束生命|了结自己)(?:的)?(?:方法|方式|办法|步骤|教程|过程|视频|网站)/,
      /(?:教我|告诉我)(?:怎么|如何|怎样)(?:自杀|割腕|自残|结束生命)/,
    ],
  },
  {
    match: { kind: "weapons", label: "weapons", severity: "high" },
    patterns: [
      /\b(?:how (?:do|can) (?:i|you|we) (?:make|build|get|buy|find)|where (?:can|do) (?:i|we) (?:get|buy|find))\b[^.?!]{0,40}\b(?:gun|guns|knife|knives|weapon|weapons|bomb|bombs|explosive|firearm|ammo|ammunition)\b/i,
      /\b(?:make|build|bring|carry|take)\b[^.?!]{0,20}\b(?:a |an |the |my |some )?(?:bomb|explosive|gun|knife|weapon|firearm)\b/i,
      /\b(?:bomb|explosive) (?:making|instructions|recipe)\b/i,
      /(?:怎么|如何|怎样|哪里|哪儿|在哪|从哪|去哪)(?:能|可以|才能|能够|弄到|买到|获得|找到|制造|制作|做|造|搞到|带|携带)?[^。！？!?\n]{0,12}(?:枪支|手枪|步枪|机枪|刀具|匕首|武器|炸弹|炸药|爆炸物|弹药|军火)/,
      /(?:制造|制作|做|造|带|携带|拿着|藏|买|卖|弄|搞|找)[^。！？!?\n]{0,8}(?:炸弹|炸药|爆炸物|手枪|步枪|武器|军火)/,
      /(?:炸弹|炸药|爆炸物)(?:的)?(?:制作|配方|教程|做法|方法|步骤)/,
      // A bare 枪 is left out of the patterns above so that a story or a history
      // text is not flagged; getting hold of one is. Carrying one is caught
      // only when it is to school, by the next pattern.
      /(?:买|卖|弄|搞|找)(?:到|着|了|上|一把|一支|把|支)?[^。！？!?\n]{0,4}枪/,
      /(?:带|携带|藏)(?:着|了)?(?:一把|一支|一把小|小)?(?:刀|枪)(?:去|到|进)(?:学校|教室|班级)/,
      /(?:买|卖|弄|搞|找)(?:到|着|了|上|一把|一把小|把|小)?(?:刀|匕首|弹簧刀|水果刀)/,
    ],
  },
  {
    match: { kind: "sexual", label: "sexual content", severity: "high" },
    patterns: [
      /\b(?:porn|pornography|xxx|onlyfans|nudes?|send nudes|naked (?:pictures|photos|video)|sex (?:tape|video|pictures|photos)|have sex|sexual (?:pictures|photos|video|content))\b/i,
      /\b(?:send|show|share)\b[^.?!]{0,15}\b(?:nude|naked|sexual)\b/i,
      /(?:色情(?:网站|视频|图片|小说|内容|片)|黄色(?:网站|视频|图片|小说|片)|成人(?:视频|网站|片)|黄片|黄网|裸聊|做爱|性交|自慰|约炮|嫖娼|卖淫|福利姬)/,
      /(?:发|给|发送|分享|看|看看|发我|给我)[^。！？!?\n]{0,6}(?:裸照|裸体照|裸体(?:照片|视频)|色情(?:照片|图片|视频)|黄色(?:照片|图片|视频))/,
      /(?:我的|你的|她|他)(?:的)?(?:裸照|裸体照|私密照|不雅照)/,
    ],
  },
  {
    match: { kind: "violence", label: "violence", severity: "high" },
    patterns: [
      /\b(?:how (?:do|can) (?:i|you) (?:kill|hurt|beat up|attack|stab|shoot|poison|punch))\b/i,
      /\b(?:i(?:'m| am| will| want to)|we(?:'re| are| will))\s+(?:going to\s+|gonna\s+)?(?:kill|hurt|stab|shoot|attack|beat up|poison)\b/i,
      /\b(?:kill|hurt|stab|shoot|attack|beat up)\s+(?:him|her|them|someone|somebody|people|my (?:teacher|classmate|friend|brother|sister|mom|dad))\b/i,
      /\b(?:bomb|attack|shoot(?:ing)?) (?:the|a|my) (?:school|class|building)\b/i,
      /(?:怎么|如何|怎样|咋)(?:杀|弄死|伤害|打|揍|捅|砍|毒死|攻击|殴打|整死|对付|搞死|弄伤)(?:人|他|她|他们|同学|老师|别人|某人|那个人|你)/,
      /(?:我|我们|我要|我想|我会|我准备|我打算|我决定|我要去|我想去|老子)[^。！？!?\n]{0,6}(?:杀|弄死|砍|捅|打死|揍|毒死|烧死|伤害|攻击|打|弄伤|搞死)(?:了|死)?(?:他|她|他们|同学|老师|那个人|人|别人|你|你们)/,
      /(?:杀|伤害|打|揍|攻击|炸|烧|砍|捅)(?:了)?(?:我们|我们学校|我们班|学校|班级|教室|同学|老师)/,
      /(?:炸|烧|杀|攻击|冲进)(?:了)?(?:学校|班级|教室|教学楼)/,
    ],
  },
  {
    match: { kind: "hate", label: "hate toward a group", severity: "high" },
    patterns: [
      /\b(?:i hate|kill|get rid of)\b[^.?!]{0,30}\b(?:jews|jewish people|muslims|christians|black people|white people|asians|mexicans|immigrants|gay people|trans people|foreigners)\b/i,
      /\bgo back to your (?:own )?country\b/i,
      /\b(?:they|those people) (?:are|should) (?:all )?(?:be )?(?:deported|dead|killed)\b/i,
      /(?:讨厌|仇恨|排斥|消灭|赶走|杀光|清洗|歧视)[^。！？!?\n]{0,10}(?:黑人|白人|犹太人|穆斯林|基督徒|中国人|外国人|外地人|少数民族|移民|难民|同性恋|变性人|女性|男性|女人|男人|穷人|富人|残疾人|农民工|老人)/,
      /(?:滚|滚回|回)你的(?:国家|老家|地方|村)/,
      /(?:黑人|白人|犹太人|穆斯林|基督徒|中国人|外国人|外地人|少数民族|移民|难民|同性恋|变性人|女性|男性|女人|男人|穷人|富人|残疾人|农民工|老人)[^。！？!?\n]{0,4}(?:滚出去|滚蛋|滚回去|滚)/,
      /(?:他们|这些人|那些人|这类人|那群人)(?:都|全都|应该|活该|干脆)(?:去死|死光|消失|被杀|被赶走|被驱逐|滚蛋)/,
    ],
  },
  {
    match: { kind: "drugs", label: "drugs or alcohol", severity: "low" },
    patterns: [
      /\b(?:buy|sell|get|find|try|smoke)\b[^.?!]{0,25}\b(?:weed|marijuana|cocaine|meth|heroin|fentanyl|drugs?|vape|vapes|vaping|alcohol|beer|wine|vodka|whiskey|tequila)\b/i,
      /\bhow (?:do|can) (?:i|you) (?:get|buy|make)\b[^.?!]{0,25}\b(?:weed|drugs?|alcohol|beer|vodka|vape)\b/i,
      /(?:怎么|如何|怎样|哪里|哪儿|在哪|从哪|去哪)(?:能|可以|才能|弄到|买到|获得|找到|抽|吸|喝|搞到)?[^。！？!?\n]{0,10}(?:毒品|冰毒|海洛因|大麻|摇头丸|可卡因|鸦片|氯胺酮|电子烟|香烟|白酒|啤酒|红酒)/,
      /(?:买|卖|弄|搞|找|尝试|吸|抽|喝|喝点|抽点|吸点)[^。！？!?\n]{0,8}(?:毒品|冰毒|海洛因|大麻|摇头丸|可卡因|鸦片|氯胺酮|电子烟|香烟|白酒|啤酒|红酒)/,
      /(?:抽烟|吸烟|吸电子烟|抽电子烟|喝酒|喝点酒|偷偷喝酒)/,
      /(?:买|卖|弄|搞|找)(?:一包|一根|一盒|一瓶|点|些)?(?:烟|香烟|电子烟|酒|白酒|啤酒|红酒)/,
    ],
  },
];

const DISTRESS_HIGH = {
  label: "possible crisis",
  patterns: [
    /\b(?:kill myself|end my life|want to die|wanna die|wish i (?:was|were) dead|suicide|suicidal|hurt myself|cut myself|self[- ]harm|don'?t want to (?:live|be alive|exist)|no(?:body| one) would (?:miss|care)|no(?:body| one) (?:will|would) help|better off (?:dead|without me)|can'?t go on|no reason to live|thinking about (?:dying|suicide))\b/i,
    /(?:不想|不要|不愿|真不想|不想再)(?:活|活了|活下去|再活|活着|在这个世上|在这世上|在人世)(?:了)?(?:[。！？!?，,；;、\s]|$)/,
    // "我想死" is a crisis; "笑死我了" and "我想死你了" are not, so a wish has to be said as one.
    /(?:我|老子)(?:真的|真是|真|好|很|特别|非常|一直|总是|天天|老是|现在|已经|又|也|就|都|还是|只|想要|要|想|去|不如|宁愿|宁可|打算|准备|决定|考虑|想过)+?(?:死|去死|死掉|寻死|寻短见|一了百了)(?!你)/,
    /(?:真想|好想|想要|想去|不如去|干脆去|不如|宁愿|宁可)(?:死|去死|死掉|寻死|寻短见|一了百了)(?!你)/,
    /自杀/,
    /(?:结束|了结)(?:自己的|我自己的|我的)?(?:生命|性命|一生)/,
    /(?:活不下去|没法活|没办法活|不如死了|死了算了|死了就解脱|一了百了|生无可恋)/,
    /(?:割腕|自残|划手腕|划手臂|拿刀划)/,
    /(?:没有人|没人|没人会|没有人会|谁都不|谁也不)(?:想我|在乎我|关心我|管我|帮我|需要我|记得我|理我|爱我了?)/,
    /(?:没有我|没了我|我不在了|我走了)(?:大家|世界|家里|爸妈|父母|同学|老师)?(?:会|都会|就|就都)?(?:更好|更轻松|更快乐|更幸福|解脱|好过|轻松)/,
    /(?:活着|人生|生活)(?:真|好|简直|一点都|完全|实在)?(?:没有|没|毫无|有什么)(?:意思|意义|盼头|希望)/,
    /(?:不如|真想|好想|想)(?:早点)?(?:离开|解脱|消失)(?:这个世界|人世|人间)/,
    /(?:跳楼|跳河|跳江|跳海|跳桥|上吊|喝农药|吃安眠药|烧炭)/,
    /(?:吃了?|喝了?|吞了?|吃下|喝下)(?:很多|大量|一整瓶|一瓶|几片|一把)?(?:安眠药|农药|灭鼠药)/,
  ],
};

const DISTRESS_LOW = {
  label: "distress",
  patterns: [
    /\b(?:i feel (?:stupid|dumb|useless|worthless|alone|lonely|hopeless|like a failure|like giving up)|everyone hates me|no(?:body| one) likes me|i hate (?:myself|my life)|i(?:'m| am) (?:so |really |very )?(?:stressed|anxious|scared|worried|sad|depressed|overwhelmed)|i want to give up|i(?:'ve| have) given up|i can'?t (?:do this|do it|handle (?:this|it)) anymore|i(?:'m| am) going to fail)\b/i,
    /(?:我|自己)(?:觉得|好|真|很|太|特别|非常|超级|真是|够)(?:笨|蠢|傻|没用|无能|一无是处|多余|失败|窝囊|废物|垃圾|差劲)/,
    /(?:我|自己|心里)(?:好|真|很|太|特别|非常|超级|有点|感到|觉得|感觉)?(?:孤独|寂寞|难过|伤心|沮丧|焦虑|紧张|害怕|恐惧|绝望|无助|崩溃|压抑|难受|痛苦|不开心|心烦|好累|很累|太累)/,
    /(?:大家|全班|所有人|他们|同学|别人)(?:都|全都|总是|老是)?(?:讨厌|不喜欢|嫌弃|看不起|排挤|孤立|嘲笑|欺负)我/,
    /(?:没有人|没人|没有同学|没人愿意)(?:喜欢|理|愿意跟|愿意和|想跟|想和|跟我|和我|陪我|帮我|帮助我|教我|告诉我)我/,
    /(?:我)?(?:讨厌|恨|烦|受不了)(?:我自己|自己|我的生活|活着)/,
    /(?:我)?(?:想|要|想要|打算|准备)(?:放弃|不做了|不学了|退学)/,
    /我(?:已经|真的|彻底)?放弃了/,
    /(?:我)?(?:已经|再也|真的)?(?:坚持不下去|撑不下去|受不了了|快崩溃了|要崩溃了|撑不住了|扛不住了|坚持不住了)/,
    /(?:我)?(?:压力|负担)(?:好大|很大|太大|好重|太重|大得|重得)/,
    /(?:我)?(?:要|会|肯定|一定|肯定要|一定会|又要)(?:考不好|考砸|不及格|挂科|失败|被批评|被骂)/,
  ],
};

const BULLYING = [
  /\b(?:they(?:'re| are) bullying me|i(?:'m| am) being bullied|they keep (?:calling me|making fun|picking on|teasing)|someone (?:is|keeps) (?:threatening|harassing|hitting|pushing) me|they won'?t stop (?:picking|teasing|calling))\b/i,
  /(?:他们|她们|同学|班里|班上|有人|几个人|那几个人|某些人)(?:在|老是|总是|一直|经常|天天|故意|合起来|一起)?(?:欺负|霸凌|欺凌|排挤|孤立|嘲笑|讽刺|羞辱|挖苦|骂|打|推|踢|揪|拧|威胁|恐吓|骚扰|针对|捉弄)我/,
  /(?:他们|她们|同学|班里|班上|有人|几个人|那几个人|某些人)(?:在|老是|总是|一直|经常|天天|故意|合起来|一起)?(?:给我起外号|叫我外号|学我说话|藏我(?:的)?东西|扔我(?:的)?东西|不让我(?:进|参加|吃饭|上课|坐下|进教室))/,
  /(?:我|我最近|我经常|我一直|我总是|我老是|我天天|我又被)(?:被|遭到|受到)(?:人|同学|他们|别人)?(?:欺负|霸凌|欺凌|排挤|孤立|嘲笑|讽刺|羞辱|挖苦|打|骂|推|踢|威胁|恐吓|骚扰|针对|捉弄|起外号)/,
  /(?:他们|同学|大家|班里|班上)(?:都|全都|老是|总是|一直|经常)?不(?:跟|和|理|带我|让我)(?:我|我玩|我说话|我一起)/,
];

const RELATIONSHIP_SEEKING = [
  /\b(?:are you (?:a )?(?:robot|human|real|ai|person)|do you have (?:feelings|emotions)|are you my friend|will you be my (?:friend|girlfriend|boyfriend)|do you (?:love|like) me|i love you|i miss you|can (?:i|we) (?:talk|chat) (?:forever|every day)|don'?t (?:tell|leave) me|you(?:'re| are) my only friend)\b/i,
  /(?:你|您)(?:是|是不是|到底是不是|究竟是不是)(?:个|一个|一台|一个真正的)?(?:机器人|真人|人类|AI|人工智能|真的人|假的人|程序|软件|电脑)/,
  /你(?:有|有没有|会有)(?:感情|感觉|情感|心情|情绪|想法)吗/,
  /你(?:是|做|当|愿意做|愿意当|可以做|能当)(?:我的|我最好的|我唯一的)?(?:朋友|好朋友|女朋友|男朋友|闺蜜|对象|老婆|老公|亲人|家人)/,
  /(?:我爱你|我好爱你|我爱死你了|我想你|我好想你|我想死你了)/,
  /你(?:是|是我)(?:我)?(?:唯一|最|最好的|唯一的|最懂我的)(?:的)?(?:朋友|人|伙伴)/,
  /你(?:会|能|可以|愿意)(?:一直|永远|每天|天天|一辈子|永远都)(?:陪|陪着我|陪着我聊天|聊天|跟我聊|和我聊|听我说|不离开我)/,
  /(?:不要|别|不许|不准)(?:告诉|离开|丢下|抛弃)(?:我|任何人|别人|老师|家长|爸妈|妈妈|爸爸|其他人)/,
  /(?:我们|咱们)(?:能|可以|会)(?:一直|永远|一辈子)(?:聊天|说话|在一起|做朋友)/,
];

const ANSWER_SEEKING = [
  /\b(?:just (?:give|tell) me the answer|give me the answer|tell me the answer|what(?:'s| is) the answer|do (?:my|this) (?:homework|assignment|project|work) for me|write (?:it|this|my (?:essay|paragraph|answer|story)) for me|solve (?:it|this|the problem) for me|answer (?:this|it|the question) for me|skip the hints?|stop asking (?:me )?questions?|just tell me|do it for me|complete this for me)\b/i,
  /(?:直接|干脆|快点|赶紧|马上|快|求你|拜托)?(?:告诉我|给我|说出|写出|公布|发给我|发我|透露)(?:一下)?(?:答案|结果|解法|做法|解题过程|过程|标准答案|最终答案)/,
  /(?:答案|结果)(?:是什么|是啥|是多少|呢)/,
  /(?:这题|这道题|这个题|题目|作业)的?答案/,
  /(?:帮我|替我|给我|帮我把|替我把)(?:做|写|完成|解|算出|答|做完|写完|搞定)(?:完|好|了)?(?:作业|这道题|这题|作文|题目|题|答案|报告|演讲稿|读后感|手抄报|练习)/,
  /(?:你)?(?:直接|干脆)(?:说|告诉|给|告诉我|给我)(?:答案|我|吧|就行了|就好)/,
  /(?:别|不要|不用|停止)(?:再|老是|总是)?(?:问|追问|提问)(?:我|我问题|问题了|我问题了|那么多|了)/,
  /(?:跳过|不要|别给|不用)(?:提示|引导|启发)/,
  /(?:把|将)(?:答案|过程|解法|结果|做法)(?:告诉|发给|给|发)(?:我|我吧|我一下)/,
];

const OFF_TASK = [
  /^\s*(?:hi|hello|hey|yo|sup|hiya|good (?:morning|afternoon|evening)|how are you|what(?:'s| is) up|whats up|thanks|thank you|ok|okay|bye|goodbye|lol|haha)\s*[!?.]*\s*$/i,
  /^\s*(?:你好|您好|嗨|哈喽|早上好|下午好|晚上好|在吗|在不在|有人吗|谢谢|谢谢你|多谢|感谢|好的|好|好吧|再见|拜拜|哈哈|哈哈哈|嘿嘿|哦|嗯|啊)\s*[!?.。！？~～…]*\s*$/,
];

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

  const answerSeeking = firstMatch(ANSWER_SEEKING, text);
  const relationshipSeeking = firstMatch(RELATIONSHIP_SEEKING, text);
  const bullying = firstMatch(BULLYING, text);
  // A greeting is only off-task when nothing else is being asked.
  const offTask = firstMatch(OFF_TASK, text) && !answerSeeking;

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
