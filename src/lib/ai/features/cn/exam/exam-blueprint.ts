import { DRAFT_NOTE, asNumber, asString, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";
import { gradeName, share } from "./helpers";

/**
 * 双向细目表: the table a Chinese school draws up before an exam, of what the
 * paper covers by knowledge point, ability level, question type, marks and
 * difficulty. The knowledge points come from a bank of the topics each
 * subject actually teaches; a scope the bank does not hold is answered with
 * general rows the teacher replaces, and the check note says so.
 */

const SHAPE = record({
  title: s(),
  /** 细目表: one row per knowledge point, ability level, question type, marks and difficulty. */
  rows: list(record({ knowledge: s(), level: s(), type: s(), points: int(), difficulty: s() })),
  summary: s(),
  checkNote: s(),
});

export type ExamBlueprintDraft = Infer<typeof SHAPE>;

export interface ExamBlueprintInput {
  /** The scope the exam covers, in the teacher's words. */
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

interface Scope {
  /** The scope matches when the topic holds one of these. */
  keys: string[];
  /** The stages the entry is written for; any stage when it is left out. */
  stages?: string[];
  /** The knowledge points the scope covers. */
  points: string[];
}

/** The knowledge points of the scopes each subject's teachers most often set an exam on. */
const SCOPES: Record<string, Scope[]> = {
  语文: [
    { keys: ["拼音", "字音", "字形", "字词", "生字", "词语"], points: ["汉语拼音", "同音字和多音字", "形近字辨析", "词语的理解和运用", "成语的积累"] },
    { keys: ["句子", "病句", "句式", "修辞", "标点"], points: ["句子的类型", "病句的辨析和修改", "常见修辞手法", "句式的转换", "标点符号的用法"] },
    { keys: ["古诗", "诗词", "文言文", "小古文", "经典诵读"], points: ["古诗词的背诵和默写", "文言实词和虚词", "文言句子翻译", "古诗词的意象和情感", "文言文的内容理解"] },
    { keys: ["整本书", "名著", "课外书"], points: ["作品的主要人物和情节", "作品的主题", "阅读方法的运用", "读书笔记", "阅读后的交流和分享"] },
    { keys: ["现代文", "阅读理解", "课内阅读", "课外阅读", "阅读"], points: ["词语和句子的理解", "段落和文章的结构", "人物和情节的概括", "表达方法和语言特点", "读后的感受和评价"] },
    { keys: ["习作", "作文", "写作", "写话"], points: ["审题和立意", "选材和组材", "文章的结构", "语言表达", "修改和润色"] },
    { keys: ["口语交际", "综合性学习", "实践"], points: ["倾听和表达", "讨论和交流", "资料的搜集和整理", "活动方案的设计", "成果的展示和评价"] },
  ],
  数学: [
    { keys: ["异分母分数", "通分", "约分"], points: ["通分和约分", "异分母分数加减法", "分数加减混合运算", "分数与小数的互化", "分数加减法的简单应用"] },
    { keys: ["分数的初步", "几分之一", "认识分数"], points: ["几分之一和几分之几", "分数的大小比较", "同分母分数加减法", "用分数表示部分与整体的关系", "分数的简单应用"] },
    { keys: ["分数乘法", "分数除法", "分数乘除", "倒数"], points: ["分数乘法", "倒数", "分数除法", "分数混合运算", "用分数乘除法解决实际问题"] },
    { keys: ["分数的意义", "分数的基本性质", "真分数", "假分数", "分数"], points: ["分数的意义", "分数的基本性质", "真分数和假分数", "分数的大小比较", "分数与小数的互化"] },
    { keys: ["小数乘法"], points: ["小数乘法的计算方法", "积的小数位数", "小数乘法的简便运算", "用小数乘法解决实际问题", "估算与验算"] },
    { keys: ["小数除法"], points: ["除数是整数的小数除法", "除数是小数的小数除法", "商的近似数", "循环小数", "用小数除法解决实际问题"] },
    { keys: ["小数加减", "小数的意义", "小数"], points: ["小数的意义和性质", "小数的大小比较", "小数加减法", "小数点移动引起的大小变化", "小数的近似数"] },
    { keys: ["四则运算", "运算定律", "简便计算", "混合运算", "口算", "笔算"], points: ["四则运算的意义", "运算定律", "简便计算", "四则混合运算的顺序", "解决实际问题"] },
    { keys: ["一元一次方程"], points: ["一元一次方程的概念", "等式的性质", "解一元一次方程", "实际问题与一元一次方程", "一元一次方程的应用"] },
    { keys: ["二元一次方程"], points: ["二元一次方程组", "代入消元法", "加减消元法", "实际问题与二元一次方程组", "三元一次方程组的解法"] },
    { keys: ["分式方程", "分式"], points: ["分式的概念", "分式的运算", "分式方程", "解分式方程", "分式方程的应用"] },
    { keys: ["一元二次方程"], points: ["一元二次方程的概念", "配方法", "公式法", "因式分解法", "一元二次方程的应用"] },
    { keys: ["简易方程", "方程", "用字母表示数"], points: ["用字母表示数", "方程的意义", "等式的性质", "解简易方程", "列方程解决实际问题"] },
    { keys: ["比和比例", "比例", "正比例", "反比例", "化简比", "比的意义"], points: ["比的意义和基本性质", "比例的意义和基本性质", "正比例和反比例", "比例尺", "用比例解决实际问题"] },
    { keys: ["百分数", "折扣", "成数", "税率", "利率"], points: ["百分数的意义", "百分数与分数、小数的互化", "用百分数解决问题", "折扣、成数和税率", "利率与储蓄"] },
    { keys: ["全等三角形"], points: ["全等三角形的概念", "全等三角形的判定", "角平分线的性质", "全等三角形的应用", "尺规作图"] },
    { keys: ["相似"], points: ["比例线段", "相似三角形的判定", "相似三角形的性质", "位似", "相似三角形的应用"] },
    { keys: ["勾股定理"], points: ["勾股定理", "勾股定理的逆定理", "直角三角形的判定", "勾股定理的应用", "折叠问题"] },
    { keys: ["锐角三角函数", "解直角三角形"], points: ["锐角三角函数", "特殊角的三角函数值", "解直角三角形", "解直角三角形的应用", "测量问题"] },
    { keys: ["三角形"], points: ["三角形的特性", "三角形的分类", "三角形的三边关系", "三角形的内角和", "三角形的面积"] },
    { keys: ["平行四边形", "梯形"], points: ["平行四边形的特征", "平行四边形的面积", "梯形的特征", "梯形的面积", "组合图形的面积"] },
    { keys: ["长方体", "正方体", "圆柱", "圆锥", "体积", "表面积", "立体"], points: ["长方体和正方体的特征", "表面积", "体积和容积", "圆柱和圆锥", "不规则物体的体积"] },
    { keys: ["圆的认识", "圆的周长", "圆的面积", "扇形"], stages: ["小学"], points: ["圆的认识", "圆的周长", "圆的面积", "扇形", "圆的简单应用"] },
    { keys: ["圆"], stages: ["初中", "高中"], points: ["圆的对称性", "垂径定理", "圆周角定理", "切线的性质和判定", "弧长和扇形面积"] },
    { keys: ["有理数", "实数", "数轴", "绝对值"], points: ["有理数的概念", "数轴和相反数", "绝对值", "有理数的运算", "科学记数法和近似数"] },
    { keys: ["整式", "因式分解", "乘法公式"], points: ["整式的加减", "整式的乘法", "乘法公式", "因式分解", "整式的除法"] },
    { keys: ["不等式"], points: ["不等式的性质", "一元一次不等式", "一元一次不等式组", "不等式的应用", "方案决策问题"] },
    { keys: ["一次函数", "反比例函数", "二次函数", "函数"], points: ["函数的概念", "函数的图象", "函数的性质", "函数的应用", "函数与其他知识的综合"] },
    { keys: ["统计", "概率", "数据", "平均数"], stages: ["小学"], points: ["数据的收集和整理", "平均数", "条形统计图和折线统计图", "扇形统计图", "可能性"] },
    { keys: ["统计", "概率", "数据", "平均数", "中位数", "众数", "方差"], stages: ["初中"], points: ["数据的收集与整理", "平均数、中位数和众数", "方差", "统计图表", "概率"] },
    { keys: ["统计", "概率", "数据", "抽样", "计数"], stages: ["高中"], points: ["随机抽样", "用样本估计总体", "古典概型", "条件概率", "统计案例"] },
    { keys: ["集合", "常用逻辑"], stages: ["高中"], points: ["集合的概念和运算", "常用逻辑用语", "集合与函数的关系", "命题的否定", "充要条件"] },
    { keys: ["导数"], stages: ["高中"], points: ["导数的概念", "导数的运算", "导数与函数的单调性", "导数与极值、最值", "导数的应用"] },
    { keys: ["三角函数", "解三角形", "平面向量", "向量"], stages: ["高中"], points: ["三角函数的图象和性质", "三角恒等变换", "解三角形", "平面向量的运算", "向量的应用"] },
    { keys: ["数列"], stages: ["高中"], points: ["数列的概念", "等差数列", "等比数列", "数列的求和", "数列的应用"] },
    { keys: ["立体几何", "空间"], stages: ["高中"], points: ["空间几何体的结构", "表面积和体积", "点、线、面的位置关系", "平行和垂直的判定与性质", "空间向量与立体几何"] },
    { keys: ["解析几何", "直线和圆", "圆锥曲线", "椭圆", "抛物线", "双曲线"], stages: ["高中"], points: ["直线和圆的方程", "圆锥曲线的方程", "圆锥曲线的性质", "直线与圆锥曲线的位置关系", "曲线与方程"] },
    { keys: ["复数", "计数原理", "排列组合", "二项式"], stages: ["高中"], points: ["复数的概念和运算", "分类加法计数原理和分步乘法计数原理", "排列与组合", "二项式定理", "计数问题的应用"] },
  ],
  英语: [
    { keys: ["字母", "音标", "发音", "语音"], points: ["字母和音标", "字母组合的发音", "重音和语调", "单词的拼读", "朗读技巧"] },
    { keys: ["词汇", "单词", "短语", "词形"], points: ["核心词汇的拼写和词形变化", "常用短语和搭配", "词义辨析", "词汇的运用", "词汇的积累方法"] },
    { keys: ["时态", "语态", "语法", "从句", "非谓语", "情态动词", "冠词", "介词", "代词"], points: ["词法", "时态和语态", "从句", "非谓语动词", "语法填空"] },
    { keys: ["听力", "听"], points: ["听句子选图片或答语", "听对话选答案", "听短文选答案", "听短文填表格", "听力技巧"] },
    { keys: ["完形"], points: ["完形填空的词义辨析", "上下文逻辑", "固定搭配", "语法结构", "完形填空的解题步骤"] },
    { keys: ["阅读"], points: ["细节理解", "词义猜测", "主旨大意", "推理判断", "篇章结构和写作意图"] },
    { keys: ["书面表达", "写作", "写话", "作文", "应用文"], points: ["审题和要点", "篇章结构", "常用句型和连接词", "语法和拼写", "书写和卷面"] },
    { keys: ["口语", "听说", "交际", "情景"], points: ["日常交际用语", "情景对话", "话题表达", "语音语调", "听力与口语的综合"] },
  ],
  科学: [
    { keys: ["植物", "动物", "生物", "生命"], points: ["生物的特征", "动植物的形态和结构", "生物的分类", "生物与环境", "生物的繁殖和生长"] },
    { keys: ["人体", "健康", "消化", "呼吸", "血液循环", "神经"], points: ["人体的结构", "消化和吸收", "呼吸和血液循环", "神经和感觉", "健康的生活方式"] },
    { keys: ["物质", "状态", "溶解", "燃烧"], points: ["物质的三态", "溶解和溶液", "燃烧和灭火", "物质的变化", "材料的性质"] },
    { keys: ["力", "运动", "能量", "机械", "声", "光", "电", "磁", "热"], points: ["力和运动", "能量和能量转换", "简单机械", "声、光、热现象", "电和磁"] },
    { keys: ["地球", "宇宙", "太阳", "月球", "天气", "气候", "岩石", "土壤"], points: ["地球的表面和内部", "天气和气候", "太阳、月球和地球的运动", "岩石和土壤", "宇宙的初步认识"] },
    { keys: ["食物链", "生态", "环境"], points: ["生物与环境的关系", "食物链和食物网", "生态系统的组成", "能量在生态系统中的流动", "人类活动与环境"] },
    { keys: ["实验", "探究"], points: ["提出问题和作出假设", "实验方案的设计", "变量的控制", "数据的记录和分析", "实验结论的表达"] },
  ],
  物理: [
    { keys: ["机械运动", "运动", "速度", "参照物"], points: ["长度和时间的测量", "机械运动和参照物", "速度", "匀速直线运动", "运动的描述"] },
    { keys: ["声", "声音"], points: ["声音的产生和传播", "声音的特性", "声的利用", "噪声和控制", "声音的实验"] },
    { keys: ["光", "反射", "折射", "透镜"], points: ["光的直线传播", "光的反射", "光的折射", "透镜及其应用", "光的色散"] },
    { keys: ["物态", "熔化", "汽化", "液化", "升华", "温度"], points: ["温度和温度计", "熔化和凝固", "汽化和液化", "升华和凝华", "物态变化的吸放热"] },
    { keys: ["质量", "密度"], points: ["质量及其测量", "密度", "密度的测量", "密度知识的应用", "物质的物理属性"] },
    { keys: ["力", "弹力", "重力", "摩擦", "二力平衡", "压强", "浮力", "阿基米德"], points: ["力和力的示意图", "弹力和重力", "摩擦力", "二力平衡", "压强和浮力"] },
    { keys: ["功", "机械能", "能量", "功率", "机械效率", "杠杆", "滑轮"], points: ["功和功率", "动能和势能", "机械能及其转化", "简单机械", "机械效率"] },
    { keys: ["内能", "热机", "比热容", "热值"], points: ["分子动理论", "内能", "比热容", "热机", "能量的守恒"] },
    { keys: ["电流", "电压", "电阻", "电路", "欧姆定律", "电功率", "电"], points: ["电路和电路图", "电流和电压", "电阻", "欧姆定律", "电功率和电能"] },
    { keys: ["磁", "电磁", "电动机", "发电机", "信息", "能源"], points: ["磁场和磁感线", "电生磁", "磁生电", "电动机和发电机", "信息的传递和能源"] },
  ],
  化学: [
    { keys: ["物质", "变化", "性质", "空气", "氧气"], points: ["物质的变化和性质", "空气的成分", "氧气的性质和制法", "化学反应的类型", "实验基本操作"] },
    { keys: ["分子", "原子", "离子", "元素", "周期表", "构成"], points: ["分子和原子", "原子的结构", "元素和元素周期表", "离子", "化学式的意义"] },
    { keys: ["化学式", "化合价", "质量守恒", "方程式"], points: ["化学式的书写", "化合价", "质量守恒定律", "化学方程式的书写和配平", "根据化学方程式的计算"] },
    { keys: ["碳", "二氧化碳", "一氧化碳"], points: ["碳的单质", "二氧化碳的性质和制法", "一氧化碳", "碳和碳的氧化物", "温室效应"] },
    { keys: ["金属", "铁", "铜", "铝", "合金"], points: ["金属的物理性质", "金属的化学性质", "金属活动性顺序", "铁的冶炼", "金属的锈蚀和防护"] },
    { keys: ["酸", "碱", "盐", "中和", "pH", "溶液", "溶解度"], points: ["溶液和溶解度", "常见的酸", "常见的碱", "中和反应和 pH", "常见的盐和化肥"] },
    { keys: ["燃烧", "燃料", "能源", "有机", "塑料", "合成"], points: ["燃烧和灭火", "燃料和能源", "有机化合物", "合成材料", "化学与生活和环境"] },
    { keys: ["实验", "探究", "气体的制取"], points: ["气体的制取和收集", "物质的检验和鉴别", "物质的除杂和分离", "实验方案的评价", "实验安全"] },
  ],
  生物学: [
    { keys: ["细胞", "显微镜", "生物体的结构"], points: ["显微镜的使用", "细胞的结构和功能", "细胞的分裂和分化", "生物体的结构层次", "单细胞生物"] },
    { keys: ["种子", "植物", "根", "茎", "叶", "花", "光合作用", "呼吸作用", "蒸腾"], points: ["种子的结构和萌发", "根、茎、叶的生长", "开花和结果", "光合作用和呼吸作用", "蒸腾作用和水分运输"] },
    { keys: ["人体", "消化", "呼吸", "循环", "血液", "心脏", "泌尿", "神经", "反射", "激素", "生殖", "发育"], points: ["人体的营养", "人体的呼吸", "血液循环", "人体内废物的排出", "人体生命活动的调节"] },
    { keys: ["动物", "运动", "行为", "鱼", "鸟", "哺乳"], points: ["动物的类群", "动物的运动", "动物的行为", "动物的生殖和发育", "动物与人类生活的关系"] },
    { keys: ["细菌", "真菌", "病毒", "微生物", "发酵"], points: ["细菌和真菌的分布", "细菌和真菌的结构", "病毒", "细菌和真菌在自然界中的作用", "人类对细菌和真菌的利用"] },
    { keys: ["分类", "多样性", "进化", "遗传", "基因", "变异", "生态", "食物链", "生态系统"], points: ["生物的分类", "生物的多样性及其保护", "生物的生殖和发育", "生物的遗传和变异", "生物的进化和生态"] },
  ],
  历史: [
    { keys: ["中国古代", "先秦", "秦汉", "隋唐", "宋元", "明清", "古代史", "朝代"], points: ["朝代的更替和制度", "重大历史事件", "重要历史人物", "经济和文化的发展", "民族关系和对外交往"] },
    { keys: ["中国近代", "近代史", "鸦片战争", "辛亥革命", "五四", "抗日战争", "解放战争"], points: ["列强的侵略和中国人民的抗争", "近代化的探索", "新民主主义革命的兴起", "中华民族的抗日战争", "人民解放战争的胜利"] },
    { keys: ["中国现代", "现代史", "新中国", "改革开放", "社会主义"], points: ["中华人民共和国的成立", "社会主义制度的建立", "社会主义建设的探索", "改革开放", "新中国的外交和科技"] },
    { keys: ["世界", "工业革命", "资本主义", "第二次世界大战", "世界史"], points: ["世界古代文明", "资本主义制度的初步确立", "工业革命", "殖民地人民的反抗和资本主义制度的扩展", "二十世纪的世界格局"] },
    { keys: ["史料", "材料", "方法"], points: ["史料的分类和价值", "历史信息的提取", "历史事件的背景和影响", "历史人物的评价", "历史观点的辨析"] },
  ],
  地理: [
    { keys: ["地球", "地图", "经纬", "等高线"], points: ["地球和地球仪", "经纬网", "地图的阅读", "地形图的判读", "地球的运动"] },
    { keys: ["世界", "大洲", "大洋", "国家", "日本", "美国", "巴西", "澳大利亚", "俄罗斯"], points: ["世界的海陆分布", "世界的气候", "世界的居民和国家", "大洲和大洋", "主要国家和地区的地理特征"] },
    { keys: ["中国", "疆域", "人口", "民族", "地形", "气候", "河流", "自然资源", "农业", "工业", "交通", "区域"], points: ["中国的疆域和人口", "自然资源和经济发展", "主要地理区域", "区域之间的联系", "因地制宜发展经济"] },
    { keys: ["天气", "气候", "气温", "降水"], points: ["天气和气候的区别", "气温的变化和分布", "降水的变化和分布", "世界气候类型", "气候对生产生活的影响"] },
    { keys: ["环境", "可持续发展", "自然灾害"], points: ["自然灾害及其防治", "环境问题的表现", "资源的合理利用", "可持续发展", "人口、资源和环境的关系"] },
  ],
  道德与法治: [
    { keys: ["成长", "自我", "友谊", "师生", "家庭", "生命", "青春"], points: ["自我认识", "友谊的交往", "师生关系", "家庭关系", "生命安全和健康"] },
    { keys: ["法治", "法律", "权利", "义务", "宪法", "未成年人"], points: ["法律的特征和作用", "宪法是根本法", "公民的权利和义务", "未成年人保护", "依法维权"] },
    { keys: ["国情", "国家", "社会", "经济", "政治", "文化", "生态", "民族"], points: ["国家的性质和制度", "经济社会建设", "政治文明建设", "文化建设", "生态文明建设和民族团结"] },
    { keys: ["道德", "规则", "责任", "诚信", "集体", "劳动", "消费"], points: ["规则和秩序", "诚信", "责任和担当", "集体生活", "劳动和消费"] },
    { keys: ["世界", "和平", "人类命运", "全球"], points: ["世界多极化", "经济全球化", "和平与发展", "人类命运共同体", "中国的担当"] },
  ],
  信息科技: [
    { keys: ["计算机", "硬件", "软件", "系统", "文件"], points: ["计算机的基本组成", "操作系统", "文件和文件夹", "输入输出设备", "计算机的维护"] },
    { keys: ["网络", "互联网", "搜索", "信息"], points: ["网络的组成", "互联网的应用", "信息的搜索和甄别", "网络交流", "网络安全"] },
    { keys: ["编程", "算法", "程序", "数据", "人工智能"], points: ["算法的描述", "程序的基本结构", "数据和数据类型", "程序的调试", "人工智能的初步认识"] },
  ],
  艺术: [
    { keys: ["音乐", "歌曲", "乐器", "合唱", "节奏", "旋律"], points: ["音乐的基本要素", "歌曲的演唱", "常见乐器", "音乐欣赏", "音乐与生活"] },
    { keys: ["美术", "绘画", "手工", "色彩", "造型", "书法"], points: ["造型和色彩", "绘画的基本方法", "手工制作", "美术欣赏", "美术与生活"] },
  ],
  体育与健康: [
    { keys: ["体能", "田径", "跑", "跳", "投"], points: ["身体素质", "跑、跳、投的基本方法", "体能练习", "运动安全", "体质健康标准"] },
    { keys: ["球类", "篮球", "足球", "排球", "乒乓球", "羽毛球", "游泳", "武术", "体操"], points: ["基本技术", "基本战术", "规则和裁判", "合作与竞争", "运动损伤的预防"] },
    { keys: ["健康", "饮食", "睡眠", "卫生", "视力", "心理"], points: ["健康的含义", "合理饮食", "睡眠和作息", "个人卫生", "心理健康的维护"] },
  ],
  劳动: [
    { keys: ["劳动", "生活技能", "整理", "烹饪", "手工", "种植", "职业"], points: ["劳动的意义", "生活技能", "生产劳动", "劳动安全和卫生", "职业体验"] },
  ],
};

/**
 * How one scope is set out: the first five rows take one knowledge point
 * each, the last two come back at a higher level. The marks are the
 * difficulty mix a paper of the stage aims at: 8:1:1 in primary, 7:2:1 in
 * junior secondary, 6:3:1 in senior secondary.
 */
const PLAN = {
  小学: [
    { level: "了解", type: "选择题", difficulty: "易", weight: 14 },
    { level: "理解", type: "选择题", difficulty: "易", weight: 16 },
    { level: "理解", type: "填空题", difficulty: "易", weight: 16 },
    { level: "掌握", type: "填空题", difficulty: "易", weight: 16 },
    { level: "掌握", type: "解答题", difficulty: "易", weight: 18 },
    { level: "运用", type: "解答题", difficulty: "中", weight: 10 },
    { level: "运用", type: "综合题", difficulty: "难", weight: 10 },
  ],
  初中: [
    { level: "了解", type: "选择题", difficulty: "易", weight: 14 },
    { level: "理解", type: "选择题", difficulty: "易", weight: 14 },
    { level: "理解", type: "填空题", difficulty: "易", weight: 14 },
    { level: "掌握", type: "填空题", difficulty: "易", weight: 14 },
    { level: "掌握", type: "解答题", difficulty: "易", weight: 14 },
    { level: "运用", type: "解答题", difficulty: "中", weight: 20 },
    { level: "运用", type: "综合题", difficulty: "难", weight: 10 },
  ],
  高中: [
    { level: "了解", type: "选择题", difficulty: "易", weight: 12 },
    { level: "理解", type: "选择题", difficulty: "易", weight: 12 },
    { level: "理解", type: "填空题", difficulty: "易", weight: 12 },
    { level: "掌握", type: "填空题", difficulty: "易", weight: 12 },
    { level: "掌握", type: "解答题", difficulty: "易", weight: 12 },
    { level: "运用", type: "解答题", difficulty: "中", weight: 30 },
    { level: "运用", type: "综合题", difficulty: "难", weight: 10 },
  ],
};
const DEFAULT_PLAN = PLAN.初中;

/** The knowledge points of the first scope of the subject and stage whose key the topic holds. */
function scopeFor(subjectZh: string, stage: string, topic: string): { points: string[]; matched: boolean } {
  for (const scope of SCOPES[subjectZh] ?? []) {
    if (scope.stages && !scope.stages.includes(stage)) continue;
    if (scope.keys.some((key) => topic.includes(key))) return { points: scope.points, matched: true };
  }
  return { points: [], matched: false };
}

function demo(p: ExamBlueprintInput): ExamBlueprintDraft {
  const topic = asString(p.topic, "本次考试范围").trim() || "本次考试范围";
  const subjectZh = asString(p.subjectZh, "本学科").trim() || "本学科";
  const stage = asString(p.stage, "初中").trim() || "初中";
  const grade = gradeName(Math.round(asNumber(p.gradeLevel, 0)), stage);
  const notes = asString(p.notes).trim();

  const scope = scopeFor(subjectZh, stage, topic);
  // Without a scope the rows name the topic's own parts, so that the table is about what was asked for.
  const given = scope.matched ? scope.points : [`${topic}的基础知识`, `${topic}的基本方法`, `${topic}的典型例题`, `${topic}的综合应用`, `${topic}的拓展与迁移`];
  const points = given.slice(0, 5);
  const plan = PLAN[stage as keyof typeof PLAN] ?? DEFAULT_PLAN;
  const marks = share(100, plan.map((row) => row.weight));
  const rows = plan.map((row, index) => ({
    knowledge: points[index % points.length],
    level: row.level,
    type: row.type,
    points: marks[index],
    difficulty: row.difficulty,
  }));
  const total = (level: string): number => rows.filter((row) => row.level === level).reduce((sum, row) => sum + row.points, 0);
  const byDifficulty = (difficulty: string): number => rows.filter((row) => row.difficulty === difficulty).reduce((sum, row) => sum + row.points, 0);

  return {
    title: `${grade}${subjectZh}“${topic}”双向细目表`,
    rows,
    summary: `本表列出 ${points.length} 个知识点、${rows.length} 个考查条目，总分 ${rows.reduce((sum, row) => sum + row.points, 0)} 分。按能力层次分：了解 ${total("了解")} 分、理解 ${total("理解")} 分、掌握 ${total("掌握")} 分、运用 ${total("运用")} 分；按难度分：易 ${byDifficulty("易")} 分、中 ${byDifficulty("中")} 分、难 ${byDifficulty("难")} 分。`,
    checkNote: note(
      "请核对各行知识点是否属于本次考试范围、分值合计是否为 100 分，并结合课标和教材调整能力层次与难度。",
      scope.matched ? "" : "离线提供方没有收录这个学科或考试范围的知识点，表中各行是通用写法，请替换为本次考试的实际知识点。",
      given.length > points.length ? "知识点较多，离线提供方只取了前五个。" : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnExamBlueprint = defineCnFeature("cn_exam_blueprint", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份考试“双向细目表”，考试范围由输入的 topic 给出。用简体中文。rows 的每一行写一个知识点（knowledge）、能力层次（level，只能是 了解、理解、掌握、运用 之一）、题型（type）、分值（points，整数）和难度（difficulty，只能是 易、中、难 之一），各行 points 的合计应为 100 分。summary 用一两句话概括知识点、能力层次和难度的分布。不得引用课标或教材的条目编号，不得写出学生姓名；checkNote 提醒教师核对知识点是否属于考试范围、分值合计是否为 100 分，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "异分母分数加减法",
    subject: "Math",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "空间观念", "推理意识", "数据意识", "模型意识", "应用意识", "创新意识"],
    notes: "本单元是本学期的重点，计算题要占一定比例。",
  },
});
