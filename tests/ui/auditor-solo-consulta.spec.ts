import { test, expect } from '../../lib/fixtures';
import { datos } from '../apoyo/datos';
import { LoginPage } from './paginas/LoginPage';
import { BandejaPage } from './paginas/BandejaPage';

const caso = datos.ui.UI04_auditor;

test.describe('UI-04 El auditor solo consulta (R2, R10) — CP-08 y CP-13', () => {
  test.afterEach(async ({ sira }) => {
    await sira.liberarPlaca(caso.placa);
  });

  test('ve el detalle de una reclamación abierta sin formulario de cambio de estado ni «Nuevo aviso»', async ({ page, sira }) => {
    const reclamacion = await sira.prepararReclamacion(caso.placa, 'RADICADA');

    await new LoginPage(page).ingresar('auditor1');
    const bandeja = new BandejaPage(page);
    await expect(bandeja.enlaceNuevoAviso).toBeHidden();

    await bandeja.buscar({ placa: caso.placa, estado: 'RADICADA' });
    await bandeja.ver(reclamacion.numero);
    await expect(bandeja.valorDetalle('Estado')).toHaveText('RADICADA');
    await expect(bandeja.formularioEstado).toBeHidden();

    await page.goto('/reclamaciones/nueva');
    await expect(page).toHaveURL(/\/reclamaciones$/);
  });
});
