const pkg = require('../package.json');
const assert = require('assert');

describe(`${pkg.name} v${pkg.version}`, () => {
  const powertools = require('../dist/index.js');

  // ── queue ──────────────────────────────────────────────────────────
  describe('queue', () => {
    it('should process queued functions in order', async () => {
      const queue = powertools.queue();
      const results = [];

      await Promise.all([
        queue.add(() => new Promise((resolve) => {
          setTimeout(() => { results.push('first'); resolve(); }, 100);
        })),
        queue.add(() => new Promise((resolve) => {
          setTimeout(() => { results.push('second'); resolve(); }, 50);
        })),
      ]);

      assert.deepStrictEqual(results, ['first', 'second']);
    });

    it('should resolve with the return value', async () => {
      const queue = powertools.queue();
      const result = await queue.add(() => Promise.resolve('hello'));
      assert.strictEqual(result, 'hello');
    });

    it('should reject when a queued function throws', async () => {
      const queue = powertools.queue();
      await assert.rejects(
        queue.add(() => Promise.reject(new Error('fail'))),
        /fail/,
      );
    });

    it('should support delay between executions', async () => {
      const queue = powertools.queue({ delay: 50 });
      const start = Date.now();
      await queue.add(() => Promise.resolve());
      const elapsed = Date.now() - start;
      assert.ok(elapsed >= 40, `Expected >= 40ms delay, got ${elapsed}ms`);
    });

    it('should run tasks concurrently up to concurrency limit', async () => {
      const queue = powertools.queue({ concurrency: 3 });
      let maxActive = 0;
      let active = 0;

      const tasks = Array.from({ length: 10 }, () =>
        queue.add(() => new Promise((resolve) => {
          active++;
          maxActive = Math.max(maxActive, active);
          setTimeout(() => { active--; resolve(); }, 50);
        })),
      );

      await Promise.all(tasks);
      assert.strictEqual(maxActive, 3);
    });

    it('should still process all tasks with concurrency', async () => {
      const queue = powertools.queue({ concurrency: 5 });
      const results = [];

      const tasks = Array.from({ length: 20 }, (_, i) =>
        queue.add(() => new Promise((resolve) => {
          results.push(i);
          resolve(i);
        })),
      );

      const values = await Promise.all(tasks);
      assert.strictEqual(values.length, 20);
      assert.strictEqual(results.length, 20);
    });

    it('should default to concurrency 1 (serial)', async () => {
      const queue = powertools.queue();
      let maxActive = 0;
      let active = 0;

      const tasks = Array.from({ length: 5 }, () =>
        queue.add(() => new Promise((resolve) => {
          active++;
          maxActive = Math.max(maxActive, active);
          setTimeout(() => { active--; resolve(); }, 20);
        })),
      );

      await Promise.all(tasks);
      assert.strictEqual(maxActive, 1);
    });
  });

  // ── random ─────────────────────────────────────────────────────────
  describe('random', () => {
    it('should return a number within range (0, 10)', () => {
      const result = powertools.random(0, 10);
      assert.ok(result >= 0 && result <= 10);
    });

    it('should return a number within negative range (-10, 0)', () => {
      const result = powertools.random(-10, 0);
      assert.ok(result >= -10 && result <= 0);
    });

    it('should handle reversed range (-10, -20)', () => {
      const result = powertools.random(-10, -20);
      assert.ok(result >= -20 && result <= -10);
    });

    it('should return a number within mixed range (-10, 10)', () => {
      const result = powertools.random(-10, 10);
      assert.ok(result >= -10 && result <= 10);
    });

    it('should return a random element from an array', () => {
      assert.ok(['a', 'b', 'c'].includes(powertools.random(['a', 'b', 'c'])));
    });

    it('should return exact value when min === max', () => {
      assert.strictEqual(powertools.random(0, 0), 0);
    });
  });

  // ── chance ─────────────────────────────────────────────────────────
  describe('chance', () => {
    it('should return false for probability 0', () => {
      assert.strictEqual(powertools.chance(0), false);
    });

    it('should return true for probability 1', () => {
      assert.strictEqual(powertools.chance(1), true);
    });

    it('should return a boolean for probability 0.5', () => {
      assert.strictEqual(typeof powertools.chance(0.5), 'boolean');
    });

    it('should return true for probability >= 1', () => {
      assert.strictEqual(powertools.chance(100), true);
    });
  });

  // ── arrayify ───────────────────────────────────────────────────────
  describe('arrayify', () => {
    it('should wrap a non-array value', () => {
      assert.deepStrictEqual(powertools.arrayify(1), [1]);
    });

    it('should return an array unchanged', () => {
      assert.deepStrictEqual(powertools.arrayify([1, 2]), [1, 2]);
    });
  });

  // ── uniquify ───────────────────────────────────────────────────────
  describe('uniquify', () => {
    it('should remove duplicate primitives', () => {
      assert.deepStrictEqual(powertools.uniquify([1, 2, 2, 3]), [1, 2, 3]);
    });

    it('should remove duplicate objects', () => {
      assert.deepStrictEqual(powertools.uniquify([{id: 1}, {id: 1}, {id: 2}]), [{id: 1}, {id: 2}]);
    });
  });

  // ── getKeys ────────────────────────────────────────────────────────
  describe('getKeys', () => {
    it('should return flat keys', () => {
      assert.deepStrictEqual(powertools.getKeys({name: 'ian'}), ['name']);
    });

    it('should return nested keys with dot notation', () => {
      assert.deepStrictEqual(
        powertools.getKeys({name: 'ian', favorites: {color: 'red'}}),
        ['name', 'favorites.color'],
      );
    });

    it('should return empty array for empty object', () => {
      assert.deepStrictEqual(powertools.getKeys({}), []);
    });
  });

  // ── isObject ───────────────────────────────────────────────────────
  describe('isObject', () => {
    it('should return true for plain objects', () => {
      assert.strictEqual(powertools.isObject({}), true);
    });

    it('should return false for null', () => {
      assert.strictEqual(powertools.isObject(null), false);
    });

    it('should return false for arrays', () => {
      assert.strictEqual(powertools.isObject([]), false);
    });
  });

  // ── stringify ──────────────────────────────────────────────────────
  describe('stringify', () => {
    it('should stringify a simple object', () => {
      assert.strictEqual(powertools.stringify({a: 1}), '{"a":1}');
    });

    it('should handle circular references', () => {
      const obj = {name: 'test'};
      obj.self = obj;
      assert.strictEqual(powertools.stringify(obj), '{"name":"test","self":"[Circular ~]"}');
    });
  });

  // ── force ──────────────────────────────────────────────────────────
  describe('force', () => {
    describe('string', () => {
      it('should pass through strings', () => {
        assert.strictEqual(powertools.force('hello', 'string'), 'hello');
      });

      it('should convert boolean true to "true"', () => {
        assert.strictEqual(powertools.force(true, 'string'), 'true');
      });

      it('should convert boolean false to "false"', () => {
        assert.strictEqual(powertools.force(false, 'string'), 'false');
      });

      it('should convert numbers to strings', () => {
        assert.strictEqual(powertools.force(1, 'string'), '1');
        assert.strictEqual(powertools.force(0, 'string'), '0');
      });

      it('should return empty string for non-stringifiable values', () => {
        assert.strictEqual(powertools.force({}, 'string'), '');
        assert.strictEqual(powertools.force([], 'string'), '');
        assert.strictEqual(powertools.force(undefined, 'string'), '');
        assert.strictEqual(powertools.force(null, 'string'), '');
        assert.strictEqual(powertools.force(NaN, 'string'), '');
      });
    });

    describe('number', () => {
      it('should pass through numbers', () => {
        assert.strictEqual(powertools.force(0, 'number'), 0);
        assert.strictEqual(powertools.force(1, 'number'), 1);
      });

      it('should parse numeric strings', () => {
        assert.strictEqual(powertools.force('1', 'number'), 1);
        assert.strictEqual(powertools.force('0', 'number'), 0);
        assert.strictEqual(powertools.force('1.234', 'number'), 1.234);
      });

      it('should return 1 for non-numeric strings', () => {
        assert.strictEqual(powertools.force('a random string', 'number'), 1);
      });

      it('should convert booleans to 0/1', () => {
        assert.strictEqual(powertools.force(true, 'number'), 1);
        assert.strictEqual(powertools.force(false, 'number'), 0);
      });

      it('should return length for objects and arrays', () => {
        assert.strictEqual(powertools.force({}, 'number'), 0);
        assert.strictEqual(powertools.force({key: 'value'}, 'number'), 1);
        assert.strictEqual(powertools.force([], 'number'), 0);
        assert.strictEqual(powertools.force(['item'], 'number'), 1);
      });

      it('should return 0 for null/undefined/NaN', () => {
        assert.strictEqual(powertools.force(undefined, 'number'), 0);
        assert.strictEqual(powertools.force(null, 'number'), 0);
        assert.strictEqual(powertools.force(NaN, 'number'), 0);
      });
    });

    describe('boolean', () => {
      it('should pass through booleans', () => {
        assert.strictEqual(powertools.force(true, 'boolean'), true);
        assert.strictEqual(powertools.force(false, 'boolean'), false);
      });

      it('should parse boolean strings', () => {
        assert.strictEqual(powertools.force('true', 'boolean'), true);
        assert.strictEqual(powertools.force('false', 'boolean'), false);
        assert.strictEqual(powertools.force('0', 'boolean'), false);
      });

      it('should convert numbers to booleans', () => {
        assert.strictEqual(powertools.force(1, 'boolean'), true);
        assert.strictEqual(powertools.force(0, 'boolean'), false);
        assert.strictEqual(powertools.force(-1, 'boolean'), true);
      });

      it('should check length for objects and arrays', () => {
        assert.strictEqual(powertools.force({}, 'boolean'), false);
        assert.strictEqual(powertools.force({key: 'value'}, 'boolean'), true);
        assert.strictEqual(powertools.force([], 'boolean'), false);
        assert.strictEqual(powertools.force(['item'], 'boolean'), true);
      });

      it('should return false for null/undefined', () => {
        assert.strictEqual(powertools.force(undefined, 'boolean'), false);
        assert.strictEqual(powertools.force(null, 'boolean'), false);
      });
    });

    describe('array', () => {
      it('should pass through arrays', () => {
        assert.deepStrictEqual(powertools.force([1, 2, 3], 'array'), [1, 2, 3]);
      });

      it('should split comma-separated strings', () => {
        assert.deepStrictEqual(powertools.force('1,2,3', 'array'), ['1', '2', '3']);
      });

      it('should trim whitespace by default', () => {
        assert.deepStrictEqual(powertools.force('1, 2, 3', 'array'), ['1', '2', '3']);
      });

      it('should force element types with options.force', () => {
        assert.deepStrictEqual(powertools.force('1, 2, 3', 'array', {force: 'number'}), [1, 2, 3]);
        assert.deepStrictEqual(powertools.force('true,false,true', 'array', {force: 'boolean'}), [true, false, true]);
      });

      it('should wrap non-array values', () => {
        assert.deepStrictEqual(powertools.force(true, 'array', {force: 'boolean'}), [true]);
        assert.deepStrictEqual(powertools.force(false, 'array', {force: 'boolean'}), [false]);
      });

      it('should return empty array for empty/null/undefined', () => {
        assert.deepStrictEqual(powertools.force('', 'array'), []);
        assert.deepStrictEqual(powertools.force(undefined, 'array'), []);
        assert.deepStrictEqual(powertools.force(null, 'array'), []);
      });
    });
  });

  // ── template ───────────────────────────────────────────────────────
  describe('template', () => {
    it('should replace a single key', () => {
      assert.strictEqual(
        powertools.template('My favorite color is {color}', {color: 'purple'}),
        'My favorite color is purple',
      );
    });

    it('should replace nested keys', () => {
      assert.strictEqual(
        powertools.template('My favorite color is {ian.color}', {ian: {color: 'purple'}}),
        'My favorite color is purple',
      );
    });

    it('should stringify object values', () => {
      assert.strictEqual(
        powertools.template('Expanded: {settings}', {settings: {color: 'purple'}}),
        'Expanded: {"color":"purple"}',
      );
    });

    it('should handle whitespace in brackets', () => {
      assert.strictEqual(
        powertools.template('{color}, { color }, {   color }', {color: 'purple'}),
        'purple, purple, purple',
      );
    });

    it('should escape HTML when option is set', () => {
      assert.strictEqual(
        powertools.template('{color}', {color: '<b>purple</b>'}, {escape: true}),
        '&lt;b&gt;purple&lt;/b&gt;',
      );
    });

    it('should support custom brackets', () => {
      assert.strictEqual(
        powertools.template('{{color}}', {color: 'purple'}, {brackets: ['{{', '}}']}),
        'purple',
      );
      assert.strictEqual(
        powertools.template('A+color+A', {color: 'purple'}, {brackets: ['A+', '+A']}),
        'purple',
      );
    });
  });

  // ── defaults ───────────────────────────────────────────────────────
  describe('defaults', () => {
    const schema = {
      basic: {
        name: { types: ['string'], default: '', max: 10 },
        preference: { types: ['string', 'undefined'], default: undefined },
        time: { types: ['string'], default: () => '2999-01-01T00:00:00.000Z' },
        stats: {
          level: { types: ['number'], default: 1, min: 1, max: 10 },
          admin: { types: ['boolean'], default: false, value: false },
        },
      },
      premium: {
        name: { types: ['string'], default: '', max: 10 },
        preference: { types: ['string', 'undefined'], default: undefined },
        time: { types: ['string'], value: () => '2999-01-01T00:00:00.000Z' },
        stats: {
          level: { types: ['number'], default: 1, min: 1, max: 10 },
        },
      },
    };

    it('should fill in unset values with defaults', () => {
      const result = powertools.defaults({}, schema.basic);
      assert.strictEqual(result.name, '');
      assert.strictEqual(result.stats.level, 1);
      assert.strictEqual(result.stats.admin, false);
    });

    it('should remove keys not defined in schema', () => {
      const result = powertools.defaults({name: 'John', unacceptable: {value: 'test'}}, schema.basic);
      assert.ok(!result.hasOwnProperty('unacceptable'));
    });

    it('should allow undefined as a valid type', () => {
      const result = powertools.defaults({}, schema.basic);
      assert.strictEqual(result.preference, undefined);
    });

    it('should coerce invalid types', () => {
      const result = powertools.defaults({name: 123, stats: {level: 'invalid'}}, schema.basic);
      assert.strictEqual(result.name, '123');
      assert.strictEqual(result.stats.level, 1);
    });

    it('should enforce type coercion for single-type fields', () => {
      const result = powertools.defaults({stats: {level: '3'}}, schema.basic);
      assert.strictEqual(typeof result.stats.level, 'number');
      assert.strictEqual(result.stats.level, 3);
    });

    it('should enforce min and max constraints', () => {
      const result = powertools.defaults({name: 'John but too long', stats: {level: 50}}, schema.basic);
      assert.strictEqual(result.stats.level, 10);
      assert.strictEqual(result.name, 'John but t');
    });

    it('should enforce forced value regardless of input', () => {
      const result = powertools.defaults({stats: {admin: true}}, schema.basic);
      assert.strictEqual(result.stats.admin, false);
    });

    it('should handle nested properties and strip unknown keys', () => {
      const result = powertools.defaults({name: 'John', stats: {level: 10, invalid: 'test'}}, schema.premium);
      assert.strictEqual(result.name, 'John');
      assert.strictEqual(result.stats.level, 10);
      assert.ok(!result.stats.hasOwnProperty('invalid'));
    });

    it('should execute function values', () => {
      const result = powertools.defaults({time: '2999-01-01T00:00:00.000Z'}, schema.premium);
      assert.strictEqual(result.time, '2999-01-01T00:00:00.000Z');
    });
  });

  // ── execute ────────────────────────────────────────────────────────
  describe('execute', () => {
    it('should execute a command with log: true (stdio inherit)', async () => {
      const result = await powertools.execute('echo Hello, World!', {log: true});
      assert.strictEqual(result, '');
    });

    it('should capture output with log: false', async () => {
      const result = await powertools.execute('echo Hello, World!', {log: false});
      assert.strictEqual(result.trim(), 'Hello, World!');
    });

    it('should reject for invalid commands', async () => {
      await assert.rejects(powertools.execute('invalidcommand', {log: false}));
    });
  });

  // ── whitelist ──────────────────────────────────────────────────────
  describe('whitelist', () => {
    it('should filter top-level keys', () => {
      assert.deepStrictEqual(powertools.whitelist({a: 1, b: 2, c: 3}, ['a', 'c']), {a: 1, c: 3});
    });

    it('should filter nested keys with dot notation', () => {
      const obj = {a: {x: 1, y: 2}, b: {z: 3}, c: 4};
      assert.deepStrictEqual(powertools.whitelist(obj, ['a.x', 'b.z']), {a: {x: 1}, b: {z: 3}});
    });

    it('should return empty object when no keys match', () => {
      assert.deepStrictEqual(powertools.whitelist({a: 1}, ['x']), {});
    });

    it('should handle empty input object', () => {
      assert.deepStrictEqual(powertools.whitelist({}, ['a']), {});
    });

    it('should throw if first argument is not an object', () => {
      assert.throws(() => powertools.whitelist(null, ['a']), /First argument must be an object/);
    });

    it('should throw if second argument is not an array', () => {
      assert.throws(() => powertools.whitelist({a: 1}, 'a'), /Second argument must be an array of strings/);
    });

    it('should return empty object for empty keys array', () => {
      assert.deepStrictEqual(powertools.whitelist({a: 1}, []), {});
    });
  });

  // ── hyphenate ──────────────────────────────────────────────────────
  describe('hyphenate', () => {
    it('should hyphenate a basic string', () => {
      assert.strictEqual(powertools.hyphenate('Hello World'), 'hello-world');
    });

    it('should preserve case when lowercase is false', () => {
      assert.strictEqual(powertools.hyphenate('Hello World', {lowercase: false}), 'Hello-World');
    });

    it('should remove non-alphanumeric characters by default', () => {
      assert.strictEqual(powertools.hyphenate('Hello, World!'), 'hello-world');
    });

    it('should keep non-alphanumeric characters when option is false', () => {
      assert.strictEqual(powertools.hyphenate('Hello, World!', {removeNonAlphanumeric: false}), 'hello,-world!');
    });

    it('should handle empty strings', () => {
      assert.strictEqual(powertools.hyphenate(''), '');
    });
  });

  // ── parseProxy ─────────────────────────────────────────────────────
  describe('parseProxy', () => {
    it('should parse a basic proxy without protocol', () => {
      const result = powertools.parseProxy('1.1.1.1:1111');
      assert.deepStrictEqual(result.toJSON(), {
        protocol: 'http', username: null, password: null,
        host: '1.1.1.1', port: '1111', valid: true,
      });
    });

    it('should parse a proxy with protocol', () => {
      const result = powertools.parseProxy('http://1.1.1.1:1111');
      assert.strictEqual(result.protocol, 'http');
      assert.strictEqual(result.valid, true);
    });

    it('should parse SOCKS4 proxies', () => {
      const result = powertools.parseProxy('socks4://1.1.1.1:1111');
      assert.strictEqual(result.protocol, 'socks4');
      assert.strictEqual(result.valid, true);
    });

    it('should parse proxy with credentials', () => {
      const result = powertools.parseProxy('username:password@1.1.1.1:1111');
      assert.strictEqual(result.username, 'username');
      assert.strictEqual(result.password, 'password');
      assert.strictEqual(result.valid, true);
    });

    it('should convert https to http', () => {
      const result = powertools.parseProxy('https://1.1.1.1:1111');
      assert.strictEqual(result.toString(), 'http://1.1.1.1:1111');
    });

    it('should toString() with auth', () => {
      const result = powertools.parseProxy('http://user:pass@1.1.1.1:1111');
      assert.strictEqual(result.toString(), 'http://user:pass@1.1.1.1:1111');
    });

    it('should toString() without auth', () => {
      const result = powertools.parseProxy('http://user:pass@1.1.1.1:1111');
      assert.strictEqual(result.toString({auth: false}), 'http://1.1.1.1:1111');
    });

    it('should mark invalid proxy as invalid', () => {
      const result = powertools.parseProxy('invalidproxy');
      assert.strictEqual(result.valid, false);
      assert.strictEqual(result.toString(), '[Invalid Proxy]');
    });

    it('should handle empty string', () => {
      const result = powertools.parseProxy('');
      assert.strictEqual(result.valid, false);
      assert.strictEqual(result.host, null);
    });
  });

  // ── getPromiseState ────────────────────────────────────────────────
  describe('getPromiseState', () => {
    it('should return "pending" for unresolved promises', () => {
      assert.strictEqual(powertools.getPromiseState(new Promise(() => {})), 'pending');
    });

    it('should return "resolved" for resolved promises', () => {
      assert.strictEqual(powertools.getPromiseState(Promise.resolve('done')), 'resolved');
    });

    it('should return "rejected" for rejected promises', () => {
      assert.strictEqual(powertools.getPromiseState(Promise.reject('fail')), 'rejected');
    });

    it('should throw for non-promise input', () => {
      assert.throws(() => powertools.getPromiseState());
    });
  });

  // ── poll ───────────────────────────────────────────────────────────
  describe('poll', () => {
    it('should resolve when condition is met', async () => {
      await powertools.poll((index) => index === 3, {interval: 100, timeout: 500});
    });

    it('should reject on timeout', async () => {
      await assert.rejects(
        powertools.poll((index) => index === 10, {interval: 100, timeout: 500}),
      );
    });

    it('should resolve immediately if condition is true on first try', async () => {
      await powertools.poll((index) => index === 0, {interval: 100, timeout: 500});
    });

    it('should work with async functions', async () => {
      await powertools.poll(async (index) => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return index === 3;
      }, {interval: 100, timeout: 1000});
    });

    it('should reject async functions on timeout', async () => {
      await assert.rejects(
        powertools.poll(async (index) => {
          await new Promise((resolve) => setTimeout(resolve, 50));
          return index === 10;
        }, {interval: 100, timeout: 500}),
      );
    });
  });

  // ── wait ───────────────────────────────────────────────────────────
  describe('wait', () => {
    it('should wait for the specified duration', async () => {
      const start = Date.now();
      await powertools.wait(100);
      assert.ok(Date.now() - start >= 90);
    });

    it('should resolve with the timeout value', async () => {
      const result = await powertools.wait(50);
      assert.strictEqual(result, 50);
    });
  });

  // ── waitForPendingPromises ─────────────────────────────────────────
  describe('waitForPendingPromises', () => {
    it('should resolve when promises complete', async () => {
      const promises = [powertools.wait(100), powertools.wait(100)];
      await powertools.waitForPendingPromises(promises, {max: 2, timeout: 1000});
    });

    it('should reject when promises never complete', async () => {
      const promises = [new Promise(() => {}), new Promise(() => {})];
      await assert.rejects(
        powertools.waitForPendingPromises(promises, {max: 2, timeout: 1000}),
      );
    });
  });

  // ── iterate ────────────────────────────────────────────────────────
  describe('iterate', () => {
    it('should process items sequentially', async () => {
      const results = [];
      await powertools.iterate([1, 2, 3], async (item) => {
        results.push(item);
      });
      assert.deepStrictEqual(results, [1, 2, 3]);
    });

    it('should pass index and array to callback', async () => {
      const indices = [];
      await powertools.iterate(['a', 'b'], async (item, index, array) => {
        indices.push(index);
        assert.strictEqual(array.length, 2);
      });
      assert.deepStrictEqual(indices, [0, 1]);
    });
  });

  // ── timestamp ──────────────────────────────────────────────────────
  describe('timestamp', () => {
    it('should return ISO string by default', () => {
      const result = powertools.timestamp(new Date('2999-12-31T00:00:00Z'));
      assert.strictEqual(result, '2999-12-31T00:00:00.000Z');
    });

    it('should return unix timestamp', () => {
      const result = powertools.timestamp(new Date('2999-12-31T00:00:00Z'), {output: 'unix'});
      assert.strictEqual(typeof result, 'number');
    });

    it('should return Date object', () => {
      const result = powertools.timestamp(new Date(), {output: 'date'});
      assert.ok(result instanceof Date);
    });

    it('should parse unix timestamp input', () => {
      const result = powertools.timestamp(1, {output: 'string'});
      assert.strictEqual(result, '1970-01-01T00:00:01.000Z');
    });

    it('should return current time when no input', () => {
      const result = powertools.timestamp();
      assert.strictEqual(typeof result, 'string');
      assert.ok(result.includes('T'));
    });
  });

  // ── escape ─────────────────────────────────────────────────────────
  describe('escape', () => {
    it('should escape regex special characters', () => {
      assert.strictEqual(powertools.escape('.*+?'), '\\.\\*\\+\\?');
    });

    it('should pass through normal characters', () => {
      assert.strictEqual(powertools.escape('abc'), 'abc');
    });
  });

  // ── regexify ───────────────────────────────────────────────────────
  describe('regexify', () => {
    it('should convert string to RegExp', () => {
      const result = powertools.regexify('/test/i');
      assert.ok(result instanceof RegExp);
      assert.strictEqual(result.flags, 'i');
    });

    it('should return RegExp unchanged', () => {
      const regex = /test/g;
      assert.strictEqual(powertools.regexify(regex), regex);
    });
  });
});
