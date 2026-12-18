import Dependencies from '../../lib/Dependencies';
import Game from '@civ-clone/core-game/Game';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * What the meeting's proposals may put in a deal (`base-diplomacy`'s `meetingDeals`): gold, an advance, peace and the end
 *  of a peace, and how each is given.
 */
export declare const getRules: (dependencies: Dependencies) => Rule[];
/**
 * The terms themselves, in `game`: their own packages' rules, registered here for a game that hasn't got them (importing
 *  those packages registers them in the default one), but for what Civilization's leaders do otherwise.
 */
export declare const register: (game: Game, dependencies: Dependencies) => void;
export default register;
