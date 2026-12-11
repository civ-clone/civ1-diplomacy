import {
  Fortress,
  Railroad,
  Road,
} from '@civ-clone/civ1-world/TileImprovements';
import Built from '@civ-clone/core-tile-improvement/Rules/Built';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Tile from '@civ-clone/core-world/Tile';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import contactMaker, { ContactDependencies } from '../../lib/contact';

// Settlers that finish a road, a railroad or a fortress look round, and make contact at once, as v474.05's do (civd
//  `CONTROL.C` ~463 and ~490, civ-clone/web-renderer#1812). Every unit on the square looks: they're all one player's,
//  and they stand beside the same squares.
export const getRules = (dependencies: ContactDependencies): Built[] => [
  new Built(
    'civ1-diplomacy:tile-improvement/built/contact',
    new Criterion(
      (tile: Tile, improvement: TileImprovement): boolean =>
        improvement instanceof Road ||
        improvement instanceof Railroad ||
        improvement instanceof Fortress
    ),
    new Effect((tile: Tile): void =>
      dependencies.unitRegistry
        .getByTile(tile)
        .forEach(contactMaker(dependencies).lookRound)
    )
  ),
];

export default getRules;
