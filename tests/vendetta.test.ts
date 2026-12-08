import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import Changed from '@civ-clone/core-government/Rules/Changed';
import City from '@civ-clone/core-city/City';
import Dependencies from '../lib/Dependencies';
import Detonated from '@civ-clone/base-unit-action-nuclear-attack/Rules/Detonated';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import detonated from '../Rules/Unit/detonated';
import expired from '../Rules/Declaration/expired';
import { expect } from 'chai';
import position from './lib/position';
import resolved from '../Rules/Proposal/resolved';
import governmentChanged from '../Rules/Player/government-changed';
import { hasVendetta } from '@civ-clone/library-diplomacy/lib/holds';

describe('Vendetta', (): void => {
  it('should be dropped by its holder when the holder changes government, and by nobody else', (): void => {
    const ruleRegistry = new RuleRegistry(),
      interactionRegistry = new InteractionRegistry(),
      [changer, other, third] = [0, 1, 2].map(() => new Player(ruleRegistry)),
      announced: unknown[] = [];

    ruleRegistry.register(
      ...governmentChanged({ interactionRegistry } as unknown as Dependencies),
      ...expired(
        { emit: (...args: unknown[]) => announced.push(args) } as never,
        interactionRegistry
      )
    );

    interactionRegistry.register(
      new Vendetta(changer, other, new Never(), ruleRegistry),
      new Vendetta(changer, third, new Never(), ruleRegistry),
      new Vendetta(other, changer, new Never(), ruleRegistry),
      new Vendetta(third, other, new Never(), ruleRegistry)
    );

    ruleRegistry.process(Changed, changer, {} as never);

    expect(hasVendetta(changer, other, interactionRegistry)).false;
    expect(hasVendetta(changer, third, interactionRegistry)).false;
    expect(hasVendetta(other, changer, interactionRegistry)).true;
    expect(hasVendetta(third, other, interactionRegistry)).true;
    // Nobody is told: the original says nothing when a grudge is forgotten.
    expect(announced).to.deep.equal([]);
  });

  it('should be held for a nuclear strike by those who lose units to it, not by the owner of an empty city or of units a city spares', (): void => {
    const ruleRegistry = new RuleRegistry(),
      interactionRegistry = new InteractionRegistry(),
      [attacker, bystander, emptyCityOwner, shielded] = [0, 1, 2, 3].map(
        () => new Player(ruleRegistry)
      ),
      tiles = Array.from({ length: 4 }, () => ({} as Tile)),
      [target, field, emptyCityTile, shieldedCityTile] = tiles,
      unitOn = (player: Player, tile: Tile) =>
        ({ player: () => player, tile: () => tile } as unknown as Unit),
      units = [
        unitOn(attacker, target),
        unitOn(bystander, field),
        unitOn(shielded, shieldedCityTile),
      ],
      cities = [
        { player: () => emptyCityOwner, tile: () => emptyCityTile },
        { player: () => shielded, tile: () => shieldedCityTile },
      ] as unknown as City[],
      dependencies = {
        cityRegistry: {
          getByTile: (tile: Tile) =>
            cities.find((city) => city.tile() === tile) ?? null,
        },
        interactionRegistry,
        ruleRegistry,
        unitRegistry: {
          getByTile: (tile: Tile) =>
            units.filter((unit) => unit.tile() === tile),
        },
      } as unknown as Dependencies;

    Object.assign(target, { getNeighbours: () => tiles.slice(1) });

    ruleRegistry.register(
      ...detonated(dependencies, (city: City) => city === cities[1])
    );

    ruleRegistry.process(Detonated, unitOn(attacker, target), target);

    expect(hasVendetta(bystander, attacker, interactionRegistry)).true;
    expect(hasVendetta(emptyCityOwner, attacker, interactionRegistry)).false;
    expect(hasVendetta(shielded, attacker, interactionRegistry)).false;
    expect(hasVendetta(attacker, attacker, interactionRegistry)).false;

    // A second strike adds no second grudge.
    ruleRegistry.process(Detonated, unitOn(attacker, target), target);

    expect(
      interactionRegistry
        .entries()
        .filter((interaction) => interaction instanceof Vendetta)
    ).length(1);
  });

  it("should be held once, by the civilization whose treaty was cancelled at a leader's request, and again once dropped", async (): Promise<void> => {
    const { dependencies, interactionRegistry, players, ruleRegistry } =
        position([{}, { human: true }, {}]),
      [computer, person, enemy] = players,
      negotiation = new Negotiation(computer, person, ruleRegistry),
      rule = resolved(dependencies, () => 0.9).find(
        (rule) => rule.id() === 'civ1-diplomacy:proposal/resolved/cancel-treaty'
      )!,
      cancel = async (): Promise<void> => {
        const proposal = new CancelTreaty(
          enemy,
          computer,
          negotiation,
          ruleRegistry
        );

        await rule.process(
          new Accept(person, proposal, ruleRegistry),
          proposal
        );
      },
      held = (): Vendetta[] =>
        interactionRegistry
          .entries()
          .filter(
            (interaction): interaction is Vendetta =>
              interaction instanceof Vendetta && interaction.active()
          );

    await cancel();
    await cancel();

    expect(held()).length(1);
    expect(held()[0].holder()).equal(enemy);
    expect(held()[0].against()).equal(person);

    held()[0].expire();
    await cancel();

    expect(held()).length(1);
  });
});
