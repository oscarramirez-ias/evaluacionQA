# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: api-radicacion.spec.ts >> F1 Radicación del aviso >> CP-02 R4 vigencia incluye inicio y fin (valores límite)
- Location: exploracion\casos\api-radicacion.spec.ts:29:3

# Error details

```
Error: {"error":"La póliza POL-AU-10044 no estaba vigente en la fecha del siniestro"}

expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 422
```

# Test source

```ts
  1   | import { test, expect } from '../../lib/fixtures';
  2   | import { hoy, sumarDias, sumarAnios, diaHabilAntes, sabadoAnterior, diasHabilesEntre } from '../../lib/fechas';
  3   | import { datos, expandir, expandirObjeto } from './datos';
  4   | 
  5   | const P = datos.placas;
  6   | 
  7   | // Cada fila usa expect.soft: si una falla, las demás se siguen ejecutando y el caso queda en rojo.
  8   | // Antes de cada radicación se libera la placa, para que el caso se pueda repetir (D-08).
  9   | 
  10  | test.describe('F1 Radicación del aviso', () => {
  11  |   test('CP-01 R3/R5 fecha futura y prescripción (valores límite)', async ({ sira }) => {
  12  |     const filas = [
  13  |       { placa: P.CP01_futura, fecha: sumarDias(hoy(), 1), status: 422, nombre: 'hoy + 1 día' },
  14  |       { placa: P.CP01_futura, fecha: hoy(), status: 201, extemporaneo: false, nombre: 'hoy' },
  15  |       { placa: P.CP01_prescripcion, fecha: sumarDias(sumarAnios(hoy(), -2), -1), status: 422, nombre: 'hoy − 2 años − 1 día' },
  16  |       { placa: P.CP01_prescripcion, fecha: sumarAnios(hoy(), -2), status: 201, extemporaneo: true, nombre: 'hoy − 2 años' },
  17  |     ];
  18  |     for (const f of filas) {
  19  |       await test.step(`${f.nombre} (${f.fecha}) → ${f.status}`, async () => {
  20  |         await sira.liberarPlaca(f.placa);
  21  |         const r = await sira.radicar({ placa: f.placa, fecha_siniestro: f.fecha });
  22  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
  23  |         if (f.status === 201 && r.status === 201) expect.soft(r.body.extemporaneo).toBe(f.extemporaneo);
  24  |         await sira.liberarPlaca(f.placa);
  25  |       });
  26  |     }
  27  |   });
  28  | 
  29  |   test('CP-02 R4 vigencia incluye inicio y fin (valores límite)', async ({ sira }) => {
  30  |     const fin = (await sira.poliza(P.CP02_fin_vigencia)).body.vigencia_fin;
  31  |     const inicio = (await sira.poliza(P.CP02_inicio_vigencia)).body.vigencia_inicio;
  32  |     const filas = [
  33  |       { placa: P.CP02_fin_vigencia, fecha: fin, status: 201, nombre: 'día de fin' },
  34  |       { placa: P.CP02_fin_vigencia, fecha: sumarDias(fin, 1), status: 422, nombre: 'fin + 1 día' },
  35  |       { placa: P.CP02_inicio_vigencia, fecha: inicio, status: 201, nombre: 'día de inicio' },
  36  |       { placa: P.CP02_inicio_vigencia, fecha: sumarDias(inicio, -1), status: 422, nombre: 'inicio − 1 día' },
  37  |     ];
  38  |     for (const f of filas) {
  39  |       await test.step(`${f.placa} ${f.nombre} (${f.fecha}) → ${f.status}`, async () => {
  40  |         await sira.liberarPlaca(f.placa);
  41  |         const r = await sira.radicar({ placa: f.placa, fecha_siniestro: f.fecha });
> 42  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
      |                                                       ^ Error: {"error":"La póliza POL-AU-10044 no estaba vigente en la fecha del siniestro"}
  43  |         await sira.liberarPlaca(f.placa);
  44  |       });
  45  |     }
  46  |   });
  47  | 
  48  |   test('CP-03 R6 extemporáneo después de 3 días hábiles (valores límite)', async ({ sira }) => {
  49  |     const sabado = sabadoAnterior(hoy());
  50  |     const filas = [
  51  |       { fecha: diaHabilAntes(hoy(), 3), extemporaneo: false, nombre: '3 días hábiles' },
  52  |       { fecha: sabado, extemporaneo: diasHabilesEntre(sabado, hoy()) > 3, nombre: `sábado (${diasHabilesEntre(sabado, hoy())} días hábiles)` },
  53  |       { fecha: diaHabilAntes(hoy(), 4), extemporaneo: true, nombre: '4 días hábiles' },
  54  |     ];
  55  |     for (const f of filas) {
  56  |       await test.step(`${f.nombre} (${f.fecha}) → extemporaneo ${f.extemporaneo}`, async () => {
  57  |         await sira.liberarPlaca(P.CP03_moto);
  58  |         const r = await sira.radicar({ placa: P.CP03_moto, fecha_siniestro: f.fecha });
  59  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(201);
  60  |         expect.soft(r.body.extemporaneo).toBe(f.extemporaneo);
  61  |         await sira.liberarPlaca(P.CP03_moto);
  62  |       });
  63  |     }
  64  |   });
  65  | 
  66  |   test('CP-04 R8/R1 validación de campos (particiones y valores límite)', async ({ sira }) => {
  67  |     const placa = P.CP04_campos;
  68  |     await sira.liberarPlaca(placa);
  69  |     for (const inv of datos.CP04_invalidos) {
  70  |       const valor = expandir(inv.valor);
  71  |       await test.step(`inválido ${inv.campo} (${valor.length} caracteres) → 400`, async () => {
  72  |         const r = await sira.radicar({ placa, [inv.campo]: valor });
  73  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(400);
  74  |         const campos = (r.body?.detalles ?? []).map((d: any) => d.campo);
  75  |         expect.soft(campos, 'detalles debe nombrar el campo').toContain(inv.campo);
  76  |         await sira.liberarPlaca(placa); // por si el sistema lo aceptó por error
  77  |       });
  78  |     }
  79  |     for (const val of datos.CP04_validos) {
  80  |       const aviso = expandirObjeto(val);
  81  |       const etiqueta = Object.entries(aviso).map(([k, v]) => `${k}=${String(v).length > 20 ? `${String(v).length} car.` : v}`).join(', ');
  82  |       await test.step(`válido ${etiqueta} → 201`, async () => {
  83  |         const r = await sira.radicar({ placa, ...aviso });
  84  |         expect.soft(r.status, JSON.stringify(r.body)).toBe(201);
  85  |         if (r.status === 201) expect.soft(r.body.placa).toBe(placa);
  86  |         await sira.liberarPlaca(placa);
  87  |       });
  88  |     }
  89  |   });
  90  | 
  91  |   test('CP-05 R2/R7 quién puede radicar y cuándo (tabla de decisión)', async ({ sira }) => {
  92  |     const libre = P.CP05_libre;
  93  |     await sira.liberarPlaca(libre);
  94  |     await sira.prepararReclamacion(P.CP05_con_abierta, 'RADICADA');
  95  | 
  96  |     const filas = [
  97  |       { usuario: 'sin token', placa: libre, status: 401 },
  98  |       { usuario: 'analista1', placa: libre, status: 403 },
  99  |       { usuario: 'auditor1', placa: libre, status: 403 },
  100 |       { usuario: 'asesor1', placa: P.CP05_con_abierta, status: 409 },
  101 |       { usuario: 'asesor1', placa: libre, status: 201 },
  102 |       { usuario: 'asesor2', placa: libre, status: 409 },
  103 |     ] as const;
  104 |     for (const [i, f] of filas.entries()) {
  105 |       await test.step(`#${i + 1} ${f.usuario} ${f.placa} → ${f.status}`, async () => {
  106 |         const r = await sira.radicar({ placa: f.placa }, f.usuario);
  107 |         expect.soft(r.status, JSON.stringify(r.body)).toBe(f.status);
  108 |       });
  109 |     }
  110 |     await sira.liberarPlaca(libre);
  111 |   });
  112 | });
  113 | 
```