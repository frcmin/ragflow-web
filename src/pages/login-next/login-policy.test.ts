import { isRegistrationEnabled } from './login-policy';

describe('registration policy', () => {
  it.each([undefined, 0, false, '1', 'true'])(
    'does not enable registration for a missing or invalid server value: %s',
    (registerEnabled) => {
      expect(isRegistrationEnabled({ registerEnabled })).toBe(false);
    },
  );

  it.each(['false', '0', '', 'invalid'])(
    'honors deployment denial %s even if the server enables registration',
    (setting) => {
      expect(isRegistrationEnabled({ registerEnabled: true }, setting)).toBe(
        false,
      );
      expect(isRegistrationEnabled({ registerEnabled: 1 }, setting)).toBe(
        false,
      );
    },
  );

  it.each(['true', '1'])(
    'still requires explicit server approval when deployment allows %s',
    (setting) => {
      expect(isRegistrationEnabled({ registerEnabled: false }, setting)).toBe(
        false,
      );
      expect(isRegistrationEnabled(undefined, setting)).toBe(false);
      expect(isRegistrationEnabled({ registerEnabled: true }, setting)).toBe(
        true,
      );
      expect(isRegistrationEnabled({ registerEnabled: 1 }, setting)).toBe(true);
    },
  );
});
