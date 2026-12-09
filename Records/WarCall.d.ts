import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import RelationRecord from '@civ-clone/core-diplomacy/Records/RelationRecord';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
/**
 * A leader's call to a person to declare war on `against`, with `gold` if it pays for it (civd `DIPLOMAC.C` ~66-114,
 *  civ-clone/web-renderer#1788; `lib/warCall`). Made at the leader's turn start with no `negotiation`, it waits for
 *  the leader's next audience with the person; that audience then takes it up, and it's made again naming it. Kept
 *  in the `InteractionRegistry` so it's saved: the meeting clock reads it for as long as the game lasts (`lib/clock`).
 */
export declare class WarCall extends RelationRecord {
  private _against;
  private _gold;
  private _negotiation;
  constructor(
    caller: Player,
    person: Player,
    against: Player,
    gold: number,
    negotiation: Negotiation | null,
    ...args: (RuleRegistry | Turn)[]
  );
  against(): Player;
  caller(): Player;
  gold(): number;
  negotiation(): Negotiation | null;
  person(): Player;
  value(): number;
}
export default WarCall;
