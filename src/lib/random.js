function _safeRandom() {
  const r = Math.random();
  return r === 0 ? _safeRandom() : r;
}

function _gaussianRandom() {
  const u = _safeRandom();
  const v = _safeRandom();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function _generateUniform(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

function _generateGaussian(min, max, skew) {
  const mean = min + skew * (max - min);
  const stdDev = (max - min) / 6;
  const randomValue = mean + _gaussianRandom() * stdDev;

  if (randomValue < min) return min;
  if (randomValue > max) return max;
  return Math.round(randomValue);
}

function _random(min, max, options) {
  const mode = options.mode || 'uniform';
  const skew = options.skew || 0.5;

  if (mode === 'uniform') {
    return _generateUniform(min, max);
  }
  return _generateGaussian(min, max, skew);
}

export function random(arg1, arg2, arg3) {
  if (Array.isArray(arg1)) {
    const options = arg2 || {};
    const result = _random(0, arg1.length - 1, options);
    return arg1[result];
  }
  const options = arg3 || {};
  return _random(arg1, arg2, options);
}

export function chance(probability, options) {
  if (probability <= 0) return false;
  if (probability >= 1) return true;

  const factor = 1000000;
  const randomValue = random(0, factor, options) / factor;
  return randomValue <= probability;
}
