function isObject(o) {
  return Object.prototype.toString.call(o) === '[object Object]';
}

function forceString(input) {
  if (typeof input === 'string') {
    return input;
  } else if (typeof input === 'undefined' || input == null || isNaN(input)) {
    return '';
  }
  return input + '';
}

function forceNumber(input) {
  if (typeof input === 'number' && !isNaN(input)) {
    return input;
  } else if (typeof input === 'string') {
    const n = parseFloat(input);
    return isNaN(n) ? 1 : n;
  } else if (typeof input === 'undefined' || input == null) {
    return 0;
  } else if (typeof input === 'object') {
    if (Array.isArray(input)) {
      return input.length;
    } else if (isNaN(input) && typeof input === 'number') {
      return 0;
    }
    return Object.keys(input).length;
  } else if (input === false) {
    return 0;
  } else if (input === true) {
    return 1;
  }
  return 0;
}

function forceBoolean(input) {
  if (input === 'true') {
    return true;
  } else if (input === 'false' || input === '0') {
    return false;
  } else if (typeof input === 'object') {
    let length;
    if (Array.isArray(input)) {
      length = input.length;
    } else if (isNaN(input) && typeof input === 'number') {
      length = 0;
    } else if (input == null) {
      length = 0;
    } else {
      length = Object.keys(input).length;
    }
    return length !== 0;
  }
  return !!input;
}

function forceArray(input, options) {
  options = options || {};
  let result = input;

  if (typeof result === 'undefined' || result == null) {
    return [];
  } else if (!Array.isArray(result)) {
    result = typeof result === 'string' ? result : (result + '');
    result = result.split(',');
  }

  for (let i = 0, l = result.length; i < l; i++) {
    if (options.trim !== false && typeof result[i] === 'string') {
      result[i] = result[i].trim();
    }
    if (options.force === 'string' && typeof result[i] !== 'string') {
      result[i] = forceString(result[i]);
    } else if (options.force === 'number' && typeof result[i] !== 'number') {
      result[i] = forceNumber(result[i]);
    } else if (options.force === 'boolean' && typeof result[i] !== 'boolean') {
      result[i] = forceBoolean(result[i]);
    }
  }

  return result.filter(function (item) {
    return item !== '' && typeof item !== 'undefined';
  });
}

export function forceType(input, type, options) {
  if (type === 'string') {
    return forceString(input);
  } else if (type === 'number') {
    return forceNumber(input);
  } else if (type === 'boolean') {
    return forceBoolean(input);
  } else if (type === 'array') {
    return forceArray(input, options);
  } else if (type === 'undefined') {
    return undefined;
  }
}

export function force(input, type, options) {
  return forceType(input, type, options);
}
