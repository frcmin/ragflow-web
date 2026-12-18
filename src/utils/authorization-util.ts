/*
 *  Copyright 2026 The InfiniFlow Authors. All Rights Reserved.
 *
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import {
  Authorization,
  ThinkingLevel,
  Token,
  UserInfo,
} from '@/constants/authorization';
import { getSearchValue } from './common-util';
import { embedded, notifyHost, sessionStore, setProductIcon } from './product-session';
const KeySet = [Authorization, Token, UserInfo];

const storage = {
  getAuthorization: () => {
    return sessionStore().getItem(Authorization);
  },
  getToken: () => {
    return sessionStore().getItem(Token);
  },
  getUserInfo: () => {
    return sessionStore().getItem(UserInfo);
  },
  getUserInfoObject: () => {
    const userInfoStr = sessionStore().getItem(UserInfo);
    return userInfoStr ? JSON.parse(userInfoStr) : null;
  },
  setAuthorization: (value: string) => {
    sessionStore().setItem(Authorization, value);
  },
  setToken: (value: string) => {
    sessionStore().setItem(Token, value);
  },
  setUserInfo: (value: string | Record<string, unknown>) => {
    const valueStr = typeof value !== 'string' ? JSON.stringify(value) : value;
    sessionStore().setItem(UserInfo, valueStr);
  },
  setItems: (pairs: Record<string, string>) => {
    if (pairs.Authorization) setProductIcon();
    Object.entries(pairs).forEach(([key, value]) => {
      sessionStore().setItem(key, value);
    });
  },
  removeAuthorization: () => {
    setProductIcon();
    sessionStore().removeItem(Authorization);
  },
  removeAll: () => {
    setProductIcon();
    KeySet.forEach((x) => {
      sessionStore().removeItem(x);
    });
  },
  setLanguage: (lng: string) => {
    localStorage.setItem('lng', lng);
  },
  getLanguage: (): string => {
    return localStorage.getItem('lng') as string;
  },
  setThinkingLevel: (level: string) => {
    localStorage.setItem(ThinkingLevel, level);
  },
  getThinkingLevel: (): string => {
    return localStorage.getItem(ThinkingLevel) || '1';
  },
};

export const getAuthorization = () => {
  if (embedded) return storage.getAuthorization() || '';
  const auth = getSearchValue('auth');
  const authorization = auth
    ? 'Bearer ' + auth
    : storage.getAuthorization() || '';

  return authorization;
};

export default storage;

// Will not jump to the login page
export function redirectToLogin() {
  if (embedded) { notifyHost('expired'); return; }
  window.location.href = location.origin + `/login`;
}
