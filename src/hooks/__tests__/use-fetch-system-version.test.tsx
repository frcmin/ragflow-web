import { act, renderHook } from '@testing-library/react';
import userService from '@/services/user-service';
import { useFetchSystemVersion } from '../use-user-setting-request';

jest.mock('@/services/user-service', () => ({
  __esModule: true,
  default: { getSystemVersion: jest.fn() },
}));
jest.mock('@/services/knowledge-service', () => ({
  __esModule: true,
  default: {},
}));
jest.mock('@/components/ui/message', () => ({ __esModule: true, default: {} }));
jest.mock('@/locales/config', () => ({
  DEFAULT_LANGUAGE_CODE: 'en',
  supportedLanguages: [],
}));
jest.mock('@/utils/backend-variant', () => ({ useIsGoBackend: () => true }));
jest.mock('../use-llm-request', () => ({
  useFetchDefaultModelDictionary: jest.fn(),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const GetSystemVersion = jest.mocked(userService.getSystemVersion);

beforeEach(() => jest.clearAllMocks());

describe('useFetchSystemVersion', () => {
  it.each([
    ['v1.0.0', 'v1.0.0'],
    [{ version: 'v1.0.0' }, 'v1.0.0'],
    [null, ''],
    [undefined, ''],
    [{}, ''],
    [{ version: null }, ''],
    [{ version: { build: 'invalid' } }, ''],
    [42, ''],
  ])(
    'normalizes payload %p to renderable version %p',
    async (payload, expected) => {
      GetSystemVersion.mockResolvedValue({ data: { code: 0, data: payload } });
      const { result } = renderHook(() => useFetchSystemVersion());
      await act(async () => {
        await result.current.fetchSystemVersion();
      });
      expect(result.current.version).toBe(expected);
      expect(typeof result.current.version).toBe('string');
      expect(result.current.loading).toBe(false);
    },
  );

  it('clears the loading state for unsuccessful API responses', async () => {
    GetSystemVersion.mockResolvedValue({ data: { code: 500, data: null } });
    const { result } = renderHook(() => useFetchSystemVersion());
    await act(async () => {
      await result.current.fetchSystemVersion();
    });
    expect(result.current.version).toBe('');
    expect(result.current.loading).toBe(false);
  });

  it('clears the loading state when the request fails', async () => {
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      GetSystemVersion.mockRejectedValue(new Error('Request failed'));
      const { result } = renderHook(() => useFetchSystemVersion());
      await act(async () => {
        await result.current.fetchSystemVersion();
      });
      expect(result.current.version).toBe('');
      expect(result.current.loading).toBe(false);
      expect(warning).toHaveBeenCalledTimes(1);
    } finally {
      warning.mockRestore();
    }
  });
});
