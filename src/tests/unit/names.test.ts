import { describe, expect, it } from "vitest";
import { chineseGivenName, firstNameOf } from "@/lib/domain/names";
import { nameScrubber } from "@/lib/services/ai/names";

describe("the part of a name a draft may use", () => {
  it("takes the given name of a Chinese name written without a space", () => {
    expect(chineseGivenName("张小明")).toBe("小明");
    expect(chineseGivenName("王芳")).toBe("芳");
    expect(chineseGivenName("  李梓涵  ")).toBe("梓涵");
    // A title that follows the name stays: what is dropped is the family name.
    expect(chineseGivenName("张小明同学")).toBe("小明同学");
  });

  it("takes the given name of a Chinese name written with a space, family name first", () => {
    expect(chineseGivenName("张 小明")).toBe("小明");
    expect(chineseGivenName("欧阳 修远")).toBe("修远");
    expect(firstNameOf("王 芳")).toBe("芳");
  });

  it("knows the compound surnames", () => {
    expect(chineseGivenName("欧阳修远")).toBe("修远");
    expect(chineseGivenName("司马相如")).toBe("相如");
    // Two characters that are only a compound surname keep the second.
    expect(chineseGivenName("欧阳")).toBe("阳");
  });

  it("leaves every other name alone", () => {
    expect(chineseGivenName("Maya Lin")).toBeNull();
    expect(chineseGivenName("Maya")).toBeNull();
    expect(chineseGivenName("张")).toBeNull();
    expect(firstNameOf("Maya Lin")).toBe("Maya");
    expect(firstNameOf("  Sofia   Martinez ")).toBe("Sofia");
    expect(firstNameOf("张小明")).toBe("小明");
    expect(firstNameOf("")).toBe("");
  });
});

describe("the name scrubber with Chinese names", () => {
  it("keeps a given name where the person may be named, and covers every other name", () => {
    const scrub = nameScrubber([
      { name: "张小明", keepFirst: true },
      { name: "王芳", keepFirst: false },
    ]);
    expect(scrub("张小明今天没来，王芳也请假了。")).toBe("小明今天没来，[name]也请假了。");
    // The given name on its own is covered too, when the person may not be named.
    // "小明" here is the kept given name of the first person, not a name to cover.
    expect(scrub("王芳的作业在小明那里。")).toBe("[name]的作业在小明那里。");
  });

  it("covers a Chinese name written with a space, as some rosters store it", () => {
    const scrub = nameScrubber([{ name: "张 小明", keepFirst: false }]);
    expect(scrub("张 小明来了，小明也来了。")).toBe("[name]来了，[name]也来了。");
    // The same name written without the space is covered as well.
    expect(scrub("张小明来了。")).toBe("[name]来了。");
    const kept = nameScrubber([{ name: "张 小明", keepFirst: true }]);
    expect(kept("张 小明来了，张小明也来了。")).toBe("小明来了，小明也来了。");
  });

  it("still handles a name with a space", () => {
    const scrub = nameScrubber([
      { name: "Maya Lin", keepFirst: true },
      { name: "Sofia Martinez", keepFirst: false },
    ]);
    expect(scrub("Maya Lin and Sofia Martinez and Lin")).toBe("Maya and [name] and [name]");
  });
});

describe("a name that cannot be shortened", () => {
  it("is covered whole even when the person may be named", () => {
    // A name with a separator is not a Chinese name the given-name rule knows, and a single
    // token has no part to take a first name from: neither leaves a name that may be kept.
    const scrub = nameScrubber([
      { name: "阿卜杜拉·买买提", keepFirst: true },
      { name: "Maya", keepFirst: true },
      { name: "王芳", keepFirst: false },
    ]);
    expect(scrub("阿卜杜拉·买买提的作业，Maya 的作业，王芳的作业")).toBe("[name]的作业，[name] 的作业，[name]的作业");
  });
});
