import City from '@civ-clone/core-city/City';
import Dependencies from '../../lib/Dependencies';
import Detonated from '@civ-clone/base-unit-action-nuclear-attack/Rules/Detonated';
import Effect from '@civ-clone/core-rule/Effect';
import High from '@civ-clone/core-rule/Priorities/High';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import { hasVendetta } from '@civ-clone/library-diplomacy/lib/holds';

// Everyone who loses units to a nuclear strike holds it against the player who launched it (v474.05's Vendetta flag,
//  civd `BATTLE.C` `atom()`: `treaties[the_enemy][pl] |= 0x88` for each of the nine squares whose stack is destroyed).
//  A city whose units are spared (`sparesUnits`: SDI Defense there) gives its units' owners no grudge, and a city with
//  no units in it gives its owner none either, though it still loses half its size. Early, while the victims are still
//  there to be found.
export const getRules = (
  dependencies: Dependencies,
  sparesUnits: (city: City) => boolean = (): boolean => false
): Detonated[] => [
  new Detonated(
    'civ1-diplomacy:unit/detonated/vendetta',
    new High(),
    new Effect((unit: Unit, tile: Tile): void => {
      const attacker = unit.player(),
        victims = new Set<Player>(
          [tile, ...tile.getNeighbours()]
            .filter((areaTile: Tile): boolean => {
              const city = dependencies.cityRegistry.getByTile(areaTile);

              return city === null || !sparesUnits(city);
            })
            .flatMap((areaTile: Tile) =>
              dependencies.unitRegistry
                .getByTile(areaTile)
                .map((victim: Unit) => victim.player())
            )
        );

      victims.delete(attacker);

      victims.forEach((victim: Player) => {
        if (!hasVendetta(victim, attacker, dependencies.interactionRegistry)) {
          dependencies.interactionRegistry.register(
            new Vendetta(
              victim,
              attacker,
              new Never(),
              dependencies.ruleRegistry
            )
          );
        }
      });
    })
  ),
];

export default getRules;
