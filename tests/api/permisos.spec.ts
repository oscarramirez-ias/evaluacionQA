import { test, expect } from '../../lib/fixtures';
import type { Usuario } from '../../lib/config';
import { anotarDefecto } from '../apoyo/defectos';
import { datos } from '../apoyo/datos';

const caso = datos.api.API02_permisos;

test.describe('API-02 Permisos por rol en los cambios de estado (R10) — CP-08', () => {
  test.afterEach(async ({ sira }) => {
    await sira.liberarPlaca(caso.placa);
  });

  test('el auditor no cambia estados y el asesor solo registra DESISTIDA', async ({ sira }) => {
    for (const f of caso.filas) {
      await test.step(`${f.usuario}: RADICADA → ${f.estado} → ${f.status}`, async () => {
        anotarDefecto(f.defecto, `${f.usuario} → ${f.estado}`);
        // Cada fila parte de una reclamación RADICADA: si una fila cambia el estado por un
        // defecto, la siguiente no hereda ese efecto.
        const reclamacion = await sira.prepararReclamacion(caso.placa, 'RADICADA');

        const r = await sira.cambiarEstado(reclamacion.numero, { estado: f.estado }, f.usuario as Usuario);

        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
        await sira.liberarPlaca(caso.placa);
      });
    }
  });
});
