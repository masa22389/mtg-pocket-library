// The quick picture fingerprint always returns a nearest card, even for a poor reading. Measured on 852 distorted
// pictures (v461): all 129 wrong answers were at distance 84 or more, against a median of 54 for right ones.
export const SURE_DISTANCE=84;
export const needsDetail=hits=>!(hits?.[0]?.distance<SURE_DISTANCE);
// The detailed comparison (measured in v462 on 472 unsure readings of catalogued cards and 650 of cards the catalogue
// lacked): asking for a score of .6 or a lead of .08 accepted no wrong catalogued card and 6 wrong missing ones (20 with
// a lead of .06), and asked about 17 right readings instead of 12. Unsure results are offered as choices, never added.
export const detailUnsure=hits=>{const [best,next]=hits||[];return !best||!(best.score>=.6||best.score-(next?.score??0)>=.08);};
