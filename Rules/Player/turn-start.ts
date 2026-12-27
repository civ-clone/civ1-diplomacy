import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import { Engine } from '@civ-clone/core-engine/Engine';
import callToWar from '../../lib/warCall';
import contactMaker from '../../lib/contact';
import dropShamPeace from '@civ-clone/base-diplomacy/lib/shamPeace';

// A computer player keeping a peace it means to break drops it, without a word, one turn in three (OpenCivOne
//  `Segment_2517.cs` ~L120-135: flag 0x100 becomes 0x200, and its next attack is a sneak attack). The treaty goes
//  unannounced, as it's being dropped (`isDroppingShamPeace`, asked by `Rules/Declaration/expired`), and the sham stays
//  to mark that next battle as a sneak attack (`Rules/Unit/defeated`).
export const getRules = (
  dependencies: Dependencies,
  random: () => number,
  engine: Engine | null = null
): TurnStart[] => [
  // Each of a civilization's units looks round as its turn starts, and makes contact with whoever is beside it, as
  //  v474.05's do (civd `CONTROL.C` ~91): units that stand side by side make contact without either moving
  //  (civ-clone/web-renderer#1811).
  new TurnStart(
    'civ1-diplomacy:player/turn-start/contact',
    new Effect((player: Player): void =>
      contactMaker(dependencies).lookRoundAll(player)
    )
  ),
  new TurnStart(
    'civ1-diplomacy:player/turn-start/drop-sham-peace',
    new Effect((player: Player): void =>
      dropShamPeace(dependencies, player, random, 1 / 3)
    )
  ),
  // On its turn of the 32, a computer player may call a person to join its war, and asks for an audience to say so
  //  (`lib/warCall`; civd `DIPLOMAC.C` ~66; civ-clone/web-renderer#1788).
  new TurnStart(
    'civ1-diplomacy:player/turn-start/call-to-war',
    new Effect((player: Player): void =>
      callToWar(dependencies, player).forEach((person: Player): void => {
        engine?.emit('civ1-diplomacy:audience-due', player, person);
      })
    )
  ),
];

export default getRules;
