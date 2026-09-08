import { resonance } from "./resonance";

const overlapScore = (mine = [], theirs = []) => {
  if (!theirs.length) return 0;
  const overlap = theirs.filter((item) => mine.includes(item)).length;
  return overlap / theirs.length;
};

/**
 * 香りタグの共鳴に加えて、好きな品種・産地・タイプの重なりを加味した相性スコア(0-100)を返す。
 * あくまで閲覧者本人向けの参考値であり、公開の人気指標には使わない。
 */
export function matchScore(me, other) {
  const aroma = resonance(me?.aroma || [], other?.aroma || []) / 100;
  const varietals = overlapScore(me?.favoriteVarietals || [], other?.favoriteVarietals || []);
  const regions = overlapScore(me?.favoriteRegions || [], other?.favoriteRegions || []);
  const types = overlapScore(me?.favoriteTypes || [], other?.favoriteTypes || []);

  const weighted = aroma * 0.3 + varietals * 0.3 + regions * 0.25 + types * 0.15;
  return Math.min(98, Math.round(weighted * 100) || 12);
}

export function isBlockedRelationship(me, otherUserId) {
  if (!me || !otherUserId) return false;
  const blocked = me.blockedUserIds || [];
  const blockedBy = me.blockedByUserIds || [];
  return blocked.includes(otherUserId) || blockedBy.includes(otherUserId);
}
