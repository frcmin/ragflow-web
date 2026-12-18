import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { supportsCssAnchor } from '@/utils/css-support';
import { useHeaderNavLayout } from '../use-header-nav-layout';
import { DesktopNavbar } from '../global-navbar';
import { Header } from '../header';

jest.mock('@/routes', () => ({
  Routes: {
    Root: '/',
    Datasets: '/datasets',
    DatasetBase: '/dataset',
    Chats: '/chats',
    Chat: '/chat',
    Searches: '/searches',
    Search: '/search',
    Agents: '/agents',
    AgentTemplates: '/agent-templates',
    Memories: '/memories',
    Memory: '/memory',
    MemoryMessage: '/memory-message',
    Files: '/files',
    UserSetting: '/user-setting',
  },
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('@/utils/css-support', () => ({ supportsCssAnchor: true }));
jest.mock('@/components/product-logo', () => ({ ProductLogo: () => null }));
jest.mock('@/components/svg-icon', () => ({ HomeIcon: () => null }));
jest.mock('@/components/ragflow-avatar', () => ({ RAGFlowAvatar: () => null }));
jest.mock('@/hooks/logic-hooks', () => ({
  useChangeLanguage: () => jest.fn(),
}));
jest.mock('@/hooks/use-user-setting-request', () => ({
  useFetchUserInfo: () => ({ data: { language: 'zh', nickname: 'Test' } }),
  useListTenant: () => ({ data: [] }),
}));
jest.mock('@/pages/user-setting/constants', () => ({
  TenantRole: { Invite: 'invite' },
}));
jest.mock('@/locales/config', () => ({
  supportedLanguages: [{ code: 'zh', displayName: '中文' }],
}));
jest.mock('../bell-button', () => ({ BellButton: () => null }));
jest.mock('../theme-button', () => ({
  __esModule: true,
  default: () => <button aria-label="Theme" />,
}));
jest.mock('../use-header-nav-layout', () => ({
  useHeaderNavLayout: jest.fn(),
}));

const CssSupport = jest.requireMock<{ supportsCssAnchor: boolean }>(
  '@/utils/css-support',
);

beforeEach(() => {
  CssSupport.supportsCssAnchor = true;
  jest.mocked(useHeaderNavLayout).mockReturnValue({
    headerRef: { current: null },
    logoRef: { current: null },
    expandedRightMeasureRef: { current: null },
    navMeasureRef: { current: null },
    isCompact: false,
  });
});

describe('DesktopNavbar selected state', () => {
  it('isolates the animated highlight so it is not hidden by the nav background', () => {
    expect(supportsCssAnchor).toBe(true);
    render(
      <MemoryRouter initialEntries={['/searches']}>
        <DesktopNavbar />
      </MemoryRouter>,
    );
    const active = screen.getByRole('link', { name: 'header.search' });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active).toHaveClass('!text-bg-base');
    expect(active.closest('ul')).toHaveClass('isolate');
    expect(screen.getByRole('presentation')).toHaveClass(
      'bg-text-primary',
      'opacity-100',
    );
    fireEvent.click(screen.getByRole('link', { name: 'header.chat' }));
    expect(screen.getByRole('link', { name: 'header.chat' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(active).not.toHaveAttribute('aria-current');
  });

  it.each([
    '/dataset/example',
    '/chat/example',
    '/search/example',
    '/memory-message/example',
  ])('keeps a parent tab selected on %s', (path) => {
    const { container } = render(
      <MemoryRouter initialEntries={[path]}>
        <DesktopNavbar />
      </MemoryRouter>,
    );
    expect(container.querySelectorAll('a[aria-current="page"]')).toHaveLength(
      1,
    );
  });

  it('keeps text and background paired when CSS anchors are not supported', () => {
    CssSupport.supportsCssAnchor = false;
    render(
      <MemoryRouter initialEntries={['/searches']}>
        <DesktopNavbar />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'header.search' })).toHaveClass(
      '!text-bg-base',
      'bg-text-primary',
    );
    expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
  });

  it('does not select an unrelated settings route', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/user-setting/chat-channel']}>
        <DesktopNavbar />
      </MemoryRouter>,
    );
    expect(container.querySelector('a[aria-current="page"]')).toBeNull();
    expect(screen.getByRole('presentation')).not.toHaveClass('opacity-100');
  });
});

describe('Header utility entries', () => {
  it.each([false, true])(
    'removes social/help links and their measurement copies (compact=%s)',
    (isCompact) => {
      jest.mocked(useHeaderNavLayout).mockReturnValue({
        headerRef: { current: null },
        logoRef: { current: null },
        expandedRightMeasureRef: { current: null },
        navMeasureRef: { current: null },
        isCompact,
      });
      const { container } = render(
        <MemoryRouter initialEntries={['/searches']}>
          <Header />
        </MemoryRouter>,
      );
      expect(screen.getByRole('button', { name: '中文' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Theme' })).toBeInTheDocument();
      expect(screen.getByTestId('settings-entrypoint')).toBeInTheDocument();
      if (isCompact)
        fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
      expect(
        document.querySelector(
          'a[href*="discord.com"], a[href*="github.com"], a[href*="ragflow.io/docs"]',
        ),
      ).toBeNull();
      expect(container.querySelector('.lucide-circle-help')).toBeNull();
    },
  );
});
