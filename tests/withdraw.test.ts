import AIClient from '@civ-clone/core-ai-client/AIClient';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Acknowledge from '@civ-clone/core-diplomacy/Proposal/Acknowledge';
import City from '@civ-clone/core-city/City';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import Dependencies from '../lib/Dependencies';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Engine from '@civ-clone/core-engine/Engine';
import FillGenerator from '@civ-clone/simple-world-generator/tests/lib/FillGenerator';
import { Grassland } from '@civ-clone/base-terrain-grassland/Grassland';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import Resolved from '@civ-clone/core-diplomacy/Rules/Proposal/Resolved';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import TransportRegistry from '@civ-clone/core-unit-transport/TransportRegistry';
import { TileOwnerRegistry } from '@civ-clone/core-territory/TileOwner';
import Unit from '@civ-clone/core-unit/Unit';
import UnitImprovementRegistry from '@civ-clone/core-unit-improvement/UnitImprovementRegistry';
import UnitLossRegistry from '@civ-clone/core-unit/UnitLossRegistry';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import World from '@civ-clone/core-world/World';
import destroyed from '@civ-clone/civ1-unit/Rules/Unit/destroyed';
import { expect } from 'chai';
import resolved from '../Rules/Proposal/resolved';

// A person's city at (10, 10) and another computer player's at (16, 10), with the first computer player's units set
//  around them, and the peace made as a meeting makes it: the offer accepted.
const setup = async (level: number, people: number[] = [0]) => {
  const ruleRegistry = new RuleRegistry(),
    cityRegistry = new CityRegistry(),
    unitRegistry = new UnitRegistry(),
    unitLossRegistry = new UnitLossRegistry(),
    interactionRegistry = new InteractionRegistry(),
    engine = new Engine(),
    world = await new World(
      new FillGenerator(24, 24, Grassland),
      ruleRegistry
    ).build(),
    players = [0, 1, 2].map(() => new Player(ruleRegistry)),
    [person, computer, another] = players,
    dependencies = {
      cityRegistry,
      clientRegistry: {
        getBy: (key: string, player: Player) => [
          people.includes(players.indexOf(player))
            ? {}
            : Object.create(AIClient.prototype),
        ],
      },
      gameDifficultyRegistry: { get: () => ({ level: () => level }) },
      interactionRegistry,
      ruleRegistry,
      unitRegistry,
    } as unknown as Dependencies,
    announced: [Unit, Player | null][] = [];

  ruleRegistry.register(
    ...resolved(dependencies, () => 0.5),
    ...destroyed(
      unitRegistry,
      new UnitImprovementRegistry(),
      engine,
      new TransportRegistry(),
      unitLossRegistry
    )
  );

  engine.on('unit:destroyed', (unit: Unit, by: Player | null) =>
    announced.push([unit, by])
  );

  cityRegistry.register(
    new City(person, world.get(10, 10), 'Ours', ruleRegistry),
    new City(another, world.get(16, 10), 'Another', ruleRegistry)
  );

  const cityAt = (x: number, y: number, player: Player): City => {
      const city = new City(player, world.get(x, y), 'City', ruleRegistry);

      cityRegistry.register(city);

      return city;
    },
    unitAt = (x: number, y: number, player: Player = computer): Unit => {
      const unit = new Unit(null, player, world.get(x, y), ruleRegistry);

      unitRegistry.register(unit);

      return unit;
    },
    peace = (by: Player, accepting: Player): void =>
      ruleRegistry.process(
        Resolved,
        Object.assign(Object.create(Accept.prototype), {
          by: () => accepting,
        }),
        Object.assign(Object.create(OfferPeace.prototype), { by: () => by })
      ),
    // The peace a Senate signs over its player's refusal (civ-clone/web-renderer#133): the computer player's
    //  "overruled", acknowledged.
    overruled = (by: Player, acknowledging: Player): void =>
      ruleRegistry.process(
        Resolved,
        Object.assign(Object.create(Acknowledge.prototype), {
          by: () => acknowledging,
        }),
        Object.assign(Object.create(Dialogue.prototype), {
          by: () => by,
          key: () => 'overruled',
        })
      );

  return {
    announced,
    another,
    cities: cityRegistry,
    cityAt,
    computer,
    interactionRegistry,
    overruled,
    peace,
    person,
    unitAt,
    unitLossRegistry,
  };
};

