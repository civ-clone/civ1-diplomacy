import Interaction from '@civ-clone/core-diplomacy/Interaction';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';

/**
 * That `negotiation` was the audience a person's Diplomat asked the leader for, not a meeting at a border (civd
 *  `AUDIENCE.C`'s `mode` 1; `lib/audience`). Kept in the `InteractionRegistry` so it's saved: the meeting clock reads
 *  it for as long as the game lasts (`lib/clock`, civ-clone/web-renderer#1797).
 */
export class DiplomatAudience extends Interaction {
  private _negotiation: Negotiation;

  constructor(
    host: Player,
    asker: Player,
    negotiation: Negotiation,
    ...args: (RuleRegistry | Turn)[]
  ) {
    super(host, asker, ...args);

    this._negotiation = negotiation;

    this.addKey('negotiation');
  }

  negotiation(): Negotiation {
    return this._negotiation;
  }
}

export default DiplomatAudience;
