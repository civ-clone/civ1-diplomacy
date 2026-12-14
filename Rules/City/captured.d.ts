import { InteractionRegistry } from '@civ-clone/core-diplomacy/InteractionRegistry';
import Captured from '@civ-clone/core-city/Rules/Captured';
import { SightingDependencies } from '../../lib/sightings';
export declare const getRules: (
  interactionRegistry?: InteractionRegistry,
  sightingDependencies?: SightingDependencies
) => Captured[];
export default getRules;
