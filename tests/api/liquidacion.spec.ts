import { test, expect } from '../../lib/fixtures';
import { anotarDefecto } from '../apoyo/defectos';
import { datos } from '../apoyo/datos';

const caso = datos.api.API01_liquidacion;

test.describe('API-01 Liquidación de la indemnización (R12, sección 5) — CP-09', () => {
  test.afterEach(async ({ sira }) => {
    await sira.liberarPlaca(caso.placa);
  });

  test('liquida pérdida total, parcial, mínimo de 1 SMMLV y rechaza si no supera el deducible', async ({ sira }) => {
    for (const f of caso.filas) {
      await test.step(`estimado ${f.valor} (${f.nombre}) → ${f.status}`, async () => {
        anotarDefecto(f.defecto, `estimado ${f.valor}`);
        const reclamacion = await sira.prepararReclamacion(caso.placa, 'EN_ANALISIS');

        const r = await sira.cambiarEstado(reclamacion.numero, { estado: 'APROBADA', valor_estimado_reparacion: f.valor });

        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
        if (f.status === 200) {
          expect.soft(r.body.tipo_perdida, 'tipo_perdida').toBe(f.tipo_perdida);
          expect.soft(r.body.deducible, 'deducible').toBe(f.deducible);
          expect.soft(r.body.indemnizacion, 'indemnizacion').toBe(f.indemnizacion);
        }
        // Se cierra antes de la siguiente fila para que cada fila parta de una reclamación nueva.
        await sira.liberarPlaca(caso.placa);
      });
    }
  });
});
