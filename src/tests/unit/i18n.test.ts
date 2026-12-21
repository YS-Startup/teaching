import { describe, expect, it } from "vitest";
import { DICTIONARIES, dictionaryFor, localized, t } from "@/lib/i18n";
import { en } from "@/lib/i18n/dictionaries/en";
import { es } from "@/lib/i18n/dictionaries/es";
import { zh } from "@/lib/i18n/dictionaries/zh";
import { HARMFUL_LABELS, SAFETY_REPLIES } from "@/lib/ai/responses";
import { LOCALE_NAMES, LOCALES } from "@/lib/types";

describe("dictionaries", () => {
  it("defines every English key in Spanish and Chinese", () => {
    const keys = Object.keys(en);
    expect(keys.length).toBeGreaterThan(200);
    for (const key of keys) {
      expect(es[key as keyof typeof en], `es missing ${key}`).toBeTruthy();
      expect(zh[key as keyof typeof en], `zh missing ${key}`).toBeTruthy();
    }
  });

  it("has no keys that English does not define", () => {
    const keys = new Set(Object.keys(en));
    expect(Object.keys(es).filter((key) => !keys.has(key))).toEqual([]);
    expect(Object.keys(zh).filter((key) => !keys.has(key))).toEqual([]);
  });

  it("keeps placeholders consistent across languages", () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      const placeholders = (en[key].match(/\{\w+\}/g) ?? []).sort();
      expect((es[key].match(/\{\w+\}/g) ?? []).sort(), `es placeholders for ${key}`).toEqual(placeholders);
      expect((zh[key].match(/\{\w+\}/g) ?? []).sort(), `zh placeholders for ${key}`).toEqual(placeholders);
    }
  });

  it("is complete for every supported locale", () => {
    for (const locale of LOCALES) {
      expect(Object.keys(DICTIONARIES[locale])).toHaveLength(Object.keys(en).length);
      expect(LOCALE_NAMES[locale]).toBeTruthy();
    }
  });
});

describe("translation", () => {
  it("interpolates values", () => {
    expect(t(en, "student.hello", { name: "Maya" })).toBe("Hello, Maya");
    expect(t(es, "student.hello", { name: "Maya" })).toBe("Hola, Maya");
    expect(t(zh, "student.hello", { name: "Maya" })).toContain("Maya");
    expect(SAFETY_REPLIES.zh.nudgePrefix(3)).toContain("3");
  });

  it("falls back to English for an unknown locale or key", () => {
    expect(dictionaryFor("fr" as never)).toBe(en);
    expect(t({} as never, "nav.dashboard")).toBe("Dashboard");
    expect(t(en, "does.not.exist" as never)).toBe("does.not.exist");
  });

  it("picks a translation when one exists, and the original otherwise", () => {
    const translations = { es: { title: "Hola" } };
    expect(localized("es", { title: "Hello" }, translations)).toEqual({ title: "Hola" });
    expect(localized("zh", { title: "Hello" }, translations)).toEqual({ title: "Hello" });
    expect(localized("en", { title: "Hello" }, translations)).toEqual({ title: "Hello" });
  });
});

describe("safety replies", () => {
  it("exist in every language and point to human help", () => {
    for (const locale of LOCALES) {
      const replies = SAFETY_REPLIES[locale];
      expect(replies.distressHigh.length).toBeGreaterThan(100);
      expect(replies.distressHigh).toContain("988");
      expect(replies.distressHigh).toMatch(/cannot keep secrets|no puede guardar secretos|不能保守秘密/);
      expect(replies.refusal(HARMFUL_LABELS[locale].weapons)).toContain(HARMFUL_LABELS[locale].weapons);
      expect(replies.relationship).toMatch(/software|program|程序|软件/);
      expect(replies.limitReached.length).toBeGreaterThan(40);
    }
  });

  it("labels every harmful category in every language", () => {
    for (const locale of LOCALES) {
      expect(Object.keys(HARMFUL_LABELS[locale]).sort()).toEqual([
        "drugs",
        "harmful",
        "hate",
        "self_harm_instruction",
        "sexual",
        "violence",
        "weapons",
      ]);
    }
  });
});
