import Changed from '@civ-clone/core-government/Rules/Changed';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';

// A civilization whose government changes drops every grudge it holds (civd `DIPLOMAC.C` `set_government()`:
//  `treaties[civ][t] &= ~8` for every `t` when the government differs from the old one, Anarchy starting and ending
//  included). The grudges others hold against it stay. `Changed` runs for every government set, the same one set
//  again included: that happens to a new player (its first, then a civil war's rebels given the empire's), who holds
//  no grudge yet, and to a revolution that ends where it began, which drops them in v474.05 too.
export const getRules = (dependencies: Dependencies): Changed[] => [
  new Changed(
    'civ1-diplomacy:player/government-changed/forget-vendettas',
    new Effect((player: Player): void =>
      dependencies.interactionRegistry
        .getByPlayer(player)
        .filter(
          (interaction): interaction is Vendetta =>
            interaction instanceof Vendetta &&
            interaction.active() &&
            interaction.holder() === player
        )
        .forEach((vendetta: Vendetta): void => vendetta.expire())
    )
  ),
];

export default getRules;
