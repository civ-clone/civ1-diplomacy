import {
  ContactGame,
  Fighter,
  Settlers,
  Trireme,
  Warrior,
  contactGame,
} from './lib/contactGame';
import { Irrigation, Road } from '@civ-clone/civ1-world/TileImprovements';
import Effect from '@civ-clone/core-rule/Effect';
import MakesContact from '../Rules/Unit/MakesContact';
import { Move } from '@civ-clone/civ1-unit/Actions';
import Player from '@civ-clone/core-player/Player';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import { expect } from 'chai';

// A unit of `UnitType` of `player`'s at `x`, `y`, registered with the game.
const unitAt = (
  game: ContactGame,
  UnitType: typeof Unit,
  player: Player,
  x: number,
  y: number
): Unit => {
  const unit = new UnitType(
    null,
    player,
    game.world.get(x, y),
    game.ruleRegistry
  );

  game.unitRegistry.register(unit);

  return unit;
};

// Moves `unit` a square to `x`, `y`.
const move = (game: ContactGame, unit: Unit, x: number, y: number): void => {
  unit.moves().set(1);

  new Move(
    unit.tile(),
    game.world.get(x, y),
    unit,
    game.ruleRegistry
  ).perform();
};

describe('contact, as v474.05 makes it (civ-clone/web-renderer#1811, #1812)', (): void => {
  it('is made by a land unit that moves beside another player’s land unit', async (): Promise<void> => {
    const game = await contactGame();

    game.registerRules();

    unitAt(game, Warrior, game.us, 0, 0);

    const theirs = unitAt(game, Warrior, game.them, 3, 3);

    expect(game.inContact()).false;

    move(game, theirs, 2, 2);

    expect(game.inContact()).false;

    move(game, theirs, 1, 1);

    expect(game.inContact()).true;
  });

  it('is made by a land unit beside a ship in a city on land, as the ship is on land', async (): Promise<void> => {
    const game = await contactGame();

    game.registerRules();

    unitAt(game, Trireme, game.us, 0, 0);

    const theirs = unitAt(game, Warrior, game.them, 2, 2);

    move(game, theirs, 1, 1);

    expect(game.inContact()).true;
  });

  it('is not made by a ship or an aircraft that moves beside another player’s unit, nor by a land unit beside an aircraft', async (): Promise<void> => {
    const game = await contactGame();

    game.registerRules();

    unitAt(game, Warrior, game.us, 0, 0);
    unitAt(game, Fighter, game.us, 6, 6);

    const ship = unitAt(game, Trireme, game.them, 2, 2),
      aircraft = unitAt(game, Fighter, game.them, 2, 3),
      warrior = unitAt(game, Warrior, game.them, 4, 4);

    move(game, ship, 1, 1);
    move(game, aircraft, 1, 2);
    move(game, warrior, 5, 5);

    expect(game.inContact()).false;
  });

  it('is made at once by a unit made beside another player’s unit', async (): Promise<void> => {
    const game = await contactGame();

    game.registerRules();

    unitAt(game, Warrior, game.them, 1, 1);

    expect(game.inContact()).false;

    unitAt(game, Settlers, game.us, 0, 0);

    expect(game.inContact()).true;
  });

  it('is made as a player’s turn starts, by its units beside another player’s, without either moving', async (): Promise<void> => {
    const game = await contactGame();

    unitAt(game, Warrior, game.us, 0, 0);
    unitAt(game, Warrior, game.them, 1, 1);
    game.registerRules();

    expect(game.inContact()).false;

    game.ruleRegistry.process(TurnStart, game.us);

    expect(game.inContact()).true;
  });

  it('is not looked for at the turn’s start once the player has met everyone', async (): Promise<void> => {
    const game = await contactGame();

    unitAt(game, Warrior, game.us, 0, 0);
    unitAt(game, Warrior, game.them, 1, 1);
    game.registerRules();

    let asked = 0;

    game.ruleRegistry.register(
      new MakesContact(
        new Effect((): Player[] => {
          asked++;

          return [];
        })
      )
    );

    game.ruleRegistry.process(TurnStart, game.us);

    expect(game.inContact()).true;
    expect(asked).to.equal(1);

    game.ruleRegistry.process(TurnStart, game.us);

    expect(asked).to.equal(1);
  });

  it('is made at once by Settlers that finish a road beside another player’s unit, but not irrigation', async (): Promise<void> => {
    const game = await contactGame(),
      settlers = unitAt(game, Settlers, game.us, 0, 0);

    unitAt(game, Warrior, game.them, 1, 1);
    game.registerRules();

    new Irrigation(settlers.tile(), game.ruleRegistry);

    expect(game.inContact()).false;

    new Road(settlers.tile(), game.ruleRegistry);

    expect(game.inContact()).true;
  });
});
