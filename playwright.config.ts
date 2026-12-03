import { defineConfig, devices } from '@playwright/test';
import { BASE_URL } from './lib/config';

/**
 * Suite automatizada (Parte 2): 4 casos de API y 4 de interfaz.
 * Ejecutar con: pnpm test
 * Cada prueba usa su propia placa KLP (datos/suite.json) y deja la placa libre al terminar,
 * así que corre en paralelo, en cualquier orden y repetida contra el mismo contenedor.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Sin reintentos: un reintento podría ocultar un defecto intermitente (D-29).
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/resultados.json' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
  ],
});
