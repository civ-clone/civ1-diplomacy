import Effect from '@civ-clone/core-rule/Effect';
import VisibilityChanged from '@civ-clone/core-player-world/Rules/Player/VisibilityChanged';
import sightings, { SightingDependencies } from '../../lib/sightings';

export const getRules = (
  dependencies: SightingDependencies
): VisibilityChanged[] => [
  // A player that discovers a tile with a city on it learns of the city's holder and founder (civ-clone/web-renderer#955).
  new VisibilityChanged(
    'civ1-diplomacy:player/visibility-changed/sighting',
    new Effect(sightings(dependencies).tileDiscovered)
  ),
];

export default getRules;
