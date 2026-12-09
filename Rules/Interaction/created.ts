import Created from '@civ-clone/core-diplomacy/Rules/Interaction/Created';
import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Interaction from '@civ-clone/core-diplomacy/Interaction';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import { forgetFought } from '../../lib/warCall';

// A peace made clears what the two have fought, both ways (civd `relation_set`, `DIPLOMAC.C` ~251;
//  civ-clone/web-renderer#1788). A loaded game's peaces aren't made again: loading builds no interaction anew.
export const getRules = (dependencies: Dependencies): Created[] => [
  new Created(
    'civ1-diplomacy:interaction/created/peace-clears-fought',
    new Criterion(
      (interaction: Interaction): boolean => interaction instanceof Peace
    ),
    new Effect((interaction: Interaction): void => {
      const [player, other] = interaction.players();

      forgetFought(dependencies, player, other);
    })
  ),
];

export default getRules;
