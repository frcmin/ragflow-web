import { Authorization, Token, UserInfo } from '@/constants/authorization';
import {
  initIcon,
  sessionStore,
  setProductIcon,
  startEmbed,
} from './product-session';

export function allowedOrigins(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter((s) => {
      try {
        const url = new URL(s);
        return ['http:', 'https:'].includes(url.protocol) && url.origin === s;
      } catch {
        return false;
      }
    });
}

export async function prepareProductSession(
  origins = allowedOrigins(import.meta.env.VITE_SAAS_EMBED_ORIGINS || ''),
) {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const entry = location.pathname === `${base}/saas-embed`;
  if (
    entry ||
    (window.parent !== window && window.name === 'xgflow-knowledge')
  ) {
    if (window.parent === window || !origins.length)
      throw Error('请从 SaaS 知识库菜单进入');
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        window.removeEventListener('message', receive);
        reject(Error('未连接到受信任的 SaaS 站点'));
      }, 25000);
      function receive(event: MessageEvent) {
        if (
          event.source !== window.parent ||
          !origins.includes(event.origin) ||
          event.data?.type !== 'xgflow:session' ||
          typeof event.data.authorization !== 'string' ||
          !event.data.authorization
        )
          return;
        window.removeEventListener('message', receive);
        clearTimeout(timeout);
        startEmbed(event.origin);
        window.name = 'xgflow-knowledge';
        sessionStore().setItem(Authorization, event.data.authorization);
        setProductIcon(event.data.icon);
        if (entry) history.replaceState(null, '', `${base}/datasets`);
        resolve();
      }
      window.addEventListener('message', receive);
      for (const origin of origins)
        window.parent.postMessage({ type: 'xgflow:ready' }, origin);
    });
  } else if (
    [base, `${base}/login`, `${base}/login-next`].includes(
      location.pathname.replace(/\/$/, ''),
    )
  ) {
    // Accept existing platform links as well as the new fragment-based format.
    const url = new URL(location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const auth = hash.get('auth') || url.searchParams.get('auth');
    if (auth) {
      url.hash = '';
      url.searchParams.delete('auth');
      // Install the handoff before the router or authenticated queries mount.
      // Land on the knowledge list rather than the generic app home.
      history.replaceState(null, '', `${base}/datasets${url.search}`);
      sessionStore().removeItem(Token);
      sessionStore().removeItem(UserInfo);
      sessionStore().setItem(Authorization, auth);
      let icon = '';
      try {
        const u = new URL(hash.get('icon') || '');
        if (
          origins.includes(u.origin) &&
          /^\/v1\/brand\/\d+\/icon$/.test(u.pathname)
        )
          icon = u.href;
      } catch {
        /* no channel */
      }
      setProductIcon(icon);
    }
  }
  initIcon();
}
