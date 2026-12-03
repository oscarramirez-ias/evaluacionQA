# Defectos — SIRA v4.2 (QA-20261120-8j5w)

- **Ambiente:** `http://localhost:8080`, imagen `sbp-qa-20261120-8j5w:1.0`, contenedor `sbp`. Fecha de ejecución: 2026-12-03 (jueves).
- **Cómo reproducir todos los defectos de API:** `node evidencias/defectos/reproducir.mjs`. Guarda la petición y la respuesta de cada defecto en `evidencias/defectos/DEF-xx.json` y deja las placas usadas libres.
- **Severidad** (impacto en el negocio): Crítica · Alta · Media · Baja. **Prioridad** (urgencia antes de liberar): P1 bloquea la liberación · P2 corregir en esta versión · P3 siguiente versión · P4 cuando se pueda.

## Resumen

| Id | Regla | Resumen | Severidad | Prioridad | Detectado por |
|---|---|---|---|---|---|
| [DEF-01](#def-01) | R5 | Se rechaza todo aviso de un siniestro de hace más de 30 días ("fuera de plazo"); el plazo es de 2 años | Crítica | P1 | CP-01, API-03 |
| [DEF-03](#def-03) | R10 | El AUDITOR puede cambiar estados (desistir, iniciar análisis) | Crítica | P1 | CP-08, API-02 |
| [DEF-04](#def-04) | R12 / sección 5 | En pérdida parcial el deducible no aplica el mínimo de 1 SMMLV; nunca responde 422 | Crítica | P1 | CP-06, CP-09, API-01 |
| [DEF-08](#def-08) | RNF rendimiento | p95 de la bandeja en hora pico = 1.129 ms (límite 800 ms) | Alta | P1 | CP-14 (JMeter) |
| [DEF-02](#def-02) | R4 | El día de fin de vigencia no se incluye | Alta | P2 | CP-02 |
| [DEF-05](#def-05) | R12 / sección 5 | Un estimado igual al 75 % del valor asegurado se liquida como pérdida parcial | Alta | P2 | CP-09, API-01 |
| [DEF-06](#def-06) | WCAG 1.3.1, 3.3.2, 4.1.2 | Los campos del aviso de siniestro no tienen etiqueta asociada | Media | P3 | CP-15 |
| [DEF-07](#def-07) | WCAG 1.4.1, 3.3.1, 4.1.3 | Los errores del aviso solo se muestran con color y el resultado no se anuncia | Media | P3 | CP-15 |
| [OBS-01](#obs-01) | R9 (datos semilla) | 1.151 reclamaciones PAGADA semilla no pasaron por APROBADA | Baja | P4 | Exploración, CP-07 |

**Dictamen:** no liberar la versión 4.2 mientras DEF-01, DEF-03, DEF-04 y DEF-08 estén abiertos. Los tres primeros niegan o pagan mal indemnizaciones o rompen el control interno. El cuarto incumple un requisito explícito de la versión.

---

## DEF-01
**Se rechaza el aviso de cualquier siniestro de hace más de 30 días**

- **Regla afectada:** R5 (prescripción a los 2 años; "un siniestro de hace exactamente 2 años se acepta"). Glosario: art. 1081 (prescripción) y art. 1075 (un aviso tardío no se puede negar por esa causa).
- **Severidad:** Crítica · **Prioridad:** P1.
- **Por qué:** niega por trámite reclamaciones válidas, que son el origen del 62 % de las quejas ante el Defensor del Consumidor Financiero. Cada queja que prospera obliga a pagar con intereses de mora.
- **Datos:** placa KLP308 (POL-AU-10208, vigente desde 2026-08-05), usuario asesor1.
- **Pasos:**
  1. `POST /api/reclamaciones` con `fecha_siniestro` = hoy − 30 días (2026-11-03).
  2. Desistir la reclamación creada para liberar la placa.
  3. `POST /api/reclamaciones` con `fecha_siniestro` = hoy − 31 días (2026-11-02).
- **Resultado esperado:** los dos avisos se radican (201), porque los dos están dentro de los 2 años y de la vigencia.
- **Resultado obtenido:** el paso 1 responde 201; el paso 3 responde **422**.
- **Evidencia** (`evidencias/defectos/DEF-01.json`):
  ```
  POST /api/reclamaciones  {"placa":"KLP308","fecha_siniestro":"2026-11-03", ...}
  → 201 {"numero":"RC-001998","estado":"RADICADA", ...}
  POST /api/reclamaciones  {"placa":"KLP308","fecha_siniestro":"2026-11-02", ...}
  → 422 {"error":"Aviso fuera de plazo"}
  ```
  Una búsqueda binaria de fechas sobre MNP145 (vigente desde 2026-01-10) dio el mismo límite: 30 días se acepta y 31 se rechaza. En CP-01, LMN234 con hoy − 2 años (2024-12-03) también responde 422 con el mismo mensaje.
- **Causa probable:** la validación de prescripción usa un plazo de 30 días en lugar de 2 años (por ejemplo, una constante en días que debía ser 730, o el plazo del aviso confundido con el de prescripción). El mensaje es el mismo para cualquier fecha de más de 30 días.

## DEF-02
**Un siniestro ocurrido el día de fin de vigencia se rechaza**

- **Regla afectada:** R4 ("La vigencia incluye el día de inicio y el día de fin").
- **Severidad:** Alta · **Prioridad:** P2.
- **Por qué:** niega por vigencia una reclamación cubierta, otra de las causas de trámite del 62 % de las quejas. Afecta solo un día por póliza, por eso tiene menos prioridad que DEF-01.
- **Datos:** placa DFG456 (POL-AU-10044, vigencia 2025-11-23 a 2026-11-23), usuario asesor1.
- **Pasos:**
  1. `GET /api/polizas/DFG456` para leer `vigencia_fin`.
  2. `POST /api/reclamaciones` con `fecha_siniestro` = `vigencia_fin` (2026-11-23).
- **Resultado esperado:** 201.
- **Resultado obtenido:** **422**.
- **Evidencia** (`evidencias/defectos/DEF-02.json`):
  ```
  GET /api/polizas/DFG456 → 200 {"numero":"POL-AU-10044", ..., "vigencia_fin":"2026-11-23"}
  POST /api/reclamaciones {"placa":"DFG456","fecha_siniestro":"2026-11-23", ...}
  → 422 {"error":"La póliza POL-AU-10044 no estaba vigente en la fecha del siniestro"}
  ```
  Control: fin + 1 día (2026-11-24) → 422 (correcto). Inicio de HJK789 (2026-11-03) → 201 (correcto): el día de inicio sí se incluye.
- **Causa probable:** la comparación con el fin de vigencia es exclusiva (`fecha_siniestro < vigencia_fin`) en lugar de inclusiva (`<=`).

## DEF-03
**El AUDITOR puede cambiar el estado de una reclamación**

- **Regla afectada:** R10 ("AUDITOR no cambia estados (403)"); sección 1: auditor1 "solo consultar (control interno)".
- **Severidad:** Crítica · **Prioridad:** P1.
- **Por qué:** un rol de solo consulta puede cerrar reclamaciones (DESISTIDA es un estado final) o moverlas a análisis. El historial queda firmado por el auditor. Es una falla de control de acceso y de segregación de funciones.
- **Datos:** placa KLP308, reclamación RADICADA nueva, usuario auditor1.
- **Pasos:**
  1. Como asesor1, `POST /api/reclamaciones` con KLP308 y fecha de hoy.
  2. Como auditor1, `PATCH /api/reclamaciones/{numero}/estado` con `{"estado":"DESISTIDA"}`.
- **Resultado esperado:** 403 y la reclamación sigue RADICADA.
- **Resultado obtenido:** **200** y la reclamación queda DESISTIDA.
- **Evidencia** (`evidencias/defectos/DEF-03.json`):
  ```
  PATCH /api/reclamaciones/RC-001999/estado  (Bearer <token de auditor1>)  {"estado":"DESISTIDA"}
  → 200 {"numero":"RC-001999","estado":"DESISTIDA", ...,
         "historial":[{"estado":"RADICADA","usuario":"asesor1"},{"estado":"DESISTIDA","usuario":"auditor1"}]}
  ```
  En CP-08 y API-02, auditor1 → EN_ANALISIS también responde 200. Control: asesor1 → EN_ANALISIS responde 403 (correcto).
- **Causa probable:** el servidor solo restringe el rol ASESOR en las transiciones. El rol AUDITOR no se valida y cae en el permiso por defecto. La interfaz oculta el formulario al auditor (UI-04 pasa), así que el control existe solo en el navegador.

## DEF-04
**En pérdida parcial el deducible no aplica el mínimo de 1 SMMLV**

- **Regla afectada:** R12 y sección 5: "Deducible: el mayor entre el 10 % del valor estimado y 1 SMMLV" y "si el valor estimado no supera el deducible, la aprobación responde 422".
- **Severidad:** Crítica · **Prioridad:** P1.
- **Por qué:** paga de más en **toda** pérdida parcial con estimado menor de 15.000.000, donde el 10 % es menor que 1 SMMLV. También aprueba reclamaciones que debían objetarse. Ejemplo: con 1.500.000 paga 1.350.000 en lugar de responder 422.
- **Datos:** placa KLP309 (valor asegurado 60.000.000), reclamaciones EN_ANALISIS nuevas, usuario analista1.
- **Pasos:**
  1. Dejar una reclamación de KLP309 en EN_ANALISIS.
  2. `PATCH .../estado` con `{"estado":"APROBADA","valor_estimado_reparacion":10000000}`.
  3. Repetir con otra reclamación y `valor_estimado_reparacion: 1500000`.
- **Resultado esperado:**
  - Paso 2: deducible 1.500.000 e indemnización 8.500.000.
  - Paso 3: 422, y la reclamación sigue EN_ANALISIS.
- **Resultado obtenido:**

  | Estimado | Deducible esperado | Deducible obtenido | Indemnización esperada | Indemnización obtenida |
  |---|---|---|---|---|
  | 10.000.000 | 1.500.000 | **1.000.000** | 8.500.000 | **9.000.000** |
  | 1.500.000 | — (422) | **150.000** (200 APROBADA) | — | **1.350.000** |
  | 8.000.000 (CP-06) | 1.500.000 | **800.000** | 6.500.000 | **7.200.000** |
  | 1.500.001 (CP-09) | 1.500.000 | **150.000** | 1 | **1.350.001** |

- **Evidencia** (`evidencias/defectos/DEF-04.json`):
  ```
  PATCH /api/reclamaciones/RC-002000/estado {"estado":"APROBADA","valor_estimado_reparacion":10000000}
  → 200 {"tipo_perdida":"PERDIDA_PARCIAL","deducible":1000000,"indemnizacion":9000000, ...}
  PATCH /api/reclamaciones/RC-002001/estado {"estado":"APROBADA","valor_estimado_reparacion":1500000}
  → 200 {"estado":"APROBADA","deducible":150000,"indemnizacion":1350000, ...}
  ```
  Control: con 15.000.000 y 53.999.000 el resultado es correcto, porque ahí el 10 % es mayor o igual que el SMMLV.
- **Causa probable:** el deducible parcial se calcula como `10 % × estimado` sin el `max(…, SMMLV)`. Como el 10 % nunca supera al estimado, la condición "el estimado no supera el deducible" nunca se cumple y el 422 no se alcanza.

## DEF-05
**Un estimado igual al 75 % del valor asegurado se liquida como pérdida parcial**

- **Regla afectada:** R12 y sección 5: "Pérdida total: el valor estimado es igual o superior al 75 % del valor asegurado".
- **Severidad:** Alta · **Prioridad:** P2.
- **Por qué:** paga de menos en el límite. Con un valor asegurado de 60.000.000 paga 40.500.000 en lugar de 54.000.000 (13.500.000 menos), lo que genera quejas con intereses de mora. Afecta solo el valor exacto del límite, por eso es P2.
- **Datos:** placa KLP309 (valor asegurado 60.000.000; el 75 % es 45.000.000), usuario analista1.
- **Pasos:** dejar una reclamación de KLP309 en EN_ANALISIS y aprobarla con `valor_estimado_reparacion: 45000000`.
- **Resultado esperado:** `PERDIDA_TOTAL`, deducible 6.000.000 e indemnización 54.000.000.
- **Resultado obtenido:** `PERDIDA_PARCIAL`, deducible 4.500.000 e indemnización 40.500.000.
- **Evidencia** (`evidencias/defectos/DEF-05.json`):
  ```
  PATCH /api/reclamaciones/RC-002002/estado {"estado":"APROBADA","valor_estimado_reparacion":45000000}
  → 200 {"tipo_perdida":"PERDIDA_PARCIAL","deducible":4500000,"indemnizacion":40500000, ...}
  ```
  Control: 45.000.001 y 50.000.000 → `PERDIDA_TOTAL`, 6.000.000, 54.000.000 (correcto). Igual en CP-09 con TUV890 (72.000.000): 54.000.000 → parcial.
- **Causa probable:** la comparación del umbral es estricta (`estimado > 75 %`) en lugar de `>=`.

## DEF-06
**Los campos del aviso de siniestro no tienen etiqueta asociada**

- **Regla afectada:** WCAG 2.2 AA 1.3.1 (información y relaciones), 3.3.2 (etiquetas o instrucciones) y 4.1.2 (nombre, función, valor); sección 2 de la especificación.
- **Severidad:** Media · **Prioridad:** P3.
- **Por qué:** con un lector de pantalla, «Fecha del siniestro» y «Tipo de evento» no tienen nombre accesible, y los demás campos solo tienen el placeholder, que desaparece al escribir. Un asesor con discapacidad visual no puede radicar. La API sigue funcionando, por eso tiene menos prioridad que los defectos de negocio.
- **Datos:** asesor1, pantalla `/reclamaciones/nueva`. Navegadores Chrome, Edge y Firefox.
- **Pasos:**
  1. Ingresar como asesor1 y abrir «Nuevo aviso».
  2. Buscar cada campo por su etiqueta visible (`getByLabel('Fecha del siniestro')`, etc.).
- **Resultado esperado:** cada campo se encuentra por su etiqueta.
- **Resultado obtenido:** ninguno de los 6 campos (Placa, Fecha del siniestro, Tipo de evento, Ciudad, Descripción, Celular de contacto) tiene etiqueta asociada, en los 3 navegadores.
- **Evidencia:** CP-15 en `evidencias/parte1/reporte-html` (mensajes «campo «…» sin etiqueta asociada»). Código de la página:
  ```html
  <span class="rotulo">Fecha del siniestro</span><input id="fecha" type="date">
  <span class="rotulo">Tipo de evento</span><select id="evento">…</select>
  ```
  Las pantallas de inicio de sesión y bandeja sí usan `<label for="…">` (pasan).
- **Causa probable:** se usó `<span class="rotulo">` en lugar de `<label for="id">`.

## DEF-07
**Los errores del aviso solo se muestran con color y el resultado no se anuncia**

- **Regla afectada:** WCAG 2.2 AA 1.4.1 (uso del color), 3.3.1 (identificación de errores) y 4.1.3 (mensajes de estado).
- **Severidad:** Media · **Prioridad:** P3.
- **Por qué:** quien no distingue el rojo o usa lector de pantalla no sabe qué campo está mal ni si el aviso quedó radicado (ni su número).
- **Datos:** asesor1, pantalla `/reclamaciones/nueva`, formulario vacío.
- **Pasos:**
  1. Ingresar como asesor1 y abrir «Nuevo aviso».
  2. Pulsar «Radicar aviso» sin llenar los campos.
- **Resultado esperado:** un mensaje de texto por cada campo con error, los campos marcados con `aria-invalid="true"`, y el mensaje de error o de éxito dentro de una región `role="alert"` o `aria-live`.
- **Resultado obtenido:** solo se pinta el borde de los campos en rojo. No hay texto, ni `aria-invalid`, ni `role="alert"`. El contenedor `#resultado`, donde aparece «Aviso radicado: RC-…», no tiene `role` ni `aria-live`.
- **Evidencia:** captura `test-failed-1.png` de CP-15 en `evidencias/parte1/artefactos/ui-interfaz-…-navegador-no-funcional--chrome/`: todos los campos con borde rojo y ningún mensaje. Código: `validarLocal()` solo agrega la clase `invalido`; `<div id="resultado"></div>`.
- **Causa probable:** la validación del formulario solo cambia estilos CSS; los mensajes de la API (`detalles`) tampoco se muestran como texto, solo se marcan con la clase.

## DEF-08
**La bandeja no cumple el tiempo de respuesta en hora pico**

- **Regla afectada:** requisito no funcional de la sección 6: p95 de `GET /api/reclamaciones` ≤ 800 ms en la hora pico de 4.1, sostenida al menos 2 minutos.
- **Severidad:** Alta · **Prioridad:** P1.
- **Por qué:** la búsqueda de la bandeja cambia en la v4.2 y el requisito es explícito. Los coordinadores de flota, que generan el 30 % de las consultas, esperan en promedio 917 ms y hasta 2,3 s. Además, su carga vuelve lentas las búsquedas por placa de los demás usuarios. No hay errores, por eso no es crítica.
- **Datos:** 25 usuarios, 1 búsqueda cada 10 s por usuario, 70 % por placa (42 placas individuales) y 30 % por `poliza=POL-FL-2290`, `tamano=20`. 30 s de rampa y 180 s sostenidos.
- **Pasos:** `.\rendimiento\ejecutar.ps1` (JMeter 5.6.3 en modo consola).
- **Resultado esperado:** p95 ≤ 800 ms y 0 % de errores.
- **Resultado obtenido** (`rendimiento/resultados/resumen.md`):

  | Búsqueda | Muestras | Errores | Promedio | p50 | p95 | Máx. |
  |---|---|---|---|---|---|---|
  | Por placa | 354 | 0 % | 211 | 14 | 730 | 1.874 |
  | Por póliza colectiva | 147 | 0 % | 917 | 763 | 1.478 | 2.276 |
  | **Total, tramo sostenido (180 s)** | 450 | 0 % | 436 | 365 | **1.129** | 2.276 |

  El reporte HTML de JMeter (`rendimiento/resultados/reporte-html/index.html`) da un p95 total de 1.125,6 ms. Una corrida anterior con el mismo plan dio 1.116 ms: el resultado se repite.
- **Causa probable:**
  1. La búsqueda por póliza tarda unos 760 ms **incluso con un solo usuario** y con cualquier `tamano` (exploración: 758-764 ms con `tamano=50` y `tamano=20`), frente a unos 8 ms por placa. Apunta a un recorrido completo de las reclamaciones sin índice por póliza, o a un costo fijo por cada una de las 1.500 reclamaciones de la flota antes de paginar.
  2. Las búsquedas por placa pasan de una mediana de 14 ms a un p95 de 730 ms bajo carga: esperan detrás de las búsquedas por póliza. Sugiere que el servidor atiende las búsquedas de una en una o con un bloqueo compartido.

## OBS-01
**Historial inconsistente en las reclamaciones PAGADA semilla**

- **Regla afectada:** R9 (solo APROBADA → PAGADA).
- **Severidad:** Baja · **Prioridad:** P4.
- **Por qué:** control interno consulta el historial; 1.151 reclamaciones muestran un pago sin aprobación. La API sí rechaza EN_ANALISIS → PAGADA (CP-07, 409), así que solo afecta los datos semilla.
- **Pasos:** `GET /api/reclamaciones?estado=PAGADA` y revisar `historial` de cualquier ítem.
- **Resultado esperado:** RADICADA → EN_ANALISIS → APROBADA → PAGADA.
- **Resultado obtenido:** RADICADA → EN_ANALISIS → PAGADA (ejemplo: RC-001883, con deducible e indemnización liquidados pero sin entrada APROBADA).
- **Causa probable:** el generador de datos semilla no escribe la entrada APROBADA en el historial.
