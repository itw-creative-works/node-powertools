import { random, chance } from './lib/random.js';
import { arrayify, uniquify } from './lib/array.js';
import { force } from './lib/force.js';
import { getKeys, isObject, stringify, whitelist, defaults } from './lib/object.js';
import { escape, regexify, template, hyphenate } from './lib/string.js';
import { wait, poll, getPromiseState, waitForPendingPromises, iterate, queue } from './lib/async.js';
import { execute } from './lib/execute.js';
import { timestamp } from './lib/timestamp.js';
import { parseProxy } from './lib/proxy.js';

const Powertools = {
  random,
  chance,
  arrayify,
  uniquify,
  force,
  getKeys,
  isObject,
  stringify,
  whitelist,
  defaults,
  escape,
  regexify,
  template,
  hyphenate,
  wait,
  poll,
  getPromiseState,
  waitForPendingPromises,
  iterate,
  queue,
  execute,
  timestamp,
  parseProxy,
};

if (typeof window !== 'undefined') {
  window.Powertools = Powertools;
}

export default Powertools;
export { Powertools };
