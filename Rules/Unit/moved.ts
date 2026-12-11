import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import Unit from '@civ-clone/core-unit/Unit';
import { instance as cityRegistryInstance } from '@civ-clone/core-city/CityRegistry';
import InteractionRegistry, {
  instance as interactionRegistryInstance,
} from '@civ-clone/core-diplomacy/InteractionRegistry';
import UnitRegistry, {
  instance as unitRegistryInstance,
} from '@civ-clone/core-unit/UnitRegistry';
import contactMaker, { ContactDependencies } from '../../lib/contact';
import { instance as playerRegistryInstance } from '@civ-clone/core-player/PlayerRegistry';
import { instance as ruleRegistryInstance } from '@civ-clone/core-rule/RuleRegistry';
import { instance as turnInstance } from '@civ-clone/core-turn-based-game/Turn';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';

// A unit that has moved looks round, and makes contact with whoever the rules have it make contact with
//  (`MakesContact`, civd `CONTROL.C` ~945).
//
// Takes the game's registries, or, as it did before (for callers not yet moved on), an interaction registry and a unit
//  registry, with the rest the defaults.
export const getRules = (
  supplied:
    | ContactDependencies
    | InteractionRegistry = interactionRegistryInstance,
  unitRegistry: UnitRegistry = unitRegistryInstance
): Moved[] => {
  const dependencies: ContactDependencies =
    supplied instanceof InteractionRegistry
      ? {
          cityRegistry: cityRegistryInstance,
          interactionRegistry: supplied,
          playerRegistry: playerRegistryInstance,
          ruleRegistry: ruleRegistryInstance,
          turn: turnInstance,
          unitRegistry,
        }
      : supplied;

  return [
    new Moved(
      'civ1-diplomacy:unit/moved/contact',
      // Barbarians make contact with no one (civ-clone/web-renderer#169).
      new Criterion((unit: Unit): boolean => !isBarbarian(unit.player())),
      new Effect((unit: Unit): void =>
        contactMaker(dependencies).lookRound(unit)
      )
    ),
  ];
};

export default getRules;
