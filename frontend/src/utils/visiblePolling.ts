export interface VisiblePollingOptions {
  intervalMs?: number;
  documentRef?: Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;
}

/** Runs one request at a time while visible, aborting it when the page is hidden. */
export function startVisiblePolling(
  run: (signal: AbortSignal) => Promise<unknown>,
  { intervalMs = 60_000, documentRef = document }: VisiblePollingOptions = {}
): () => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let controller: AbortController | null = null;
  let running = false;
  let stopped = false;
  let resumeImmediately = false;

  const clearTimeoutIfScheduled = () => {
    if (timeout !== null) {
      clearTimeout(timeout);
      timeout = null;
    }
  };

  const scheduleNext = () => {
    clearTimeoutIfScheduled();
    timeout = setTimeout(() => {
      timeout = null;
      void tick();
    }, intervalMs);
  };

  const tick = async () => {
    if (stopped || running || documentRef.visibilityState !== "visible") return;

    running = true;
    const requestController = new AbortController();
    controller = requestController;

    try {
      await run(requestController.signal);
    } finally {
      running = false;
      if (controller === requestController) controller = null;

      if (stopped || documentRef.visibilityState !== "visible") return;
      if (requestController.signal.aborted || resumeImmediately) {
        resumeImmediately = false;
        void tick();
        return;
      }
      scheduleNext();
    }
  };

  const onVisibilityChange = () => {
    if (documentRef.visibilityState === "hidden") {
      resumeImmediately = false;
      clearTimeoutIfScheduled();
      controller?.abort();
      return;
    }

    if (running) {
      resumeImmediately = true;
      return;
    }
    void tick();
  };

  documentRef.addEventListener("visibilitychange", onVisibilityChange);
  if (documentRef.visibilityState === "visible") void tick();

  return () => {
    stopped = true;
    resumeImmediately = false;
    clearTimeoutIfScheduled();
    documentRef.removeEventListener("visibilitychange", onVisibilityChange);
    controller?.abort();
  };
}
