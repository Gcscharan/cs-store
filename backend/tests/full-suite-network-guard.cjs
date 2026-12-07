const net = require('node:net');
const original = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
 const a = Array.isArray(args[0]) ? args[0] : args;
 const options = a[0];
 const host = typeof options === 'object' ? options.host : typeof a[1] === 'string' ? a[1] : 'localhost';
 if (host && !['localhost','127.0.0.1','::1','[::1]'].includes(host)) throw new Error('Test network guard blocked non-loopback connection');
 return original.apply(this,args);
};
const originalFetch=global.fetch;
if(originalFetch)global.fetch=(input,...args)=>{const u=new URL(typeof input==='string'?input:input.url);if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname))throw new Error('Test network guard blocked non-loopback fetch');return originalFetch(input,...args);};
