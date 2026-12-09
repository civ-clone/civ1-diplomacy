import { Air, Land } from '@civ-clone/library-unit/Types';
import { MEETS_NEIGHBOURS_RULE, MEETS_ON_LAND_RULE } from '../../RuleIds';
import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Meets from '@civ-clone/library-diplomacy/Rules/Unit/Meets';
import MeetsBeside from '@civ-clone/library-diplomacy/Rules/Unit/MeetsBeside';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import { neighboursMet } from '@civ-clone/library-diplomacy/lib/playersMet';

// Who a unit meets in v474.05 (civd `UNITS.C` `unit_sight`, the only caller of `diplomacy_event`):
// - only a land unit on land, and only the owner of a unit beside it on land that isn't an aircraft (~150): a ship
//  in a city counts, as the city is on land, and a ship at sea, an aircraft, or a land unit carried past on a ship
//  meets no one. v474.05 looks only at the unit on top of the stack beside it; here any unit in the stack that is on
//  land and isn't an aircraft is met;
// - not only after a move, but each turn, by every one of a civilization's units, fortified or not (`CONTROL.C` ~90,
//  before a fortified or sentried unit is skipped): units that stand next to each other meet again whenever the two
//  may talk (`Rules/Player/may-negotiate`), without either moving (civ-clone/web-renderer#1801).
export const getRules = (
  dependencies: Pick<Dependencies, 'ruleRegistry' | 'unitRegistry'>
): (Meets | MeetsBeside)[] => [
  new MeetsBeside(
    MEETS_ON_LAND_RULE,
    new Effect(
      (unit: Unit, other: Unit): boolean =>
        unit instanceof Land &&
        unit.tile().isLand() &&
        !(other instanceof Air) &&
        other.tile().isLand()
    )
  ),
  new Meets(
    MEETS_NEIGHBOURS_RULE,
    new Criterion((unit: Unit): boolean => unit instanceof Land),
    new Effect((unit: Unit): Player[] =>
      neighboursMet(unit, dependencies.unitRegistry, dependencies.ruleRegistry)
    )
  ),
];

export default getRules;
