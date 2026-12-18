import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Advance from '@civ-clone/core-science/Advance';
import ChoiceMeta from '@civ-clone/core-client/ChoiceMeta';
import Dependencies from './Dependencies';
import Player from '@civ-clone/core-player/Player';

export { recordTaken, takenBy } from '@civ-clone/base-diplomacy/lib/exchanged';

declare global {
  interface ChoiceMetaDataMap {
    'diplomacy.exchange-knowledge': typeof Advance;
  }
}

/** Asks `player` which of `advances` to learn, in the exchange of knowledge `accept` agrees to. */
export const pickAdvance = (
  dependencies: Dependencies,
  player: Player,
  advances: (typeof Advance)[],
  accept: Accept
): Promise<typeof Advance> =>
  dependencies.clientRegistry
    .getByPlayer(player)
    .chooseFromList(
      new ChoiceMeta(advances, 'diplomacy.exchange-knowledge', accept)
    );
