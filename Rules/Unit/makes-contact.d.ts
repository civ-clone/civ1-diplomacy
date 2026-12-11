import Dependencies from '../../lib/Dependencies';
import MakesContact from './MakesContact';
export declare const getRules: (
  dependencies: Pick<Dependencies, 'ruleRegistry' | 'unitRegistry'>
) => MakesContact[];
export default getRules;
