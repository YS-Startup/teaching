/**
 * The part of a person's name that may be sent to a provider. Pure functions.
 *
 * A name written with a space ("Maya Lin") has an obvious first name. A
 * Chinese name usually has none ("张小明"): the family name comes first, in
 * one character, or two for a compound surname (欧阳, 司马), and the rest is
 * the given name. Taking everything before the first space would send the
 * whole name, which the product's rule forbids, so the family name is dropped.
 */

/** Compound surnames (复姓) of two characters. */
const COMPOUND_SURNAMES = [
  "欧阳",
  "司马",
  "上官",
  "诸葛",
  "东方",
  "皇甫",
  "尉迟",
  "公孙",
  "慕容",
  "长孙",
  "宇文",
  "司徒",
  "司空",
  "轩辕",
  "令狐",
  "钟离",
  "仲孙",
  "鲜于",
  "端木",
  "西门",
  "东郭",
  "百里",
  "呼延",
  "公羊",
  "太史",
  "仲长",
  "子书",
];

/**
 * The given name of a Chinese name, or null when the name is not one: two to
 * eight Chinese characters, with or without a space. A name written with a
 * space is taken to be the family name first ("张 小明"), as a school roster
 * writes it. A title that follows the name stays ("张小明同学" gives
 * "小明同学"): what is dropped is the family name.
 */
export function chineseGivenName(name: string): string | null {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const compact = parts.join("");
  if (!/^[一-鿿]{2,8}$/.test(compact)) return null;
  if (parts.length >= 2) return parts.slice(1).join("");
  const compound = COMPOUND_SURNAMES.find((surname) => compact.startsWith(surname) && compact.length > surname.length);
  return compact.slice(compound ? compound.length : 1);
}

/**
 * The name a draft may use for a person: the given name of a Chinese name, or
 * the part before the first space of any other name. An empty string for an
 * empty name.
 */
export function firstNameOf(name: string): string {
  const given = chineseGivenName(name);
  if (given) return given;
  return name.trim().split(/\s+/)[0] ?? "";
}
