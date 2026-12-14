import Created from '@civ-clone/core-city/Rules/Created';
import Effect from '@civ-clone/core-rule/Effect';
import sightings, { SightingDependencies } from '../../lib/sightings';

export const getRules = (dependencies: SightingDependencies): Created[] => [
  // A city founded where a player has already looked is one it sees (civ-clone/web-renderer#955).
  new Created(
    'civ1-diplomacy:city/created/sighting',
    new Effect(sightings(dependencies).cityAppeared)
  ),
];

export default getRules;
