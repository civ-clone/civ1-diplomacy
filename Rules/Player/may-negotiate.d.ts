import Dependencies from '../../lib/Dependencies';
import MayNegotiate from '@civ-clone/library-diplomacy/Rules/Player/MayNegotiate';
import Player from '@civ-clone/core-player/Player';
export declare const civilizationNumber: (player: Player) => number;
export declare const getRules: (dependencies: Dependencies) => MayNegotiate[];
export default getRules;
