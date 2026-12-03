# Plan de pruebas basado en riesgo — SIRA v4.2 (QA-20261120-8j5w)

## 1. Alcance y contexto

- **Sistema bajo prueba:** SIRA v4.2 en `http://localhost:8080` (contenedor `sbp`, imagen `sbp-qa-20261120-8j5w:1.0`).
- **Fuentes:** `ESPECIFICACION-SISTEMA.md`, `enunciado-candidato.md` y exploración del sistema en ejecución.
- **Fecha de referencia ("hoy"):** 2026-12-03 (jueves). Las fechas de los casos se calculan respecto a "hoy". Si se ejecuta otro día, se recalculan con la misma regla.
- **Cambios de la versión 4.2:** radicación del aviso, liquidación y búsqueda de la bandeja. Son las zonas con más probabilidad de fallo.

### Fechas de vigencia consultadas en el sistema (GET /api/polizas/{placa})

| Placa | Póliza | Valor asegurado | Vigencia inicio | Vigencia fin |
|---|---|---|---|---|
| ABC123 | POL-AU-10001 | 85.000.000 | 2026-05-17 | 2027-05-17 |
| MOT45E | POL-MO-20017 | 12.500.000 | 2026-08-25 | 2027-08-25 |
| DFG456 | POL-AU-10044 | 48.000.000 | 2025-11-23 | 2026-11-23 |
| HJK789 | POL-AU-10102 | 230.000.000 | 2026-11-03 | 2027-11-03 |
| LMN234 | POL-AU-09310 | 40.000.000 | 2024-09-24 | 2025-09-24 |
| QRS567 | POL-AU-10120 | 38.000.000 | 2026-10-04 | 2027-10-04 |
| TUV890 | POL-AU-10133 | 72.000.000 | 2026-07-06 | 2027-07-06 |
| TDV001 | POL-FL-2290 | 180.000.000 | 2026-03-28 | 2027-03-28 |

## 2. Matriz de riesgo

Escala: **Probabilidad (P)** y **Impacto (I)** de 1 (bajo) a 3 (alto). **Nivel = P × I**: 1-2 bajo, 3-4 medio, 6-9 alto.

| # | Funcionalidad | P | Por qué esa probabilidad | I | Por qué ese impacto (negocio) | Nivel |
|---|---|---|---|---|---|---|
| F1 | Radicación del aviso (R1-R8) | 3 | Cambia en v4.2. Tiene muchas reglas de fechas (futura, vigencia, prescripción, días hábiles) y los límites de fechas suelen fallar por uno ("off-by-one"). | 3 | El 62 % de las quejas ante el Defensor del Consumidor Financiero son por reclamaciones negadas por trámite (fechas, plazos o vigencia). Cada queja que prospera obliga a pagar la indemnización con intereses de mora. | **9 Alto** |
| F2 | Cambios de estado y liquidación (R9-R12) | 3 | La liquidación cambia en v4.2. Tiene cálculos con umbral (75 %), un mínimo (1 SMMLV) y una máquina de estados con permisos por rol. | 3 | Un error de cálculo paga de más o de menos. Pagar de menos genera quejas e intereses de mora y pagar de más es pérdida directa. Una transición indebida (por ejemplo, pagar sin aprobar) es un riesgo de control interno. | **9 Alto** |
| F3 | Búsqueda de la bandeja (filtros, paginación, rendimiento) | 3 | Cambia en v4.2. En la exploración, una sola búsqueda por POL-FL-2290 tardó ~760 ms sin carga, casi en el límite de 800 ms. | 2 | Las flotas generan el 30 % de las consultas en hora pico. Si la bandeja es lenta, asesores, analistas y coordinadores no pueden trabajar, pero no se paga ni se niega nada por error. | **6 Alto** |
| F4 | Consulta de póliza (R1, R13) | 2 | No cambia en v4.2, pero normaliza la placa (R1) y enmascara el documento (R13). | 2 | Si muestra mal la vigencia, el asesor decide sobre datos erróneos. Mostrar el documento completo expone datos personales del tomador. | **4 Medio** |
| F5 | Interfaz (pantallas, WCAG 2.2 AA, navegadores) | 2 | No es el foco del cambio, pero la radicación y la bandeja tienen pantallas nuevas o modificadas. | 2 | Si la interfaz falla en Chrome, Edge o Firefox, o no es accesible, el asesor no puede radicar aunque la API funcione. | **4 Medio** |
| F6 | Inicio de sesión | 1 | No cambia en v4.2. En la exploración respondió según la especificación (200/400/401). | 3 | Es la puerta de entrada: si falla, nadie trabaja. Si deja entrar sin credenciales válidas, cualquiera cambia estados. | **3 Medio** |

