import Created from '@civ-clone/core-unit/Rules/Created';
import Effect from '@civ-clone/core-rule/Effect';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Unit from '@civ-clone/core-unit/Unit';
import contactMaker, { ContactDependencies } from '../../lib/contact';

// A unit just made looks round, and makes contact at once, as v474.05's does (civd `UNITS.C` ~304,
//  civ-clone/web-renderer#1812). A loaded game's units aren't made by their constructor, so a load makes none. Late, so
//  the unit is registered and set up before anyone reads it.
export const getRules = (dependencies: ContactDependencies): Created[] => [
  new Created(
    'civ1-diplomacy:unit/created/contact',
    new Low(),
    new Effect((unit: Unit): void => contactMaker(dependencies).lookRound(unit))
  ),
];

export default getRules;
