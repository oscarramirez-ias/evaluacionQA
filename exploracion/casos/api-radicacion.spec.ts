import { test, expect } from '../../lib/fixtures';
import { hoy, sumarDias, sumarAnios, diaHabilAntes, sabadoAnterior, diasHabilesEntre } from '../../lib/fechas';
import { datos, expandir, expandirObjeto } from './datos';

const P = datos.placas;

// Cada fila usa expect.soft: si una falla, las demás se siguen ejecutando y el caso queda en rojo.
// Antes de cada radicación se libera la placa, para que el caso se pueda repetir (D-08).

test.describe('F1 Radicación del aviso', () => {
  test('CP-01 R3/R5 fecha futura y prescripción (valores límite)', async ({ sira }) => {
    const filas = [
      { placa: P.CP01_futura, fecha: sumarDias(hoy(), 1), status: 422, nombre: 'hoy + 1 día' },
      { placa: P.CP01_futura, fecha: hoy(), status: 201, extemporaneo: false, nombre: 'hoy' },
      { placa: P.CP01_prescripcion, fecha: sumarDias(sumarAnios(hoy(), -2), -1), status: 422, nombre: 'hoy − 2 años − 1 día' },
      { placa: P.CP01_prescripcion, fecha: sumarAnios(hoy(), -2), status: 201, extemporaneo: true, nombre: 'hoy − 2 años' },
    ];
    for (const f of filas) {
      await test.step(`${f.nombre} (${f.fecha}) → ${f.status}`, async () => {
        await sira.liberarPlaca(f.placa);
        const r = await sira.radicar({ placa: f.placa, fecha_siniestro: f.fecha });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
        if (f.status === 201 && r.status === 201) expect.soft(r.body.extemporaneo).toBe(f.extemporaneo);
        await sira.liberarPlaca(f.placa);
      });
    }
  });

  test('CP-02 R4 vigencia incluye inicio y fin (valores límite)', async ({ sira }) => {
    const fin = (await sira.poliza(P.CP02_fin_vigencia)).body.vigencia_fin;
    const inicio = (await sira.poliza(P.CP02_inicio_vigencia)).body.vigencia_inicio;
    const filas = [
      { placa: P.CP02_fin_vigencia, fecha: fin, status: 201, nombre: 'día de fin' },
      { placa: P.CP02_fin_vigencia, fecha: sumarDias(fin, 1), status: 422, nombre: 'fin + 1 día' },
      { placa: P.CP02_inicio_vigencia, fecha: inicio, status: 201, nombre: 'día de inicio' },
      { placa: P.CP02_inicio_vigencia, fecha: sumarDias(inicio, -1), status: 422, nombre: 'inicio − 1 día' },
    ];
    for (const f of filas) {
      await test.step(`${f.placa} ${f.nombre} (${f.fecha}) → ${f.status}`, async () => {
        await sira.liberarPlaca(f.placa);
        const r = await sira.radicar({ placa: f.placa, fecha_siniestro: f.fecha });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
        await sira.liberarPlaca(f.placa);
      });
    }
  });

  test('CP-03 R6 extemporáneo después de 3 días hábiles (valores límite)', async ({ sira }) => {
    const sabado = sabadoAnterior(hoy());
    const filas = [
      { fecha: diaHabilAntes(hoy(), 3), extemporaneo: false, nombre: '3 días hábiles' },
      { fecha: sabado, extemporaneo: diasHabilesEntre(sabado, hoy()) > 3, nombre: `sábado (${diasHabilesEntre(sabado, hoy())} días hábiles)` },
      { fecha: diaHabilAntes(hoy(), 4), extemporaneo: true, nombre: '4 días hábiles' },
    ];
    for (const f of filas) {
      await test.step(`${f.nombre} (${f.fecha}) → extemporaneo ${f.extemporaneo}`, async () => {
        await sira.liberarPlaca(P.CP03_moto);
        const r = await sira.radicar({ placa: P.CP03_moto, fecha_siniestro: f.fecha });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(201);
        expect.soft(r.body.extemporaneo).toBe(f.extemporaneo);
        await sira.liberarPlaca(P.CP03_moto);
      });
    }
  });

  test('CP-04 R8/R1 validación de campos (particiones y valores límite)', async ({ sira }) => {
    const placa = P.CP04_campos;
    await sira.liberarPlaca(placa);
    for (const inv of datos.CP04_invalidos) {
      const valor = expandir(inv.valor);
      await test.step(`inválido ${inv.campo} (${valor.length} caracteres) → 400`, async () => {
        const r = await sira.radicar({ placa, [inv.campo]: valor });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(400);
        const campos = (r.body?.detalles ?? []).map((d: any) => d.campo);
        expect.soft(campos, 'detalles debe nombrar el campo').toContain(inv.campo);
        await sira.liberarPlaca(placa); // por si el sistema lo aceptó por error
      });
    }
    for (const val of datos.CP04_validos) {
      const aviso = expandirObjeto(val);
      const etiqueta = Object.entries(aviso).map(([k, v]) => `${k}=${String(v).length > 20 ? `${String(v).length} car.` : v}`).join(', ');
      await test.step(`válido ${etiqueta} → 201`, async () => {
        const r = await sira.radicar({ placa, ...aviso });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(201);
        if (r.status === 201) expect.soft(r.body.placa).toBe(placa);
        await sira.liberarPlaca(placa);
      });
    }
  });

  test('CP-05 R2/R7 quién puede radicar y cuándo (tabla de decisión)', async ({ sira }) => {
    const libre = P.CP05_libre;
    await sira.liberarPlaca(libre);
    await sira.prepararReclamacion(P.CP05_con_abierta, 'RADICADA');

    const filas = [
      { usuario: 'sin token', placa: libre, status: 401 },
      { usuario: 'analista1', placa: libre, status: 403 },
      { usuario: 'auditor1', placa: libre, status: 403 },
      { usuario: 'asesor1', placa: P.CP05_con_abierta, status: 409 },
      { usuario: 'asesor1', placa: libre, status: 201 },
      { usuario: 'asesor2', placa: libre, status: 409 },
    ] as const;
    for (const [i, f] of filas.entries()) {
      await test.step(`#${i + 1} ${f.usuario} ${f.placa} → ${f.status}`, async () => {
        const r = await sira.radicar({ placa: f.placa }, f.usuario);
        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
      });
    }
    await sira.liberarPlaca(libre);
  });
});
