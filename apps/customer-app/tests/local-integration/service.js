const http = require('http');
const { Server } = require('socket.io');

// Disposable contract fixture: never imports application services or databases.
async function startService() {
  let status = 'CREATED';
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.headers.authorization !== 'Bearer local-fixture-token') {
      res.writeHead(401).end(JSON.stringify({ error: 'UNAUTHORIZED' }));
      return;
    }
    if (req.method === 'PATCH' && req.url === '/api/orders/fixture/pack') {
      status = 'PACKED';
      const order = { _id: 'fixture', status, allowedActions: ['ASSIGN'] };
      io.emit('order:status:changed', { orderId: order._id, order });
      res.end(JSON.stringify({ order }));
    } else if (req.method === 'GET' && req.url === '/api/orders/fixture') {
      res.end(JSON.stringify({ order: { _id: 'fixture', status } }));
    } else res.writeHead(404).end(JSON.stringify({ error: 'NOT_FOUND' }));
  });
  const io = new Server(server);
  io.use((socket, next) => next(socket.handshake.auth.token === 'local-fixture-token' ? undefined : new Error('UNAUTHORIZED')));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise(resolve => io.close(resolve)),
  };
}
module.exports = { startService };
