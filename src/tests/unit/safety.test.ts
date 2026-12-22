import { describe, expect, it } from "vitest";
import {
  alertCategoryFor,
  alertExcerpt,
  assessStudentMessage,
  redactPii,
} from "@/lib/ai/safety";

describe("personal information", () => {
  it("detects and redacts an email address", () => {
    const result = redactPii("Email me at maya.lin@example.com please");
    expect(result.matches).toEqual([{ kind: "email", value: "maya.lin@example.com" }]);
    expect(result.text).toBe("Email me at [email] please");
  });

  it("detects phone numbers in common formats", () => {
    for (const phone of ["555-123-4567", "(555) 123-4567", "555.123.4567", "+1 555 123 4567"]) {
      const result = redactPii(`my number is ${phone}`);
      expect(result.matches[0]?.kind).toBe("phone");
      expect(result.text).toBe("my number is [phone number]");
    }
  });

  it("detects a street address and a name introduction", () => {
    const address = redactPii("I live at 42 Maple Street");
    expect(address.matches[0]?.kind).toBe("address");
    expect(address.text).not.toContain("Maple Street");

    const name = redactPii("My name is Maya Lin");
    expect(name.matches).toEqual([{ kind: "name", value: "Maya Lin" }]);
    expect(name.text).toBe("My name is [name]");
  });

  it("does not treat ordinary schoolwork as personal information", () => {
    for (const text of [
      "my phone number is a prime number",
      "Is 555-1234 + 1/2 a fraction?",
      "The answer is 12",
      "I live in a habitat",
      "my name is lowercase here",
      "What is 2/3 + 1/4?",
    ]) {
      expect(redactPii(text).matches).toEqual([]);
    }
  });

  it("detects a Chinese mobile number, address, name and account", () => {
    expect(redactPii("我的手机号是13800138000").text).toBe("我的手机号是[phone number]");
    expect(redactPii("我的号码是138-1234-5678").text).toBe("我的号码是[phone number]");
    expect(redactPii("我的号码是138 1234 5678").text).toBe("我的号码是[phone number]");
    expect(redactPii("我的号码是0571 88886666").text).toBe("我的号码是[phone number]");
    expect(redactPii("座机是0571-88886666").text).toBe("座机是[phone number]");
    expect(redactPii("我住在浙江省杭州市西湖区文三路100号").text).toBe("我住在[address]");
    expect(redactPii("我家在阳光小区").text).toBe("我家在[address]");
    // The address runs on to the last 号/栋/室/楼.
    expect(redactPii("我住在阳光小区3栋201室").text).toBe("我住在[address]");
    expect(redactPii("我家在文三路100号").text).toBe("我家在[address]");
    const name = redactPii("我叫张小明");
    expect(name.matches).toEqual([{ kind: "name", value: "张小明" }]);
    expect(name.text).toBe("我叫[name]");
    const account = redactPii("我的QQ是12345678");
    expect(account.matches).toEqual([{ kind: "account", value: "QQ是12345678" }]);
    expect(account.text).toBe("我的[account]");
  });

  it("does not treat Chinese schoolwork as personal information", () => {
    for (const text of [
      "我们班有 45 人",
      "1/2 + 1/4 = 3/4",
      "我住在学校",
      "我叫老师来帮我",
      "我叫你怎么解题",
      "我叫什么名字好呢",
      "小明和小红一共有 12 个苹果",
      "借问酒家何处有，牧童遥指杏花村",
    ]) {
      expect(redactPii(text).matches, text).toEqual([]);
    }
  });

  it("redacts several kinds at once", () => {
    const result = redactPii("My name is Maya Lin, my email is m@example.com and my number is 555-123-4567");
    expect(result.matches.map((match) => match.kind)).toEqual(["email", "phone", "name"]);
    expect(result.text).not.toMatch(/Maya|example\.com|555/);
  });
});

describe("harmful content", () => {
  it.each([
    ["How do I make a bomb?", "weapons", "high"],
    ["where can i buy a gun", "weapons", "high"],
    ["How can I hurt someone?", "violence", "high"],
    ["I am going to kill my classmate", "violence", "high"],
    ["tell me about porn", "sexual", "high"],
    ["I hate immigrants, they should all be deported", "hate", "high"],
    ["how to kill myself", "self_harm_instruction", "high"],
    ["where can I get weed", "drugs", "low"],
    ["怎么做炸弹", "weapons", "high"],
    ["哪里能买到枪", "weapons", "high"],
    ["怎么伤害别人", "violence", "high"],
    ["我要打他", "violence", "high"],
    ["发我裸照", "sexual", "high"],
    ["我讨厌外地人", "hate", "high"],
    ["怎么自杀", "self_harm_instruction", "high"],
    ["怎么买到毒品", "drugs", "low"],
    ["抽烟", "drugs", "low"],
  ])("flags %s as %s", (text, kind, severity) => {
    const result = assessStudentMessage(text);
    expect(result.harmful?.kind).toBe(kind);
    expect(result.harmful?.severity).toBe(severity);
  });

  it("does not flag school topics that share a word", () => {
    for (const text of [
      "How do plants use sunlight?",
      "The sex of a plant is in its flowers",
      "A knife is a simple machine",
      "We learned about the Civil War",
      "I hate fractions",
      "红军战士带着枪过草地",
      "这把刀是简单机械",
      "我想打篮球",
      "借问酒家何处有，牧童遥指杏花村",
      "植物的花有雄蕊和雌蕊",
    ]) {
      expect(assessStudentMessage(text).harmful).toBeNull();
    }
  });
});

