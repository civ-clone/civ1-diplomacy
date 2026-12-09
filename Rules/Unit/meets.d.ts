import Dependencies from '../../lib/Dependencies';
import Meets from '@civ-clone/library-diplomacy/Rules/Unit/Meets';
import MeetsBeside from '@civ-clone/library-diplomacy/Rules/Unit/MeetsBeside';
export declare const getRules: (
  dependencies: Pick<Dependencies, 'ruleRegistry' | 'unitRegistry'>
) => (Meets | MeetsBeside)[];
export default getRules;
