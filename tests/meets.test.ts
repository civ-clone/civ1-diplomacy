import { Air, Land, Naval } from '@civ-clone/library-unit/Types';
import ClientRegistry from '@civ-clone/core-client/ClientRegistry';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Player from '@civ-clone/core-player/Player';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import Unit from '@civ-clone/core-unit/Unit';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import { expect } from 'chai';
import mayNegotiate from '@civ-clone/library-diplomacy/lib/mayNegotiate';
import {
  Babylonian,
  Egyptian,
  Greek,
  Roman,
} from '@civ-clone/civ1-civilization/Civilizations';
import mayNegotiateRules, {
  civilizationNumber,
} from '../Rules/Player/may-negotiate';
import meets from '../Rules/Unit/meets';
import playersMet, {
  playersAdded,
} from '@civ-clone/library-diplomacy/lib/playersMet';

class Warrior extends Land {}
class Settlers extends Land {}
class Fighter extends Air {}
class Trireme extends Naval {}

// A stand-in for a unit of `type`, owned by `player`, on a tile that is land or sea, beside `neighbours`.
const standIn = (
  type: typeof Unit,
  player: Player,
  land: boolean,
  neighbours: Tile[] = []
): Unit =>
  Object.assign(Object.create(type.prototype), {
    player: (): Player => player,
    tile: (): Tile =>
      ({
        isLand: (): boolean => land,
        getNeighbours: (): Tile[] => neighbours,
      } as unknown as Tile),
  });

describe('who a unit meets (civ-clone/web-renderer#1801)', (): void => {
  // A unit of `type` of ours, on land or not, beside one other player's unit on each of `beside`'s tiles.
  const setUp = (
    type: typeof Unit,
    land: boolean,
    beside: [typeof Unit, boolean][]
  ) => {
    const ruleRegistry = new RuleRegistry(),
      us = new Player(ruleRegistry),
      them = beside.map(() => new Player(ruleRegistry)),
      tiles = beside.map(() => ({} as Tile)),
      units = new Map(
        beside.map(([otherType, otherLand], index) => [
          tiles[index],
          [standIn(otherType, them[index], otherLand)],
        ])
      ),
      unitRegistry = {
        getByTile: (tile: Tile): Unit[] => units.get(tile) ?? [],
      } as unknown as UnitRegistry,
      unit = standIn(type, us, land, tiles);

    ruleRegistry.register(...meets({ ruleRegistry, unitRegistry }));

    return { ruleRegistry, them, unit, unitRegistry };
  };

  it('should be the owner of each unit beside it on land, a ship in a city included, but not an aircraft or a ship at sea', (): void => {
    const { ruleRegistry, them, unit, unitRegistry } = setUp(Warrior, true, [
      [Settlers, true],
      [Fighter, true],
      [Trireme, false],
      // On land: a ship in a city.
      [Trireme, true],
    ]);

    expect(playersMet(unit, unitRegistry, ruleRegistry)).to.eql([
      them[0],
      them[3],
    ]);
  });

  it('should be the same where it stands, before it has moved: units next to each other meet each turn', (): void => {
    const { ruleRegistry, them, unit } = setUp(Warrior, true, [
      [Settlers, true],
      [Fighter, true],
    ]);

    expect(playersAdded(unit, ruleRegistry)).to.eql([them[0]]);
  });

  it('should be nobody for a land unit carried at sea, an aircraft or a ship', (): void => {
    [
      setUp(Warrior, false, [[Settlers, true]]),
      setUp(Fighter, true, [[Settlers, true]]),
      setUp(Trireme, false, [[Settlers, true]]),
      // A ship in a city isn't a land unit either.
      setUp(Trireme, true, [[Settlers, true]]),
    ].forEach(({ ruleRegistry, unit, unitRegistry }) => {
      expect(playersMet(unit, unitRegistry, ruleRegistry)).to.eql([]);
      expect(playersAdded(unit, ruleRegistry)).to.eql([]);
    });
  });
});

