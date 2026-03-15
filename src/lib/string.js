import { isBrowser } from './utilities.js';

export function escape(s) {
  return (s + '').replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

export function regexify(regex) {
  if (typeof regex === 'string') {
    const flags = regex.replace(/.*\/([gimy]*)$/, '$1');
    const pattern = regex.replace(new RegExp('^/(.*?)/' + flags + '$'), '$1');
    return new RegExp(pattern, flags);
  }
  return regex;
}

function escapeHTML(str) {
  return str.replace(/[<>&"']/g, function (m) {
    switch (m) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case '"':
        return '&quot;';
      case "'":
        return '&#039;';
      default:
        return m;
    }
  });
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

export function template(input, settings, options) {
  if (typeof input !== 'string') {
    throw new Error('No string provided');
  }

  options = options || {};
  options.escape = typeof options.escape === 'undefined'
    ? isBrowser()
    : options.escape;
  options.brackets = options.brackets || ['{', '}'];

  if (!Array.isArray(options.brackets) || options.brackets.length !== 2) {
    throw new Error('Invalid brackets.');
  }

  const openBracket = options.brackets[0];
  const closeBracket = options.brackets[1];
  const regex = new RegExp(escape(openBracket) + '\\s*([\\w\\s\\.]*)\\s*' + escape(closeBracket), 'g');

  return input.replace(regex, function (match, key) {
    const trimmed = key.trim();
    let value = getNestedValue(settings, trimmed);

    if (options.escape && typeof value === 'string') {
      value = escapeHTML(value);
    }

    if (typeof value === 'object') {
      value = JSON.stringify(value);
    }

    return value !== undefined ? value : match;
  });
}

export function hyphenate(string, options) {
  options = options || {};
  options.removeNonAlphanumeric = typeof options.removeNonAlphanumeric === 'undefined' ? true : options.removeNonAlphanumeric;
  options.lowercase = typeof options.lowercase === 'undefined' ? true : options.lowercase;

  if (options.removeNonAlphanumeric) {
    string = string.replace(/[^a-zA-Z0-9 ]/g, '');
  }

  if (options.lowercase) {
    string = string.toLowerCase();
  }

  return string.replace(/ /g, '-').replace(/-+/g, '-');
}