### Orden de ataque

1. **F1 Radicación** y **F2 Estados/liquidación** (nivel 9): primero las fechas límite de R3, R4, R5 y R6, porque se relacionan con el 62 % de las quejas. Después la liquidación y las transiciones.
2. **F3 Bandeja** (nivel 6): filtros y paginación, y luego la prueba de rendimiento de hora pico con JMeter.
3. **F4 Póliza** y **F5 Interfaz** (nivel 4).
4. **F6 Inicio de sesión** (nivel 3): una prueba de particiones y el chequeo de 401 sin token, que se hace en los casos de radicación.

### Qué queda fuera y por qué

| Fuera de alcance | Motivo |
|---|---|
| Pruebas de seguridad avanzadas (inyección, fuerza bruta, manipulación de tokens) | El enunciado dice que no se esperan. Solo se valida 401 sin token y 403 por rol. |
| Festivos en el cálculo de días hábiles | La especificación (R6) dice que el sistema no los considera. |
| Concurrencia en R7 (dos avisos simultáneos de la misma placa) | Requiere un diseño de prueba de carrera que no cabe en el tiempo. Queda como riesgo residual. |
| Carga por encima de la hora pico (estrés, picos) | El requisito solo define la hora pico de 25 usuarios. |
| Safari/WebKit y móviles | El requisito solo exige Chrome, Edge y Firefox. |
| Pruebas de crear o borrar pólizas | La API no tiene esas operaciones. |

## 3. Estrategia de datos

- Las placas **KLP301 a KLP310** quedan reservadas para la suite automatizada (Parte 2). Los casos manuales usan las demás placas.
- Las reclamaciones no se borran. Después de cada radicación de prueba, la reclamación se cierra (DESISTIDA, OBJETADA o PAGADA) para que la placa quede libre (R7).
- Las fechas se expresan en relación con "hoy" (por ejemplo, "hoy − 2 años") y se muestra el valor concreto para el 2026-12-03.

## 4. Casos de prueba

Convenciones: "POST" = `POST /api/reclamaciones` con token de **asesor1** y cuerpo válido salvo el campo indicado. Cuerpo base: `tipo_evento: CHOQUE`, `ciudad: Bogotá`, `descripcion: "Choque leve en semáforo, daño en bómper."` (40 caracteres), `telefono_contacto: 3001234567`. "PATCH" = `PATCH /api/reclamaciones/{numero}/estado` con token de **analista1** salvo que se indique otro.

### CP-01 — Fecha del siniestro: futura y prescripción
- **Regla:** R3, R5 · **Riesgo:** F1 · **Técnica:** valores límite
- **Datos y resultado esperado:**

| Placa | fecha_siniestro | Esperado |
|---|---|---|
| ABC123 | hoy + 1 día (2026-12-04) | 422, fecha futura |
| ABC123 | hoy (2026-12-03) | 201, `extemporaneo: false` |
| LMN234 | hoy − 2 años − 1 día (2024-12-02) | 422, prescripción |
| LMN234 | hoy − 2 años (2024-12-03) | 201, `extemporaneo: true` |

