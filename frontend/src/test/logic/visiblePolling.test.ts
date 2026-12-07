import { afterEach, describe, expect, it, vi } from "vitest";
import { startVisiblePolling } from "../../utils/visiblePolling";

function createVisibilityDocument(initialState: DocumentVisibilityState = "visible") {
  const listeners = new Set<EventListener>();
  let state = initialState;
  const documentRef = {
    get visibilityState() {
      return state;
    },
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === "function") listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === "function") listeners.delete(listener);
    },
  } as unknown as Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;

  return {
    documentRef,
    setVisibility(next: DocumentVisibilityState) {
      state = next;
      listeners.forEach((listener) => listener(new Event("visibilitychange")));
    },
    listenerCount: () => listeners.size,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("startVisiblePolling", () => {
  it("runs immediately, then schedules the next request after the current request completes", async () => {
    vi.useFakeTimers();
    const visibility = createVisibilityDocument();
    const run = vi.fn().mockResolvedValue(undefined);
    const stop = startVisiblePolling(run, { intervalMs: 100, documentRef: visibility.documentRef });

    expect(run).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(1));
    await vi.advanceTimersByTimeAsync(100);
    expect(run).toHaveBeenCalledTimes(2);

    stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("aborts the active request while hidden and immediately refreshes when visible again", async () => {
    vi.useFakeTimers();
    const visibility = createVisibilityDocument();
    const signals: AbortSignal[] = [];
    const run = vi.fn((signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<void>((resolve) => {
        signal.addEventListener("abort", () => resolve(), { once: true });
      });
    });
    const stop = startVisiblePolling(run, { intervalMs: 100, documentRef: visibility.documentRef });

    expect(run).toHaveBeenCalledTimes(1);
    visibility.setVisibility("hidden");
    expect(signals[0].aborted).toBe(true);
    await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(1));

    visibility.setVisibility("visible");
    await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(2));
    stop();
    expect(signals[1].aborted).toBe(true);
  });

  it("does not overlap requests and removes visibility listeners on cleanup", async () => {
    vi.useFakeTimers();
    const visibility = createVisibilityDocument();
    let finishRequest: (() => void) | undefined;
    let active = 0;
    let maximumActive = 0;
    const run = vi.fn(() => new Promise<void>((resolve) => {
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      finishRequest = () => {
        active -= 1;
        resolve();
      };
    }));
    const stop = startVisiblePolling(run, { intervalMs: 100, documentRef: visibility.documentRef });

    await vi.advanceTimersByTimeAsync(1000);
    expect(run).toHaveBeenCalledTimes(1);
    expect(maximumActive).toBe(1);
    finishRequest?.();
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(1));
    stop();
    expect(visibility.listenerCount()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
