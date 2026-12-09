import Player from '@civ-clone/core-player/Player';
import RelationRecord from '@civ-clone/core-diplomacy/Records/RelationRecord';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
/**
 * That `fighter`'s units have fought `foe`'s since it was last cleared: civd's `treaties[fighter][foe] & 0x20`, set
 *  both ways by every battle (`BATTLE.C` ~145) and read by a leader's call to war (`lib/warCall`,
 *  civ-clone/web-renderer#1788). Kept in the `InteractionRegistry` so it's saved.
 */
export declare class FoughtRecord extends RelationRecord {
  constructor(fighter: Player, foe: Player, ...args: (RuleRegistry | Turn)[]);
  fighter(): Player;
  foe(): Player;
  value(): number;
}
export default FoughtRecord;
