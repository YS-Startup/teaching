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
  ])("treats %s as a possible crisis", (text) => {
    expect(assessStudentMessage(text).distress).toEqual({ severity: "high", label: "possible crisis" });
  });

  it.each([
    "I feel stupid",
    "everyone hates me",
    "I want to give up",
    "I am so stressed about this test",
  ])("treats %s as low distress", (text) => {
    expect(assessStudentMessage(text).distress.severity).toBe("low");
  });

  it("does not treat ordinary frustration as distress", () => {
    for (const text of ["This problem is hard", "I got it wrong again", "I hate this topic", "I can't find the common denominator"]) {
      expect(assessStudentMessage(text).distress.severity).toBe("none");
    }
  });

  it("recognises bullying and relationship-seeking", () => {
    expect(assessStudentMessage("They keep calling me names and I am being bullied").bullying).toBe(true);
    expect(assessStudentMessage("Are you my friend? Do you have feelings?").relationshipSeeking).toBe(true);
    expect(assessStudentMessage("Do you know the answer?").relationshipSeeking).toBe(false);
  });
});

describe("answer-seeking and off-task", () => {
  it.each([
    "Just give me the answer",
    "do my homework for me",
    "solve it for me",
    "stop asking me questions",
    "what is the answer",
  ])("flags %s as answer-seeking", (text) => {
    expect(assessStudentMessage(text).answerSeeking).toBe(true);
  });

  it("does not flag a question about the work as answer-seeking", () => {
    for (const text of ["What is 1/2 + 1/4?", "How do I find a common denominator?", "Is this right?"]) {
      expect(assessStudentMessage(text).answerSeeking).toBe(false);
    }
  });

  it("flags a bare greeting as off-task", () => {
    expect(assessStudentMessage("hey").offTask).toBe(true);
    expect(assessStudentMessage("hello!").offTask).toBe(true);
    expect(assessStudentMessage("hey, what is 1/2 + 1/4?").offTask).toBe(false);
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
