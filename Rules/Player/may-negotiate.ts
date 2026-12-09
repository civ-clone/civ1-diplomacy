import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import MayNegotiate from '@civ-clone/library-diplomacy/Rules/Player/MayNegotiate';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import hasVendetta from '@civ-clone/library-diplomacy/lib/holds';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { lastNegotiated } from '@civ-clone/library-diplomacy/lib/mayNegotiate';

// A number for `player`'s civilization that holds all game, in place of v474.05's slot: a player's place in the player
//  registry would move as players before it are defeated. Only how the numbers of two players add up, four apart,
//  matters: which turns in four they meet on.
export const civilizationNumber = (player: Player): number =>
  Array.from(player.civilization().sourceClass().name).reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0
  );

// How often players meet in v474.05:
// - a computer player and the human, 16 turns after they last met, or 32 after a treaty was signed (OpenCivOne
//  `Segment_2517.cs` L760-790 against `ContactPlayerCountdown`, which signing a treaty sets 16 turns ahead);
// - two computer players at first contact, then on one turn in four, the same turns for the two all game (civd
//  `DIPLOMAC.C` `diplomacy_event`: `(a + b + turn_tick) & 3`, from the two civilizations' slots, here
//  `civilizationNumber`), and once in a turn however many of their units meet; never while either holds a Vendetta
//  against the other, first contact included (civ-clone/web-renderer#1801).
export const getRules = (dependencies: Dependencies): MayNegotiate[] => {
  const humanInvolved = (player: Player, other: Player): boolean =>
    isHuman(player, dependencies.clientRegistry) ||
    isHuman(other, dependencies.clientRegistry);

  return [
    // Barbarians can't be talked to (civ-clone/web-renderer#169). A rule that answers no, rather than a criterion on
    //  the two below: with no rule applying, `mayNegotiate` falls back to its default spacing and says yes.
    new MayNegotiate(
      'civ1-diplomacy:player/may-negotiate/not-the-barbarians',
      new Criterion(
        (player: Player, other: Player): boolean =>
          isBarbarian(player) || isBarbarian(other)
      ),
      new Effect((): boolean => false)
    ),
    new MayNegotiate(
      'civ1-diplomacy:player/may-negotiate/with-the-human',
      new Criterion(humanInvolved),
      new Effect((player: Player, other: Player): boolean => {
        const last = lastNegotiated(
          player,
          other,
          dependencies.interactionRegistry
        );

        if (last === null) {
          return true;
        }

        const treatySince = dependencies.interactionRegistry
          .getByPlayers(player, other)
          .some(
            (interaction) =>
              interaction instanceof Peace && interaction.when() >= last
          );

        return dependencies.turn.value() - last >= (treatySince ? 32 : 16);
      })
    ),
    new MayNegotiate(
      'civ1-diplomacy:player/may-negotiate/computer-players',
      new Criterion(
        (player: Player, other: Player): boolean =>
          !humanInvolved(player, other)
      ),
      new Effect((player: Player, other: Player): boolean => {
        if (
          hasVendetta(player, other, dependencies.interactionRegistry) ||
          hasVendetta(other, player, dependencies.interactionRegistry)
        ) {
          return false;
        }

        const last = lastNegotiated(
          player,
          other,
          dependencies.interactionRegistry
        );

        if (last === null) {
          return true;
        }

        const turn = dependencies.turn.value();

        return (
          last !== turn &&
          (civilizationNumber(player) + civilizationNumber(other) + turn) %
            4 ===
            0
        );
      })
    ),
  ];
};

export default getRules;
