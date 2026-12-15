import {
  ContactGame,
  Fighter,
  Settlers,
  Trireme,
  Warrior,
  contactGame,
} from './lib/contactGame';
import {
  Fortress,
  Irrigation,
  Railroad,
  Road,
} from '@civ-clone/civ1-world/TileImprovements';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import Effect from '@civ-clone/core-rule/Effect';
import MakesContact from '../Rules/Unit/MakesContact';
import SharedMakesContact from '@civ-clone/library-diplomacy/Rules/Unit/MakesContact';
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

  it('is made by a land unit beside a ship standing on land, as a ship in a city does', async (): Promise<void> => {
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
      aircraft = unitAt(game, Fighter, game.them, 2, 1),
      warrior = unitAt(game, Warrior, game.them, 4, 4);

    move(game, ship, 1, 1);
    move(game, aircraft, 1, 0);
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

  it('is not looked for after a move once the player has met everyone, until another player is registered (civ-clone/web-renderer#1914)', async (): Promise<void> => {
    const game = await contactGame(),
      ours = unitAt(game, Warrior, game.us, 0, 0);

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

    // Not yet found to have met everyone: a move looks round.
    move(game, ours, 0, 1);

    expect(game.inContact()).true;
    expect(asked).to.equal(1);

    // Found so as its turn starts: a move doesn't.
    game.ruleRegistry.process(TurnStart, game.us);
    move(game, ours, 0, 0);

    expect(asked).to.equal(1);

    // A new player (a civil war, a respawn): it looks round again.
    game.playerRegistry.register(new Player(game.ruleRegistry));
    move(game, ours, 0, 1);

    expect(asked).to.equal(2);
  });

  it('is made with whoever an add-on’s rule names, made from library-diplomacy’s rule (civ-clone/plugin-culture#13)', async (): Promise<void> => {
    const game = await contactGame();

    game.registerRules();

    expect(MakesContact).to.equal(SharedMakesContact);

    // A unit far from any of theirs, which an add-on has meet them once it reaches (1, 0) (Culture: their land).
    game.ruleRegistry.register(
      new SharedMakesContact(
        new Effect((unit: Unit): Player[] =>
          unit.tile() === game.world.get(1, 0) ? [game.them] : []
        )
      )
    );

    const ours = unitAt(game, Warrior, game.us, 0, 0);

    unitAt(game, Warrior, game.them, 6, 6);

    expect(game.inContact()).false;

    move(game, ours, 1, 0);

    expect(game.inContact()).true;
  });

  it('is not made by irrigation finished beside another player’s unit', async (): Promise<void> => {
    const game = await contactGame(),
      settlers = unitAt(game, Settlers, game.us, 0, 0);

    unitAt(game, Warrior, game.them, 1, 1);
    game.registerRules();

    new Irrigation(settlers.tile(), game.ruleRegistry);

    expect(game.inContact()).false;
  });

  (
    [
      ['a road', Road],
      ['a railroad', Railroad],
      ['a fortress', Fortress],
    ] as [string, typeof TileImprovement][]
  ).forEach(([name, Improvement]): void =>
    it(`is made at once by Settlers that finish ${name} beside another player’s unit`, async (): Promise<void> => {
      const game = await contactGame(),
        settlers = unitAt(game, Settlers, game.us, 0, 0);

      unitAt(game, Warrior, game.them, 1, 1);
      game.registerRules();

      new Improvement(settlers.tile(), game.ruleRegistry);

      expect(game.inContact()).true;
    })
  );

  it('is not made by barbarians, made beside another player’s unit or as their turn starts', async (): Promise<void> => {
    const game = await contactGame();

    game.them.setCivilization(new Barbarian());
    unitAt(game, Warrior, game.them, 1, 1);
    game.registerRules();

    unitAt(game, Warrior, game.us, 0, 0);
    game.ruleRegistry.process(TurnStart, game.them);
    game.ruleRegistry.process(TurnStart, game.us);

    expect(game.inContact()).false;
  });

  it('is made with the game’s turn', async (): Promise<void> => {
    const game = await contactGame();

    game.turn.increment();
    game.turn.increment();
    game.registerRules();

    unitAt(game, Warrior, game.them, 1, 1);
    unitAt(game, Warrior, game.us, 0, 0);

    expect(
      game.interactionRegistry
        .getByPlayers(game.us, game.them)
        .map((interaction) => interaction.when())
    ).to.eql([game.turn.value()]);
  });
});
