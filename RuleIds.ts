// The ids of this package's rules that another package names (civ-clone/web-renderer#954).

/** Notes a person's Diplomat's request for an audience (`Rules/Unit/leader-met`, civ-clone/web-renderer#1746). */
export const DIPLOMAT_AUDIENCE_RULE = 'civ1-diplomacy:unit/leader-met/audience';

/** Has a land unit on land meet only the owners of units beside it on land, not aircraft (`Rules/Unit/meets`). */
export const MEETS_ON_LAND_RULE = 'civ1-diplomacy:unit/meets-beside/on-land';

/** Has each unit meet the owners of the units beside it where it stands, each turn (`Rules/Unit/meets`). */
export const MEETS_NEIGHBOURS_RULE = 'civ1-diplomacy:unit/meets/neighbours';

/** Has a Diplomat's audience leave the meeting clock as it was (`Rules/Negotiation/restarts-clock`, #1797). */
export const RESTARTS_CLOCK_RULE =
  'civ1-diplomacy:negotiation/restarts-clock/not-an-audience';

/** Has a land unit on land make contact only with the players it meets beside it (`Rules/Unit/makes-contact`). */
export const CONTACT_ON_LAND_RULE = 'civ1-diplomacy:unit/makes-contact/on-land';

/**
 * The steps of a meeting a computer player leads (`Rules/Negotiation/step`): one rule for each of `meetingSteps`' rows, in
 *  their order, with its place among them after this and a `/`, from 0. How many there are, and so which is where, may
 *  change: they are all of those whose id starts with this.
 */
export const MEETING_STEP_RULE = 'civ1-diplomacy:negotiation/step/meeting';
