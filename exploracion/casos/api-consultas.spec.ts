import { test, expect } from '../../lib/fixtures';
import { datos } from './datos';

const P = datos.placas;

test.describe('F3 Bandeja y F4 Póliza', () => {
  test('CP-11 filtros y paginación de la bandeja (particiones y valores límite)', async ({ sira }) => {
    await test.step('placa=ABC123 solo trae ABC123', async () => {
      const r = await sira.buscar({ placa: 'ABC123' });
      expect.soft(r.status).toBe(200);
      expect.soft(r.body.items.length).toBeGreaterThan(0);
      expect.soft(r.body.items.every((i: any) => i.placa === 'ABC123')).toBe(true);
    });
    await test.step('placa=abc123 se normaliza igual que ABC123', async () => {
      const mayus = await sira.buscar({ placa: 'ABC123' });
      const minus = await sira.buscar({ placa: 'abc123' });
      expect.soft(minus.body.total).toBe(mayus.body.total);
    });
    await test.step(`poliza=${P.CP11_flota} trae las 1.500 de la flota`, async () => {
      const r = await sira.buscar({ poliza: P.CP11_flota, tamano: 50 });
      expect.soft(r.body.total).toBe(1500);
      expect.soft(r.body.items.every((i: any) => i.poliza === P.CP11_flota)).toBe(true);
    });
    await test.step('filtros combinados poliza + estado', async () => {
      const r = await sira.buscar({ poliza: P.CP11_flota, estado: 'OBJETADA', tamano: 50 });
      expect.soft(r.status).toBe(200);
      expect.soft(r.body.items.every((i: any) => i.poliza === P.CP11_flota && i.estado === 'OBJETADA')).toBe(true);
    });
    await test.step('estado=XYZ → 400', async () => {
      expect.soft((await sira.buscar({ estado: 'XYZ' })).status).toBe(400);
    });
    for (const [q, status] of [
      [{ tamano: 0 }, 400], [{ tamano: 1 }, 200], [{ tamano: 50 }, 200], [{ tamano: 51 }, 400],
      [{ pagina: 0 }, 400], [{ pagina: -1 }, 400], [{ pagina: 'abc' }, 400], [{ pagina: 9999 }, 200],
    ] as const) {
      await test.step(`${JSON.stringify(q)} → ${status}`, async () => {
        const r = await sira.buscar(q);
        expect.soft(r.status).toBe(status);
        if (status === 200 && 'tamano' in q) expect.soft(r.body.items.length).toBe(q.tamano);
        if ('pagina' in q && q.pagina === 9999) expect.soft(r.body.items).toEqual([]);
      });
    }
    await test.step('por defecto 20 por página y orden de la más reciente a la más antigua', async () => {
      const r = await sira.buscar({});
      expect.soft(r.body.tamano).toBe(20);
      const fechas = r.body.items.map((i: any) => i.fecha_radicacion);
      expect.soft(fechas).toEqual([...fechas].sort().reverse());
    });
    await test.step('páginas 1 y 2 sin reclamaciones repetidas', async () => {
      const p1 = await sira.buscar({ poliza: P.CP11_flota, pagina: 1, tamano: 50 });
      const p2 = await sira.buscar({ poliza: P.CP11_flota, pagina: 2, tamano: 50 });
      const ids = new Set(p1.body.items.map((i: any) => i.numero));
      expect.soft(p2.body.items.filter((i: any) => ids.has(i.numero))).toEqual([]);
    });
  });

  test('CP-12 R1/R13 consulta de póliza y enmascaramiento (particiones)', async ({ sira }) => {
    const filas = [
      { placa: P.CP12_vehiculo, usuario: 'asesor1', status: 200 },
      { placa: P.CP12_moto, usuario: 'asesor1', status: 200, tipo: 'MOTOCICLETA' },
      { placa: P.CP12_vehiculo.toLowerCase(), usuario: 'asesor1', status: 200, placaEsperada: P.CP12_vehiculo },
      { placa: P.CP12_formato_invalido, usuario: 'asesor1', status: 400 },
      { placa: P.CP12_sin_poliza, usuario: 'asesor1', status: 404 },
      { placa: P.CP12_vehiculo, usuario: 'sin token', status: 401 },
      { placa: P.CP12_vehiculo, usuario: 'auditor1', status: 200 },
    ] as const;
    for (const f of filas) {
      await test.step(`${f.placa} (${f.usuario}) → ${f.status}`, async () => {
        const r = await sira.poliza(f.placa, f.usuario);
        expect.soft(r.status).toBe(f.status);
        if ('tipo' in f) expect.soft(r.body.tipo_vehiculo).toBe(f.tipo);
        if ('placaEsperada' in f) expect.soft(r.body.placa).toBe(f.placaEsperada);
        if (r.status === 200) {
          expect.soft(r.body.documento_tomador, 'R13: documento enmascarado').toMatch(/\*{4,}\d{1,4}$/);
        }
      });
    }
    await test.step('R13 en la flota (NIT)', async () => {
      const r = await sira.poliza('TDV001');
      expect.soft(r.body.documento_tomador).toMatch(/\*{4,}\d{1,4}$/);
    });
  });
});
