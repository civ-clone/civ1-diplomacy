import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import Unit from '@civ-clone/core-unit/Unit';

// The other players `unit` makes contact with where it stands (`lib/contact`): every rule's players, together. Which
//  they are is for a rule set to say: civ1-diplomacy's are v474.05's (`Rules/Unit/makes-contact`).
export class MakesContact extends Rule<[Unit], Player[]> {}

export default MakesContact;
