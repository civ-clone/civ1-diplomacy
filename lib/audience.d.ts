import Dependencies from './Dependencies';
import DiplomatAudience from '../Records/DiplomatAudience';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
/** `asker`'s Diplomat has asked to meet `host`'s leader. Asked twice before the talks, it is still one audience. */
export declare const audienceAsked: (
  dependencies: Dependencies,
  asker: Player,
  host: Player
) => void;
/**
 * Whether `negotiation`, a meeting the computer player leads, is the audience the other player's Diplomat asked for.
 *  Settled the first time it's asked of a negotiation, which takes the request up, and the same from then on.
 */
export declare const diplomatAudience: (
  dependencies: Dependencies,
  negotiation: Negotiation
) => boolean;
/** The record that `negotiation` was a Diplomat's audience, if it was one. */
export declare const audienceRecordOf: (
  dependencies: Dependencies,
  negotiation: Negotiation
) => DiplomatAudience | null;
export default diplomatAudience;
