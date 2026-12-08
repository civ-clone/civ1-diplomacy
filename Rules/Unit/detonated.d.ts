import City from '@civ-clone/core-city/City';
import Dependencies from '../../lib/Dependencies';
import Detonated from '@civ-clone/base-unit-action-nuclear-attack/Rules/Detonated';
export declare const getRules: (
  dependencies: Dependencies,
  sparesUnits?: (city: City) => boolean
) => Detonated[];
export default getRules;
