# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-interfaz.spec.ts >> F6 Inicio de sesión y F5 Interfaz >> CP-15 accesibilidad WCAG 2.2 AA básica y navegador (no funcional)
- Location: exploracion\casos\ui-interfaz.spec.ts:47:3

# Error details

```
Error: campo «Placa» sin etiqueta asociada

expect(locator).toHaveCount(expected) failed

Locator:  getByLabel('Placa', { exact: true })
Expected: 1
Received: 0
Timeout:  1000ms

Call log:
  - campo «Placa» sin etiqueta asociada getByLabel('Placa', { exact: true }) with timeout 1000ms
  - waiting for getByLabel('Placa', { exact: true })
    10 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: campo «Fecha del siniestro» sin etiqueta asociada

expect(locator).toHaveCount(expected) failed

Locator:  getByLabel('Fecha del siniestro', { exact: true })
Expected: 1
Received: 0
Timeout:  1000ms

Call log:
  - campo «Fecha del siniestro» sin etiqueta asociada getByLabel('Fecha del siniestro', { exact: true }) with timeout 1000ms
  - waiting for getByLabel('Fecha del siniestro', { exact: true })
    11 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: campo «Tipo de evento» sin etiqueta asociada

expect(locator).toHaveCount(expected) failed

Locator:  getByLabel('Tipo de evento', { exact: true })
Expected: 1
Received: 0
Timeout:  1000ms

Call log:
  - campo «Tipo de evento» sin etiqueta asociada getByLabel('Tipo de evento', { exact: true }) with timeout 1000ms
  - waiting for getByLabel('Tipo de evento', { exact: true })
    11 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: campo «Ciudad» sin etiqueta asociada

expect(locator).toHaveCount(expected) failed

Locator:  getByLabel('Ciudad', { exact: true })
Expected: 1
Received: 0
Timeout:  1000ms

Call log:
  - campo «Ciudad» sin etiqueta asociada getByLabel('Ciudad', { exact: true }) with timeout 1000ms
  - waiting for getByLabel('Ciudad', { exact: true })
    11 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: campo «Descripción» sin etiqueta asociada

expect(locator).toHaveCount(expected) failed

Locator:  getByLabel('Descripción', { exact: true })
Expected: 1
Received: 0
Timeout:  1000ms

Call log:
  - campo «Descripción» sin etiqueta asociada getByLabel('Descripción', { exact: true }) with timeout 1000ms
  - waiting for getByLabel('Descripción', { exact: true })
    11 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: campo «Celular de contacto» sin etiqueta asociada

expect(locator).toHaveCount(expected) failed

Locator:  getByLabel('Celular de contacto', { exact: true })
Expected: 1
Received: 0
Timeout:  1000ms

Call log:
  - campo «Celular de contacto» sin etiqueta asociada getByLabel('Celular de contacto', { exact: true }) with timeout 1000ms
  - waiting for getByLabel('Celular de contacto', { exact: true })
    11 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: campos inválidos marcados con aria-invalid

expect(locator).not.toHaveCount(expected) failed

Locator:  locator('[aria-invalid="true"]')
Expected: not 0
Received: 0
Timeout:  1000ms

Call log:
  - campos inválidos marcados con aria-invalid locator('[aria-invalid="true"]') with timeout 1000ms
  - waiting for locator('[aria-invalid="true"]')
    11 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: mensaje de error en texto anunciado

expect(locator).not.toHaveCount(expected) failed

Locator:  getByRole('alert')
Expected: not 0
Received: 0
Timeout:  1000ms

Call log:
  - mensaje de error en texto anunciado getByRole('alert') with timeout 1000ms
  - waiting for getByRole('alert')
    11 × locator resolved to 0 elements
       - unexpected value "0"

```

