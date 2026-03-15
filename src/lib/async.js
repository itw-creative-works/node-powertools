import { arrayify } from './array.js';
import { random } from './random.js';

export function wait(min, max, options) {
  return new Promise(function (resolve) {
    let timeout = (typeof max === 'undefined' || max < 1)
      ? min
      : random(min, max, options);

    timeout = timeout || 0;

    setTimeout(function () {
      return resolve(timeout);
    }, timeout);
  });
}

export function poll(fn, options) {
  options = options || {};
  options.interval = options.interval || 100;

  const endTime = Number(new Date()) + (options.timeout || 2000);
  const isAsync = fn.constructor.name === 'AsyncFunction';
  let index = 0;

  return new Promise(function (resolve, reject) {
    const p = function () {
      const attempt = function (result) {
        if (result) {
          return resolve();
        }

        if (Number(new Date()) < endTime || options.timeout < 1) {
          index++;
          return setTimeout(p, options.interval);
        }

        return reject(new Error('Timed out for ' + fn + ': ' + arguments));
      };

      if (!isAsync) {
        attempt(fn(index));
      } else {
        fn(index).then(attempt);
      }
    };

    p();
  });
}

export function getPromiseState(promise) {
  const util = require('util');

  if (!(typeof promise === 'object' && typeof promise.then === 'function')) {
    throw new TypeError('Expected a promise, got ' + typeof promise);
  }

  const inspectedString = util.inspect(promise, {
    depth: 0,
    showProxy: false,
    maxStringLength: 0,
    breakLength: Number.POSITIVE_INFINITY,
  });

  if (inspectedString.startsWith('Promise { <pending>')) {
    return 'pending';
  }

  if (inspectedString.startsWith('Promise { <rejected>')) {
    return 'rejected';
  }

  return 'resolved';
}

export function waitForPendingPromises(promises, options) {
  return new Promise(function (resolve, reject) {
    promises = arrayify(promises);

    options = options || {};
    options.max = typeof options.max === 'undefined' ? 10 : options.max;
    options.timeout = typeof options.timeout === 'undefined' ? 60000 : options.timeout;

    poll(function () {
      const pending = promises.filter(function (promise) {
        return getPromiseState(promise) === 'pending';
      });

      if (pending.length >= options.max) {
        return false;
      }

      return true;
    }, { interval: 100, timeout: options.timeout })
    .then(resolve)
    .catch(function () {
      return reject(new Error('Timed out waiting for pending promises to finish'));
    });
  });
}

export function iterate(array, callback) {
  return array.reduce(function (promise, item, index) {
    return promise.then(function () { return callback(item, index, array); });
  }, Promise.resolve());
}

class FunctionQueue {
  constructor(options) {
    options = options || {};
    options.delay = typeof options.delay === 'undefined' ? 0 : options.delay;
    options.concurrency = typeof options.concurrency === 'undefined' ? 1 : options.concurrency;
    this.options = options;
    this.list = [];
    this.active = 0;
  }

  add(fn) {
    return new Promise((resolve, reject) => {
      this.list.push({ function: fn, resolve, reject });
      this.process();
    });
  }

  process() {
    if (this.active >= this.options.concurrency || !this.list.length) {
      return;
    }

    this.active++;
    const current = this.list.shift();

    const _process = () => {
      current.function()
        .then((result) => current.resolve(result))
        .catch((e) => current.reject(e))
        .finally(() => {
          this.active--;
          this.process();
        });
    };

    if (this.options.delay) {
      setTimeout(_process, this.options.delay);
    } else {
      _process();
    }

    // Fill up to concurrency
    this.process();
  }
}

export function queue(options) {
  return new FunctionQueue(options);
}
