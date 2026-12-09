import Dependencies from '../../lib/Dependencies';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import { Engine } from '@civ-clone/core-engine/Engine';
export declare const getRules: (
  dependencies: Dependencies,
  random: () => number,
  engine?: Engine | null
) => TurnStart[];
export default getRules;
