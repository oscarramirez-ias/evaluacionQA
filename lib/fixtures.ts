import { test as base } from '@playwright/test';
import { SiraApi } from './sira-api';

/** Agrega el fixture `sira` y adjunta al reporte todas las peticiones hechas en la prueba. */
export const test = base.extend<{ sira: SiraApi }>({
  sira: async ({ request }, use, testInfo) => {
    const sira = new SiraApi(request);
    await use(sira);
    await testInfo.attach('evidencia-api.json', {
      body: JSON.stringify(sira.registro, null, 2),
      contentType: 'application/json',
    });
  },
});

export { expect } from '@playwright/test';
