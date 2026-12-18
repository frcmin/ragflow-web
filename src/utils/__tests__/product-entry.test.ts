import { allowedOrigins, prepareProductSession } from '../product-entry';
import {
  fallbackIcon,
  productIcon,
  sessionStore,
  setProductIcon,
} from '../product-session';

const host = 'https://saas.example';

test('origin configuration accepts exact web origins only', () => {
  expect(
    allowedOrigins(
      `${host}, *, ${host}/path, null, file://host, http://localhost:43127`,
    ),
  ).toEqual([host, 'http://localhost:43127']);
});

test('standalone platform handoff removes credentials from history, clears old identity and resolves its own brand', async () => {
  const icon = host + '/v1/brand/2/icon';
  localStorage.setItem('userInfo', 'old-tenant');
  history.replaceState(
    null,
    '',
    '/#' + new URLSearchParams({ auth: 'standalone', icon }),
  );
  await prepareProductSession([host]);
  expect(location.hash).toBe('');
  expect(location.pathname).toBe('/datasets');
  expect(localStorage.getItem('Authorization')).toBe('standalone');
  expect(localStorage.getItem('userInfo')).toBeNull();
  expect(productIcon()).toBe(icon);
});

test.each(['/', '/login', '/login-next', '/login/'])(
  'consumes platform fragment credentials at %s before startup and survives refresh',
  async (path) => {
    localStorage.setItem('Authorization', 'old-tenant');
    localStorage.setItem('token', 'old-token');
    localStorage.setItem('userInfo', 'old-user');
    history.replaceState(null, '', path + '?view=list#auth=platform-session');
    await prepareProductSession([host]);
    expect(location.pathname).toBe('/datasets');
    expect(location.search).toBe('?view=list');
    expect(location.hash).toBe('');
    expect(sessionStore().getItem('Authorization')).toBe('platform-session');
    expect(sessionStore().getItem('token')).toBeNull();
    expect(sessionStore().getItem('userInfo')).toBeNull();

    // A fresh document has the sanitized URL; startup must retain the handoff.
    await prepareProductSession([host]);
    expect(sessionStore().getItem('Authorization')).toBe('platform-session');
  },
);

test('accepts legacy query-string handoffs and removes credentials from the URL', async () => {
  history.replaceState(null, '', '/?auth=legacy-session&view=list');
  await prepareProductSession([host]);
  expect(location.pathname).toBe('/datasets');
  expect(location.search).toBe('?view=list');
  expect(sessionStore().getItem('Authorization')).toBe('legacy-session');
});

test.each([
  'https://saas.example',
  'https://www.marketibot.com',
  'https://marketibot.com',
])(
  'iframe accepts its configured parent %s and never writes credentials to standalone storage',
  async (host) => {
    localStorage.setItem('Authorization', 'standalone');
    localStorage.setItem('xgflow-brand-icon', host + '/v1/brand/2/icon');
    const original = window.parent;
    const parentFrame = document.createElement('iframe');
    document.body.appendChild(parentFrame);
    const parent = parentFrame.contentWindow!;
    Object.defineProperty(window, 'parent', {
      value: parent,
      configurable: true,
    });
    history.replaceState(null, '', '/saas-embed');
    try {
      const pending = prepareProductSession([host]);
      const send = (origin: string, source: Window, authorization: string) =>
        window.dispatchEvent(
          new MessageEvent('message', {
            origin,
            source,
            data: { type: 'xgflow:session', authorization },
          }),
        );
      send('https://other.example', parent, 'bad');
      send(host, window, 'bad');
      expect(location.pathname).toBe('/saas-embed');
      send(host, parent, 'embedded');
      await pending;
      expect(location.pathname).toBe('/datasets');
      expect(sessionStore().getItem('Authorization')).toBe('embedded');
      expect(localStorage.getItem('Authorization')).toBe('standalone');
      // Simulate a frame refresh on the routed URL: memory is rehydrated by
      // the trusted parent, not by the unrelated standalone account.
      sessionStore().removeItem('Authorization');
      const refreshed = prepareProductSession([host]);
      send(host, parent, 'refreshed-embedded');
      await refreshed;
      expect(sessionStore().getItem('Authorization')).toBe(
        'refreshed-embedded',
      );
      expect(localStorage.getItem('Authorization')).toBe('standalone');
      setProductIcon('invalid');
      expect(productIcon()).toBe(fallbackIcon);
      expect(localStorage.getItem('xgflow-brand-icon')).toBe(
        host + '/v1/brand/2/icon',
      );
    } finally {
      Object.defineProperty(window, 'parent', {
        value: original,
        configurable: true,
      });
      parentFrame.remove();
    }
  },
);