describe('peace on Chieftain (civ-clone/web-renderer#174)', (): void => {
  it("removes the computer player's units within 2 of the person's city, and no others", async (): Promise<void> => {
    const { announced, computer, interactionRegistry, peace, person, unitAt } =
        await setup(0),
      // Distances from (10, 10): the longer axis plus half the shorter.
      inside = [
        unitAt(10, 10),
        unitAt(11, 10),
        unitAt(11, 11),
        unitAt(12, 10),
        unitAt(12, 11),
        unitAt(8, 9),
      ],
      outside = [
        // 3 away: the corner of the square around the city, and one step straight beyond it.
        unitAt(12, 12),
        unitAt(13, 10),
        unitAt(10, 7),
        // By the other computer player's city.
        unitAt(15, 10),
        // The person's own.
        unitAt(11, 10, person),
      ];

    peace(computer, person);

    expect(interactionRegistry.getByPlayers(person, computer)[0]).instanceof(
      Peace
    );
    expect(inside.map((unit) => unit.destroyed())).eql(inside.map(() => true));
    expect(outside.map((unit) => unit.destroyed())).eql(
      outside.map(() => false)
    );
    // Lost to no one.
    expect(announced.map(([unit]) => unit)).eql(inside);
    expect(announced.every(([, by]) => by === null)).true;
  });

  it('goes by who holds the square, where the game has borders (civ-clone/web-renderer#1972)', async (): Promise<void> => {
    const { another, cities, computer, peace, person, unitAt } = await setup(0),
      [ours, theirs] = cities.entries(),
      owners = new TileOwnerRegistry(),
      // 3 from the person's city, but on the person's land.
      far = unitAt(13, 10),
      // 1 from it, but on the other computer player's land.
      near = unitAt(11, 11),
      // 1 from it, on nobody's: as before.
      free = unitAt(11, 10);

    owners.claim(far.tile(), ours);
    owners.claim(near.tile(), theirs);

    expect(theirs.player()).equal(another);

    peace(computer, person);

    expect([far, near, free].map((unit) => unit.destroyed())).eql([
      true,
      false,
      true,
    ]);
  });

  it('counts none of them as a loss', async (): Promise<void> => {
    const { computer, peace, person, unitAt, unitLossRegistry } = await setup(
      0
    );

    unitAt(11, 10);

    peace(computer, person);

    expect(unitLossRegistry.length).equal(0);
  });

  it('does the same when the person made the offer', async (): Promise<void> => {
    const { computer, peace, person, unitAt } = await setup(0),
      unit = unitAt(11, 10);

    peace(person, computer);

    expect(unit.destroyed()).true;
  });

  it("does the same when the person's Senate signs the peace the person refused (civ-clone/web-renderer#133)", async (): Promise<void> => {
    const { computer, interactionRegistry, overruled, person, unitAt } =
        await setup(0),
      unit = unitAt(11, 10);

    overruled(computer, person);

    expect(interactionRegistry.getByPlayers(person, computer)[0]).instanceof(
      Peace
    );
    expect(unit.destroyed()).true;
  });

  it("leaves a unit nearer another player's city", async (): Promise<void> => {
    const { another, cityAt, computer, peace, person, unitAt } = await setup(0),
      // 2 from the person's city, and 1 from the other's.
      unit = unitAt(12, 10);

    cityAt(13, 10, another);

    peace(computer, person);

    expect(unit.destroyed()).false;
  });

  it('takes the first city found of two as near, as Civ1 does', async (): Promise<void> => {
    const { another, cityAt, computer, peace, person, unitAt } = await setup(0),
      // 2 from the person's city, founded first, and 2 from the other's.
      unit = unitAt(12, 10),
      // 2 from the person's second city, founded last, and 2 from the other's.
      later = unitAt(12, 16);

    cityAt(14, 10, another);
    cityAt(14, 16, another);
    cityAt(10, 16, person);

    peace(computer, person);

    expect([unit.destroyed(), later.destroyed()]).eql([true, false]);
  });

  it("leaves a unit in the computer player's own city, and ignores a city destroyed since", async (): Promise<void> => {
    const { another, cityAt, computer, peace, person, unitAt } = await setup(0),
      // In its own city, 2 from the person's.
      garrison = unitAt(12, 10),
      // 2 from the person's city, and 1 from where the other player's city stood.
      beside = unitAt(10, 12);

    cityAt(12, 10, computer);
    cityAt(10, 13, another).destroy();

    peace(computer, person);

    expect([garrison.destroyed(), beside.destroyed()]).eql([false, true]);
  });

  it("leaves another computer player's units", async (): Promise<void> => {
    const { another, computer, peace, person, unitAt } = await setup(0),
      theirs = unitAt(11, 10, another);

    peace(computer, person);

    expect(theirs.destroyed()).false;
  });

  [1, 4].forEach((level) =>
    it(`removes nothing at level ${level}`, async (): Promise<void> => {
      const { computer, peace, person, unitAt } = await setup(level),
        unit = unitAt(11, 10);

      peace(computer, person);

      expect(unit.destroyed()).false;
    })
  );

  it('removes nothing between two people, or two computer players', async (): Promise<void> => {
    const people = await setup(0, [0, 1]),
      unit = people.unitAt(11, 10);

    people.peace(people.computer, people.person);

    expect(unit.destroyed()).false;

    const computers = await setup(0, []),
      other = computers.unitAt(11, 10);

    computers.peace(computers.computer, computers.person);

    expect(other.destroyed()).false;
  });
});
