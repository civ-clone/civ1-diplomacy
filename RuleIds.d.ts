/** Notes a person's Diplomat's request for an audience (`Rules/Unit/leader-met`, civ-clone/web-renderer#1746). */
export declare const DIPLOMAT_AUDIENCE_RULE =
  'civ1-diplomacy:unit/leader-met/audience';
/** Has a land unit on land meet only the owners of units beside it on land, not aircraft (`Rules/Unit/meets`). */
export declare const MEETS_ON_LAND_RULE =
  'civ1-diplomacy:unit/meets-beside/on-land';
/** Has each unit meet the owners of the units beside it where it stands, each turn (`Rules/Unit/meets`). */
export declare const MEETS_NEIGHBOURS_RULE =
  'civ1-diplomacy:unit/meets/neighbours';
/** Has a Diplomat's audience leave the meeting clock as it was (`Rules/Negotiation/restarts-clock`, #1797). */
export declare const RESTARTS_CLOCK_RULE =
  'civ1-diplomacy:negotiation/restarts-clock/not-an-audience';
/** Has a land unit on land make contact only with the players it meets beside it (`Rules/Unit/makes-contact`). */
export declare const CONTACT_ON_LAND_RULE =
  'civ1-diplomacy:unit/makes-contact/on-land';
