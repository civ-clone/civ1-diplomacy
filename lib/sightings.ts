import City from '@civ-clone/core-city/City';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import PlayerWorldRegistry from '@civ-clone/core-player-world/PlayerWorldRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import makeSighting from '@civ-clone/base-diplomacy-interaction-contact/makeSighting';

export interface SightingDependencies {
  cityRegistry: CityRegistry;
  interactionRegistry: InteractionRegistry;
  playerWorldRegistry: PlayerWorldRegistry;
  ruleRegistry: RuleRegistry;
  turn: Turn;
}

export interface Sightings {
  // `player` has discovered `tile`: it learns of the holder and the founder of a city there.
  tileDiscovered: (tile: Tile, player: Player) => void;
  // `city` was founded or changed hands: every player that has discovered its tile learns of its holder and founder.
  cityAppeared: (city: City) => void;
}

/**
 * Having seen a city is how a player learns of a civilization it hasn't met: it may name them from then on
 *  (civ-clone/web-renderer#955). A `Sighting` keeps that, once each way, so it outlives a save. The founder counts as
 *  well as the holder, as a player that loses its last city still founded it. Barbarians are known to everyone, so
 *  none is kept for them.
 */
export const sightings = ({
  cityRegistry,
  interactionRegistry,
  playerWorldRegistry,
  ruleRegistry,
  turn,
}: SightingDependencies): Sightings => {
  const sees = (player: Player, city: City): void => {
    if (isBarbarian(player)) {
      return;
    }

    new Set([city.player(), city.originalPlayer()]).forEach(
      (other: Player): void => {
        if (other === player || isBarbarian(other)) {
          return;
        }

        makeSighting(interactionRegistry, player, other, ruleRegistry, turn);
      }
    );
  };

  return {
    tileDiscovered: (tile: Tile, player: Player): void => {
      const city = cityRegistry.getByTile(tile);

      if (city !== null) {
        sees(player, city);
      }
    },
    cityAppeared: (city: City): void =>
      playerWorldRegistry
        .entries()
        .forEach((playerWorld: PlayerWorld): void => {
          if (playerWorld.includes(city.tile())) {
            sees(playerWorld.player(), city);
          }
        }),
  };
};

export default sightings;
