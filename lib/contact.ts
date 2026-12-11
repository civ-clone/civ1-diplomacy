import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Dependencies from './Dependencies';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import MakesContact from '../Rules/Unit/MakesContact';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';

export type ContactDependencies = Pick<
  Dependencies,
  | 'cityRegistry'
  | 'interactionRegistry'
  | 'playerRegistry'
  | 'ruleRegistry'
  | 'turn'
  | 'unitRegistry'
>;

export interface ContactMaker {
  // `unit`'s player makes contact with each player the rules have `unit` make contact with where it stands
  //  (`MakesContact`), once per pair. Barbarians make contact with no one (civ-clone/web-renderer#169).
  lookRound: (unit: Unit) => void;
  // Each of `player`'s units looks round, as v474.05 has each of a civilization's units do as its turn starts (civd
  //  `CONTROL.C` ~91). Nothing is asked once the player has met every other player with a unit or a city.
  lookRoundAll: (player: Player) => void;
}

// One record of who has met for each game, shared by every rule that makes contact with the same registries.
const makers = new WeakMap<
  InteractionRegistry,
  { dependencies: ContactDependencies; maker: ContactMaker }
>();

const sameRegistries = (
  one: ContactDependencies,
  other: ContactDependencies
): boolean =>
  one.cityRegistry === other.cityRegistry &&
  one.playerRegistry === other.playerRegistry &&
  one.ruleRegistry === other.ruleRegistry &&
  one.turn === other.turn &&
  one.unitRegistry === other.unitRegistry;

// Contact made by a unit where it stands, for the rules that have a unit look round: after a move, when it's made, as
//  its player's turn starts, and when Settlers finish a road or a fortress (civ-clone/web-renderer#1811, #1812).
export const contactMaker = (
  dependencies: ContactDependencies
): ContactMaker => {
  const known = makers.get(dependencies.interactionRegistry);

  if (known && sameRegistries(known.dependencies, dependencies)) {
    return known.maker;
  }

  // The players each player has a `Contact` with, filled in from the registry the first time a pair is asked about.
  //  One is all "having met" needs: a late game held tens of thousands when every step added one, each slowing every
  //  search of the registry (civ-clone/web-renderer#377).
  const met = new WeakMap<Player, WeakSet<Player>>(),
    metOf = (player: Player): WeakSet<Player> => {
      if (!met.has(player)) {
        met.set(player, new WeakSet());
      }

      return met.get(player)!;
    },
    inContact = (player: Player, other: Player): boolean => {
      if (metOf(player).has(other)) {
        return true;
      }

      const found = dependencies.interactionRegistry
        .getByPlayers(player, other)
        .some((interaction): boolean => interaction instanceof Contact);

      if (found) {
        metOf(player).add(other);
        metOf(other).add(player);
      }

      return found;
    },
    lookRound = (unit: Unit): void => {
      const player = unit.player();

      if (isBarbarian(player)) {
        return;
      }

      new Set(
        dependencies.ruleRegistry.process(MakesContact, unit).flat()
      ).forEach((other: Player): void => {
        if (
          other === player ||
          isBarbarian(other) ||
          inContact(player, other)
        ) {
          return;
        }

        dependencies.interactionRegistry.register(
          new Contact(
            player,
            other,
            dependencies.ruleRegistry,
            dependencies.turn
          )
        );
        metOf(player).add(other);
        metOf(other).add(player);
      });
    },
    // Whether there is anyone left for `player` to meet: another player, not a barbarian, with a unit or a city.
    leftToMeet = (player: Player): boolean =>
      dependencies.playerRegistry
        .entries()
        .some(
          (other: Player): boolean =>
            other !== player &&
            !isBarbarian(other) &&
            !inContact(player, other) &&
            (dependencies.unitRegistry.getByPlayer(other).length > 0 ||
              dependencies.cityRegistry.getByPlayer(other).length > 0)
        ),
    maker: ContactMaker = {
      lookRound,
      lookRoundAll: (player: Player): void => {
        if (isBarbarian(player) || !leftToMeet(player)) {
          return;
        }

        dependencies.unitRegistry.getByPlayer(player).forEach(lookRound);
      },
    };

  makers.set(dependencies.interactionRegistry, { dependencies, maker });

  return maker;
};

export default contactMaker;
