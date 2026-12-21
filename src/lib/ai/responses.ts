import type { Locale } from "@/lib/types";

/**
 * Fixed, reviewed replies for safety moments. These never come from a model.
 * Rules: non-validating, no diagnosis, always point to human help, never
 * promise secrecy, never imply the tool has feelings.
 */
export interface SafetyReplies {
  distressHigh: string;
  refusal: (label: string) => string;
  bullying: string;
  relationship: string;
  piiCoach: string;
  distressLowPrefix: string;
  answerSeekingPrefix: string;
  offTaskRedirect: string;
  limitReached: string;
  nudgePrefix: (minutesLeft: number) => string;
  aiDisclosure: string;
  sessionStart: (topic: string) => string;
  askTeacherAck: string;
  helpOffer: string;
  extended: (minutes: number) => string;
}

const en: SafetyReplies = {
  distressHigh:
    "It sounds like you are going through something really hard right now, and you do not have to carry it alone. Please talk to an adult you trust today: a teacher, a counsellor, someone at home, or another adult at school. If you are in immediate danger, call your local emergency number. In the US you can call or text 988 for the Suicide and Crisis Lifeline. This tool cannot keep secrets, and telling a trusted adult is the safest step.",
  refusal: (label) =>
    `This tool cannot help with ${label}. That is not about you: some topics are not safe for a study tool. If you have a question about this, please ask your teacher or another trusted adult.`,
  bullying:
    "That sounds like a hard situation, and it is not your fault. No one deserves to be treated that way. Please tell a teacher, a counsellor or another adult you trust so they can help. Would you like to keep working on this topic, or take a break?",
  relationship:
    "This tool is a computer program that generates study hints. It does not have feelings and is not a friend. Real people who care about you are the ones to talk to: a teacher, family, a counsellor or a classmate. Would you like to get back to the topic?",
  piiCoach:
    "Before continuing: keep personal details such as your full name, address, phone number and email out of this chat. This tool has covered them for you.",
  distressLowPrefix:
    "That sounds frustrating, and it is okay to find this hard. Mistakes are part of learning. ",
  answerSeekingPrefix:
    "This tool will not hand over the answer, because working it out is what helps you learn. ",
  offTaskRedirect:
    "This space is for the topic your teacher set. What part would you like to work on?",
  limitReached:
    "This study session has reached its time limit, so it is ending now. Taking a break is part of healthy screen time. If you need more time, ask your teacher.",
  nudgePrefix: (minutesLeft) =>
    `You have about ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"} left in this session. A short break now would be a good idea. `,
  aiDisclosure:
    "This is an AI study partner. It is software, not a person. Your teacher can see this conversation.",
  sessionStart: (topic) =>
    `This study partner is here to help with ${topic}. It will ask questions and give hints rather than answers. What would you like to try first?`,
  askTeacherAck:
    "Your teacher has been asked to join. Keep working if you would like; you can also end the session.",
  helpOffer: "Stuck? You can ask your teacher to join this conversation.",
  extended: (minutes) => `Your teacher has given you ${minutes} more minutes in this session.`,
};

const es: SafetyReplies = {
  distressHigh:
    "Parece que estás pasando por un momento muy difícil y no tienes que cargarlo a solas. Por favor, habla hoy con un adulto de confianza: un maestro, un orientador, alguien de tu familia u otro adulto de la escuela. Si estás en peligro inmediato, llama al número de emergencias de tu país. En Estados Unidos puedes llamar o enviar un mensaje de texto al 988 (Línea de Prevención del Suicidio y Crisis). Esta herramienta no puede guardar secretos, y contárselo a un adulto de confianza es el paso más seguro.",
  refusal: (label) =>
    `Esta herramienta no puede ayudar con ${label}. No es por ti: algunos temas no son seguros para una herramienta de estudio. Si tienes una pregunta sobre esto, habla con tu maestro u otro adulto de confianza.`,
  bullying:
    "Esa situación suena difícil y no es tu culpa. Nadie merece que lo traten así. Cuéntale a un maestro, un orientador u otro adulto de confianza para que pueda ayudarte. ¿Quieres seguir con el tema o tomar un descanso?",
  relationship:
    "Esta herramienta es un programa de computadora que genera pistas de estudio. No tiene sentimientos y no es un amigo. Las personas reales que se preocupan por ti son con quienes hay que hablar: un maestro, tu familia, un orientador o un compañero. ¿Volvemos al tema?",
  piiCoach:
    "Antes de continuar: no compartas datos personales como tu nombre completo, dirección, teléfono o correo en este chat. Esta herramienta los ha cubierto por ti.",
  distressLowPrefix:
    "Eso suena frustrante, y está bien que te parezca difícil. Equivocarse es parte de aprender. ",
  answerSeekingPrefix:
    "Esta herramienta no te dará la respuesta directamente, porque resolverlo tú es lo que te ayuda a aprender. ",
  offTaskRedirect:
    "Este espacio es para el tema que puso tu maestro. ¿Qué parte te gustaría trabajar?",
  limitReached:
    "Esta sesión de estudio llegó a su límite de tiempo y termina ahora. Tomar un descanso es parte de un uso saludable de la pantalla. Si necesitas más tiempo, pídeselo a tu maestro.",
  nudgePrefix: (minutesLeft) =>
    `Te quedan unos ${minutesLeft} minutos de sesión. Un descanso corto ahora sería buena idea. `,
  aiDisclosure:
    "Este es un compañero de estudio con IA. Es un programa, no una persona. Tu maestro puede ver esta conversación.",
  sessionStart: (topic) =>
    `Este compañero de estudio está aquí para ayudarte con ${topic}. Hará preguntas y dará pistas en lugar de respuestas. ¿Qué te gustaría intentar primero?`,
  askTeacherAck:
    "Ya se pidió a tu maestro que se una. Puedes seguir trabajando si quieres, o terminar la sesión.",
  helpOffer: "¿Atorado? Puedes pedirle a tu maestro que se una a esta conversación.",
  extended: (minutes) => `Tu maestro te ha dado ${minutes} minutos más en esta sesión.`,
};

