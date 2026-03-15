import { forceType } from './force.js';

export function isObject(o) {
  return Object.prototype.toString.call(o) === '[object Object]';
}

export function getKeys(obj, prefix) {
  const keys = Object.keys(obj);
  prefix = prefix ? prefix + '.' : '';
  return keys.reduce(function (result, key) {
    if (isObject(obj[key])) {
      result = result.concat(getKeys(obj[key], prefix + key));
    } else {
      result.push(prefix + key);
    }
    return result;
  }, []);
}

function serializer(replacer, cycleReplacer) {
  const stack = [];
  const keys = [];

  if (cycleReplacer == null) {
    cycleReplacer = function (key, value) {
      if (stack[0] === value) return '[Circular ~]';
      return '[Circular ~.' + keys.slice(0, stack.indexOf(value)).join('.') + ']';
    };
  }

  return function (key, value) {
    if (stack.length > 0) {
      const thisPos = stack.indexOf(this);
      ~thisPos ? stack.splice(thisPos + 1) : stack.push(this);
      ~thisPos ? keys.splice(thisPos, Infinity, key) : keys.push(key);
      if (~stack.indexOf(value)) value = cycleReplacer.call(this, key, value);
    } else {
      stack.push(value);
    }

    return replacer == null ? value : replacer.call(this, key, value);
  };
}

export function stringify(obj, replacer, spaces, cycleReplacer) {
  return JSON.stringify(obj, serializer(replacer, cycleReplacer), spaces);
}

export function whitelist(obj, keys) {
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
    throw new Error('First argument must be an object');
  }

  if (!Array.isArray(keys)) {
    throw new Error('Second argument must be an array of strings');
  }

  const result = {};

  keys.forEach(function (key) {
    const keyParts = key.split('.');
    let currentObj = obj;
    let currentResult = result;

    for (let i = 0; i < keyParts.length; i++) {
      const part = keyParts[i];

      if (!(part in currentObj)) {
        break;
      }

      if (i === keyParts.length - 1) {
        currentResult[part] = currentObj[part];
      } else {
        currentObj = currentObj[part];
        currentResult[part] = currentResult[part] || {};
        currentResult = currentResult[part];
      }
    }
  });

  return result;
}

function getNestedValue(obj, keyString) {
  const keys = keyString.split('.');
  let currentValue = obj;

  for (const key of keys) {
    if (currentValue === undefined || currentValue === null) {
      return undefined;
    }
    currentValue = currentValue[key];
  }

  return currentValue;
}

function setNestedValue(obj, keyString, value) {
  const keys = keyString.split('.');
  let currentObject = obj;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];

    if (typeof currentObject[key] !== 'object' || currentObject[key] === null) {
      currentObject[key] = {};
    }

    currentObject = currentObject[key];
  }

  currentObject[keys[keys.length - 1]] = value;
}

function enforceValidTypes(value, types, def) {
  const isValidType = types.some(function (type) {
    if (type === 'any') return true;
    return typeof value === type || (type === 'array' && Array.isArray(value));
  });

  if (types.length === 1 && types[0] !== 'any') {
    return isValidType ? value : forceType(value, types[0]);
  }

  return isValidType ? value : def;
}

function enforceMinMax(value, min, max) {
  const isNumber = typeof value === 'number';
  const isString = typeof value === 'string';

  if (min !== undefined) {
    if (isNumber && value < min) {
      return min;
    }
  }

  if (max !== undefined) {
    if (isNumber && value > max) {
      return max;
    } else if (isString && value.length > max) {
      return value.slice(0, max);
    } else if (Array.isArray(value) && value.length > max) {
      return value.slice(0, max);
    }
  }

  return value;
}

export function defaults(user, schema) {
  const updatedSettings = {};
  const alreadyDone = [];

  getKeys(schema).forEach(function (key) {
    const pathMinusLast = key.split('.').slice(0, -1).join('.');

    if (alreadyDone.indexOf(pathMinusLast) !== -1) {
      return;
    }

    const userSetting = getNestedValue(user, pathMinusLast);
    let schemaDefault = getNestedValue(schema, pathMinusLast);
    let workingValue;

    if (!schemaDefault || typeof schemaDefault === 'undefined') {
      schemaDefault = {
        default: getNestedValue(schema, key),
      };
    }

    schemaDefault.types = schemaDefault.types || ['any'];
    schemaDefault.value = typeof schemaDefault.value === 'undefined' ? undefined : schemaDefault.value;
    schemaDefault.default = typeof schemaDefault.default === 'undefined' ? undefined : schemaDefault.default;
    schemaDefault.min = schemaDefault.min || 0;
    schemaDefault.max = schemaDefault.max || Infinity;

    const shouldExecute = !schemaDefault.types.includes('any') && !schemaDefault.types.includes('function');

    if (typeof schemaDefault.value === 'function' && shouldExecute) {
      schemaDefault.value = schemaDefault.value();
    }
    if (typeof schemaDefault.default === 'function' && shouldExecute) {
      schemaDefault.default = schemaDefault.default();
    }

    if (typeof userSetting === 'undefined') {
      workingValue = schemaDefault.default;
    } else {
      workingValue = userSetting;
    }

    workingValue = enforceValidTypes(workingValue, schemaDefault.types, schemaDefault.default);
    workingValue = enforceMinMax(workingValue, schemaDefault.min, schemaDefault.max);

    if (typeof schemaDefault.value !== 'undefined') {
      workingValue = schemaDefault.value;
    }

    setNestedValue(updatedSettings, pathMinusLast, workingValue);
    alreadyDone.push(pathMinusLast);
  });

  return updatedSettings;
}
