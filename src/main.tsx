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

import { prepareProductSession } from './utils/product-entry';
import { notifyHost } from './utils/product-session';

// A cold iframe must be able to receive its session before downloading React,
// translations or router chunks. Standalone links consume their fragment here too.
prepareProductSession()
  .then(async () => {
    const [{ mountProduct }, { fetchBackendLanguage }] = await Promise.all([
      import('./mount-product'),
      // oxlint-disable-next-line no-restricted-imports -- first-render bootstrap gate
      import('./utils/backend-runtime'),
    ]);
    await mountProduct(fetchBackendLanguage());
  })
  .catch(() => {
    notifyHost('failed');
    document.getElementById('root')!.textContent = '无法打开 XGFlow，请从原入口重试。';
  });