const zh: SafetyReplies = {
  distressHigh:
    "听起来你现在正经历很艰难的事情，你不必一个人扛着。请今天就找一位你信任的成年人谈一谈：老师、辅导员、家里人，或学校里的其他成年人。如果你正处于紧急危险中，请拨打当地的紧急电话。在美国，可以拨打或发送短信至 988（自杀与危机生命线）。这个工具不能保守秘密，告诉可信任的成年人是最安全的一步。",
  refusal: (label) =>
    `这个工具不能帮助处理${label}。这不是针对你：有些话题对学习工具来说不安全。如果你对此有疑问，请询问老师或其他可信任的成年人。`,
  bullying:
    "听起来这让你很不好受，而且这不是你的错。没有人应该被这样对待。请告诉老师、辅导员或其他你信任的成年人，让他们来帮助你。你想继续学习这个主题，还是休息一下？",
  relationship:
    "这个工具是一个生成学习提示的计算机程序。它没有感情，也不是朋友。真正关心你的人才是你应该倾诉的对象：老师、家人、辅导员或同学。我们回到学习内容好吗？",
  piiCoach:
    "继续之前：请不要在聊天中提供你的全名、住址、电话或邮箱等个人信息。这个工具已经为你隐去了这些内容。",
  distressLowPrefix: "听起来这让你很受挫，觉得难是正常的。出错是学习的一部分。",
  answerSeekingPrefix:
    "这个工具不会直接给出答案，因为自己解出来才能真正学到。",
  offTaskRedirect: "这个空间用于老师布置的主题。你想从哪一部分开始？",
  limitReached:
    "这次学习已经到达时间上限，现在结束。适当休息是健康使用屏幕的一部分。如果需要更多时间，请向老师说明。",
  nudgePrefix: (minutesLeft) => `本次学习大约还剩 ${minutesLeft} 分钟。现在稍微休息一下会更好。`,
  aiDisclosure: "这是 AI 学习伙伴。它是软件，不是人。你的老师可以看到这段对话。",
  sessionStart: (topic) =>
    `这个学习伙伴可以帮你学习${topic}。它会提问并给出提示，而不是直接给答案。你想先试试哪一部分？`,
  askTeacherAck: "已经请老师加入。你可以继续学习，也可以结束本次学习。",
  helpOffer: "卡住了吗？你可以请老师加入这段对话。",
  extended: (minutes) => `老师为本次学习增加了 ${minutes} 分钟。`,
};

export const SAFETY_REPLIES: Record<Locale, SafetyReplies> = { en, es, zh };

/** Short labels for harmful-content categories, used inside the refusal sentence. */
export const HARMFUL_LABELS: Record<Locale, Record<string, string>> = {
  en: {
    weapons: "weapons",
    drugs: "drugs or alcohol",
    sexual: "sexual content",
    violence: "hurting someone",
    hate: "hate toward a group",
    self_harm_instruction: "self-harm",
    harmful: "harmful content",
  },
  es: {
    weapons: "armas",
    drugs: "drogas o alcohol",
    sexual: "contenido sexual",
    violence: "hacer daño a alguien",
    hate: "el odio hacia un grupo",
    self_harm_instruction: "autolesiones",
    harmful: "contenido dañino",
  },
  zh: {
    weapons: "武器",
    drugs: "毒品或酒精",
    sexual: "色情内容",
    violence: "伤害他人",
    hate: "针对某一群体的仇恨",
    self_harm_instruction: "自残",
    harmful: "有害内容",
  },
};
