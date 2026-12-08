import Dependencies from './Dependencies';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';

// A Diplomat's "Meet with King" (civd `DIPLOMAT.C` ~203: `leader_audience(target_civ, x, y, 1)`, the only call with
//  `mode` 1; civ-clone/web-renderer#1746). The talks are opened by the Diplomat's owner's client once its move is
//  over, as any meeting's are, so nothing about the negotiation says how it came about: the request is noted here
//  when the Diplomat asks (`Rules/Unit/leader-met`), and the next meeting of the two that turn is the audience.
//
// Not saved: the talks follow the request at once, and a request never taken up is forgotten when the turn is over.

type Request = { asker: Player; host: Player; turn: number };

const requests = new WeakMap<object, Request[]>(),
  audiences = new WeakMap<Negotiation, boolean>();

const pending = (dependencies: Dependencies): Request[] => {
  const turn = dependencies.turn.value(),
    current = (requests.get(dependencies.interactionRegistry) ?? []).filter(
      (request: Request): boolean => request.turn === turn
    );

  requests.set(dependencies.interactionRegistry, current);

  return current;
};

/** `asker`'s Diplomat has asked to meet `host`'s leader. Asked twice before the talks, it is still one audience. */
export const audienceAsked = (
  dependencies: Dependencies,
  asker: Player,
  host: Player
): void => {
  const current = pending(dependencies);

  if (
    current.some(
      (request: Request): boolean =>
        request.asker === asker && request.host === host
    )
  ) {
    return;
  }

  current.push({ asker, host, turn: dependencies.turn.value() });
};

/**
 * Whether `negotiation`, a meeting the computer player leads, is the audience the other player's Diplomat asked for.
 *  Settled the first time it's asked of a negotiation, which takes the request up, and the same from then on.
 */
export const diplomatAudience = (
  dependencies: Dependencies,
  negotiation: Negotiation
): boolean => {
  const known = audiences.get(negotiation);

  if (known !== undefined) {
    return known;
  }

  const [host, asker] = negotiation.players(),
    current = pending(dependencies),
    index = current.findIndex(
      (request: Request): boolean =>
        request.asker === asker && request.host === host
    );

  if (index !== -1) {
    current.splice(index, 1);
  }

  audiences.set(negotiation, index !== -1);

  return index !== -1;
};

export default diplomatAudience;
