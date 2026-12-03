# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: api-estados.spec.ts >> F2 Cambios de estado y liquidación >> CP-08 R10 permisos por rol en los cambios de estado (tabla de decisión)
- Location: exploracion\casos\api-estados.spec.ts:63:3

# Error details

```
Error: {"numero":"RC-001916","placa":"GZB430","poliza":"POL-AU-11006","fecha_siniestro":"2026-12-03","fecha_radicacion":"2026-12-03","tipo_evento":"CHOQUE","ciudad":"Bogotá","descripcion":"Choque leve en semáforo, daño en bómper.","telefono_contacto":"3001234567","estado":"DESISTIDA","extemporaneo":false,"valor_estimado_reparacion":null,"tipo_perdida":null,"deducible":null,"indemnizacion":null,"motivo_objecion":null,"radicada_por":"asesor1","historial":[{"estado":"RADICADA","usuario":"asesor1","fecha":"2026-12-03"},{"estado":"DESISTIDA","usuario":"auditor1","fecha":"2026-12-03"}]}

expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 200
```

```
Error: {"numero":"RC-001917","placa":"GZB430","poliza":"POL-AU-11006","fecha_siniestro":"2026-12-03","fecha_radicacion":"2026-12-03","tipo_evento":"CHOQUE","ciudad":"Bogotá","descripcion":"Choque leve en semáforo, daño en bómper.","telefono_contacto":"3001234567","estado":"EN_ANALISIS","extemporaneo":false,"valor_estimado_reparacion":null,"tipo_perdida":null,"deducible":null,"indemnizacion":null,"motivo_objecion":null,"radicada_por":"asesor1","historial":[{"estado":"RADICADA","usuario":"asesor1","fecha":"2026-12-03"},{"estado":"EN_ANALISIS","usuario":"auditor1","fecha":"2026-12-03"}]}

expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 200
```

# Test source

```ts
  1   | import { test, expect } from '../../lib/fixtures';
  2   | import { datos } from './datos';
  3   | 
  4   | const P = datos.placas;
  5   | 
  6   | test.describe('F2 Cambios de estado y liquidación', () => {
  7   |   test('CP-06 R9/R12 ciclo de vida completo (transición de estados, camino válido)', async ({ sira }) => {
  8   |     await sira.liberarPlaca(P.CP06_ciclo);
  9   |     const radicada = await sira.radicar({ placa: P.CP06_ciclo });
  10  |     expect(radicada.status, JSON.stringify(radicada.body)).toBe(201);
  11  |     const numero = radicada.body.numero;
  12  | 
  13  |     const pasos = [
  14  |       { cuerpo: { estado: 'EN_ANALISIS' } },
  15  |       { cuerpo: { estado: 'APROBADA', valor_estimado_reparacion: 8_000_000 } },
  16  |       { cuerpo: { estado: 'PAGADA' } },
  17  |     ];
  18  |     let actual = radicada.body;
  19  |     for (const p of pasos) {
  20  |       await test.step(`${actual.estado} → ${p.cuerpo.estado} → 200`, async () => {
  21  |         const r = await sira.cambiarEstado(numero, p.cuerpo);
  22  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(200);
  23  |         if (r.status === 200) actual = r.body;
  24  |       });
  25  |     }
  26  |     await test.step('liquidación de 8.000.000: parcial, deducible 1 SMMLV', async () => {
  27  |       expect.soft(actual.tipo_perdida).toBe('PERDIDA_PARCIAL');
  28  |       expect.soft(actual.deducible).toBe(1_500_000);
  29  |       expect.soft(actual.indemnizacion).toBe(6_500_000);
  30  |     });
  31  |     await test.step('historial con 4 entradas en orden', async () => {
  32  |       expect.soft(actual.historial.map((h: any) => h.estado)).toEqual(['RADICADA', 'EN_ANALISIS', 'APROBADA', 'PAGADA']);
  33  |       expect.soft(actual.historial.map((h: any) => h.usuario)).toEqual(['asesor1', 'analista1', 'analista1', 'analista1']);
  34  |     });
  35  |   });
  36  | 
  37  |   test('CP-07 R9 transiciones no permitidas (transición de estados)', async ({ sira }) => {
  38  |     const radicada = await sira.prepararReclamacion(P.CP07_radicada, 'RADICADA');
  39  |     const enAnalisis = await sira.prepararReclamacion(P.CP07_en_analisis, 'EN_ANALISIS');
  40  |     const pagada = await sira.prepararReclamacion(P.CP07_pagada, 'PAGADA');
  41  |     const objetada = (await sira.buscar({ placa: P.CP07_objetada, estado: 'OBJETADA' })).body.items[0];
  42  | 
  43  |     const filas = [
  44  |       { c: radicada, destino: { estado: 'APROBADA', valor_estimado_reparacion: 8_000_000 } },
  45  |       { c: radicada, destino: { estado: 'PAGADA' } },
  46  |       { c: enAnalisis, destino: { estado: 'PAGADA' } },
  47  |       { c: enAnalisis, destino: { estado: 'DESISTIDA' } },
  48  |       { c: objetada, destino: { estado: 'EN_ANALISIS' } },
  49  |       { c: pagada, destino: { estado: 'DESISTIDA' } },
  50  |     ];
  51  |     for (const f of filas) {
  52  |       await test.step(`${f.c.numero} ${f.c.estado} → ${f.destino.estado} → 409`, async () => {
  53  |         const r = await sira.cambiarEstado(f.c.numero, f.destino);
  54  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(409);
  55  |         const despues = (await sira.buscar({ placa: f.c.placa, tamano: 50 })).body.items.find((x: any) => x.numero === f.c.numero);
  56  |         expect.soft(despues?.estado, 'el estado no debe cambiar').toBe(f.c.estado);
  57  |       });
  58  |     }
  59  |     await sira.liberarPlaca(P.CP07_radicada);
  60  |     await sira.liberarPlaca(P.CP07_en_analisis);
  61  |   });
  62  | 
  63  |   test('CP-08 R10 permisos por rol en los cambios de estado (tabla de decisión)', async ({ sira }) => {
  64  |     // Cada fila parte de una reclamación RADICADA: si una fila cambia el estado por error,
  65  |     // la siguiente no hereda ese efecto (prepararReclamacion crea una nueva si hace falta).
  66  |     const filas = [
  67  |       { usuario: 'asesor1', placa: P.CP08_a, estado: 'EN_ANALISIS', status: 403 },
  68  |       { usuario: 'auditor1', placa: P.CP08_a, estado: 'DESISTIDA', status: 403 },
  69  |       { usuario: 'auditor1', placa: P.CP08_a, estado: 'EN_ANALISIS', status: 403 },
  70  |       { usuario: 'asesor1', placa: P.CP08_a, estado: 'DESISTIDA', status: 200 },
  71  |       { usuario: 'analista1', placa: P.CP08_b, estado: 'DESISTIDA', status: 200 },
  72  |     ] as const;
  73  |     for (const [i, f] of filas.entries()) {
  74  |       await test.step(`#${i + 1} ${f.usuario} ${f.placa} RADICADA → ${f.estado} → ${f.status}`, async () => {
  75  |         const c = await sira.prepararReclamacion(f.placa, 'RADICADA');
  76  |         const r = await sira.cambiarEstado(c.numero, { estado: f.estado }, f.usuario);
