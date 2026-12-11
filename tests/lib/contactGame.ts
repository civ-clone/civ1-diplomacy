import { Air, Land, Naval } from '@civ-clone/library-unit/Types';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import { ContactDependencies } from '../../lib/contact';
import Effect from '@civ-clone/core-rule/Effect';
import FillGenerator from '@civ-clone/simple-world-generator/tests/lib/FillGenerator';
import { Grassland } from '@civ-clone/base-terrain-grassland/Grassland';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import MovementCost from '@civ-clone/core-unit/Rules/MovementCost';
import Player from '@civ-clone/core-player/Player';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import Rule from '@civ-clone/core-rule/Rule';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import World from '@civ-clone/core-world/World';
import created from '../../Rules/Unit/created';
import makesContact from '../../Rules/Unit/makes-contact';
import meets from '../../Rules/Unit/meets';
import moved from '../../Rules/Unit/moved';
import playerTurnStart from '../../Rules/Player/turn-start';
import tileImprovementBuilt from '../../Rules/TileImprovement/built';
import validateMove from '@civ-clone/civ1-unit/Rules/Unit/validateMove';

export class Warrior extends Land {}
export class Settlers extends Land {}
export class Fighter extends Air {}
export class Trireme extends Naval {}

export type ContactGame = ContactDependencies & {
  world: World;
  // Two players, registered with the game.
  us: Player;
  them: Player;
  // Whether the two have a `Contact`.
  inContact: () => boolean;
  // Registers the rules that make contact: after this, a unit made looks round as it's made.
  registerRules: () => void;
};

// An 8x8 world of Grassland, with two players, and civ1-diplomacy's rules for contact once `registerRules` is called,
//  so units can be put in place before anything looks round.
export const contactGame = async (): Promise<ContactGame> => {
  const ruleRegistry = new RuleRegistry(),
    dependencies: ContactDependencies = {
      cityRegistry: new CityRegistry(),
      interactionRegistry: new InteractionRegistry(),
      playerRegistry: new PlayerRegistry(),
      ruleRegistry,
      turn: new Turn(),
      unitRegistry: new UnitRegistry(),
    },
    world = new World(new FillGenerator(8, 8, Grassland), ruleRegistry),
    us = new Player(ruleRegistry),
    them = new Player(ruleRegistry);

  await world.build();

  dependencies.playerRegistry.register(us, them);

  return {
    ...dependencies,
    world,
    us,
    them,
    inContact: (): boolean =>
      dependencies.interactionRegistry.getByPlayers(us, them).length > 0,
    registerRules: (): void =>
      ruleRegistry.register(
        new MovementCost(new Effect(() => 1)),
        ...validateMove(),
        ...meets(dependencies),
        ...makesContact(dependencies),
        ...moved(dependencies),
        ...created(dependencies),
        ...tileImprovementBuilt(dependencies),
        // Only the contact rule of the turn's start: the others read more of the game than this one has.
        ...playerTurnStart(dependencies as any, () => 1).filter(
          (rule: Rule): boolean =>
            rule.id() === 'civ1-diplomacy:player/turn-start/contact'
        )
      ),
  };
};

export default contactGame;