describe('how often two computer players meet (civ-clone/web-renderer#1801)', (): void => {
  const setUp = () => {
    const ruleRegistry = new RuleRegistry(),
      interactionRegistry = new InteractionRegistry(),
      playerRegistry = new PlayerRegistry(),
      turn = new Turn(),
      players = [
        new Egyptian(),
        new Roman(),
        new Greek(),
        new Babylonian(),
      ].map((civilization) => {
        const player = new Player(ruleRegistry);

        player.setCivilization(civilization);

        return player;
      });

    playerRegistry.register(...players);

    ruleRegistry.register(
      ...mayNegotiateRules({
        clientRegistry: new ClientRegistry(),
        interactionRegistry,
        playerRegistry,
        turn,
      } as any)
    );

    const may = (a: Player, b: Player): boolean =>
        mayNegotiate(a, b, ruleRegistry, interactionRegistry, turn),
      // Meets on the current turn: a negotiation held then (a stand-in, as a `Negotiation` takes its turn from the
      //  game's).
      meet = (a: Player, b: Player): void => {
        const when = turn.value();

        interactionRegistry.register(
          Object.assign(Object.create(Negotiation.prototype), {
            players: (): Player[] => [a, b],
            when: (): number => when,
          })
        );
      },
      // The turns, from the current one, on which `a` and `b` may meet, out of the next `count`.
      mayOn = (a: Player, b: Player, count: number): number[] =>
        Array.from({ length: count }, (): number | null => {
          const value = turn.value(),
            answer = may(a, b) ? value : null;

          turn.increment();

          return answer;
        }).filter((value): value is number => value !== null);

    return {
      interactionRegistry,
      may,
      mayOn,
      meet,
      playerRegistry,
      players,
      ruleRegistry,
      turn,
    };
  };

  it('should be at first contact, then on one turn in four, the same turns for the two all game', (): void => {
    const { may, mayOn, meet, playerRegistry, players, turn } = setUp(),
      [first, a, b, c] = players,
      // The turns from `from`, of the next `count`, on which `x` and `y` may meet after first contact.
      expected = (x: Player, y: Player, from: number, count: number) =>
        Array.from({ length: count }, (_, index) => from + index).filter(
          (value) =>
            (civilizationNumber(x) + civilizationNumber(y) + value) % 4 === 0
        );

    expect(may(a, b)).to.be.true;

    meet(a, b);

    const ab = expected(a, b, 0, 12);

    expect(ab.length).to.equal(3);
    expect(mayOn(a, b, 12)).to.eql(ab);
    // Asked either way round.
    expect(mayOn(b, a, 4)).to.eql(expected(a, b, 12, 4));

    meet(a, c);
    // Not again on the turn they met.
    turn.increment();

    const ac = expected(a, c, turn.value(), 8);

    expect(mayOn(c, a, 8)).to.eql(ac);

    // The same turns once a player registered before them is out of the game.
    playerRegistry.unregister(first);

    const later = expected(a, b, turn.value(), 8);

    expect(later.length).to.equal(2);
    expect(mayOn(a, b, 8)).to.eql(later);
  });

  it('should be once in a turn, however many of their units meet', (): void => {
    const { may, meet, players, turn } = setUp(),
      [, a, b] = players;

    meet(a, b);

    while (!may(a, b)) {
      turn.increment();
    }

    expect(may(a, b)).to.be.true;

    meet(a, b);

    expect(may(a, b)).to.be.false;
    expect(may(b, a)).to.be.false;
  });

  it('should be never while either holds a Vendetta against the other, first contact included', (): void => {
    const { interactionRegistry, may, players, ruleRegistry } = setUp(),
      [, a, b, c] = players;

    interactionRegistry.register(
      new Vendetta(a, b, new Never(), ruleRegistry),
      new Vendetta(c, a, new Never(), ruleRegistry)
    );

    expect(may(a, b)).to.be.false;
    expect(may(b, a)).to.be.false;
    expect(may(a, c)).to.be.false;
    expect(may(b, c)).to.be.true;
  });
});
