import Effect from '@civ-clone/core-rule/Effect';
import FillGenerator from '@civ-clone/simple-world-generator/tests/lib/FillGenerator';
import { Grassland } from '@civ-clone/base-terrain-grassland/Grassland';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import { Move } from '@civ-clone/civ1-unit/Actions';
import MovementCost from '@civ-clone/core-unit/Rules/MovementCost';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import { Warrior } from './lib/contactGame';
import makesContact from '../Rules/Unit/makes-contact';
import meets from '../Rules/Unit/meets';
import moved from '../Rules/Unit/moved';
import validateMove from '@civ-clone/civ1-unit/Rules/Unit/validateMove';

describe('unit:moved', (): void => {
  const ruleRegistry = new RuleRegistry(),
    interactionRegistry = new InteractionRegistry(),
    unitRegistry = new UnitRegistry(),
    dependencies = {
      cityRegistry: new CityRegistry(),
      interactionRegistry,
      playerRegistry: new PlayerRegistry(),
      ruleRegistry,
      turn: new Turn(),
      unitRegistry,
    };

  ruleRegistry.register(
    ...meets(dependencies),
    ...makesContact(dependencies),
    ...moved(dependencies),
    new MovementCost(new Effect(() => 1)),
    ...validateMove()
  );

  it('should register a `Contact` when `Unit`s belonging to different `Player`s are on neighbouring `Tile`s', async (): Promise<void> => {
    const world = new World(new FillGenerator(8, 8, Grassland), ruleRegistry);

    await world.build();

    const unit = new Warrior(
        null,
        new Player(ruleRegistry),
        world.get(0, 0),
        ruleRegistry
      ),
      enemyUnit = new Warrior(
        null,
        new Player(ruleRegistry),
        world.get(2, 2),
        ruleRegistry
      ),
      move = new Move(
        enemyUnit.tile(),
        world.get(1, 1),
        enemyUnit,
        ruleRegistry
      );

    unitRegistry.register(unit, enemyUnit);

    expect(interactionRegistry.length).to.equal(0);

    enemyUnit.moves().set(1);

    move.perform();

    expect(
      interactionRegistry.getByPlayers(unit.player(), enemyUnit.player())
    ).length(1);
  });

  it('should not register a `Contact` when `Unit`s belonging to the same `Player` are on neighbouring `Tile`s', async (): Promise<void> => {
    const world = new World(new FillGenerator(8, 8, Grassland), ruleRegistry);

    await world.build();

    const unit = new Warrior(
        null,
        new Player(ruleRegistry),
        world.get(0, 0),
        ruleRegistry
      ),
      otherUnit = new Warrior(
        null,
        unit.player(),
        world.get(2, 2),
        ruleRegistry
      ),
      move = new Move(
        otherUnit.tile(),
        world.get(1, 1),
        otherUnit,
        ruleRegistry
      );

    unitRegistry.register(unit, otherUnit);

    expect(
      interactionRegistry.getByPlayers(unit.player(), otherUnit.player())
    ).length(0);

    otherUnit.moves().set(1);

    move.perform();

    expect(
      interactionRegistry.getByPlayers(unit.player(), otherUnit.player())
    ).length(0);
  });

  it('should register one `Contact` between two `Player`s however often their `Unit`s meet', async (): Promise<void> => {
    const world = new World(new FillGenerator(8, 8, Grassland), ruleRegistry);

    await world.build();

    const unit = new Warrior(
        null,
        new Player(ruleRegistry),
        world.get(0, 0),
        ruleRegistry
      ),
      enemyUnit = new Warrior(
        null,
        new Player(ruleRegistry),
        world.get(1, 2),
        ruleRegistry
      ),
      // Back and forth beside the other player's unit, as a unit along a railroad did, a step at a time.
      steps = [world.get(1, 1), world.get(1, 2), world.get(1, 1)];

    unitRegistry.register(unit, enemyUnit);

    steps.forEach((tile): void => {
      enemyUnit.moves().set(1);
      new Move(enemyUnit.tile(), tile, enemyUnit, ruleRegistry).perform();
    });

    expect(
      interactionRegistry.getByPlayers(unit.player(), enemyUnit.player())
    ).length(1);
  });

  it('still takes an interaction registry and a unit registry, as it did', (): void => {
    const rules = moved(new InteractionRegistry(), new UnitRegistry());

    expect(rules.map((rule) => rule.id())).to.eql([
      'civ1-diplomacy:unit/moved/contact',
    ]);
  });
});
