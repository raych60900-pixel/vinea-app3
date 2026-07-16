/**
 * 共鳴度を算出する
 * 自分の香りタグと相手の香りタグの重なりからパーセンテージを返す
 */
export function resonance(mine, theirs) {
  const overlap = theirs.filter((t) => mine.includes(t)).length;
  return Math.min(98, Math.round((overlap / Math.max(theirs.length, 1)) * 100) || 12);
}
