// A failed fake-timer assertion must not poison later tests or RNTL cleanup.
afterEach(() => {
  jest.useRealTimers();
});
