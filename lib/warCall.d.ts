import Dependencies from './Dependencies';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import WarCall from '../Records/WarCall';
import { WarCallTerms } from '@civ-clone/base-diplomacy/lib/meetingSteps';
/** Whether `fighter` has fought `foe` since it was last cleared. */
export declare const fought: (
  dependencies: Dependencies,
  fighter: Player,
  foe: Player
) => boolean;
/** A battle between the two: each has fought the other. Barbarians are never asked about, so not recorded. */
export declare const markFought: (
  dependencies: Dependencies,
  player: Player,
  other: Player
) => void;
/** Forgets that `fighter` fought `foe`, and that `foe` fought `fighter` too, unless `oneWay`. */
export declare const forgetFought: (
  dependencies: Dependencies,
  fighter: Player,
  foe: Player,
  oneWay?: boolean
) => void;
/** The calls `caller` has made that wait for an audience with `person` (any person, if not given). */
export declare const pendingCalls: (
  dependencies: Dependencies,
  caller: Player,
  person?: Player | null
) => WarCall[];
/**
 * At `caller`'s turn start: on its turn of the 32, the calls it makes, one to each person it has a reason to call,
 *  recorded to wait for its next audience with them. A call still waiting from 32 turns before is dropped, and what
 *  the caller has fought is cleared. Answers the persons called.
 */
export declare const callToWar: (
  dependencies: Dependencies,
  caller: Player
) => Player[];
/** The call made in `negotiation`, if it was one, as its record says. */
export declare const warCallIn: (
  dependencies: Dependencies,
  negotiation: Negotiation
) => WarCall | null;
/**
 * Whether `caller` has a call waiting for an audience with `person` that can still be made, as `warCallOf` would take
 *  it up: what the audience the caller asked for (`civ1-diplomacy:audience-due`) is held for. A client asks this as it
 *  holds that audience, so a call that has lapsed doesn't become an ordinary meeting off the clock. Not for a
 *  Diplomat's audience, which the person asked for and which takes up no call. Changes nothing.
 */
export declare const callDue: (
  dependencies: Dependencies,
  caller: Player,
  person: Player
) => boolean;
/**
 * The call `negotiation` is held for, if it's one: made before, or a call waiting for the leader's next audience with
 *  the person, which this one takes up. Not a Diplomat's audience, which the person asked for.
 */
export declare const warCallOf: (
  dependencies: Dependencies,
  negotiation: Negotiation
) => WarCall | null;
/** The gold offered with a call, once it's accepted: the caller pays as much of it as it has, and the person gets it all. */
export declare const payForCall: (
  dependencies: Dependencies,
  caller: Player,
  person: Player,
  gold: number
) => void;
/** What the meeting steps ask for a call (`MeetingStepRules.warCall`). */
export declare const warCallTerms: (
  dependencies: Dependencies,
  negotiation: Negotiation
) => WarCallTerms | null;
export default callToWar;