- **Nota:** LMN234 estaba vigente el 2024-12-02 y el 2024-12-03, así que el rechazo solo puede venir de R5 y no de R4.
- **Resultado (2026-12-03): FALLA.** Filas 1-3 pasan. Fila 4: hoy − 2 años (2024-12-03) responde **422 "Aviso fuera de plazo"** en lugar de 201. Defecto **DEF-01**.
- **Actualización (Parte 2):** al automatizar API-03 apareció la causa real. Una búsqueda binaria de fechas sobre MNP145 mostró que el sistema acepta un siniestro de hace 30 días y rechaza uno de hace 31 con el mismo mensaje. El plazo aplicado es de **30 días, no de 2 años**. La fila 3 pasó por una razón equivocada: el rechazo vino del plazo de 30 días y no de la prescripción.

### CP-02 — Vigencia de la póliza (días de inicio y fin incluidos)
- **Regla:** R4 · **Riesgo:** F1 · **Técnica:** valores límite

| Placa | fecha_siniestro | Esperado |
|---|---|---|
| DFG456 | fin de vigencia (2026-11-23) | 201 |
| DFG456 | fin + 1 día (2026-11-24) | 422, póliza no vigente |
| HJK789 | inicio de vigencia (2026-11-03) | 201 |
| HJK789 | inicio − 1 día (2026-11-02) | 422, póliza no vigente |

- **Resultado (2026-12-03): FALLA.** El día de fin (2026-11-23) responde **422 "La póliza POL-AU-10044 no estaba vigente en la fecha del siniestro"** en lugar de 201. Las otras 3 filas pasan; el día de inicio sí se incluye. Defecto **DEF-02**.
- **Nota (Parte 2):** el día de inicio de HJK789 (2026-11-03) era hace exactamente 30 días. Por eso no lo afectó DEF-01; el día de inicio de una póliza más antigua sí se rechaza por DEF-01 (ver API-03).

### CP-03 — Marca de aviso extemporáneo (3 días hábiles)
- **Regla:** R6 (y R1 para motocicleta) · **Riesgo:** F1 · **Técnica:** valores límite
- **Placa:** MOT45E (moto, formato ABC12D)

| fecha_siniestro | Días hábiles hasta hoy | Esperado |
|---|---|---|
| lunes 2026-11-30 | 3 | 201, `extemporaneo: false` |
| sábado 2026-11-28 | 4 (lun a jue) | 201, `extemporaneo: true` |
| viernes 2026-11-27 | 4 | 201, `extemporaneo: true` |

- **Resultado esperado adicional:** el aviso extemporáneo se radica (201), no se rechaza.
- **Resultado (2026-12-03): PASA.** Las 3 filas responden 201 con la marca esperada.

### CP-04 — Validación de campos del aviso
- **Regla:** R8, R1 · **Riesgo:** F1 · **Técnica:** particiones de equivalencia y valores límite
- **Placa:** FGH417

| Campo | Valor inválido → 400 con `detalles` | Valor válido |
|---|---|---|
| descripcion | 19 caracteres; 501 caracteres | 20 caracteres; 500 caracteres |
| ciudad | 1 carácter ("B"); 61 caracteres | 2 caracteres ("Ca"); 60 caracteres |
| telefono_contacto | `2001234567` (no empieza por 3); `300123456` (9 dígitos); `30012345678` (11) | `3001234567` |
| tipo_evento | `ROBO` | CHOQUE, VOLCAMIENTO, INUNDACION, INCENDIO, OTRO |
| placa | `fgh417` (minúscula) | se normaliza: la respuesta trae `FGH417` |

- **Esperado:** cada valor inválido responde 400 con `detalles` que nombran el campo. Un aviso con todos los valores válidos en su límite responde 201. Después se registra DESISTIDA para liberar la placa.
- **Resultado (2026-12-03): PASA.** Los 8 valores inválidos responden 400 con el campo en `detalles`. Los 5 avisos válidos (límites 20/500 y 2/60, los 5 tipos de evento) responden 201 y `fgh417` se guarda como `FGH417`.

