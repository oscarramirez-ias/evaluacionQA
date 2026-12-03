import { test, expect } from '../../lib/fixtures';
import { datos } from './datos';

const P = datos.placas;

test.describe('F2 Cambios de estado y liquidación', () => {
  test('CP-06 R9/R12 ciclo de vida completo (transición de estados, camino válido)', async ({ sira }) => {
    await sira.liberarPlaca(P.CP06_ciclo);
    const radicada = await sira.radicar({ placa: P.CP06_ciclo });
    expect(radicada.status, JSON.stringify(radicada.body)).toBe(201);
    const numero = radicada.body.numero;

    const pasos = [
      { cuerpo: { estado: 'EN_ANALISIS' } },
      { cuerpo: { estado: 'APROBADA', valor_estimado_reparacion: 8_000_000 } },
      { cuerpo: { estado: 'PAGADA' } },
    ];
    let actual = radicada.body;
    for (const p of pasos) {
      await test.step(`${actual.estado} → ${p.cuerpo.estado} → 200`, async () => {
        const r = await sira.cambiarEstado(numero, p.cuerpo);
        expect.soft(r.status, JSON.stringify(r.body)).toBe(200);
        if (r.status === 200) actual = r.body;
      });
    }
    await test.step('liquidación de 8.000.000: parcial, deducible 1 SMMLV', async () => {
      expect.soft(actual.tipo_perdida).toBe('PERDIDA_PARCIAL');
      expect.soft(actual.deducible).toBe(1_500_000);
      expect.soft(actual.indemnizacion).toBe(6_500_000);
    });
    await test.step('historial con 4 entradas en orden', async () => {
      expect.soft(actual.historial.map((h: any) => h.estado)).toEqual(['RADICADA', 'EN_ANALISIS', 'APROBADA', 'PAGADA']);
      expect.soft(actual.historial.map((h: any) => h.usuario)).toEqual(['asesor1', 'analista1', 'analista1', 'analista1']);
    });
  });

  test('CP-07 R9 transiciones no permitidas (transición de estados)', async ({ sira }) => {
    const radicada = await sira.prepararReclamacion(P.CP07_radicada, 'RADICADA');
    const enAnalisis = await sira.prepararReclamacion(P.CP07_en_analisis, 'EN_ANALISIS');
    const pagada = await sira.prepararReclamacion(P.CP07_pagada, 'PAGADA');
    const objetada = (await sira.buscar({ placa: P.CP07_objetada, estado: 'OBJETADA' })).body.items[0];

    const filas = [
      { c: radicada, destino: { estado: 'APROBADA', valor_estimado_reparacion: 8_000_000 } },
      { c: radicada, destino: { estado: 'PAGADA' } },
      { c: enAnalisis, destino: { estado: 'PAGADA' } },
      { c: enAnalisis, destino: { estado: 'DESISTIDA' } },
      { c: objetada, destino: { estado: 'EN_ANALISIS' } },
      { c: pagada, destino: { estado: 'DESISTIDA' } },
    ];
    for (const f of filas) {
      await test.step(`${f.c.numero} ${f.c.estado} → ${f.destino.estado} → 409`, async () => {
        const r = await sira.cambiarEstado(f.c.numero, f.destino);
        expect.soft(r.status, JSON.stringify(r.body)).toBe(409);
        const despues = (await sira.buscar({ placa: f.c.placa, tamano: 50 })).body.items.find((x: any) => x.numero === f.c.numero);
        expect.soft(despues?.estado, 'el estado no debe cambiar').toBe(f.c.estado);
      });
    }
    await sira.liberarPlaca(P.CP07_radicada);
    await sira.liberarPlaca(P.CP07_en_analisis);
  });

  test('CP-08 R10 permisos por rol en los cambios de estado (tabla de decisión)', async ({ sira }) => {
    // Cada fila parte de una reclamación RADICADA: si una fila cambia el estado por error,
    // la siguiente no hereda ese efecto (prepararReclamacion crea una nueva si hace falta).
    const filas = [
      { usuario: 'asesor1', placa: P.CP08_a, estado: 'EN_ANALISIS', status: 403 },
      { usuario: 'auditor1', placa: P.CP08_a, estado: 'DESISTIDA', status: 403 },
      { usuario: 'auditor1', placa: P.CP08_a, estado: 'EN_ANALISIS', status: 403 },
      { usuario: 'asesor1', placa: P.CP08_a, estado: 'DESISTIDA', status: 200 },
      { usuario: 'analista1', placa: P.CP08_b, estado: 'DESISTIDA', status: 200 },
    ] as const;
    for (const [i, f] of filas.entries()) {
      await test.step(`#${i + 1} ${f.usuario} ${f.placa} RADICADA → ${f.estado} → ${f.status}`, async () => {
        const c = await sira.prepararReclamacion(f.placa, 'RADICADA');
        const r = await sira.cambiarEstado(c.numero, { estado: f.estado }, f.usuario);
        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
      });
    }
    await sira.liberarPlaca(P.CP08_a);
    await sira.liberarPlaca(P.CP08_b);
  });

  test('CP-09 R12 liquidación de la indemnización (valores límite)', async ({ sira }) => {
    for (const f of datos.CP09_liquidacion) {
      await test.step(`${f.placa} estimado ${f.valor} → ${f.status} ${f.tipo_perdida ?? ''}`, async () => {
        const c = await sira.prepararReclamacion(f.placa, 'EN_ANALISIS');
        const r = await sira.cambiarEstado(c.numero, { estado: 'APROBADA', valor_estimado_reparacion: f.valor });
        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
        if (f.status === 200 && r.status === 200) {
          expect.soft(r.body.tipo_perdida).toBe(f.tipo_perdida);
          expect.soft(r.body.deducible).toBe(f.deducible);
          expect.soft(r.body.indemnizacion).toBe(f.indemnizacion);
        }
        if (f.status === 422) {
          const despues = (await sira.buscar({ placa: f.placa, estado: 'EN_ANALISIS' })).body.items;
          expect.soft(despues.map((x: any) => x.numero), 'debe seguir EN_ANALISIS').toContain(c.numero);
        }
        await sira.liberarPlaca(f.placa);
      });
    }
  });

  test('CP-10 R11 motivo de objeción (valores límite)', async ({ sira }) => {
    const c = await sira.prepararReclamacion(P.CP10_objecion, 'EN_ANALISIS');
    const m = datos.CP10_motivos;
    const filas = [
      { nombre: 'sin motivo', cuerpo: { estado: 'OBJETADA' }, status: 400 },
      { nombre: '19 caracteres', cuerpo: { estado: 'OBJETADA', motivo: m.corto_19 }, status: 400 },
      { nombre: '20 caracteres', cuerpo: { estado: 'OBJETADA', motivo: m.limite_20 }, status: 200 },
    ];
    for (const f of filas) {
      await test.step(`${f.nombre} → ${f.status}`, async () => {
        const r = await sira.cambiarEstado(c.numero, f.cuerpo);
        expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
        if (f.status === 200 && r.status === 200) {
          expect.soft(r.body.estado).toBe('OBJETADA');
          expect.soft(r.body.motivo_objecion).toBe(m.limite_20);
        }
      });
    }
    await sira.liberarPlaca(P.CP10_objecion);
  });
});
