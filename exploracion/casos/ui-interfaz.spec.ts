import { test, expect, type Page } from '@playwright/test';
import { credenciales, type Usuario } from '../../lib/config';
import { contraste } from '../../lib/accesibilidad';

async function iniciarSesion(page: Page, usuario: Usuario) {
  const c = credenciales(usuario);
  await page.goto('/');
  await page.getByLabel('Usuario').fill(c.usuario);
  await page.getByLabel('Contraseña').fill(c.clave);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/reclamaciones$/);
}

test.describe('F6 Inicio de sesión y F5 Interfaz', () => {
  test('CP-13 inicio de sesión y menú según el rol (particiones)', async ({ page }) => {
    await test.step('asesor1 válido → bandeja con «Nuevo aviso»', async () => {
      await iniciarSesion(page, 'asesor1');
      await expect.soft(page.getByRole('link', { name: 'Nuevo aviso' })).toBeVisible();
      await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    });
    await test.step('analista1 válido → bandeja sin «Nuevo aviso»', async () => {
      await iniciarSesion(page, 'analista1');
      await expect.soft(page.getByRole('link', { name: 'Nuevo aviso' })).toBeHidden();
    });
    await test.step('analista1 entra directo a /reclamaciones/nueva → vuelve a la bandeja', async () => {
      await page.goto('/reclamaciones/nueva');
      await expect.soft(page).toHaveURL(/\/reclamaciones$/);
      await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    });
    await test.step('clave errada → se queda en / con mensaje de error', async () => {
      await page.goto('/');
      await page.getByLabel('Usuario').fill(credenciales('asesor1').usuario);
      await page.getByLabel('Contraseña').fill('clave-errada');
      await page.getByRole('button', { name: 'Ingresar' }).click();
      await expect.soft(page.getByRole('alert')).toHaveText(/incorrect/i);
      await expect.soft(page).toHaveURL(/\/$/);
    });
    await test.step('campos vacíos → no inicia sesión y muestra mensaje', async () => {
      await page.getByLabel('Usuario').fill('');
      await page.getByLabel('Contraseña').fill('');
      await page.getByRole('button', { name: 'Ingresar' }).click();
      await expect.soft(page.getByRole('alert')).not.toBeEmpty();
      await expect.soft(page).toHaveURL(/\/$/);
    });
  });

  test('CP-15 accesibilidad WCAG 2.2 AA básica y navegador (no funcional)', async ({ page }) => {
    await test.step('Inicio de sesión: idioma, título, etiquetas, teclado y anuncio de errores', async () => {
      await page.goto('/');
      await expect.soft(page.locator('html')).toHaveAttribute('lang', 'es'); // 3.1.1
      await expect.soft(page).toHaveTitle(/SIRA/); // 2.4.2
      await expect.soft(page.getByLabel('Usuario')).toBeVisible(); // 1.3.1 / 4.1.2
      await expect.soft(page.getByLabel('Contraseña')).toBeVisible();
      await page.getByLabel('Usuario').focus(); // 2.1.1 teclado
      await page.keyboard.press('Tab');
      await expect.soft(page.getByLabel('Contraseña')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect.soft(page.getByRole('button', { name: 'Ingresar' })).toBeFocused();
      await expect.soft(page.locator('#mensaje')).toHaveAttribute('role', 'alert'); // 4.1.3
      expect.soft(await contraste(page.getByRole('button', { name: 'Ingresar' })), '1.4.3 botón').toBeGreaterThanOrEqual(4.5);
    });

    await iniciarSesion(page, 'asesor1');

    await test.step('Bandeja: etiquetas de filtros, nombre de tabla y botones «Ver»', async () => {
      for (const etiqueta of ['Placa', 'Número de póliza', 'Estado']) {
        await expect.soft(page.getByLabel(etiqueta, { exact: true }), `1.3.1 ${etiqueta}`).toBeVisible();
      }
      await expect.soft(page.getByRole('table', { name: 'Reclamaciones' })).toBeVisible();
      await expect.soft(page.getByRole('button', { name: /^Ver RC-/ }).first()).toBeVisible();
      await expect.soft(page.locator('#resumen')).toHaveAttribute('aria-live', 'polite');
      expect.soft(await contraste(page.locator('th').first()), '1.4.3 encabezado de tabla').toBeGreaterThanOrEqual(4.5);
      expect.soft(await contraste(page.getByRole('link', { name: 'Nuevo aviso' })), '1.4.3 enlace en barra').toBeGreaterThanOrEqual(4.5);
    });

    await page.getByRole('link', { name: 'Nuevo aviso' }).click();
    await expect(page).toHaveURL(/\/reclamaciones\/nueva$/);

    await test.step('Aviso de siniestro: cada campo tiene etiqueta asociada (1.3.1, 3.3.2, 4.1.2)', async () => {
      for (const etiqueta of ['Placa', 'Fecha del siniestro', 'Tipo de evento', 'Ciudad', 'Descripción', 'Celular de contacto']) {
        await expect.soft(page.getByLabel(etiqueta, { exact: true }), `campo «${etiqueta}» sin etiqueta asociada`).toHaveCount(1, { timeout: 1000 });
      }
    });

    await test.step('Aviso de siniestro: los errores se identifican con texto y se anuncian (3.3.1, 4.1.3)', async () => {
      await page.getByRole('button', { name: 'Radicar aviso' }).click();
      const invalidos = page.locator('.invalido');
      await expect(invalidos.first()).toBeVisible();
      await expect.soft(page.locator('[aria-invalid="true"]'), 'campos inválidos marcados con aria-invalid').not.toHaveCount(0, { timeout: 1000 });
      await expect.soft(page.getByRole('alert'), 'mensaje de error en texto anunciado').not.toHaveCount(0, { timeout: 1000 });
      const resultado = page.locator('#resultado');
      const anunciado = (await resultado.getAttribute('role')) === 'alert' || (await resultado.getAttribute('aria-live')) !== null;
      expect.soft(anunciado, '#resultado (número radicado) debe tener role=alert o aria-live').toBe(true);
    });

    await test.step('Aviso de siniestro: R13 documento enmascarado en pantalla', async () => {
      await page.locator('#placa').fill('ABC123');
      await page.getByRole('button', { name: 'Consultar póliza' }).click();
      await expect.soft(page.locator('#poliza')).toContainText('******4521');
    });
  });
});