```
Error: #resultado (número radicado) debe tener role=alert o aria-live

expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Page snapshot

```yaml
- generic [ref=f3e1]:
  - banner [ref=f3e2]:
    - heading "SIRA · Aviso de siniestro" [level=1] [ref=f3e3]
    - generic [ref=f3e4]:
      - text: Laura Gómez · ASESOR
      - link "Bandeja" [ref=f3e5] [cursor=pointer]:
        - /url: /reclamaciones
      - button "Cerrar sesión" [ref=f3e6] [cursor=pointer]
  - main [ref=f3e7]:
    - generic [ref=f3e8]:
      - generic [ref=f3e9]:
        - generic [ref=f3e10]:
          - generic [ref=f3e11]: Placa
          - textbox "Placa (ABC123)" [ref=f3e12]: ABC123
        - button "Consultar póliza" [active] [ref=f3e14] [cursor=pointer]
      - generic [ref=f3e16]:
        - term [ref=f3e17]: Póliza
        - definition [ref=f3e18]: POL-AU-10001
        - term [ref=f3e19]: Vehículo
        - definition [ref=f3e20]: Mazda 3 Touring 2022
        - term [ref=f3e21]: Vigencia
        - definition [ref=f3e22]: 2026-05-17 a 2027-05-17
        - term [ref=f3e23]: Valor asegurado
        - definition [ref=f3e24]: $ 85.000.000
        - term [ref=f3e25]: Tomador
        - definition [ref=f3e26]: Andrea Ruiz Mejía
        - term [ref=f3e27]: Documento
        - definition [ref=f3e28]: "******4521"
      - generic [ref=f3e29]:
        - generic [ref=f3e30]:
          - generic [ref=f3e31]: Fecha del siniestro
          - textbox [ref=f3e32]
        - generic [ref=f3e33]:
          - generic [ref=f3e34]: Tipo de evento
          - combobox [ref=f3e35]:
            - option "Seleccione…" [selected]
            - option "Choque"
            - option "Volcamiento"
            - option "Inundación"
            - option "Incendio"
            - option "Otro"
        - generic [ref=f3e36]:
          - generic [ref=f3e37]: Ciudad
          - textbox "Ciudad del siniestro" [ref=f3e38]
      - generic [ref=f3e39]: Descripción
      - textbox "Describa cómo ocurrió el siniestro (20 a 500 caracteres)" [ref=f3e40]
      - generic [ref=f3e41]: Celular de contacto
      - textbox "Celular de contacto" [ref=f3e42]
      - paragraph [ref=f3e43]:
        - button "Radicar aviso" [ref=f3e44] [cursor=pointer]
