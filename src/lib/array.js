export function arrayify(input) {
  return !Array.isArray(input) ? [input] : input;
}

export function uniquify(input) {
  return Array.from(new Set(input.map(JSON.stringify))).map(JSON.parse);
}
