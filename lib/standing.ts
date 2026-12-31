import { BoldnessScale } from '@civ-clone/base-leader-personality/Scales';
import { Democracy, Republic } from '@civ-clone/civ1-government/Governments';
import {
  cityCount,
  governedBy,
  rankFromTop,
  unitCount,
} from '@civ-clone/base-diplomacy/lib/standing';
import Dependencies from './Dependencies';
import Detonates from '@civ-clone/base-unit-trait-detonates/Detonates';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import {
  ownPlace,
  roundedPlace,
  roundedPlayerPlace,
} from '@civ-clone/base-leader-personality/lib/playerPlace';
import { AggressionScale } from '@civ-clone/core-civilization/LeaderScale';

// v474.05 keeps what a player has on each continent (OpenCivOne `AIEngine.cs` L44-81), `base-diplomacy`'s `Presence`.
//  Its fields are named the other way round, `Attack` holding the defence and `Defense` the attack; these hold what
//  they say. A civilization is at war with another when they've met (v474.05's `Contact` flag) and have no peace
//  treaty.
export type { Presence } from '@civ-clone/base-diplomacy/lib/standing';
export {
  atPeace,
  atWar,
  cityCount,
  gold,
  haveMet,
  landMassesOf,
  power,
  presence,
  presenceOn,
  rankedFirst,
} from '@civ-clone/base-diplomacy/lib/standing';

// v474.05 counts its Nuclear units: here, those that `Detonates`.
export const nukes = (dependencies: Dependencies, player: Player): number =>
  unitCount(dependencies, player, (unit: Unit) => unit.hasTrait(Detonates));

// The leader's Mood in v474.05 (`NationDefinition.cs`): 1 Aggressive, −1 Friendly, 0 otherwise. Read as how bold the
//  leader is, which goes by its aggression until a player is given a place of its own there (civ-clone/web-renderer#2361).
export const mood = (dependencies: Dependencies, player: Player): number =>
  roundedPlayerPlace(dependencies.traitRegistry, player, BoldnessScale);

// How many of v474.05's steps of mood a place of a player's own is worth to `daring`, and the cities it takes to be bold
//  by more than one of them.
const DARING_STEPS = 4,
  DARING_CITIES = 3;

// The mood by which a computer player chooses war or peace with another it meets (`wouldGoToWar`). v474.05's leaders
//  move that by one step. A player with a place of its own, on how bold it is or on its aggression, which that follows,
//  moves it by up to four, in whole steps, as civ2-diplomacy's do for a place on how bold it is. Over 16 measured games,
//  a step each way took its wars only from 3.4 to 4.1 (civ-clone/web-renderer#2361).
//
// It's bold by one step at most until it has three cities: four steps have it at war with nearly everyone it meets, and
//  over 32 measured games such a leader was wiped out in 16, all but 3 of them having founded a single city.
export const daring = (dependencies: Dependencies, player: Player): number => {
  const own =
    ownPlace(player, BoldnessScale) ?? ownPlace(player, AggressionScale);

  if (own === null) {
    return mood(dependencies, player);
  }

  const steps = roundedPlace(own * DARING_STEPS);

  return cityCount(dependencies, player) < DARING_CITIES
    ? Math.min(steps, 1)
    : steps;
};

export const republican = (
  dependencies: Dependencies,
  player: Player
): boolean => governedBy(dependencies, player, Republic, Democracy);

// v474.05's `Ranking`: 7 for the highest score, then down by one, never below 0.
export const ranking = (dependencies: Dependencies, player: Player): number =>
  rankFromTop(dependencies, player, 7);
