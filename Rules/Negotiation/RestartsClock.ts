import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Rule from '@civ-clone/core-rule/Rule';

// Whether a meeting held sets the meeting clock to its turn (`lib/clock`, civ-clone/web-renderer#1797). Every answer
//  must be true; with none, every meeting does.
export class RestartsClock extends Rule<[Negotiation], boolean> {}

export default RestartsClock;