### CP-05 — Quién puede radicar y cuándo
- **Regla:** R2, R7 · **Riesgo:** F1, F6 · **Técnica:** tabla de decisión

| # | Token | Placa | ¿Placa con reclamación abierta? | Esperado |
|---|---|---|---|---|
| 1 | sin token | JKL602 | No | 401 |
| 2 | analista1 | JKL602 | No | 403 |
| 3 | auditor1 | JKL602 | No | 403 |
| 4 | asesor1 | QRS567 | Sí (RC-001887 RADICADA) | 409 |
| 5 | asesor1 | JKL602 | No | 201 |
| 6 | asesor2 | JKL602 | Sí (la del paso 5) | 409 |

- **Resultado (2026-12-03): PASA.** Las 6 filas responden lo esperado.

### CP-06 — Ciclo de vida completo de una reclamación
- **Regla:** R9, R12 · **Riesgo:** F2 · **Técnica:** transición de estados (camino válido)
- **Datos:** radicar FGH403 con asesor1. Después, con analista1: EN_ANALISIS → APROBADA con `valor_estimado_reparacion: 8000000` → PAGADA.
- **Esperado:** cada PATCH responde 200. Al aprobar: `tipo_perdida: PERDIDA_PARCIAL`, `deducible: 1500000`, `indemnizacion: 6500000`. Al final, el `historial` tiene 4 entradas en orden (RADICADA, EN_ANALISIS, APROBADA, PAGADA), cada una con su usuario.
- **Resultado (2026-12-03): FALLA.** Las transiciones y el historial son correctos, pero la liquidación da `deducible: 800000` e `indemnizacion: 7200000` en lugar de 1.500.000 y 6.500.000: no aplica el mínimo de 1 SMMLV. Defecto **DEF-04**.

### CP-07 — Transiciones no permitidas
- **Regla:** R9 · **Riesgo:** F2 · **Técnica:** transición de estados (transiciones inválidas)

| Estado actual | Reclamación | Destino | Esperado |
|---|---|---|---|
| RADICADA | nueva de HYC111 | APROBADA | 409 |
| RADICADA | nueva de HYC111 | PAGADA | 409 |
| EN_ANALISIS | nueva de PLQ418 | PAGADA | 409 |
| EN_ANALISIS | nueva de PLQ418 | DESISTIDA | 409 |
| OBJETADA | RC-001165 (ABC123, semilla) | EN_ANALISIS | 409 |
| PAGADA | nueva de HYC119 | DESISTIDA | 409 |

- **Esperado adicional:** después de cada 409 el estado no cambia (se verifica con GET).
- **Nota:** cada caso usa placas propias para no chocar con otros casos que corren en paralelo.
- **Resultado (2026-12-03): PASA.** Las 6 transiciones responden 409 y el estado no cambia. La API **no** permite EN_ANALISIS → PAGADA, así que OBS-01 es un problema solo de los datos semilla.

### CP-08 — Permisos por rol en los cambios de estado
- **Regla:** R10 · **Riesgo:** F2 · **Técnica:** tabla de decisión
- **Datos:** cada fila parte de una reclamación RADICADA propia: GZB430 (filas 1-4) y VWX845 (fila 5).

| # | Usuario | Placa | Destino | Esperado | Obtenido |
|---|---|---|---|---|---|
| 1 | asesor1 | GZB430 | EN_ANALISIS | 403 | 403 ✔ |
| 2 | auditor1 | GZB430 | DESISTIDA | 403 | **200** ✘ |
| 3 | auditor1 | GZB430 | EN_ANALISIS | 403 | **200** ✘ |
| 4 | asesor1 | GZB430 | DESISTIDA | 200 | 200 ✔ |
| 5 | analista1 | VWX845 | DESISTIDA | 200 | 200 ✔ |

- **Resultado (2026-12-03): FALLA.** El auditor (solo consulta) puede desistir reclamaciones e iniciar su análisis; el historial queda con `usuario: auditor1`. Defecto **DEF-03**.

