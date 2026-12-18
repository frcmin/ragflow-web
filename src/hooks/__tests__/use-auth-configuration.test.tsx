import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { useLoginChannels } from '../use-login-request';
import { useSystemConfig } from '../use-system-request';

const mockGetLoginChannels = jest.fn();
const mockGetSystemConfig = jest.fn();
const mockIsGoBackend = jest.fn();
let mockEnterprise = false;

jest.mock('@/services/user-service', () => ({
  __esModule: true,
  default: {
    getSystemConfig: (...args: unknown[]) => mockGetSystemConfig(...args),
  },
  getLoginChannels: (...args: unknown[]) => mockGetLoginChannels(...args),
}));
jest.mock('@/utils/backend-variant', () => ({
  useIsGoBackend: () => mockIsGoBackend(),
}));
jest.mock('@/pages/admin/utils', () => ({
  get IS_ENTERPRISE() {
    return mockEnterprise;
  },
}));
jest.mock('@/utils/authorization-util', () => ({
  __esModule: true,
  default: {},
}));
jest.mock('@/components/ui/message', () => ({ __esModule: true, default: {} }));
jest.mock('../use-user-setting-request', () => ({ useSaveSetting: jest.fn() }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// esbuild-jest cannot strip an imported value reused as a type annotation.
let client: ReturnType<typeof createClient>;
function createClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}
function wrapper({ children }: { children?: any }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  jest.clearAllMocks();
  client = createClient();
  mockEnterprise = false;
  mockIsGoBackend.mockReturnValue(true);
  mockGetLoginChannels.mockResolvedValue({ data: { code: 0, data: [] } });
});
afterEach(() => client.clear());

describe('login channels', () => {
  it('never requests the absent enterprise endpoint on Go community builds', () => {
    const { result } = renderHook(() => useLoginChannels(), { wrapper });
    expect(mockGetLoginChannels).not.toHaveBeenCalled();
    expect(result.current).toEqual({ channels: [], loading: false });
  });

  it.each(['python', 'go-enterprise'])(
    'retains third-party login for %s builds',
    async (backend) => {
      mockIsGoBackend.mockReturnValue(backend === 'go-enterprise');
      mockEnterprise = backend === 'go-enterprise';
      const channels = [{ channel: 'oidc', display_name: 'SSO', icon: '' }];
      mockGetLoginChannels.mockResolvedValue({
        data: { code: 0, data: channels },
      });
      const { result } = renderHook(() => useLoginChannels(), { wrapper });
      await waitFor(() => expect(result.current.channels).toEqual(channels));
      expect(mockGetLoginChannels).toHaveBeenCalledTimes(1);
    },
  );
});

describe('system configuration', () => {
  it.each([{}, { code: 0 }, { code: 500, data: { registerEnabled: true } }])(
    'keeps registration closed for missing or failed configuration: %j',
    async (data) => {
      mockGetSystemConfig.mockResolvedValue({ data });
      const { result } = renderHook(() => useSystemConfig(), { wrapper });
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.config.registerEnabled).toBe(false);
    },
  );

  it.each([false, true, 0, 1])(
    'preserves the explicit successful server policy: %s',
    async (registerEnabled) => {
      mockGetSystemConfig.mockResolvedValue({
        data: { code: 0, data: { registerEnabled } },
      });
      const { result } = renderHook(() => useSystemConfig(), { wrapper });
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.config.registerEnabled).toBe(registerEnabled);
    },
  );
});
