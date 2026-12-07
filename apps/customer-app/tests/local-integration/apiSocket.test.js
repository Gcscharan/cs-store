const axios = require('axios');
const { io } = require('socket.io-client');
const { startService } = require('./service');

describe('loopback API and socket contract fixture', () => {
  let fixture;
  let socket;
  beforeAll(async () => { fixture = await startService(); });
  afterEach(() => { if (socket) socket.disconnect(); });
  afterAll(async () => { await fixture.close(); });

  test('rejects unauthenticated API and socket clients', async () => {
    await expect(axios.get(`${fixture.url}/api/orders/fixture`, { proxy: false })).rejects.toMatchObject({ response: { status: 401 } });
    socket = io(fixture.url, { transports: ['websocket'], reconnection: false, forceNew: true });
    await new Promise((resolve, reject) => {
      socket.once('connect', () => reject(new Error('unauthenticated socket connected')));
      socket.once('connect_error', error => { expect(error.message).toBe('UNAUTHORIZED'); resolve(); });
    });
  });

  test('publishes API state changes to a connected socket and retains state after reconnect', async () => {
    socket = io(fixture.url, { auth: { token: 'local-fixture-token' }, transports: ['websocket'], reconnection: false, forceNew: true });
    await new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('connect_error', reject); });
    const event = new Promise(resolve => socket.once('order:status:changed', resolve));
    const config = { proxy: false, headers: { Authorization: 'Bearer local-fixture-token' } };
    const response = await axios.patch(`${fixture.url}/api/orders/fixture/pack`, {}, config);
    expect(response.data.order.status).toBe('PACKED');
    expect(await event).toMatchObject({ orderId: 'fixture', order: { status: 'PACKED', allowedActions: ['ASSIGN'] } });
    socket.disconnect();
    socket.connect();
    await new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('connect_error', reject); });
    const snapshot = await axios.get(`${fixture.url}/api/orders/fixture`, config);
    expect(snapshot.data.order.status).toBe('PACKED');
  });

  test('network guard refuses non-loopback HTTP requests', () => {
    expect(() => require('http').get('http://192.0.2.1/api')).toThrow('Jest network guard refused');
  });

  test('application socket client receives fixture API updates and invalidates cached orders', async () => {
    jest.doMock('../../src/api/baseApi', () => ({ BASE_URL: `${fixture.url}/api`, baseApi: { util: { invalidateTags: tags => ({ type: 'invalidate', payload: tags }) } } }));
    jest.doMock('../../src/utils/storage', () => ({ storage: { getItem: async () => 'local-fixture-token' } }));
    jest.doMock('../../src/utils/analytics', () => ({ logEvent: jest.fn() }));
    jest.doMock('@react-native-async-storage/async-storage', () => ({ getItem: async () => null, setItem: async () => {} }));
    jest.doMock('../../src/store/slices/uiSlice', () => ({ enqueueNotificationToast: jest.fn(), showNextNotificationToast: jest.fn() }));
    const { socketClient } = require('../../src/services/socketClient');
    const dispatch = jest.fn();
    socketClient.init(dispatch);
    try {
      await socketClient.connect();
      // connect() starts the transport asynchronously; subscribe before sending.
      const update = new Promise(resolve => socketClient.subscribeToOrderStatusChanges(resolve));
      await new Promise(resolve => setTimeout(resolve, 100));
      await axios.patch(`${fixture.url}/api/orders/fixture/pack`, {}, { proxy: false, headers: { Authorization: 'Bearer local-fixture-token' } });
      expect(await update).toMatchObject({ order: { status: 'PACKED' } });
      expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'invalidate' }));
    } finally { socketClient.disconnect(); }
  });
});
