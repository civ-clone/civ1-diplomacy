import VisibilityChanged from '@civ-clone/core-player-world/Rules/Player/VisibilityChanged';
import { SightingDependencies } from '../../lib/sightings';
export declare const getRules: (
  dependencies: SightingDependencies
) => VisibilityChanged[];
export default getRules;
