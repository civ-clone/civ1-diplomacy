import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import Unit from '@civ-clone/core-unit/Unit';
import contactMaker, { ContactDependencies } from '../../lib/contact';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';

// A unit that has moved looks round, and makes contact with whoever the rules have it make contact with
//  (`MakesContact`, civd `CONTROL.C` ~945).
export const getRules = (dependencies: ContactDependencies): Moved[] => [
  new Moved(
    'civ1-diplomacy:unit/moved/contact',
    // Barbarians make contact with no one (civ-clone/web-renderer#169).
    new Criterion((unit: Unit): boolean => !isBarbarian(unit.player())),
    new Effect((unit: Unit): void => contactMaker(dependencies).lookRound(unit))
  ),
];

export default getRules;
