import City from '@civ-clone/core-city/City';
import Effect from '@civ-clone/core-rule/Effect';
import Transferred from '@civ-clone/core-city/Rules/Transferred';
import sightings, { SightingDependencies } from '../../lib/sightings';

export const getRules = (dependencies: SightingDependencies): Transferred[] => {
  const { cityAppeared } = sightings(dependencies);

  return [
    // Whoever has seen a city learns of the player it is handed to (civ-clone/web-renderer#955).
    new Transferred(
      'civ1-diplomacy:city/transferred/sighting',
      new Effect((city: City): void => cityAppeared(city))
    ),
  ];
};

export default getRules;