> 77  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
      |                                                       ^ Error: {"numero":"RC-001917","placa":"GZB430","poliza":"POL-AU-11006","fecha_siniestro":"2026-12-03","fecha_radicacion":"2026-12-03","tipo_evento":"CHOQUE","ciudad":"Bogotá","descripcion":"Choque leve en semáforo, daño en bómper.","telefono_contacto":"3001234567","estado":"EN_ANALISIS","extemporaneo":false,"valor_estimado_reparacion":null,"tipo_perdida":null,"deducible":null,"indemnizacion":null,"motivo_objecion":null,"radicada_por":"asesor1","historial":[{"estado":"RADICADA","usuario":"asesor1","fecha":"2026-12-03"},{"estado":"EN_ANALISIS","usuario":"auditor1","fecha":"2026-12-03"}]}
  78  |       });
  79  |     }
  80  |     await sira.liberarPlaca(P.CP08_a);
  81  |     await sira.liberarPlaca(P.CP08_b);
  82  |   });
  83  | 
  84  |   test('CP-09 R12 liquidación de la indemnización (valores límite)', async ({ sira }) => {
  85  |     for (const f of datos.CP09_liquidacion) {
  86  |       await test.step(`${f.placa} estimado ${f.valor} → ${f.status} ${f.tipo_perdida ?? ''}`, async () => {
  87  |         const c = await sira.prepararReclamacion(f.placa, 'EN_ANALISIS');
  88  |         const r = await sira.cambiarEstado(c.numero, { estado: 'APROBADA', valor_estimado_reparacion: f.valor });
  89  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
  90  |         if (f.status === 200 && r.status === 200) {
  91  |           expect.soft(r.body.tipo_perdida).toBe(f.tipo_perdida);
  92  |           expect.soft(r.body.deducible).toBe(f.deducible);
  93  |           expect.soft(r.body.indemnizacion).toBe(f.indemnizacion);
  94  |         }
  95  |         if (f.status === 422) {
  96  |           const despues = (await sira.buscar({ placa: f.placa, estado: 'EN_ANALISIS' })).body.items;
  97  |           expect.soft(despues.map((x: any) => x.numero), 'debe seguir EN_ANALISIS').toContain(c.numero);
  98  |         }
  99  |         await sira.liberarPlaca(f.placa);
  100 |       });
  101 |     }
  102 |   });
  103 | 
  104 |   test('CP-10 R11 motivo de objeción (valores límite)', async ({ sira }) => {
  105 |     const c = await sira.prepararReclamacion(P.CP10_objecion, 'EN_ANALISIS');
  106 |     const m = datos.CP10_motivos;
  107 |     const filas = [
  108 |       { nombre: 'sin motivo', cuerpo: { estado: 'OBJETADA' }, status: 400 },
  109 |       { nombre: '19 caracteres', cuerpo: { estado: 'OBJETADA', motivo: m.corto_19 }, status: 400 },
  110 |       { nombre: '20 caracteres', cuerpo: { estado: 'OBJETADA', motivo: m.limite_20 }, status: 200 },
  111 |     ];
  112 |     for (const f of filas) {
  113 |       await test.step(`${f.nombre} → ${f.status}`, async () => {
  114 |         const r = await sira.cambiarEstado(c.numero, f.cuerpo);
  115 |         expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
  116 |         if (f.status === 200 && r.status === 200) {
  117 |           expect.soft(r.body.estado).toBe('OBJETADA');
  118 |           expect.soft(r.body.motivo_objecion).toBe(m.limite_20);
  119 |         }
  120 |       });
  121 |     }
  122 |     await sira.liberarPlaca(P.CP10_objecion);
  123 |   });
  124 | });
  125 | 
```