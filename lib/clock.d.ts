import Dependencies from './Dependencies';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
export declare const lastMet: (
  dependencies: Dependencies,
  player: Player,
  other: Player,
  before?: Negotiation | null
) => number | null;
export declare const mayDemand: (
  dependencies: Dependencies,
  negotiation: Negotiation
) => boolean;
export default lastMet;
