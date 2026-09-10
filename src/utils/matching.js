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

/**
 * ユーザーとグループの相性スコア(0-100)。人気度ではなく、テーマとの重なりから算出する。
 */
export function groupMatchScore(me, group) {
  const theme = group?.theme || [];
  if (!theme.length) return 32;
  const myTags = [
    ...(me?.favoriteVarietals || []),
    ...(me?.favoriteRegions || []),
    ...(me?.favoriteTypes || []),
    ...(me?.aroma || []),
    ...(me?.enjoymentStyles || []),
  ];
  const overlap = theme.filter((tag) => myTags.includes(tag)).length;
  const score = Math.round((overlap / theme.length) * 100);
  return Math.max(18, Math.min(96, score || 18));
}

/**
 * ユーザーとワイン会の相性スコア(0-100)。参加者数ではなく、テーマとの重なりから算出する。
 */
export function eventMatchScore(me, event) {
  const theme = event?.theme || [];
  if (!theme.length) return 32;
  const myTags = [
    ...(me?.favoriteVarietals || []),
    ...(me?.favoriteRegions || []),
    ...(me?.favoriteTypes || []),
    ...(me?.aroma || []),
    ...(me?.enjoymentStyles || []),
  ];
  const overlap = theme.filter((tag) => myTags.includes(tag)).length;
  const score = Math.round((overlap / theme.length) * 100);
  return Math.max(18, Math.min(96, score || 18));
}

/**
 * ユーザーと事業者の相性スコア(0-100)。フォロワー数ではなく、取扱品種・産地・タイプの
 * 重なりから算出する。
 */
export function businessMatchScore(me, business) {
  const varietals = overlapScore(me?.favoriteVarietals || [], business?.handledVarietals || []);
  const regions = overlapScore(me?.favoriteRegions || [], business?.handledRegions || []);
  const types = overlapScore(me?.favoriteTypes || [], business?.handledWineTypes || []);
  const weighted = varietals * 0.4 + regions * 0.35 + types * 0.25;
  return Math.max(18, Math.min(96, Math.round(weighted * 100) || 18));
}

export function isBlockedRelationship(me, otherUserId) {
  if (!me || !otherUserId) return false;
  const blocked = me.blockedUserIds || [];
  const blockedBy = me.blockedByUserIds || [];
  return blocked.includes(otherUserId) || blockedBy.includes(otherUserId);
}
