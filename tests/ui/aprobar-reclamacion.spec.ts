import { test, expect } from '../../lib/fixtures';
import { datos } from '../apoyo/datos';
import { LoginPage } from './paginas/LoginPage';
import { BandejaPage } from './paginas/BandejaPage';

const caso = datos.ui.UI02_aprobar;

test.describe('UI-02 Aprobación y liquidación desde la bandeja (R9, R12) — CP-06', () => {
  test.afterEach(async ({ sira }) => {
    await sira.liberarPlaca(caso.placa);
  });

  test('el analista aprueba una reclamación en análisis y ve la indemnización liquidada', async ({ page, sira }) => {
    // Preparación por API (más rápida y estable); lo que se prueba es la pantalla.
    const reclamacion = await sira.prepararReclamacion(caso.placa, 'EN_ANALISIS');

    await new LoginPage(page).ingresar('analista1');
    const bandeja = new BandejaPage(page);
    await bandeja.buscar({ placa: caso.placa, estado: 'EN_ANALISIS' });
    await bandeja.ver(reclamacion.numero);
    await bandeja.cambiarEstado('APROBADA', { valor: caso.valor_estimado_reparacion });

    await expect(bandeja.valorDetalle('Estado')).toHaveText('APROBADA');
    await expect(bandeja.valorDetalle('Tipo de pérdida')).toHaveText('PERDIDA_PARCIAL');
    await expect(bandeja.valorDetalle('Indemnización')).toHaveText(caso.indemnizacion_esperada);
  });
});
