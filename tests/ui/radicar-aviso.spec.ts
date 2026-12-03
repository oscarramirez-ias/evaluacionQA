import { test, expect } from '../../lib/fixtures';
import { hoy, diaHabilAntes } from '../../lib/fechas';
import { datos } from '../apoyo/datos';
import { LoginPage } from './paginas/LoginPage';
import { AvisoPage } from './paginas/AvisoPage';

const caso = datos.ui.UI01_radicar;

test.describe('UI-01 Radicación del aviso desde la interfaz (R2, R6) — CP-03 y CP-13', () => {
  test.beforeEach(async ({ sira }) => {
    await sira.liberarPlaca(caso.placa);
  });
  test.afterEach(async ({ sira }) => {
    await sira.liberarPlaca(caso.placa);
  });

  test('el asesor radica un aviso tardío y ve el número asignado con la marca de extemporáneo', async ({ page }) => {
    await new LoginPage(page).ingresar('asesor1');
    const aviso = new AvisoPage(page);
    await aviso.abrirDesdeBandeja();

    const creada = await aviso.radicar({
      placa: caso.placa,
      fecha_siniestro: diaHabilAntes(hoy(), caso.dias_habiles_atras),
      tipo_evento: caso.tipo_evento,
      ciudad: caso.ciudad,
      descripcion: caso.descripcion,
      telefono_contacto: caso.telefono_contacto,
    });

    await expect(aviso.resultado).toHaveText(`Aviso radicado: ${creada.numero} (extemporáneo)`);
    expect(creada.estado).toBe('RADICADA');
    expect(creada.radicada_por).toBe('asesor1');
  });
});