### CP-09 — Liquidación de la indemnización
- **Regla:** R12, sección 5 · **Riesgo:** F2 · **Técnica:** valores límite
- **Datos:** reclamación EN_ANALISIS de TUV890 (valor asegurado 72.000.000; el 75 % es 54.000.000) para las dos primeras filas. Las demás filas usan reclamaciones EN_ANALISIS nuevas de MNP145.

| valor_estimado_reparacion | tipo_perdida | deducible | indemnizacion | Código |
|---|---|---|---|---|
| 54.000.000 (= 75 %) | PERDIDA_TOTAL | 7.200.000 | 64.800.000 | 200 |
| 53.999.000 (< 75 %) | PERDIDA_PARCIAL | 5.399.900 | 48.599.100 | 200 |
| 15.000.000 (10 % = 1 SMMLV) | PERDIDA_PARCIAL | 1.500.000 | 13.500.000 | 200 |
| 10.000.000 (gana el SMMLV) | PERDIDA_PARCIAL | 1.500.000 | 8.500.000 | 200 |
| 1.500.001 (apenas supera el deducible) | PERDIDA_PARCIAL | 1.500.000 | 1 | 200 |
| 1.500.000 (no supera el deducible) | — | — | — | 422; sigue EN_ANALISIS |

- **Resultado (2026-12-03): FALLA (4 de 6 filas).**

| valor_estimado_reparacion | Obtenido | ¿Pasa? |
|---|---|---|
| 54.000.000 | PERDIDA_PARCIAL, deducible 5.400.000, indemnización 48.600.000 | ✘ DEF-05 |
| 53.999.000 | PERDIDA_PARCIAL, 5.399.900, 48.599.100 | ✔ |
| 15.000.000 | PERDIDA_PARCIAL, 1.500.000, 13.500.000 | ✔ (el 10 % coincide con el SMMLV) |
| 10.000.000 | PERDIDA_PARCIAL, deducible 1.000.000, indemnización 9.000.000 | ✘ DEF-04 |
| 1.500.001 | PERDIDA_PARCIAL, deducible 150.000, indemnización 1.350.001 | ✘ DEF-04 |
| 1.500.000 | **200 APROBADA**, deducible 150.000, indemnización 1.350.000 | ✘ DEF-04 |

### CP-10 — Motivo de objeción
- **Regla:** R11 · **Riesgo:** F2 · **Técnica:** valores límite
- **Datos:** reclamación EN_ANALISIS nueva de MNP142.

| motivo | Esperado |
|---|---|
| sin motivo | 400 |
| 19 caracteres: `Daños preexistentes` | 400 |
| 20 caracteres: `Daños preexistentes.` | 200, `estado: OBJETADA`, `motivo_objecion` guardado |

- **Resultado (2026-12-03): PASA.**

### CP-11 — Filtros y paginación de la bandeja
- **Regla:** sección 3.1 (bandeja), pantalla `/reclamaciones` · **Riesgo:** F3 · **Técnica:** particiones de equivalencia y valores límite

| Consulta | Esperado | Obtenido (2026-12-03) |
|---|---|---|
| `placa=ABC123` | solo ABC123 | 200, 1 ítem RC-001165 OBJETADA ✔ |
| `placa=abc123` | igual que ABC123 | 200, mismo resultado ✔ |
| `poliza=POL-FL-2290` | `total: 1500` | 200, total 1500, 30 páginas de 50 ✔ |
| `estado=XYZ` | 400 | 400 "Estado desconocido: XYZ" ✔ |
| `tamano=0` / `1` / `50` / `51` | 400 / 200 / 200 / 400 | 400 / 200 (1 ítem) / 200 (50 ítems) / 400 ✔ |
| `pagina=0` / `-1` / `abc` | 400 | 400 ✔ |
| `pagina=9999` | 200 con lista vacía | 200, `items: []` ✔ |
| sin filtros | de la más reciente a la más antigua | RC-001887 (12-02), RC-001886 (11-28), RC-001885 (11-25)… ✔ |
| páginas 1 y 2 de POL-FL-2290 | sin reclamaciones repetidas | 0 repetidas ✔ |

