import Dependencies from '../../lib/Dependencies';
import Resolved from '@civ-clone/core-diplomacy/Rules/Proposal/Resolved';
export declare const getRules: (
  dependencies: Dependencies,
  random: () => number
) => Resolved[];
export default getRules;