```

# Test source

```ts
  1   | import { test, expect, type Page } from '@playwright/test';
  2   | import { credenciales, type Usuario } from '../../lib/config';
  3   | import { contraste } from '../../lib/accesibilidad';
  4   | 
  5   | async function iniciarSesion(page: Page, usuario: Usuario) {
  6   |   const c = credenciales(usuario);
  7   |   await page.goto('/');
  8   |   await page.getByLabel('Usuario').fill(c.usuario);
  9   |   await page.getByLabel('Contraseña').fill(c.clave);
  10  |   await page.getByRole('button', { name: 'Ingresar' }).click();
  11  |   await expect(page).toHaveURL(/\/reclamaciones$/);
  12  | }
  13  | 
  14  | test.describe('F6 Inicio de sesión y F5 Interfaz', () => {
  15  |   test('CP-13 inicio de sesión y menú según el rol (particiones)', async ({ page }) => {
  16  |     await test.step('asesor1 válido → bandeja con «Nuevo aviso»', async () => {
  17  |       await iniciarSesion(page, 'asesor1');
  18  |       await expect.soft(page.getByRole('link', { name: 'Nuevo aviso' })).toBeVisible();
  19  |       await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  20  |     });
  21  |     await test.step('analista1 válido → bandeja sin «Nuevo aviso»', async () => {
  22  |       await iniciarSesion(page, 'analista1');
  23  |       await expect.soft(page.getByRole('link', { name: 'Nuevo aviso' })).toBeHidden();
  24  |     });
  25  |     await test.step('analista1 entra directo a /reclamaciones/nueva → vuelve a la bandeja', async () => {
  26  |       await page.goto('/reclamaciones/nueva');
  27  |       await expect.soft(page).toHaveURL(/\/reclamaciones$/);
  28  |       await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  29  |     });
  30  |     await test.step('clave errada → se queda en / con mensaje de error', async () => {
  31  |       await page.goto('/');
  32  |       await page.getByLabel('Usuario').fill(credenciales('asesor1').usuario);
  33  |       await page.getByLabel('Contraseña').fill('clave-errada');
  34  |       await page.getByRole('button', { name: 'Ingresar' }).click();
  35  |       await expect.soft(page.getByRole('alert')).toHaveText(/incorrect/i);
  36  |       await expect.soft(page).toHaveURL(/\/$/);
  37  |     });
  38  |     await test.step('campos vacíos → no inicia sesión y muestra mensaje', async () => {
  39  |       await page.getByLabel('Usuario').fill('');
  40  |       await page.getByLabel('Contraseña').fill('');
  41  |       await page.getByRole('button', { name: 'Ingresar' }).click();
  42  |       await expect.soft(page.getByRole('alert')).not.toBeEmpty();
  43  |       await expect.soft(page).toHaveURL(/\/$/);
  44  |     });
  45  |   });
  46  | 
  47  |   test('CP-15 accesibilidad WCAG 2.2 AA básica y navegador (no funcional)', async ({ page }) => {
  48  |     await test.step('Inicio de sesión: idioma, título, etiquetas, teclado y anuncio de errores', async () => {
  49  |       await page.goto('/');
  50  |       await expect.soft(page.locator('html')).toHaveAttribute('lang', 'es'); // 3.1.1
  51  |       await expect.soft(page).toHaveTitle(/SIRA/); // 2.4.2
  52  |       await expect.soft(page.getByLabel('Usuario')).toBeVisible(); // 1.3.1 / 4.1.2
  53  |       await expect.soft(page.getByLabel('Contraseña')).toBeVisible();
  54  |       await page.getByLabel('Usuario').focus(); // 2.1.1 teclado
  55  |       await page.keyboard.press('Tab');
  56  |       await expect.soft(page.getByLabel('Contraseña')).toBeFocused();
  57  |       await page.keyboard.press('Tab');
  58  |       await expect.soft(page.getByRole('button', { name: 'Ingresar' })).toBeFocused();
  59  |       await expect.soft(page.locator('#mensaje')).toHaveAttribute('role', 'alert'); // 4.1.3
  60  |       expect.soft(await contraste(page.getByRole('button', { name: 'Ingresar' })), '1.4.3 botón').toBeGreaterThanOrEqual(4.5);
  61  |     });
  62  | 
  63  |     await iniciarSesion(page, 'asesor1');
  64  | 
  65  |     await test.step('Bandeja: etiquetas de filtros, nombre de tabla y botones «Ver»', async () => {
  66  |       for (const etiqueta of ['Placa', 'Número de póliza', 'Estado']) {
  67  |         await expect.soft(page.getByLabel(etiqueta, { exact: true }), `1.3.1 ${etiqueta}`).toBeVisible();
  68  |       }
  69  |       await expect.soft(page.getByRole('table', { name: 'Reclamaciones' })).toBeVisible();
  70  |       await expect.soft(page.getByRole('button', { name: /^Ver RC-/ }).first()).toBeVisible();
  71  |       await expect.soft(page.locator('#resumen')).toHaveAttribute('aria-live', 'polite');
  72  |       expect.soft(await contraste(page.locator('th').first()), '1.4.3 encabezado de tabla').toBeGreaterThanOrEqual(4.5);
  73  |       expect.soft(await contraste(page.getByRole('link', { name: 'Nuevo aviso' })), '1.4.3 enlace en barra').toBeGreaterThanOrEqual(4.5);
  74  |     });
  75  | 
  76  |     await page.getByRole('link', { name: 'Nuevo aviso' }).click();
  77  |     await expect(page).toHaveURL(/\/reclamaciones\/nueva$/);
  78  | 
  79  |     await test.step('Aviso de siniestro: cada campo tiene etiqueta asociada (1.3.1, 3.3.2, 4.1.2)', async () => {
  80  |       for (const etiqueta of ['Placa', 'Fecha del siniestro', 'Tipo de evento', 'Ciudad', 'Descripción', 'Celular de contacto']) {
  81  |         await expect.soft(page.getByLabel(etiqueta, { exact: true }), `campo «${etiqueta}» sin etiqueta asociada`).toHaveCount(1, { timeout: 1000 });
  82  |       }
  83  |     });
  84  | 
  85  |     await test.step('Aviso de siniestro: los errores se identifican con texto y se anuncian (3.3.1, 4.1.3)', async () => {
  86  |       await page.getByRole('button', { name: 'Radicar aviso' }).click();
  87  |       const invalidos = page.locator('.invalido');
  88  |       await expect(invalidos.first()).toBeVisible();
  89  |       await expect.soft(page.locator('[aria-invalid="true"]'), 'campos inválidos marcados con aria-invalid').not.toHaveCount(0, { timeout: 1000 });
  90  |       await expect.soft(page.getByRole('alert'), 'mensaje de error en texto anunciado').not.toHaveCount(0, { timeout: 1000 });
  91  |       const resultado = page.locator('#resultado');
  92  |       const anunciado = (await resultado.getAttribute('role')) === 'alert' || (await resultado.getAttribute('aria-live')) !== null;
> 93  |       expect.soft(anunciado, '#resultado (número radicado) debe tener role=alert o aria-live').toBe(true);
      |                                                                                                ^ Error: #resultado (número radicado) debe tener role=alert o aria-live
  94  |     });
  95  | 
  96  |     await test.step('Aviso de siniestro: R13 documento enmascarado en pantalla', async () => {
  97  |       await page.locator('#placa').fill('ABC123');
  98  |       await page.getByRole('button', { name: 'Consultar póliza' }).click();
  99  |       await expect.soft(page.locator('#poliza')).toContainText('******4521');
  100 |     });
  101 |   });
  102 | });
  103 | 
```