- **Resultado (2026-12-03): PASA (API).** También se verificó que el filtro combinado póliza + estado solo trae ese estado y que la página por defecto es de 20. La tabla de la interfaz no se revisó fila por fila.
- **Observación:** cada búsqueda por `poliza=POL-FL-2290` tardó ~760 ms sin carga, frente a ~8 ms por placa. Esto alimenta el riesgo de CP-14.

### CP-12 — Consulta de póliza y enmascaramiento
- **Regla:** R1, R13 · **Riesgo:** F4 · **Técnica:** particiones de equivalencia

| Placa | Partición | Esperado | Obtenido (2026-12-03) |
|---|---|---|---|
| ABC123 | vehículo válido | 200 | 200 ✔ |
| MOT45E | moto válida | 200, `tipo_vehiculo: MOTOCICLETA` | 200 ✔ |
| abc123 | minúsculas | 200, placa `ABC123` | 200 ✔ |
| AB123 | formato inválido | 400 | 400 ✔ |
| ZZZ999 | formato válido sin póliza | 404 | 404 ✔ |
| ABC123 sin token | sin autenticación | 401 | 401 ✔ |
| cualquier póliza | documento del tomador | nunca completo | `******4521`, `NIT ******3317` ✔ |

- **Resultado (2026-12-03): PASA.** En la pantalla `/reclamaciones/nueva` el documento de ABC123 también aparece como `******4521` (verificado en CP-15, en los 3 navegadores).

### CP-13 — Inicio de sesión y menú según el rol (interfaz)
- **Regla:** sección 2 (pantallas), R2 · **Riesgo:** F6, F5 · **Técnica:** particiones de equivalencia

| Entrada en `/` | Esperado |
|---|---|
| asesor1 / clave válida (desde `.env`) | va a `/reclamaciones` y se ve el enlace «Nuevo aviso» |
| analista1 / clave válida (desde `.env`) | va a `/reclamaciones` y **no** se ve «Nuevo aviso» |
| asesor1 / clave errada | se queda en `/` con mensaje de error |
| campos vacíos | no inicia sesión y muestra un mensaje |
| analista1 navega directo a `/reclamaciones/nueva` | no puede radicar |

- **Resultado (2026-12-03): PASA en Chrome, Edge y Firefox.** En la API también se comprobó: 200 con credenciales válidas, 401 con clave errada (y con `ANALISTA1`), 400 sin clave.

### CP-14 — Rendimiento de la bandeja en hora pico (no funcional)
- **Regla:** requisito no funcional de la sección 6 · **Riesgo:** F3 · **Técnica:** prueba de carga con el modelo de hora pico
- **Herramienta:** JMeter 5.6.3
- **Modelo:** 25 usuarios concurrentes. Cada uno hace una búsqueda cada 10 s (2,5 búsquedas/s en total). El 70 % busca por placa individual (CSV de placas) y el 30 % por `poliza=POL-FL-2290`. Rampa de 30 s y 3 minutos sostenidos (el mínimo es 2).
- **Esperado:** p95 de `GET /api/reclamaciones` ≤ 800 ms y 0 % de errores. Además se mide el p95 de cada tipo de búsqueda por separado.
- **Implementación:** `rendimiento/hora-pico-bandeja.jmx`, datos `rendimiento/datos/placas.csv` (42 placas individuales), ejecución `.\rendimiento\ejecutar.ps1`.
- **Resultado (2026-12-03): FALLA (NO CUMPLE).** Tramo sostenido de 180 s con 25 usuarios, 450 búsquedas, 0 % errores. **p95 = 1.129 ms** (JMeter: 1.125,6 ms). Por placa p95 = 730 ms; por póliza colectiva p95 = 1.478 ms. Defecto **DEF-08**. Resumen en `rendimiento/resultados/resumen.md`.

