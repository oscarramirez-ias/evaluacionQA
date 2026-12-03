import { test, expect } from '../../lib/fixtures';
import { hoy, diaHabilAntes, diasHabilesEntre, sabadoAnterior } from '../../lib/fechas';
import { datos } from '../apoyo/datos';

const { placa } = datos.api.API04_extemporaneo;

test.describe('API-04 Marca de aviso extemporáneo (R6) — CP-03', () => {
  test.beforeEach(async ({ sira }) => {
    await sira.liberarPlaca(placa);
  });
  test.afterEach(async ({ sira }) => {
    await sira.liberarPlaca(placa);
  });

  test('marca extemporáneo con más de 3 días hábiles y aun así radica el aviso', async ({ sira }) => {
    const sabado = sabadoAnterior(hoy());
    const filas = [
      { fecha: diaHabilAntes(hoy(), 3), nombre: '3 días hábiles', extemporaneo: false },
      { fecha: diaHabilAntes(hoy(), 4), nombre: '4 días hábiles', extemporaneo: true },
      { fecha: sabado, nombre: `sábado (${diasHabilesEntre(sabado, hoy())} días hábiles)`, extemporaneo: diasHabilesEntre(sabado, hoy()) > 3 },
    ];
    for (const f of filas) {
      await test.step(`${f.nombre} (${f.fecha}) → 201, extemporaneo ${f.extemporaneo}`, async () => {
        const r = await sira.radicar({ placa, fecha_siniestro: f.fecha });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(201);
        expect.soft(r.body.extemporaneo, 'extemporaneo').toBe(f.extemporaneo);
        await sira.liberarPlaca(placa);
      });
    }
  });
});
