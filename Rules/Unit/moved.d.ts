import Moved from '@civ-clone/core-unit/Rules/Moved';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import { ContactDependencies } from '../../lib/contact';
export declare const getRules: (
  supplied?: ContactDependencies | InteractionRegistry,
  unitRegistry?: UnitRegistry
) => Moved[];
export default getRules;