### CP-15 — Accesibilidad y navegadores (no funcional)
- **Regla:** WCAG 2.2 AA; Chrome, Edge y Firefox (sección 2) · **Riesgo:** F5 · **Técnica:** particiones de equivalencia (una partición por navegador)
- **Datos:** pantallas `/`, `/reclamaciones` y `/reclamaciones/nueva` con asesor1.
- **Cómo se verifica (sin axe-core, D-16):**
  1. Con Playwright, en Chrome, Edge y Firefox: idioma (`lang`), título, etiqueta asociada a cada campo (`getByLabel`), orden de foco con Tab, anuncio de errores (`role="alert"`/`aria-live`/`aria-invalid`) y contraste calculado del botón, del encabezado de tabla y del enlace de la barra (≥ 4,5:1).
  2. Manual con Lighthouse (F12 → Lighthouse → Accesibilidad) en Chrome, para el contraste de toda la página y otras reglas. El informe se guarda en `evidencias/parte1/lighthouse/`.
- **Esperado:** todos los chequeos anteriores se cumplen en los 3 navegadores.
- **Resultado (2026-12-03): FALLA en los 3 navegadores.**

| Pantalla | Chequeo | Resultado |
|---|---|---|
| Inicio de sesión | idioma, título, etiquetas, orden de Tab, `role="alert"`, contraste del botón | ✔ |
| Bandeja | etiquetas de filtros, nombre de la tabla, botones «Ver RC-…», `aria-live` del resumen, contraste | ✔ |
| Aviso de siniestro | etiqueta asociada a Placa, Fecha del siniestro, Tipo de evento, Ciudad, Descripción y Celular | ✘ ninguno tiene `<label for>`; usan `<span class="rotulo">` (DEF-06) |
| Aviso de siniestro | error identificado con texto y anunciado | ✘ solo se pinta el borde en rojo; no hay texto, `aria-invalid` ni `role="alert"` (DEF-07) |
| Aviso de siniestro | anuncio del número radicado | ✘ `#resultado` no tiene `role` ni `aria-live` (DEF-07) |
| Aviso de siniestro | R13 documento enmascarado | ✔ |

- **Lighthouse:** pendiente de ejecución manual.

## 5. Observaciones de la exploración

| Id | Observación | Acción |
|---|---|---|
| OBS-01 | Las 1.151 reclamaciones semilla en estado PAGADA tienen historial RADICADA → EN_ANALISIS → PAGADA, sin pasar por APROBADA, lo que contradice R9. | CP-07 confirmó que la API rechaza EN_ANALISIS → PAGADA (409). Es un problema de los datos semilla (historial inconsistente para control interno) y no de la API. Se reporta como observación de severidad baja. |
| OBS-02 | Hay 1.887 reclamaciones al arrancar (la especificación dice "cerca de 1.890"). | Dentro de lo esperado; solo se anota. |
| OBS-03 | La búsqueda por póliza colectiva tarda ~760 ms con un solo usuario. | Se ataca con CP-14. |

## 6. Resumen de ejecución

- **Comando:** `pnpm run parte1` (Playwright con TypeScript; configuración en `exploracion/playwright.config.ts`).
- **Evidencia:** `evidencias/parte1/reporte-html` (reporte con cada paso y un adjunto `evidencia-api.json` con cada petición y respuesta, sin claves ni tokens), `evidencias/parte1/resultados.json` y capturas en `evidencias/parte1/artefactos`. Resumen en consola: `node exploracion/resumen.mjs`.
- **Repetibilidad:** se ejecutó dos veces seguidas contra el mismo contenedor y dio los mismos resultados.

