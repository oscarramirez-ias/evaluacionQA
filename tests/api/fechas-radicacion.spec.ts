import { test, expect } from '../../lib/fixtures';
import { hoy, sumarDias } from '../../lib/fechas';
import { anotarDefecto } from '../apoyo/defectos';
import { datos } from '../apoyo/datos';

const { placa, dias_atras_dentro_de_plazo } = datos.api.API03_fechas;

test.describe('API-03 Límites de fecha del siniestro (R3, R4, R5) — CP-01 y CP-02', () => {
  test.beforeEach(async ({ sira }) => {
    await sira.liberarPlaca(placa);
  });
  test.afterEach(async ({ sira }) => {
    await sira.liberarPlaca(placa);
  });

  test('rechaza fecha futura y anterior a la vigencia; acepta hoy, el inicio de vigencia y avisos de más de 30 días', async ({ sira }) => {
    // La vigencia se calcula desde el arranque del contenedor: se consulta en cada ejecución.
    const { vigencia_inicio } = (await sira.poliza(placa)).body;
    const filas = [
      { regla: 'R3', fecha: sumarDias(hoy(), 1), nombre: 'hoy + 1 día', status: 422 },
      { regla: 'R3', fecha: hoy(), nombre: 'hoy', status: 201 },
      { regla: 'R5', fecha: sumarDias(hoy(), -dias_atras_dentro_de_plazo), nombre: `hace ${dias_atras_dentro_de_plazo} días (dentro de los 2 años)`, status: 201, defecto: 'DEF-01' },
      { regla: 'R4', fecha: sumarDias(vigencia_inicio, -1), nombre: 'inicio de vigencia − 1 día', status: 422 },
      { regla: 'R4', fecha: vigencia_inicio, nombre: 'día de inicio de vigencia', status: 201, defecto: 'DEF-01' },
    ];
    for (const f of filas) {
      await test.step(`${f.regla} ${f.nombre} (${f.fecha}) → ${f.status}`, async () => {
        anotarDefecto(f.defecto, `${f.regla} ${f.nombre}`);
        const r = await sira.radicar({ placa, fecha_siniestro: f.fecha });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
        await sira.liberarPlaca(placa);
      });
    }
  });
});
