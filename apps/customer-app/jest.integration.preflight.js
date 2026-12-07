if (process.env.MOBILE_JEST_LOCAL_INTEGRATION !== '1' || process.env.MOBILE_JEST_LOCAL_MOCK_SERVER !== '1') {
  throw new Error('Integration Jest is opt-in only: set MOBILE_JEST_LOCAL_INTEGRATION=1 and MOBILE_JEST_LOCAL_MOCK_SERVER=1.');
}
if (!process.env.EXPO_PUBLIC_API_URL) {
  throw new Error('Integration Jest requires EXPO_PUBLIC_API_URL pointed at the local mock service.');
}
const api = new URL(process.env.EXPO_PUBLIC_API_URL);
if (!['127.0.0.1', 'localhost', '::1'].includes(api.hostname)) {
  throw new Error('Integration Jest refuses non-loopback EXPO_PUBLIC_API_URL values.');
}
