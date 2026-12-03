import { defineConfig, devices } from '@playwright/test';
import { BASE_URL } from '../lib/config';

/**
 * Ejecución de los casos de la Parte 1 (PLAN-PRUEBAS.md). Está separada de la suite de la
 * Parte 2 (decisión D-15): usa placas no reservadas y deja evidencia en evidencias/parte1.
 * Ejecutar con: pnpm run parte1
 */
export default defineConfig({
  testDir: './casos',
  fullyParallel: false,
  workers: 3,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: '../evidencias/parte1/resultados.json' }],
    ['html', { outputFolder: '../evidencias/parte1/reporte-html', open: 'never' }],
  ],
  outputDir: '../evidencias/parte1/artefactos',
  use: {
    baseURL: BASE_URL,
    screenshot: 'on',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'api', testMatch: /api-.*\.spec\.ts/ },
    { name: 'chrome', testMatch: /ui-.*\.spec\.ts/, use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'edge', testMatch: /ui-.*\.spec\.ts/, use: { ...devices['Desktop Edge'], channel: 'msedge' } },
    { name: 'firefox', testMatch: /ui-.*\.spec\.ts/, use: { ...devices['Desktop Firefox'] } },
  ],
});
