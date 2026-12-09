// The ids of this package's rules that another package names (civ-clone/web-renderer#954).

/** Notes a person's Diplomat's request for an audience (`Rules/Unit/leader-met`, civ-clone/web-renderer#1746). */
export const DIPLOMAT_AUDIENCE_RULE = 'civ1-diplomacy:unit/leader-met/audience';

/** Has a land unit on land meet only the owners of units beside it on land, not aircraft (`Rules/Unit/meets`). */
export const MEETS_ON_LAND_RULE = 'civ1-diplomacy:unit/meets-beside/on-land';

/** Has each unit meet the owners of the units beside it where it stands, each turn (`Rules/Unit/meets`). */
export const MEETS_NEIGHBOURS_RULE = 'civ1-diplomacy:unit/meets/neighbours';
