import City from '@civ-clone/core-city/City';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Player from '@civ-clone/core-player/Player';
import PlayerWorldRegistry from '@civ-clone/core-player-world/PlayerWorldRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Turn from '@civ-clone/core-turn-based-game/Turn';
export interface SightingDependencies {
  cityRegistry: CityRegistry;
  interactionRegistry: InteractionRegistry;
  playerWorldRegistry: PlayerWorldRegistry;
  ruleRegistry: RuleRegistry;
  turn: Turn;
}
export interface Sightings {
  tileDiscovered: (tile: Tile, player: Player) => void;
  cityAppeared: (city: City) => void;
}
/**
 * Having seen a city is how a player learns of a civilization it hasn't met: it may name them from then on
 *  (civ-clone/web-renderer#955). A `Sighting` keeps that, once each way, so it outlives a save. The founder counts as
 *  well as the holder, as a player that loses its last city still founded it. Barbarians are known to everyone, so
 *  none is kept for them.
 */
export declare const sightings: ({
  cityRegistry,
  interactionRegistry,
  playerWorldRegistry,
  ruleRegistry,
  turn,
}: SightingDependencies) => Sightings;
export default sightings;
