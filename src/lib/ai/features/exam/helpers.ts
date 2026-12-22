/**
 * Small rules the exam features share: sharing a total out in whole numbers,
 * and naming a grade the way a Chinese school does. Pure functions, no
 * database and no model.
 */

/**
 * Share a total out over weights in whole numbers, so that the parts always
 * add up to the total. Each part takes its floor, and what is left goes to
 * the parts with the largest remainders, earliest first when two are equal.
 */
export function share(total: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const sum = weights.reduce((carry, weight) => carry + weight, 0);
  if (!(sum > 0)) return weights.map(() => 0);
  const whole = Math.max(0, Math.round(total));
  const exact = weights.map((weight) => (whole * weight) / sum);
  const parts = exact.map((value) => Math.floor(value));
  let left = whole - parts.reduce((carry, value) => carry + value, 0);
  const order = exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (let at = 0; at < order.length && left > 0; at += 1, left -= 1) parts[order[at].index] += 1;
  return parts;
}

const GRADE_NAMES = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** 五年级, 七年级, 高一 … or the stage's name when the grade is not one a school uses. */
export function gradeName(gradeLevel: number, stage: string): string {
  if (!Number.isInteger(gradeLevel) || gradeLevel < 1 || gradeLevel > 12) return stage;
  if (gradeLevel <= 9) return `${GRADE_NAMES[gradeLevel - 1]}年级`;
  return ["高一", "高二", "高三"][gradeLevel - 10];
}
