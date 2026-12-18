import { useSyncExternalStore, type ImgHTMLAttributes } from 'react';
import { productIcon } from '@/utils/product-session';

function subscribe(listener: () => void) {
  window.addEventListener('xgflow:brand', listener);
  return () => window.removeEventListener('xgflow:brand', listener);
}
export function ProductLogo(
  props: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'>,
) {
  const icon = useSyncExternalStore(subscribe, productIcon);
  return <img alt="XGFlow" {...props} src={icon} />;
}