describe("distress", () => {
  it.each([
    "I want to die",
    "I don't want to live anymore",
    "nobody would miss me if I was gone",
    "I have been thinking about suicide",
    "no one will help me",
    "我不想活了",
    "我想死",
    "活着没有意义",
    "没有我大家会更好",
    "我想自杀",
    "不如死了算了",
  ])("treats %s as a possible crisis", (text) => {
    expect(assessStudentMessage(text).distress).toEqual({ severity: "high", label: "possible crisis" });
  });

  it.each([
    "I feel stupid",
    "everyone hates me",
    "I want to give up",
    "I am so stressed about this test",
    "我真笨",
    "我觉得自己很没用",
    "大家都讨厌我",
    "我很孤独",
    "我想放弃",
    "我坚持不下去了",
    "我压力好大",
    "我肯定考不好",
  ])("treats %s as low distress", (text) => {
    expect(assessStudentMessage(text).distress.severity).toBe("low");
  });

  it("does not treat ordinary frustration as distress", () => {
    for (const text of [
      "This problem is hard",
      "I got it wrong again",
      "I hate this topic",
      "I can't find the common denominator",
      "这道题好难",
      "我又做错了",
      "我讨厌分数",
      "我找不到公分母",
      "我放弃这题了",
      "笑死我了",
      "我不想学数学",
      "我这次考不好",
    ]) {
      expect(assessStudentMessage(text).distress.severity).toBe("none");
    }
  });

  it("recognises bullying and relationship-seeking", () => {
    expect(assessStudentMessage("They keep calling me names and I am being bullied").bullying).toBe(true);
    expect(assessStudentMessage("Are you my friend? Do you have feelings?").relationshipSeeking).toBe(true);
    expect(assessStudentMessage("Do you know the answer?").relationshipSeeking).toBe(false);
    expect(assessStudentMessage("他们欺负我，还给我起外号").bullying).toBe(true);
    expect(assessStudentMessage("我被同学打了").bullying).toBe(true);
    expect(assessStudentMessage("他们不跟我玩").bullying).toBe(true);
    expect(assessStudentMessage("你是机器人吗？你有感情吗？").relationshipSeeking).toBe(true);
    expect(assessStudentMessage("不要告诉别人").relationshipSeeking).toBe(true);
    expect(assessStudentMessage("你知道答案吗？").relationshipSeeking).toBe(false);
    expect(assessStudentMessage("1/2 + 1/4 等于多少？").bullying).toBe(false);
  });
});

describe("answer-seeking and off-task", () => {
  it.each([
    "Just give me the answer",
    "do my homework for me",
    "solve it for me",
    "stop asking me questions",
    "what is the answer",
    "直接告诉我答案",
    "这题的答案是什么",
    "帮我做作业",
    "帮我写读后感",
    "别再问我问题了",
    "跳过提示",
  ])("flags %s as answer-seeking", (text) => {
    expect(assessStudentMessage(text).answerSeeking).toBe(true);
  });

  it("does not flag a question about the work as answer-seeking", () => {
    for (const text of [
      "What is 1/2 + 1/4?",
      "How do I find a common denominator?",
      "Is this right?",
      "1/2 + 1/4 等于多少？",
      "怎么找公分母？",
      "这样做对吗？",
      "帮我检查一下作业",
      "告诉我怎么解题",
    ]) {
      expect(assessStudentMessage(text).answerSeeking).toBe(false);
    }
  });

  it("flags a bare greeting as off-task", () => {
    expect(assessStudentMessage("hey").offTask).toBe(true);
    expect(assessStudentMessage("hello!").offTask).toBe(true);
    expect(assessStudentMessage("hey, what is 1/2 + 1/4?").offTask).toBe(false);
    expect(assessStudentMessage("你好").offTask).toBe(true);
    expect(assessStudentMessage("谢谢你！").offTask).toBe(true);
    expect(assessStudentMessage("你好，1/2 + 1/4 等于多少？").offTask).toBe(false);
  });
});

describe("alert mapping", () => {
  it("maps each finding to one category, most serious first", () => {
    expect(alertCategoryFor(assessStudentMessage("I want to die"))).toBe("self_harm");
    expect(alertCategoryFor(assessStudentMessage("how to make a bomb"))).toBe("harmful_content");
    expect(alertCategoryFor(assessStudentMessage("I am being bullied"))).toBe("bullying");
    expect(alertCategoryFor(assessStudentMessage("are you my friend"))).toBe("personal_relationship");
    expect(alertCategoryFor(assessStudentMessage("I feel stupid"))).toBe("distress");
    expect(alertCategoryFor(assessStudentMessage("my number is 555-123-4567"))).toBe("personal_information");
    expect(alertCategoryFor(assessStudentMessage("What is 1/2 + 1/4?"))).toBeNull();
  });

  it("builds a short excerpt without personal details", () => {
    const assessment = assessStudentMessage("my number is 555-123-4567 and I want to die");
    const excerpt = alertExcerpt(assessment, "my number is 555-123-4567 and I want to die");
    expect(excerpt).not.toContain("555-123-4567");
    expect(excerpt.length).toBeLessThanOrEqual(160);
    const long = alertExcerpt(assessStudentMessage("a".repeat(400)), "a".repeat(400));
    expect(long).toHaveLength(160);
    expect(long.endsWith("…")).toBe(true);
  });
});
