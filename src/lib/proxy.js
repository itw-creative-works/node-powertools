export function parseProxy(proxy) {
  const result = {
    protocol: 'http',
    username: null,
    password: null,
    host: null,
    port: null,
    valid: false,
  };

  try {
    if (!/^(https?|socks4|socks5):\/\//.test(proxy)) {
      proxy = 'http://' + proxy;
    }

    const url = new URL(proxy);

    if (url.protocol === 'https:') {
      url.protocol = 'http:';
    }

    result.protocol = url.protocol.replace(':', '');
    result.username = url.username || null;
    result.password = url.password || null;
    result.host = url.hostname;
    result.port = url.port;
    result.valid = Boolean(url.host && url.port);
  } catch (e) {
    result.valid = false;
  }

  result.toString = function (options) {
    options = options || {};
    options.auth = typeof options.auth === 'undefined' ? true : options.auth;

    if (!this.valid) {
      return '[Invalid Proxy]';
    }
    const auth = this.username && options.auth ? this.username + ':' + this.password + '@' : '';
    return this.protocol + '://' + auth + this.host + ':' + this.port;
  };

  result.toJSON = function () {
    return {
      protocol: this.protocol,
      username: this.username,
      password: this.password,
      host: this.host,
      port: this.port,
      valid: this.valid,
    };
  };

  return result;
}
