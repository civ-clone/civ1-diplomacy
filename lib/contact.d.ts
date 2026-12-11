import Dependencies from './Dependencies';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
export type ContactDependencies = Pick<
  Dependencies,
  | 'cityRegistry'
  | 'interactionRegistry'
  | 'playerRegistry'
  | 'ruleRegistry'
  | 'turn'
  | 'unitRegistry'
>;
export interface ContactMaker {
  lookRound: (unit: Unit) => void;
  lookRoundAll: (player: Player) => void;
}
export declare const contactMaker: (
  dependencies: ContactDependencies
) => ContactMaker;
export default contactMaker;
