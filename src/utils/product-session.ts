// Embedded credentials belong to this document only; never reuse the standalone
// tab's localStorage (even when both apps are served from the same origin).
const memory = new Map<string, string>();
const volatileStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
  removeItem: (key: string) => {
    memory.delete(key);
  },
};
export let embedded = false;
let hostOrigin = '';
export function startEmbed(origin: string) {
  embedded = true;
  hostOrigin = origin;
}
export function sessionStore() {
  return embedded ? volatileStorage : localStorage;
}
export function notifyHost(type: 'opened' | 'expired' | 'failed') {
  if (embedded)
    window.parent.postMessage({ type: `xgflow:${type}` }, hostOrigin);
}

export const fallbackIcon = `${import.meta.env.BASE_URL || '/'}logo.svg`;
const iconKey = 'xgflow-brand-icon';
export function productIcon() {
  return sessionStore().getItem(iconKey) || fallbackIcon;
}
export function setProductIcon(raw?: string) {
  let icon = '';
  try {
    const url = new URL(raw || '');
    if (['http:', 'https:'].includes(url.protocol)) icon = url.href;
  } catch {
    /* default */
  }
  if (icon) sessionStore().setItem(iconKey, icon);
  else sessionStore().removeItem(iconKey);
  updateIcon();
}
function updateIcon() {
  const icon = productIcon();
  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (favicon) {
    favicon.removeAttribute('type');
    favicon.href = icon;
  }
  window.dispatchEvent(new Event('xgflow:brand'));
  if (icon !== fallbackIcon) {
    const probe = new Image();
    probe.onerror = () => {
      if (productIcon() === icon) setProductIcon();
    };
    probe.src = icon;
  }
}
export function initIcon() {
  updateIcon();
  window.addEventListener('storage', (event) => {
    if (!embedded && event.key === iconKey) updateIcon();
  });
}
