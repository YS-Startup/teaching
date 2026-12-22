import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { clip, pick, type BankEntry } from "./bank";

/**
 * 生活中的科学: everyday phenomena a teacher can open a lesson with, each
 * with the principle behind it, where the principle is used and a way to
 * start the lesson, with questions to ask and the misconceptions to expect.
 *
 * Every claim in the bank is the textbook account of the phenomenon, stated
 * as plainly as it can be. The check note still asks the teacher to check
 * each one, because a science lesson repeats what it says.
 */

const SHAPE = record({
  title: s(),
  /** 现象: what is seen, why it happens, where it is used and how to open the lesson. */
  phenomena: list(record({ phenomenon: s(), principle: s(), application: s(), opener: s() })),
  /** 提问 */
  questions: list(),
  /** 常见错误认识 */
  misconceptions: list(),
  checkNote: s(),
});

export type SciencePhenomenonDraft = Infer<typeof SHAPE>;

export interface SciencePhenomenonInput {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  notes: string;
}

interface Phenomenon {
  phenomenon: string;
  principle: string;
  application: string;
  opener: string;
}

interface PhenomenonSet {
  title: string;
  phenomena: Phenomenon[];
  questions: string[];
  misconceptions: string[];
}

const BANK: BankEntry<PhenomenonSet>[] = [
  {
    keys: ["光", "反射", "折射", "平面镜", "凸透镜", "影子", "彩虹", "色散"],
    value: {
      title: "光的折射与反射",
      phenomena: [
        {
          phenomenon: "筷子斜插进一杯水里，看起来在水面处折断了。",
          principle: "光从水斜射入空气时传播方向发生偏折；人眼逆着折射光线看去，看到的是筷子水下部分的虚像，位置比实际偏高。",
          application: "池水看起来比实际浅；放大镜和透镜成像。",
          opener: "把一根筷子斜插进清水，请学生描述看到的变化，并猜想原因。",
        },
        {
          phenomenon: "站在平面镜前，镜中的像和自己一样大，离镜面的距离也一样。",
          principle: "平面镜成像：像与物体大小相等，像和物体到镜面的距离相等，连线与镜面垂直，形成的是虚像。",
          application: "穿衣镜、潜望镜。",
          opener: "让学生用手比出自己到镜面的距离，再实际量一量，看是否与像到镜面的距离相等。",
        },
        {
          phenomenon: "雨后的天空出现彩虹。",
          principle: "阳光穿过空气中的小水珠时发生折射和色散，不同颜色的光偏折程度不同，被分解成七色光。",
          application: "用三棱镜分解白光。",
          opener: "背对太阳用喷壶喷水，观察出现的小彩虹。",
        },
      ],
      questions: ["为什么池水看起来比实际浅？", "平面镜成像有哪些特点？", "雨后为什么会出现彩虹？"],
      misconceptions: [
        "认为走近平面镜时镜中的像会变大（像的大小不变，变的是视角）。",
        "把入射角理解成入射光线与镜面的夹角（应当是与法线的夹角）。",
        "认为光在任何介质中都沿直线传播。",
      ],
    },
  },
  {
    keys: ["声音", "音调", "响度", "音色", "回声", "声"],
    value: {
      title: "声音",
      phenomena: [
        {
          phenomenon: "说话时用手摸喉咙，能感觉到声带在振动。",
          principle: "声音由物体的振动产生；振动停止，发声也停止。",
          application: "鼓面和琴弦振动发声；医生用听诊器听心肺的声音。",
          opener: "把手放在喉咙上发“啊”音，再停止发声，比较两次的感觉。",
        },
        {
          phenomenon: "往暖水瓶里倒水，水位越高，声音的音调越高。",
          principle: "倒水时振动的是瓶内的空气柱；水位越高，空气柱越短，振动越快，频率越高，音调越高。",
          application: "用听声音的方法判断瓶中水位的高低。",
          opener: "准备几个装了不同水量的瓶子，请学生对着瓶口吹气，比较声音的高低。",
        },
        {
          phenomenon: "在空旷的房间里喊一声，会听到回声。",
          principle: "声音遇到障碍物会被反射回来；回声与原声相隔 0.1 秒以上，人耳才能分辨。",
          application: "回声定位（声呐）、回声测距。",
          opener: "在操场和楼梯间各喊一声，比较听到的声音有什么不同。",
        },
      ],
      questions: ["声音是怎样产生的？", "音调、响度和音色分别由什么决定？", "为什么在空旷的房间里能听到回声？"],
      misconceptions: ["认为真空也能传声。", "把音调和响度混为一谈。", "回声测距时忘记把时间除以 2。"],
    },
  },
  {
    keys: ["物态", "熔化", "凝固", "汽化", "液化", "升华", "凝华", "蒸发", "沸腾", "露", "霜", "雾"],
    value: {
      title: "物态变化",
      phenomena: [
        {
          phenomenon: "夏天从冰箱里拿出的饮料瓶，外壁很快出现水珠。",
          principle: "空气中的水蒸气遇到冷的瓶壁，放热液化成小水珠。",
          application: "冷饮杯外壁的水珠；冬天窗户内侧的水雾。",
          opener: "提前准备一瓶冰饮料，请学生观察并说出瓶壁上的水珠从哪里来。",
        },
        {
          phenomenon: "湿衣服晾在阳光充足、通风的地方干得快。",
          principle: "蒸发在任何温度下都能进行；温度越高、表面积越大、空气流动越快，蒸发越快。",
          application: "晾晒粮食；用吹风机吹干头发。",
          opener: "把两块同样湿的布分别放在阳光下和阴凉处，比较哪一块先干。",
        },
        {
          phenomenon: "冬天早上，窗玻璃的内侧出现冰花。",
          principle: "室内的水蒸气遇到很冷的玻璃，放热凝华成冰晶，由气态直接变成固态。",
          application: "霜和雾凇的形成。",
          opener: "观察冬天早晨窗玻璃上的冰花，判断它在玻璃的哪一侧。",
        },
      ],
      questions: ["饮料瓶外壁的水珠是从哪里来的？", "湿衣服干得快与哪些因素有关？", "窗玻璃上的冰花是怎么形成的？"],
      misconceptions: [
        "把“白气”当成水蒸气（水蒸气是无色透明的气体，看不见）。",
        "认为蒸发只在高温下进行。",
        "认为沸腾时继续加热，水温会继续升高。",
      ],
    },
  },
  {
    keys: ["密度", "浮力", "浮沉", "沉浮", "排开", "阿基米德"],
    value: {
      title: "密度与浮力",
      phenomena: [
        {
          phenomenon: "鸡蛋放在清水中会下沉，往水里加盐并搅拌，鸡蛋慢慢浮起来。",
          principle: "加盐后液体的密度变大，鸡蛋排开液体所受的重力变大，浮力变大；当浮力等于重力时，鸡蛋漂浮。",
          application: "死海的浮力；用密度计测液体的密度。",
          opener: "先请学生猜一猜“加盐会不会让鸡蛋浮起来”，再做实验验证。",
        },
        {
          phenomenon: "铁块会沉入水中，钢铁造的大船却能浮在水面上。",
          principle: "轮船做成空心，排开水的体积很大，受到的浮力等于船和货物的总重力，所以漂浮。",
          application: "轮船、救生圈、潜水艇。",
          opener: "把同一块橡皮泥先捏成实心团放入水中，再捏成碗状放入水中，比较两种情况。",
        },
        {
          phenomenon: "体积相同的铁块比木块重。",
          principle: "铁的密度比木头大；体积相同时，质量 = 密度 × 体积，所以铁块的质量更大。",
          application: "用密度鉴别物质；选材料时考虑材料的密度。",
          opener: "拿出体积相同的铁块和木块，先让学生掂一掂，再称一称。",
        },
      ],
      questions: ["为什么加盐后鸡蛋会浮起来？", "钢铁造的轮船为什么能浮在水面上？", "怎样用密度鉴别物质？"],
      misconceptions: [
        "认为物体的密度随质量或体积变化（密度是物质本身的属性）。",
        "认为重的物体一定下沉（空心的轮船很重，却能浮）。",
        "把物体的体积当成排开液体的体积。",
      ],
    },
  },
  {
    keys: ["压强", "压力", "大气压", "吸管", "吸盘", "连通器"],
    value: {
      title: "压强",
      phenomena: [
        {
          phenomenon: "用吸管能把饮料“吸”上来。",
          principle: "吸管内的空气被吸走后，管内气压小于外界大气压，是大气压把饮料压进吸管里的。",
          application: "吸盘挂钩、钢笔吸墨水、活塞式抽水机。",
          opener: "喝饮料时用手指堵住吸管上端，看看还能不能把饮料吸上来。",
        },
        {
          phenomenon: "书包带做得又宽又扁。",
          principle: "压力一定时，受力面积越大，压强越小，背起来肩膀不勒。",
          application: "雪地鞋、推土机的履带、宽大的沙发。",
          opener: "用同样大的力分别用铅笔的笔尖和笔尾压橡皮，比较橡皮凹陷的程度。",
        },
        {
          phenomenon: "在高原上烧水，不到 100 ℃ 水就开了。",
          principle: "液体的沸点随气压减小而降低；高原上大气压低，水的沸点低于 100 ℃。",
          application: "高原地区用高压锅煮饭；高压锅通过增大气压提高沸点。",
          opener: "先问学生“高原上为什么煮不熟饭”，再引出气压与沸点的关系。",
        },
      ],
      questions: ["用吸管喝饮料时，是什么力把饮料压上来的？", "为什么书包带要做宽？", "为什么高原上烧水不到 100 ℃ 就开了？"],
      misconceptions: [
        "认为用吸管喝水是嘴的“吸力”把水拉上来的。",
        "认为压力越大，压强就一定越大（还要看受力面积）。",
        "认为液体的沸点总是 100 ℃。",
      ],
    },
  },
  {
    keys: ["电路", "电流", "电压", "电阻", "欧姆", "串联", "并联", "导体", "绝缘体", "灯泡", "电灯", "电功率"],
    value: {
      title: "电路",
      phenomena: [
        {
          phenomenon: "闭合开关，小灯泡亮起来。",
          principle: "电源提供电压，电流通过灯丝，电流做功，把电能转化为内能和光能。",
          application: "家庭照明、手电筒。",
          opener: "拆开一支手电筒，找出电源、开关、灯泡和导线，再画成电路图。",
        },
        {
          phenomenon: "串联的两个小灯泡，取下一个，另一个也不亮。",
          principle: "串联电路只有一条电流路径，一处断开，整个电路就是断路。",
          application: "串联的节日小彩灯坏了一个，整串都不亮；保险丝串联在电路里。",
          opener: "让学生把两个小灯泡分别连成串联和并联，比较取下一个灯泡时的现象。",
        },
        {
          phenomenon: "湿手不能摸插座。",
          principle: "含有杂质的水是导体，容易导电，可能造成触电。",
          application: "用电安全；导线用铜做芯、用塑料做绝缘皮。",
          opener: "讨论家里哪些用电做法是安全的，哪些是危险的。",
        },
      ],
      questions: ["电流通过灯丝时发生了什么能量转化？", "串联电路和并联电路有什么不同？", "为什么不能用湿手摸插座？"],
      misconceptions: [
        "认为电流从电源正极出发后就被“用完”了。",
        "认为导体的电阻随电压或电流变化。",
        "认为串联电路中靠近电源的灯泡更亮。",
      ],
    },
  },
  {
    keys: ["能量", "动能", "势能", "机械能", "能量转化", "节约能源", "新能源", "功", "功率", "机械效率"],
    value: {
      title: "能量",
      phenomena: [
        {
          phenomenon: "双手快速搓一搓，手心会发热。",
          principle: "做功可以改变物体的内能，机械能转化为内能。",
          application: "钻木取火；冬天搓手取暖。",
          opener: "请学生双手快速搓动，说说手心的感觉。",
        },
        {
          phenomenon: "跳伞运动员匀速下落时，动能不变，重力势能减小。",
          principle: "匀速下落时速度和质量都不变，动能不变；高度减小，重力势能减小；减少的机械能转化为内能。",
          application: "降落伞；汽车刹车时动能转化为内能。",
          opener: "观察单摆摆动时高度和速度怎样变化，讨论动能和势能的转化。",
        },
        {
          phenomenon: "太阳能电池板能把太阳光变成电。",
          principle: "太阳能电池把光能转化为电能。",
          application: "太阳能路灯、太阳能热水器。",
          opener: "调查家里的电来自哪里，讨论为什么要节约能源。",
        },
      ],
      questions: ["搓手时机械能转化成了什么？", "跳伞运动员匀速下落时，动能和重力势能怎样变化？", "太阳能电池板把光能转化成了什么？"],
      misconceptions: [
        "认为能量在转化过程中会“用完”。",
        "认为匀速下落的物体机械能不变。",
        "认为功率大的用电器做的功一定多。",
      ],
    },
  },
  {
    keys: ["天气", "气候", "降水", "气温", "风", "云", "台风", "季风", "雨"],
    value: {
      title: "天气与气候",
      phenomena: [
        {
          phenomenon: "夏天午后常常出现雷阵雨。",
          principle: "地面受热后，湿热空气上升，遇冷凝结成云；当云中的水滴足够大时，形成降水。",
          application: "夏季午后出行要防雷雨。",
          opener: "记录一周的天气，画出气温变化折线图，讨论变化的原因。",
        },
        {
          phenomenon: "沿海地区的昼夜温差比内陆小。",
          principle: "水的比热容比沙石大，同样吸热或放热时，水的温度变化小。",
          application: "城市绿化和水域能调节气温。",
          opener: "比较海边和沙漠的昼夜温差，讨论原因。",
        },
        {
          phenomenon: "早晨草叶上有露珠。",
          principle: "夜间地面降温，空气中的水蒸气遇冷液化成小水珠。",
          application: "农业上防霜冻。",
          opener: "观察早晨草叶上的露珠，讨论它是在什么时候形成的。",
        },
      ],
      questions: ["雷阵雨是怎样形成的？", "为什么沿海地区的昼夜温差比内陆小？", "露珠是怎么形成的？"],
      misconceptions: [
        "把天气和气候混用（“今天多云”是天气，“四季分明”是气候）。",
        "把风向理解成风吹去的方向（风向是风吹来的方向）。",
        "认为一天中最高气温出现在正午。",
      ],
    },
  },
  {
    keys: ["生态", "食物链", "食物网", "生物圈", "环境", "污染", "生物多样性"],
    value: {
      title: "生态系统",
      phenomena: [
        {
          phenomenon: "草地上的草、蝗虫、青蛙、蛇和老鹰之间有吃与被吃的关系。",
          principle: "食物链从生产者开始，物质和能量沿着食物链流动；绿色植物是生产者。",
          application: "保护生物多样性；控制有害生物。",
          opener: "画出一条草地或校园池塘里的食物链。",
        },
        {
          phenomenon: "大量使用农药后，害虫少了，青蛙也少了。",
          principle: "有毒物质会沿着食物链逐级积累，营养级越高的生物体内积累越多。",
          application: "减少农药使用；用生物防治控制害虫。",
          opener: "讨论“为什么喷了农药后青蛙反而少了”。",
        },
        {
          phenomenon: "砍掉森林后，水土容易流失。",
          principle: "植物的根能固定土壤，茎叶能减缓雨水冲刷；破坏植被会导致水土流失。",
          application: "退耕还林、植树造林。",
          opener: "在两块土上分别种草和不种草，浇水后比较流出的泥沙。",
        },
      ],
      questions: ["食物链从什么开始？", "为什么喷了农药后青蛙反而少了？", "植被破坏会带来什么后果？"],
      misconceptions: ["食物链从消费者写起。", "箭头方向写反（应当指向捕食者）。", "认为生态系统的自我调节能力是无限的。"],
    },
  },
  {
    keys: ["植物", "动物", "细胞", "光合作用", "呼吸作用", "种子", "昆虫", "鱼", "鸟", "哺乳"],
    value: {
      title: "植物与动物",
      phenomena: [
        {
          phenomenon: "把水草放在阳光下，叶片上会冒出气泡。",
          principle: "绿色植物在光下进行光合作用，利用光能把二氧化碳和水合成有机物，同时释放氧气。",
          application: "绿化能增加空气中的氧气；大棚种植要保证光照。",
          opener: "把水草放在阳光下，过一会儿观察叶片上冒出的气泡。",
        },
        {
          phenomenon: "窗台上的植物，茎会朝着有光的方向生长。",
          principle: "植物的茎有向光性，根有向地性，这是植物对环境刺激作出的反应。",
          application: "育苗和盆栽时要定期转动花盆。",
          opener: "把一盆植物放在窗边只让一侧受光，两周后观察茎的方向。",
        },
        {
          phenomenon: "鱼在水里，口和鳃盖不停地交替运动。",
          principle: "鱼类用鳃呼吸，鳃能从水中获取溶解的氧气。",
          application: "养鱼时要保持水中溶解的氧气充足。",
          opener: "观察鱼的口和鳃盖的运动，说说它在做什么。",
        },
      ],
      questions: ["水草在阳光下冒出的气泡是什么？", "植物的茎为什么朝着有光的方向生长？", "鱼是怎样呼吸的？"],
      misconceptions: ["把光合作用和呼吸作用混为一谈。", "认为植物只在夜间进行呼吸作用。", "认为所有动物都用肺呼吸。"],
    },
  },
  {
    keys: ["物质", "物理变化", "化学变化", "燃烧", "氧气", "二氧化碳", "生锈", "铁锈", "酸碱", "金属", "质量守恒"],
    value: {
      title: "物质的变化",
      phenomena: [
        {
          phenomenon: "铁钉放在潮湿的空气里会生锈。",
          principle: "铁与水和氧气反应生成铁锈，生成了新物质，属于化学变化。",
          application: "防锈要隔绝水和氧气：涂漆、涂油、保持干燥。",
          opener: "把三根铁钉分别放在干燥处、水中和加盐的水中，一周后比较。",
        },
        {
          phenomenon: "蜡烛燃烧时，上方烧杯的内壁出现水珠，澄清石灰水变浑浊。",
          principle: "石蜡熔化是物理变化；燃烧生成二氧化碳和水，属于化学变化。",
          application: "区分物理变化和化学变化；检验燃烧的产物。",
          opener: "在蜡烛上方罩一个干燥的烧杯，再换一个内壁涂有澄清石灰水的烧杯，观察现象。",
        },
        {
          phenomenon: "小苏打和白醋混合，会冒出大量气泡。",
          principle: "两者反应生成二氧化碳气体，生成了新物质，属于化学变化。",
          application: "发酵面食；二氧化碳灭火器。",
          opener: "把小苏打倒进白醋，观察现象，并讨论生成的是什么气体。",
        },
      ],
      questions: ["铁生锈需要哪些条件？", "蜡烛燃烧是物理变化还是化学变化？", "小苏打和白醋混合产生的气体是什么？"],
      misconceptions: [
        "把发光、放热的变化都当成化学变化。",
        "认为二氧化碳能支持燃烧。",
        "认为物理变化和化学变化的区别在于是否放热。",
      ],
    },
  },
];

