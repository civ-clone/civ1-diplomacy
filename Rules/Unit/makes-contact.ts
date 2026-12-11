import { CONTACT_ON_LAND_RULE } from '../../RuleIds';
import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import { Land } from '@civ-clone/library-unit/Types';
import MakesContact from './MakesContact';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import { neighboursMet } from '@civ-clone/library-diplomacy/lib/playersMet';

// Who a unit makes contact with in v474.05: the players it meets beside it (`Rules/Unit/meets`), as contact is made
//  only where they meet (civd `DIPLOMAC.C` `diplomacy_event`, called only from `UNITS.C` `unit_sight` ~150). So only a
//  land unit on land, with a unit beside it on land that isn't an aircraft: a ship or an aircraft makes no contact, nor
//  does a unit beside a city with no units in it (civ-clone/web-renderer#1811). So a `MeetsBeside` rule that keeps two
//  players from meeting keeps them from making contact here too.
export const getRules = (
  dependencies: Pick<Dependencies, 'ruleRegistry' | 'unitRegistry'>
): MakesContact[] => [
  new MakesContact(
    CONTACT_ON_LAND_RULE,
    // `neighboursMet` asks the same of each neighbour: this saves the asking for a ship or an aircraft.
    new Criterion(
      (unit: Unit): boolean => unit instanceof Land && unit.tile().isLand()
    ),
    new Effect((unit: Unit): Player[] =>
      neighboursMet(unit, dependencies.unitRegistry, dependencies.ruleRegistry)
    )
  ),
];

export default getRules;
