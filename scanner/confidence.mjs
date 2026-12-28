// The quick picture fingerprint always returns a nearest card, even for a poor reading. Measured on 852 distorted
// pictures (v461): all 129 wrong answers were at distance 84 or more, against a median of 54 for right ones.
export const SURE_DISTANCE=84;
export const needsDetail=hits=>!(hits?.[0]?.distance<SURE_DISTANCE);
// The detailed comparison: right answers scored .57 or more and led the next card by .13 or more; a card missing from
// the catalogue scored about .52 with a lead under .03. Unsure results are offered as choices, never added by themselves.
export const detailUnsure=hits=>{const [best,next]=hits||[];return !best||!(best.score>=.6||best.score-(next?.score??0)>=.06);};