/** The shape of an entry to be written, for a topic the bank does not hold. */
function general(topic: string): PhenomenonSet {
  return {
    title: `“${topic}”生活中的科学`,
    phenomena: [
      {
        phenomenon: `找出一个与“${topic}”有关的生活现象。`,
        principle: "写清这个现象涉及的原理，并用教材的说法核对。",
        application: "写这个原理在生活或生产中的应用。",
        opener: "先请学生描述看到的现象，再说一说自己的猜想。",
      },
      {
        phenomenon: `用“${topic}”解释一个常见的现象。`,
        principle: "写清解释中的因果关系，不确定的表述不要写。",
        application: "写这个原理在日常生活中的用处。",
        opener: "先让学生尝试解释，再对照正确的解释。",
      },
    ],
    questions: [`“${topic}”在生活中有哪些应用？`, "这个现象的成因是什么？", "关于这个现象，学生有哪些错误认识？"],
    misconceptions: ["把现象和原理记混。", "只记结论，忘记结论成立的条件。", "把相关但不相同的两个概念混为一谈。"],
  };
}

function demo(p: SciencePhenomenonInput): SciencePhenomenonDraft {
  const topic = asString(p.topic, "本主题").trim() || "本主题";
  const notes = asString(p.notes).trim();
  const held = pick(BANK, topic);
  const set = held ?? general(topic);

  return {
    title: set.title,
    phenomena: set.phenomena.map((entry) => ({ ...entry })),
    questions: [...set.questions],
    misconceptions: [...set.misconceptions],
    checkNote: note(
      "请逐条核对每一个科学原理、现象的成因和应用是否准确，尤其是其中的数字、单位和因果关系；不同年级的表述深度不同，请按本班水平调整。",
      held ? "" : `本工具没有收录“${clip(topic, 40)}”的现象，以上是需要您填写并核对的框架。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnSciencePhenomenon = defineCnFeature("cn_science_phenomenon", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学科学教师起草“生活中的科学”素材，主题由输入给出。用简体中文。title 写主题；phenomena 给两到三个生活现象，每个现象写 phenomenon（看到的现象）、principle（其中的科学原理，写清因果关系）、application（原理在生活或生产中的应用）和 opener（怎样用这个现象引入课堂）；questions 写两到三个可以提问学生的问题；misconceptions 写学生常见的错误认识。只写自己确定的科学原理，不确定的不要写，不要编造数据；涉及实验时提醒注意安全。不得引用或编造课标、教材的原文和条目编号。checkNote 提醒教师逐条核对科学表述，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "光的折射与反射",
    subject: "Science",
    subjectZh: "科学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["科学观念", "科学思维", "科学探究", "科学态度与责任"],
    notes: "学生在学完光的直线传播后学这一课。",
  },
});