| Caso | Riesgo | Resultado | Defecto |
|---|---|---|---|
| CP-01 R3/R5 | F1 | ✘ Falla | DEF-01 |
| CP-02 R4 | F1 | ✘ Falla | DEF-02 |
| CP-03 R6 | F1 | ✔ Pasa | — |
| CP-04 R8/R1 | F1 | ✔ Pasa | — |
| CP-05 R2/R7 | F1 | ✔ Pasa | — |
| CP-06 R9/R12 | F2 | ✘ Falla | DEF-04 |
| CP-07 R9 | F2 | ✔ Pasa | — (OBS-01 aclarada) |
| CP-08 R10 | F2 | ✘ Falla | DEF-03 |
| CP-09 R12 | F2 | ✘ Falla | DEF-04, DEF-05 |
| CP-10 R11 | F2 | ✔ Pasa | — |
| CP-11 Bandeja | F3 | ✔ Pasa | — |
| CP-12 R1/R13 | F4 | ✔ Pasa | — |
| CP-13 Sesión e interfaz | F6/F5 | ✔ Pasa (3 navegadores) | — |
| CP-14 Rendimiento | F3 | ✘ Falla (p95 1.129 ms) | DEF-08 |
| CP-15 Accesibilidad | F5 | ✘ Falla (3 navegadores) | DEF-06, DEF-07 |

### Casos automatizados en la suite (Parte 2, `pnpm test`)

| Suite | Caso del plan | Placa | Resultado | Defecto |
|---|---|---|---|---|
| API-01 Liquidación | CP-09 | KLP301 | ✘ | DEF-04, DEF-05 |
| API-02 Permisos por rol | CP-08 | KLP302 | ✘ | DEF-03 |
| API-03 Límites de fecha (R3, R4, R5) | CP-01, CP-02 | KLP303 | ✘ | DEF-01 |
| API-04 Extemporáneo | CP-03 | KLP304 | ✔ | — |
| UI-01 Radicar aviso | CP-03, CP-13 | KLP305 | ✔ | — |
| UI-02 Aprobar y liquidar | CP-06 | KLP306 | ✔ | — |
| UI-03 Búsqueda en la bandeja | CP-11 | POL-FL-2290 (lectura) | ✔ | — |
| UI-04 Auditor solo consulta | CP-08, CP-13 | KLP307 | ✔ | — |

### Defectos encontrados (detalle completo en DEFECTOS.md, Parte 3)

| Id | Regla | Resumen | Severidad inicial |
|---|---|---|---|
| DEF-01 | R5 | Todo siniestro de hace más de 30 días se rechaza con "Aviso fuera de plazo" (422); la regla es 2 años. | Crítica: niega por trámite reclamaciones válidas, el motivo del 62 % de las quejas; contradice el art. 1075 (un aviso tardío no se puede negar por esa causa). |
| DEF-02 | R4 | Un siniestro en el día de fin de vigencia se rechaza (422); el fin no se incluye. | Alta: misma razón. |
| DEF-03 | R10 | El AUDITOR puede cambiar estados (DESISTIDA, EN_ANALISIS); debía responder 403. | Crítica: falla de control de acceso; un rol de solo consulta cierra reclamaciones. |
| DEF-04 | R12 / sección 5 | En pérdida parcial el deducible es siempre el 10 % del estimado; no aplica el mínimo de 1 SMMLV y nunca responde 422 cuando el estimado no supera el deducible. | Crítica: paga de más en todos los siniestros parciales menores de 15.000.000. |
| DEF-05 | R12 / sección 5 | Un estimado igual al 75 % del valor asegurado se liquida como pérdida parcial; debía ser total. | Alta: paga de menos en el límite (48.600.000 en lugar de 64.800.000). |
| DEF-06 | WCAG 1.3.1, 3.3.2, 4.1.2 | Los campos del aviso de siniestro no tienen etiqueta asociada. | Media. |
| DEF-07 | WCAG 3.3.1, 4.1.3 | Los errores del aviso solo se muestran con color y el resultado no se anuncia. | Media. |
| DEF-08 | RNF rendimiento | p95 de la bandeja en hora pico = 1.129 ms (límite 800 ms). | Alta. |
