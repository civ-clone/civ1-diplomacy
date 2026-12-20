import { Engine } from '@civ-clone/core-engine/Engine';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Dependencies from '../../lib/Dependencies';
export declare const getRules: (
  dependencies: Dependencies,
  engine?: Pick<Engine, 'emit'>
) => Defeated[];
export default getRules;
