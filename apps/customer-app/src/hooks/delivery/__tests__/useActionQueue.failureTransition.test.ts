import { VALID_TRANSITIONS } from '../useActionQueue';

describe('delivery failure action queue transitions', () => {
  it.each(['in_transit', 'out_for_delivery', 'arrived'])(
    'allows a confirmed failed-delivery report from %s',
    (status) => {
      expect(VALID_TRANSITIONS[status]).toContain('failed');
    },
  );
});
