import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import FillGenerator from '@civ-clone/simple-world-generator/tests/lib/FillGenerator';
import { Grassland } from '@civ-clone/civ1-world/Terrains';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import PlayerWorldRegistry from '@civ-clone/core-player-world/PlayerWorldRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Sighting from '@civ-clone/base-diplomacy-interaction-contact/Sighting';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import World from '@civ-clone/core-world/World';
import captured from '../Rules/City/captured';
import created from '../Rules/City/created';
import { expect } from 'chai';
import transferred from '../Rules/City/transferred';
import visibilityChanged from '../Rules/Player/visibility-changed';

const setUp = async () => {
  const ruleRegistry = new RuleRegistry(),
    cityRegistry = new CityRegistry(),
    interactionRegistry = new InteractionRegistry(),
    playerWorldRegistry = new PlayerWorldRegistry(),
    turn = new Turn(),
    world = new World(new FillGenerator(8, 8, Grassland), ruleRegistry),
    dependencies = {
      cityRegistry,
      interactionRegistry,
      playerWorldRegistry,
      ruleRegistry,
      turn,
    };

  ruleRegistry.register(
    ...captured(interactionRegistry, dependencies),
    ...created(dependencies),
    ...transferred(dependencies),
    ...visibilityChanged(dependencies)
  );

  await world.build();

  const player = (): [Player, PlayerWorld] => {
      const player = new Player(ruleRegistry),
        playerWorld = new PlayerWorld(player, world, ruleRegistry);

      playerWorldRegistry.register(playerWorld);

      return [player, playerWorld];
    },
    city = (player: Player, x: number, y: number): City => {
      const city = new City(player, world.get(x, y), '', ruleRegistry);

      cityRegistry.register(city);

      return city;
    },
    // Who has seen whom, as `seer>seen` pairs of the players' names.
    seen = (names: Map<Player, string>): string[] =>
      interactionRegistry
        .entries()
        .filter(
          (interaction): interaction is Sighting =>
            interaction instanceof Sighting
        )
        .map(
          (sighting) =>
            `${names.get(sighting.seer())}>${names.get(sighting.seen())}`
        )
        .sort();

  return { city, interactionRegistry, player, seen, turn, world };
};

describe('sightings', (): void => {
  it('should have a player that discovers a city learn of its holder, one way and once', async (): Promise<void> => {
    const { city, interactionRegistry, player, seen, turn, world } =
        await setUp(),
      [a, aWorld] = player(),
      [b] = player(),
      names = new Map([
        [a, 'a'],
        [b, 'b'],
      ]);

    city(b, 2, 2);
    city(b, 5, 5);

    expect(seen(names)).to.deep.equal([]);

    turn.increment();

    aWorld.register(world.get(2, 2), world.get(2, 3));
    aWorld.register(world.get(5, 5));

    expect(seen(names)).to.deep.equal(['a>b']);
    expect(
      interactionRegistry.entries().map((interaction) => interaction.when())
    ).to.deep.equal([turn.value()]);
    expect(
      interactionRegistry
        .entries()
        .some((interaction) => interaction instanceof Contact)
    ).false;
  });

  it('should have a city founded where a player has looked seen by that player, not by its founder', async (): Promise<void> => {
    const { city, player, seen, world } = await setUp(),
      [a, aWorld] = player(),
      [b, bWorld] = player(),
      names = new Map([
        [a, 'a'],
        [b, 'b'],
      ]);

    aWorld.register(world.get(3, 3));
    bWorld.register(world.get(3, 3));

    city(b, 3, 3);

    expect(seen(names)).to.deep.equal(['a>b']);
  });

  it('should have the player that takes or is handed a city seen by whoever has seen it', async (): Promise<void> => {
    const { city, player, seen, world } = await setUp(),
      [a, aWorld] = player(),
      [b] = player(),
      [c] = player(),
      [d] = player(),
      names = new Map([
        [a, 'a'],
        [b, 'b'],
        [c, 'c'],
        [d, 'd'],
      ]),
      taken = city(b, 1, 1),
      given = city(b, 6, 6);

    aWorld.register(world.get(1, 1), world.get(6, 6));

    expect(seen(names)).to.deep.equal(['a>b']);

    taken.capture(c);
    given.transfer(d);

    expect(seen(names)).to.deep.equal(['a>b', 'a>c', 'a>d']);
  });

  it('should keep a founder that holds no city any more, and none for the barbarians', async (): Promise<void> => {
    const { city, player, seen, world } = await setUp(),
      [a, aWorld] = player(),
      [b] = player(),
      [barbarians, barbariansWorld] = player(),
      names = new Map([
        [a, 'a'],
        [b, 'b'],
        [barbarians, 'barbarians'],
      ]);

    barbarians.setCivilization(new Barbarian());

    const founded = city(b, 4, 4);

    founded.capture(barbarians);

    aWorld.register(world.get(4, 4));
    barbariansWorld.register(world.get(4, 4));

    expect(seen(names)).to.deep.equal(['a>b']);
  });
});
