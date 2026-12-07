jest.mock("socket.io-client", () => {
  const handlers = new Map<string, Array<(payload?: any) => void>>();
  const socket: any = {
    connected: false,
    id: "test-socket",
    on: jest.fn((event: string, handler: (payload?: any) => void) => {
      handlers.set(event, [...(handlers.get(event) || []), handler]);
      return socket;
    }),
    off: jest.fn((event: string, handler?: (payload?: any) => void) => {
      if (!handler) handlers.delete(event);
      else handlers.set(event, (handlers.get(event) || []).filter((entry) => entry !== handler));
      return socket;
    }),
    emit: jest.fn(),
    removeAllListeners: jest.fn(() => handlers.clear()),
    disconnect: jest.fn(() => { socket.connected = false; }),
    trigger: (event: string, payload?: any) => {
      (handlers.get(event) || []).forEach((handler) => handler(payload));
    },
  };
  return { io: jest.fn(() => socket), __mockSocket: socket };
});

jest.mock("../../utils/storage", () => ({
  storage: { getItem: jest.fn(async () => "test-access-token"), setItem: jest.fn(async () => undefined) },
}));

import { socketClient } from "../socketClient";

const fakeSocket = (require("socket.io-client") as any).__mockSocket;

describe("SocketClient order location subscription recovery", () => {
  beforeEach(() => {
    socketClient.disconnect();
    fakeSocket.connected = false;
    fakeSocket.emit.mockClear();
    fakeSocket.on.mockClear();
  });

  afterEach(() => {
    socketClient.disconnect();
  });

  it("defers subscribe until initial connect and replays active orders after reconnect", async () => {
    await socketClient.connect();
    const unsubscribeA = socketClient.subscribeToDeliveryLocation("order-a", jest.fn());
    const unsubscribeB = socketClient.subscribeToDeliveryLocation("order-b", jest.fn());
    expect(fakeSocket.emit).not.toHaveBeenCalledWith("subscribe_delivery_tracking", expect.anything());

    fakeSocket.connected = true;
    fakeSocket.trigger("connect");
    expect(fakeSocket.emit).toHaveBeenCalledWith("subscribe_delivery_tracking", { orderId: "order-a" });
    expect(fakeSocket.emit).toHaveBeenCalledWith("subscribe_delivery_tracking", { orderId: "order-b" });

    fakeSocket.connected = false;
    fakeSocket.trigger("disconnect", "transport close");
    unsubscribeA();
    fakeSocket.emit.mockClear();

    fakeSocket.connected = true;
    fakeSocket.trigger("connect");
    expect(fakeSocket.emit).toHaveBeenCalledWith("subscribe_delivery_tracking", { orderId: "order-b" });
    expect(fakeSocket.emit).not.toHaveBeenCalledWith("subscribe_delivery_tracking", { orderId: "order-a" });
    unsubscribeB();
  });

  it("resubscribes active locations after token refresh reconnect", async () => {
    await socketClient.connect();
    socketClient.subscribeToDeliveryLocation("order-refresh", jest.fn());
    fakeSocket.connected = true;
    fakeSocket.trigger("connect");

    await socketClient.reconnectWithNewToken();
    fakeSocket.connected = true;
    fakeSocket.trigger("connect");
    expect(fakeSocket.emit).toHaveBeenCalledWith("subscribe_delivery_tracking", { orderId: "order-refresh" });
  });
});
