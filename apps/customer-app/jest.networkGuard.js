// Refuse accidental requests to development/LAN services during Jest.
const http = require('http');
const https = require('https');
const net = require('net');

const integration = process.env.MOBILE_JEST_LOCAL_INTEGRATION === '1';
const configuredBase = process.env.EXPO_PUBLIC_API_URL;
if (integration) {
  if (process.env.MOBILE_JEST_LOCAL_MOCK_SERVER !== '1') {
    throw new Error('Integration tests require MOBILE_JEST_LOCAL_MOCK_SERVER=1.');
  }
  if (!configuredBase) {
    throw new Error('Integration tests require EXPO_PUBLIC_API_URL on loopback.');
  }
  const parsed = new URL(configuredBase);
  if (!['127.0.0.1', 'localhost', '[::1]', '::1'].includes(parsed.hostname)) {
    throw new Error('Refusing integration tests: EXPO_PUBLIC_API_URL must use loopback.');
  }
} else {
  // baseApi reads this at import time; never inherit .env or developer API URLs.
  process.env.EXPO_PUBLIC_API_URL = 'http://127.0.0.1:1/api';
}

function targetFrom(args) {
  const first = args[0];
  if (typeof first === 'string' || first instanceof URL) return new URL(first);
  if (first && typeof first === 'object') {
    const host = first.hostname || first.host || 'localhost';
    const protocol = first.protocol || 'http:';
    return new URL(`${protocol}//${host}:${first.port || (protocol === 'https:' ? 443 : 80)}`);
  }
  return new URL(`http://${args[1] || 'localhost'}:${args[2] || 80}`);
}

function guard(original, protocol) {
  return function guardedRequest(...args) {
    let target;
    try { target = targetFrom(args); } catch (_) {
      throw new Error('Jest network guard refused an unparseable request target.');
    }
    const isLoopback = ['127.0.0.1', 'localhost', '::1'].includes(target.hostname);
    if (!integration || !isLoopback) {
      throw new Error(`Jest network guard refused ${protocol}//${target.host}.`);
    }
    return original.apply(this, args);
  };
}

http.request = guard(http.request, 'http:');
http.get = guard(http.get, 'http:');
https.request = guard(https.request, 'https:');
https.get = guard(https.get, 'https:');
// Direct TCP access is blocked outside the explicitly opted-in local mode.
const originalConnect = net.connect;
net.connect = function guardedConnect(...args) {
  if (!integration) throw new Error('Jest network guard refused a TCP connection.');
  const first = args[0];
  const host = typeof first === 'object' ? first.host || first.hostname || 'localhost' : args[1] || 'localhost';
  if (!['127.0.0.1', 'localhost', '::1'].includes(host)) {
    throw new Error(`Jest network guard refused TCP host ${host}.`);
  }
  return originalConnect.apply(this, args);
};

if (typeof global.fetch === 'function') {
  const originalFetch = global.fetch;
  global.fetch = function guardedFetch(input, init) {
    const raw = typeof input === 'string' || input instanceof URL ? input : input.url;
    let target;
    try { target = new URL(raw); } catch (_) {
      throw new Error('Jest network guard refused an unparseable fetch target.');
    }
    if (!integration || !['127.0.0.1', 'localhost', '::1'].includes(target.hostname)) {
      throw new Error(`Jest network guard refused fetch to ${target.host}.`);
    }
    return originalFetch.call(this, input, init);
  };
}

if (typeof global.XMLHttpRequest === 'function') {
  const originalOpen = global.XMLHttpRequest.prototype.open;
  global.XMLHttpRequest.prototype.open = function guardedXhrOpen(method, url, ...rest) {
    let target;
    try { target = new URL(url, 'http://localhost'); } catch (_) {
      throw new Error('Jest network guard refused an unparseable XMLHttpRequest target.');
    }
    if (!integration || !['127.0.0.1', 'localhost', '::1'].includes(target.hostname)) {
      throw new Error(`Jest network guard refused XMLHttpRequest to ${target.host}.`);
    }
    return originalOpen.call(this, method, url, ...rest);
  };
}
