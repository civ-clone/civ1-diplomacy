import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import Criterion from '@civ-clone/core-rule/Criterion';
import Declaration from '@civ-clone/core-diplomacy/Declaration';
import Effect from '@civ-clone/core-rule/Effect';
import Expired from '@civ-clone/core-diplomacy/Rules/Declaration/Expired';
import Player from '@civ-clone/core-player/Player';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import { isDroppingShamPeace } from '@civ-clone/base-diplomacy/lib/shamPeace';

export const getRules = (engine: Engine = engineInstance): Expired[] => [
  new Expired(
    'civ1-diplomacy:declaration/expired/announce',
    // A peace dropped by a player that only pretended to keep it ends unannounced (`Rules/Player/turn-start`), as
    //  does the pretence itself, and a grudge forgotten when its holder's government changes. A peace that ends any
    //  other way, even with a pretence standing, is announced (civ-clone/web-renderer#2285).
    new Criterion(
      (declaration: Declaration): boolean =>
        !(declaration instanceof ShamPeace) &&
        !(declaration instanceof Vendetta) &&
        !isDroppingShamPeace(declaration)
    ),
    // `by` is the player who ended it, if one did (civ-clone/web-renderer#641): whoever breaks a treaty isn't told
    //  they've been attacked.
    new Effect((declaration: Declaration, by: Player | null = null) => {
      engine.emit('diplomacy:declaration-expired', declaration, by);

      declaration
        .players()
        .forEach((player) =>
          engine.emit('player:declaration-expired', player, declaration, by)
        );
    })
  ),
];

export default getRules;
