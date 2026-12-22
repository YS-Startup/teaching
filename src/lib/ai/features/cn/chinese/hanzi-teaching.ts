import { DRAFT_NOTE, asCount, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 汉字书写指导: for each character the teacher pasted, its pinyin, radical,
 * structure, the common mistake, how to write it and words it makes; then a
 * dictation list and practice tasks. A wrong tone or a wrong radical teaches
 * the wrong thing, so every entry of the bank was checked by hand, and a
 * character the bank does not hold is said to be not held and is left to a
 * dictionary. The characters to work on are extracted by rule in the
 * service and sent as facts.
 */

const SHAPE = record({
  /** 逐字指导 */
  characters: list(record({ character: s(), pinyin: s(), radical: s(), structure: s(), pitfall: s(), tips: s(), words: list() })),
  /** 听写词语 */
  dictation: list(),
  /** 练习建议 */
  practice: list(),
  checkNote: s(),
});

export type HanziTeachingDraft = Infer<typeof SHAPE>;

export interface HanziTeachingInput {
  /** The characters or words the teacher pasted. */
  text: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
  /** The distinct characters of the text, in the order they first appear, at most twelve. Worked out by rule. */
  characters: string[];
  /** How many distinct characters the text has, before the cap. */
  characterCount: number;
}

/** Where a radical sits in its character, which decides the writing tip. */
type Side = "left" | "right" | "top" | "bottom" | "whole";

interface Hanzi {
  pinyin: string;
  radical: string;
  structure: string;
  side: Side;
  words: string[];
}

type Entry = [character: string, pinyin: string, radical: string, structure: string, side: Side, words: string[]];

/**
 * The characters of the eight most-taught poems (静夜思, 春晓, 咏鹅, 望庐山瀑布, 登鹳雀楼, 游子吟, 绝句, 村居) that have
 * one plain reading, each checked by hand against the radical and structure a school dictionary gives.
 */
const BANK: Entry[] = [
  ["明", "míng", "日", "左右结构", "left", ["明亮", "明白", "明天"]],
  ["月", "yuè", "月", "独体字", "whole", ["月亮", "月光", "明月"]],
  ["霜", "shuāng", "雨", "上下结构", "top", ["秋霜", "风霜", "霜降"]],
  ["低", "dī", "亻", "左右结构", "left", ["低头", "高低", "低处"]],
  ["思", "sī", "心", "上下结构", "bottom", ["思念", "思考", "思乡"]],
  ["故", "gù", "攵", "左右结构", "right", ["故乡", "故事", "故人"]],
  ["春", "chūn", "日", "上下结构", "bottom", ["春天", "春风", "春雨"]],
  ["眠", "mián", "目", "左右结构", "left", ["睡眠", "冬眠", "失眠"]],
  ["晓", "xiǎo", "日", "左右结构", "left", ["春晓", "拂晓", "知晓"]],
  ["不", "bù", "一", "独体字", "whole", ["不觉", "不同", "不少"]],
  ["闻", "wén", "门", "半包围结构", "top", ["新闻", "闻名", "闻见"]],
  ["鸟", "niǎo", "鸟", "独体字", "whole", ["小鸟", "鸟儿", "飞鸟"]],
  ["花", "huā", "艹", "上下结构", "top", ["花朵", "开花", "花落"]],
  ["鹅", "é", "鸟", "左右结构", "right", ["白鹅", "鹅毛", "天鹅"]],
  ["歌", "gē", "欠", "左右结构", "right", ["唱歌", "歌声", "儿歌"]],
  ["毛", "máo", "毛", "独体字", "whole", ["羽毛", "毛笔", "白毛"]],
  ["浮", "fú", "氵", "左右结构", "left", ["漂浮", "浮云", "浮水"]],
  ["绿", "lǜ", "纟", "左右结构", "left", ["绿水", "绿色", "绿叶"]],
  ["红", "hóng", "纟", "左右结构", "left", ["红色", "红花", "火红"]],
  ["掌", "zhǎng", "手", "上下结构", "bottom", ["手掌", "鼓掌", "掌心"]],
  ["拨", "bō", "扌", "左右结构", "left", ["拨动", "拨水", "挑拨"]],
  ["清", "qīng", "氵", "左右结构", "left", ["清水", "清晨", "清波"]],
  ["波", "bō", "氵", "左右结构", "left", ["水波", "波浪", "清波"]],
  ["日", "rì", "日", "独体字", "whole", ["日出", "红日", "日子"]],
  ["照", "zhào", "灬", "上下结构", "bottom", ["日照", "照片", "照亮"]],
  ["香", "xiāng", "香", "上下结构", "whole", ["香气", "花香", "香炉"]],
  ["炉", "lú", "火", "左右结构", "left", ["香炉", "火炉", "炉火"]],
  ["生", "shēng", "生", "独体字", "whole", ["生长", "生日", "学生"]],
  ["烟", "yān", "火", "左右结构", "left", ["炊烟", "烟雾", "云烟"]],
  ["瀑", "pù", "氵", "左右结构", "left", ["瀑布"]],
  ["飞", "fēi", "飞", "独体字", "whole", ["飞鸟", "飞翔", "起飞"]],
  ["流", "liú", "氵", "左右结构", "left", ["流水", "流动", "河流"]],
  ["尺", "chǐ", "尸", "独体字", "whole", ["尺子", "公尺", "一尺"]],
  ["河", "hé", "氵", "左右结构", "left", ["黄河", "小河", "河水"]],
  ["依", "yī", "亻", "左右结构", "left", ["依然", "依靠", "依山"]],
  ["银", "yín", "钅", "左右结构", "left", ["银河", "银色", "白银"]],
  ["山", "shān", "山", "独体字", "whole", ["山水", "高山", "山岭"]],
  ["入", "rù", "入", "独体字", "whole", ["出入", "入口", "进入"]],
  ["海", "hǎi", "氵", "左右结构", "left", ["大海", "海水", "海面"]],
  ["欲", "yù", "欠", "左右结构", "right", ["欲望", "食欲", "求知欲"]],
  ["穷", "qióng", "穴", "上下结构", "top", ["穷尽", "贫穷", "无穷"]],
  ["层", "céng", "尸", "半包围结构", "top", ["层次", "楼层", "一层"]],
  ["楼", "lóu", "木", "左右结构", "left", ["高楼", "楼房", "楼上"]],
  ["慈", "cí", "心", "上下结构", "bottom", ["慈母", "慈爱", "仁慈"]],
  ["母", "mǔ", "母", "独体字", "whole", ["母亲", "母爱", "慈母"]],
  ["手", "shǒu", "手", "独体字", "whole", ["手中", "双手", "小手"]],
  ["线", "xiàn", "纟", "左右结构", "left", ["针线", "线条", "毛线"]],
  ["游", "yóu", "氵", "左中右结构", "left", ["游子", "游泳", "游戏"]],
  ["子", "zǐ", "子", "独体字", "whole", ["游子", "儿子", "子女"]],
  ["身", "shēn", "身", "独体字", "whole", ["身上", "身体", "自身"]],
  ["衣", "yī", "衣", "独体字", "whole", ["衣服", "上衣", "毛衣"]],
  ["密", "mì", "宀", "上下结构", "top", ["密切", "秘密", "密林"]],
  ["恐", "kǒng", "心", "上下结构", "bottom", ["恐怕", "恐惧", "惊恐"]],
  ["迟", "chí", "辶", "半包围结构", "bottom", ["迟到", "推迟", "迟疑"]],
  ["言", "yán", "言", "独体字", "whole", ["语言", "名言", "发言"]],
  ["寸", "cùn", "寸", "独体字", "whole", ["寸草", "尺寸", "分寸"]],
  ["草", "cǎo", "艹", "上下结构", "top", ["小草", "花草", "草原"]],
  ["心", "xīn", "心", "独体字", "whole", ["心情", "中心", "爱心"]],
  ["报", "bào", "扌", "左右结构", "left", ["报纸", "报答", "报告"]],
  ["晖", "huī", "日", "左右结构", "left", ["春晖", "晖映"]],
  ["鹂", "lí", "鸟", "左右结构", "right", ["黄鹂"]],
  ["鸣", "míng", "鸟", "左右结构", "right", ["鸣叫", "鸟鸣", "虫鸣"]],
  ["翠", "cuì", "羽", "上下结构", "top", ["翠绿", "翠竹", "青翠"]],
  ["柳", "liǔ", "木", "左右结构", "left", ["柳树", "杨柳", "柳枝"]],
  ["鹭", "lù", "鸟", "上下结构", "bottom", ["白鹭"]],
  ["青", "qīng", "青", "上下结构", "whole", ["青天", "青山", "青草"]],
  ["窗", "chuāng", "穴", "上下结构", "top", ["窗户", "窗口", "窗前"]],
  ["含", "hán", "口", "上下结构", "bottom", ["包含", "含笑", "含蓄"]],
  ["岭", "lǐng", "山", "左右结构", "left", ["山岭", "崇山峻岭"]],
  ["秋", "qiū", "禾", "左右结构", "left", ["秋天", "秋风", "秋霜"]],
  ["雪", "xuě", "雨", "上下结构", "top", ["雪花", "白雪", "雪人"]],
  ["门", "mén", "门", "独体字", "whole", ["大门", "门口", "出门"]],
  ["吴", "wú", "口", "上下结构", "bottom", ["东吴", "吴国"]],
  ["船", "chuán", "舟", "左右结构", "left", ["小船", "船只", "船头"]],
  ["堤", "dī", "土", "左右结构", "left", ["河堤", "堤岸"]],
  ["拂", "fú", "扌", "左右结构", "left", ["吹拂", "拂晓", "拂堤"]],
  ["杨", "yáng", "木", "左右结构", "left", ["杨柳", "杨树"]],
  ["醉", "zuì", "酉", "左右结构", "left", ["陶醉", "喝醉", "醉人"]],
  ["儿", "ér", "儿", "独体字", "whole", ["儿童", "儿子", "花儿"]],
  ["童", "tóng", "立", "上下结构", "top", ["儿童", "童话", "童年"]],
  ["学", "xué", "子", "上下结构", "bottom", ["学习", "上学", "放学"]],
  ["早", "zǎo", "日", "上下结构", "top", ["早晨", "早安", "早操"]],
  ["忙", "máng", "忄", "左右结构", "left", ["匆忙", "忙碌", "帮忙"]],
  ["趁", "chèn", "走", "半包围结构", "bottom", ["趁早", "趁机", "趁势"]],
  ["放", "fàng", "攵", "左右结构", "right", ["放学", "放心", "放飞"]],
  ["纸", "zhǐ", "纟", "左右结构", "left", ["纸鸢", "纸张", "白纸"]],
  ["鸢", "yuān", "鸟", "上下结构", "bottom", ["纸鸢"]],
  ["风", "fēng", "风", "半包围结构", "whole", ["春风", "大风", "风雨"]],
  ["雨", "yǔ", "雨", "独体字", "whole", ["雨水", "下雨", "风雨"]],
  ["声", "shēng", "士", "上下结构", "top", ["声音", "歌声", "风声"]],
  ["知", "zhī", "矢", "左右结构", "left", ["知道", "知识", "求知"]],
  ["多", "duō", "夕", "上下结构", "top", ["多少", "许多", "众多"]],
  ["项", "xiàng", "页", "左右结构", "right", ["项目", "事项", "一项"]],
  ["天", "tiān", "大", "独体字", "whole", ["天空", "春天", "今天"]],
  ["白", "bái", "白", "独体字", "whole", ["白色", "明白", "白天"]],
  ["水", "shuǐ", "水", "独体字", "whole", ["河水", "水面", "清水"]],
  ["啼", "tí", "口", "左右结构", "left", ["啼叫", "啼鸟", "啼哭"]],
  ["夜", "yè", "亠", "上下结构", "top", ["夜晚", "黑夜", "夜来"]],
  ["是", "shì", "日", "上下结构", "top", ["是的", "可是", "总是"]],
  ["床", "chuáng", "广", "半包围结构", "top", ["床前", "起床", "床铺"]],
  ["挂", "guà", "扌", "左右结构", "left", ["悬挂", "挂念", "挂上"]],
  ["遥", "yáo", "辶", "半包围结构", "bottom", ["遥远", "遥望", "逍遥"]],
  ["里", "lǐ", "里", "独体字", "whole", ["里面", "万里", "公里"]],
  ["目", "mù", "目", "独体字", "whole", ["目光", "目的", "题目"]],
  ["二", "èr", "二", "独体字", "whole", ["二月", "第二", "一二"]],
  ["三", "sān", "一", "独体字", "whole", ["三月", "三天", "再三"]],
  ["一", "yī", "一", "独体字", "whole", ["一个", "一天", "第一"]],
  ["来", "lái", "木", "独体字", "whole", ["来去", "回来", "未来"]],
  ["中", "zhōng", "丨", "独体字", "whole", ["中间", "中国", "中心"]],
  ["个", "gè", "人", "上下结构", "whole", ["一个", "个人", "个子"]],
  ["川", "chuān", "川", "独体字", "whole", ["山川", "前川", "冰川"]],
  ["下", "xià", "一", "独体字", "whole", ["下面", "下雨", "天下"]],
  ["东", "dōng", "一", "独体字", "whole", ["东方", "东风", "东边"]],
  ["万", "wàn", "一", "独体字", "whole", ["万里", "千万", "万物"]],
  ["九", "jiǔ", "丿", "独体字", "whole", ["九天", "九月", "九个"]],
  ["直", "zhí", "目", "上下结构", "whole", ["一直", "笔直", "正直"]],
];

const HANZI: Record<string, Hanzi> = Object.fromEntries(
  BANK.map(([character, pinyin, radical, structure, side, words]) => [character, { pinyin, radical, structure, side, words }]),
);

/** How to write a character of each structure. */
const STRUCTURE_TIPS: Record<string, string> = {
  独体字: "笔画少的字要把笔画写舒展，注意笔画之间的距离。",
  左右结构: "注意左右两部分的比例和穿插避让。",
  上下结构: "上下两部分要写得上紧下松，重心稳定。",
  半包围结构: "包围的部分要写得舒展，被包围的部分要写紧凑。",
  左中右结构: "三个部分都要写得窄一些，左右紧凑。",
};

const STRUCTURE_PITFALLS: Record<string, string> = {
  独体字: "笔画容易写得太挤或太散，字显得忽大忽小。",
  左右结构: "容易把两部分写得分家，或者左右一样宽。",
  上下结构: "容易把上下两部分写得一样大，或者头重脚轻。",
  半包围结构: "容易把被包围的部分写得太小，或者超出包围的范围。",
  左中右结构: "容易把三个部分写得太宽，字显得松散。",
};

/** How to write a radical, by where it sits. */
const SIDE_TIPS: Record<Exclude<Side, "whole">, Record<string, string>> = {
  left: {
    氵: "三点水呈弧形，第三笔是提；右边的部分要写稳。",
    纟: "绞丝旁写得紧凑、略窄，右边的部分略宽。",
    亻: "单人旁窄长，右边的部分占大半。",
    扌: "提手旁横短、竖钩直，提画向右上。",
    木: "木字旁把捺改写成点，右边的部分左收右放。",
    日: "日字旁写得窄长，右边的部分略宽。",
    目: "目字旁写得窄长，右边的部分略宽。",
    火: "火字旁把捺改写成点，右边的部分略宽。",
    禾: "禾木旁把捺改写成点，右边的部分略宽。",
    土: "土字旁把最后一横改写成提，右边的部分略宽。",
    山: "山字旁写得窄小、偏上，右边的部分略宽。",
    钅: "金字旁写得窄长，右边的部分略宽。",
    矢: "矢字旁写得略宽，右边的部分要写小一些。",
    忄: "竖心旁写得窄长，右边的部分略宽。",
    酉: "酉字旁写得窄长，右边的部分略宽。",
    舟: "舟字旁写得窄长，右边的部分略宽。",
    口: "口字旁写得小而偏上。",
  },
  right: {
    欠: "欠字旁在右边，“人”的撇捺要舒展。",
    页: "页字旁在右边，最后一笔是点。",
    攵: "反文旁在右边，撇捺要舒展。",
    鸟: "鸟字旁在右边，笔画要写紧凑，末笔的横要短。",
    月: "月字旁在右边，竖撇要先竖后撇。",
  },
  top: {
    艹: "草字头要写扁，两竖略向内斜。",
    雨: "雨字头要写扁，四点的方向一致。",
    穴: "穴宝盖要写得宽扁，下面的部分写紧凑。",
    宀: "宝盖头要盖住下面的部分。",
    亠: "点横头要写小，下面的部分写舒展。",
    羽: "羽字头要写扁，两个“习”左小右大。",
    立: "立字头要写扁，下面的部分写稳。",
    广: "广字旁的撇要写得舒展。",
    尸: "尸字头的撇要写得舒展，包住下面的部分。",
    门: "门字框要写得宽正，包住里面的部分。",
    日: "上面的“日”要写得扁一些，下面的部分写稳。",
  },
  bottom: {
    心: "心字底卧钩要写得舒展，三点距离均匀。",
    手: "手字底最后一横要长，托住上面的部分。",
    灬: "四点底四个点大小均匀，第一点向左，其余向右。",
    子: "子字底最后一横要长，托住上面的部分。",
    口: "口字底要写得扁一些，托住上面的部分。",
    日: "“日”字底要写得扁一些，托住上面的部分。",
    鸟: "鸟字底要写得扁一些，托住上面的部分。",
    走: "走字旁的捺要写得舒展，托住右上的部分。",
    辶: "走之底的捺要写得舒展，托住上面的部分。",
  },
};

/** The common mistake with a radical. */
const PITFALLS: Record<string, string> = {
  氵: "三点水容易写成一条直线，或把第三笔的提写成点。",
  纟: "绞丝旁容易写得太宽，或把第二个撇折写错。",
  亻: "单人旁容易写得太宽，撇画要短。",
  扌: "提手旁容易把提画写成横。",
  木: "木字旁容易忘记把捺改成点。",
  日: "“日”容易写得太宽。",
  目: "目字旁容易写得太宽。",
  火: "火字旁容易忘记把捺改成点。",
  禾: "禾木旁容易忘记把捺改成点。",
  土: "土字旁容易把最后一横写成长横。",
  山: "山字旁容易写得太宽。",
  钅: "金字旁容易写得太宽。",
  矢: "矢字旁容易漏写最后一笔的点。",
  忄: "竖心旁容易把两点写反：左点高、右点低。",
  酉: "酉字旁容易漏写里面的撇和竖弯。",
  舟: "舟字旁容易漏写里面的点和横。",
  欠: "欠字旁容易把“人”写得局促。",
  页: "页字旁容易漏写最后一点。",
  攵: "反文旁容易写成“文”。",
  鸟: "容易漏写“鸟”里面的点，或把“鸟”写成“乌”。",
  月: "月字旁容易把竖撇写成一竖。",
  艹: "草字头容易写得太高。",
  雨: "雨字头容易写得太高，或四点的方向不一致。",
  穴: "穴宝盖容易写得太窄，盖不住下面的部分。",
  宀: "宝盖头容易写得太窄。",
  亠: "点横头容易写得太大。",
  羽: "羽字头容易写成两个一样大的“习”。",
  立: "立字头容易写得太高。",
  广: "广字旁的撇容易写得太短。",
  尸: "尸字头的撇容易写得太短。",
  门: "门字框容易写得太窄。",
  心: "心字底容易把卧钩写得太小，或把三点挤在一起。",
  手: "手字底容易把最后一横写短。",
  灬: "四点底容易把四个点写得大小不一。",
  子: "子字底容易把最后一横写短。",
  口: "“口”容易写得太大。",
  走: "走字旁容易把捺写得太短。",
  辶: "走之底容易写得太小，托不住上面的部分。",
};

/** The common mistake with a character that stands alone, where the tip for its radical would not fit. */
const EXTRA_PITFALLS: Record<string, string> = {
  目: "框内两横要写得均匀，不要写得歪斜。",
  山: "中竖要写正，左右两竖略向内斜。",
  门: "容易漏写左上角的点。",
  月: "竖撇要先竖后撇，不要写成一竖。",
  雨: "四个点的方向要一致，不要写成四个一样的斜点。",
  心: "卧钩要写得舒展，三点不要挤在一起。",
  手: "最后一横要长，弯钩要写得舒展。",
  子: "最后一横要长，托住上面的部分。",
  飞: "横斜钩要写得舒展，撇和点不要挤在一起。",
  水: "竖钩要写直，左右的撇和捺要舒展。",
  母: "中间的两点，上一点横着，下一点斜着，不要写成一样的两个点。",
  衣: "容易漏写竖提，或把最后一捺写得太短。",
  身: "长横要写在中间，撇要写得舒展。",
  尺: "撇和捺要写得舒展，不要把字写得太小。",
  来: "中间的两点不要写得太小，撇和捺要舒展。",
  直: "框内三横要写得均匀，底下一横要长。",
};

/** How many characters one draft works on, and how many words it lists for dictation. */
export const MAX_CHARACTERS = 12;
const MAX_DICTATION = 12;
const ONE_CHARACTER = /^[一-鿿]$/;
const NOT_HELD = "未收录";

function tipsFor(hanzi: Hanzi): string {
  const side = hanzi.side === "whole" ? undefined : SIDE_TIPS[hanzi.side][hanzi.radical];
  return note(STRUCTURE_TIPS[hanzi.structure], side);
}

function pitfallFor(character: string, hanzi: Hanzi): string {
  return EXTRA_PITFALLS[character] ?? PITFALLS[hanzi.radical] ?? STRUCTURE_PITFALLS[hanzi.structure];
}

function demo(p: HanziTeachingInput): HanziTeachingDraft {
  const notes = asString(p.notes).trim();
  const given = asStringArray(p.characters)
    .map((character) => character.trim())
    .filter((character) => ONE_CHARACTER.test(character))
    .slice(0, MAX_CHARACTERS);
  const total = asCount(p.characterCount) || given.length;

  const characters = given.map((character) => {
    const hanzi = HANZI[character];
    if (!hanzi) {
      return {
        character,
        pinyin: NOT_HELD,
        radical: NOT_HELD,
        structure: NOT_HELD,
        pitfall: "离线提供方没有收录这个字，无法给出易错点。",
        tips: "请查字典：先查部首，再看结构，最后对照笔顺。",
        words: [],
      };
    }
    return {
      character,
      pinyin: hanzi.pinyin,
      radical: hanzi.radical,
      structure: hanzi.structure,
      pitfall: pitfallFor(character, hanzi),
      tips: tipsFor(hanzi),
      words: [...hanzi.words],
    };
  });
  const missing = characters.filter((entry) => entry.pinyin === NOT_HELD).map((entry) => entry.character);
  const dictation = [...new Set(characters.flatMap((entry) => entry.words))].slice(0, MAX_DICTATION);

  return {
    characters,
    dictation,
    practice: [
      ...(characters.length === 0 ? ["请粘贴要指导的汉字或词语。"] : []),
      "每个字先描红一遍，再临写两遍，注意部首和结构。",
      "把每个字组成两个词语，各写一遍。",
      "对照课本或字典检查笔顺，把写错的地方改正过来。",
      ...(missing.length > 0 ? [`查字典补全：${missing.join("、")}的部首、结构和笔顺，再各组两个词。`] : []),
    ],
    checkNote: note(
      "请对照字典（如《现代汉语词典》）或教材的写字表，逐字核对拼音的声调、部首和结构；笔顺以国家规定的笔顺规范为准。",
      missing.length > 0 ? `离线提供方没有收录：${missing.join("、")}，请查字典补全。` : "",
      total > given.length ? `输入中共有 ${total} 个不同的字，本次只处理前 ${given.length} 个。` : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHanziTeaching = defineCnFeature("cn_hanzi_teaching", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份汉字书写指导，输入是要指导的汉字。用简体中文。characters 只处理输入 characters 中系统按规则提取的汉字（最多 12 个），为每个字写 character、pinyin（带声调）、radical（部首）、structure（结构，如独体字、左右结构、上下结构、半包围结构、左中右结构）、pitfall（学生常犯的错误）、tips（书写要领）和 words（两到三个常用词）；如果 characterCount 大于 characters 的数量，在 checkNote 中说明只处理了前几个字。dictation 列出听写词语；practice 写三条练习建议。拼音、部首和结构以《现代汉语词典》和教材为准，不确定的字请说明不确定，不要猜测；checkNote 提醒教师逐字对照字典核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    text: "白毛浮绿水，红掌拨清波。",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    notes: "",
    characters: ["白", "毛", "浮", "绿", "水", "红", "掌", "拨", "清", "波"],
    characterCount: 10,
  },
});
