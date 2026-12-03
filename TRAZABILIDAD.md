# Trazabilidad — regla → caso → resultado → defecto

Fuentes: casos CP-xx en [PLAN-PRUEBAS.md](PLAN-PRUEBAS.md) (`pnpm run parte1`), suite API-xx / UI-xx (`pnpm test`), escenario de rendimiento (`rendimiento/`) y [DEFECTOS.md](DEFECTOS.md). Ejecución del 2026-12-03.

Leyenda: ✔ pasa · ✘ falla · ◐ cubierta en parte · — sin cubrir.

## 1. Reglas de negocio (sección 4 de la especificación)

| Regla | Descripción corta | Riesgo | Casos del plan | Suite | Resultado | Defecto |
|---|---|---|---|---|---|---|
| R1 | Formato de placa (ABC123 / ABC12D), mayúsculas | F4 | CP-12, CP-04, CP-03 | UI-03 (minúsculas en la bandeja) | ✔ | — |
| R2 | Solo ASESOR radica | F1 | CP-05, CP-13 | UI-01, UI-04 | ✔ | — |
| R3 | La fecha del siniestro no puede ser futura | F1 | CP-01 | API-03 | ✔ | — |
| R4 | Vigencia incluye inicio y fin | F1 | CP-02 | API-03 (inicio) | ✘ | DEF-02 (fin); el inicio de pólizas antiguas falla por DEF-01 |
| R5 | Prescripción a los 2 años; exactamente 2 años se acepta | F1 | CP-01 | API-03 | ✘ | DEF-01 |
| R6 | Extemporáneo con más de 3 días hábiles; se radica igual | F1 | CP-03 | API-04, UI-01 | ✔ | — |
| R7 | Una sola reclamación abierta por placa (409) | F1 | CP-05 | — | ◐ | — (concurrencia sin probar, ver sección 4) |
| R8 | tipo_evento, ciudad 2-60, descripción 20-500, celular de 10 dígitos que empieza por 3 | F1 | CP-04 | — | ✔ | — |
| R9 | Transiciones permitidas; otras → 409 | F2 | CP-06, CP-07 | UI-02 | ✔ | OBS-01 (solo datos semilla) |
| R10 | ANALISTA todas; ASESOR solo DESISTIDA; AUDITOR 403 | F2 | CP-08 | API-02, UI-04 | ✘ | DEF-03 |
| R11 | Motivo de objeción de al menos 20 caracteres | F2 | CP-10 | — | ✔ | — |
| R12 | Liquidación al aprobar (sección 5) | F2 | CP-06, CP-09 | API-01, UI-02 | ✘ | DEF-04, DEF-05 |
| R13 | El documento del tomador nunca se muestra completo | F4 | CP-12, CP-15 | — | ✔ | — |

## 2. Liquidación (sección 5)

| Regla | Casos del plan | Suite | Resultado | Defecto |
|---|---|---|---|---|
| Pérdida total si estimado ≥ 75 % del valor asegurado | CP-09 | API-01 | ✘ en el límite exacto | DEF-05 |
| Deducible total = 10 % del valor asegurado; indemnización = asegurado − deducible | CP-09 | API-01 | ✔ con estimado > 75 % (verificado en DEF-05: 45.000.001) | — |
| Deducible parcial = mayor entre 10 % del estimado y 1 SMMLV | CP-06, CP-09 | API-01 | ✘ | DEF-04 |
| Estimado que no supera el deducible → 422 | CP-09 | API-01 | ✘ | DEF-04 |

## 3. Pantallas, API y requisitos no funcionales

| Requisito | Fuente | Casos del plan | Suite | Resultado | Defecto |
|---|---|---|---|---|---|
| Inicio de sesión: válidas → bandeja; inválidas → mensaje | Esp. 2, API #1 | CP-13 | Todas las UI (login) | ✔ | — |
| 401 sin token válido | Esp. 3 | CP-05, CP-12 | — | ✔ | — |
| Bandeja: filtros exactos y combinables, paginación (1-50), orden descendente | Esp. 2, 3.1 | CP-11 | UI-03 | ✔ | — |
| Bandeja: 20 filas por página en la pantalla | Esp. 2 | — | UI-03 | ✔ | — |
| «Nuevo aviso» solo para ASESOR; formulario de estado según rol | Esp. 2 | CP-13 | UI-04 | ✔ | — |
| Aviso: muestra número y marca de extemporáneo | Esp. 2 | — | UI-01 | ✔ | — |
| Errores con formato `{"error", "detalles"}` | Esp. 3 | CP-04, CP-11 | — | ✔ | — |
| p95 bandeja ≤ 800 ms en hora pico | Enunciado 6 | CP-14 | `rendimiento/` | ✘ (1.129 ms) | DEF-08 |
| WCAG 2.2 AA | Esp. 2, enunciado 6 | CP-15 | — | ✘ ◐ | DEF-06, DEF-07 |
| Chrome, Edge y Firefox | Esp. 2, enunciado 6 | CP-13, CP-15 | — (suite solo en Chromium, D-30) | ✔ | — |
| Datos sintéticos | Enunciado 6 | — | — | — | No aplica: lo garantiza el ambiente |
| Suite ejecutable en CI, contenedor nuevo y usado | Enunciado 6 | — | `.github/workflows/playwright.yml` | ◐ | Probado localmente 3 veces seguidas; el workflow no se ejecutó (falta publicar la imagen) |

## 4. Reglas no probadas o probadas en parte, y por qué

| Regla / requisito | Qué faltó | Por qué | Cómo lo probaría |
|---|---|---|---|
| R7 con concurrencia | Dos avisos simultáneos de la misma placa | Requiere una prueba de carrera; no cabía en el tiempo (D-13). Riesgo residual: dos reclamaciones abiertas para una placa | JMeter o `Promise.all` con 10 POST simultáneos sobre una placa KLP libre; esperado: un 201 y nueve 409 |
| R4 fin y R5 límite exacto en la suite | Automatización | Las placas reservadas KLP no tienen vigencias que lo permitan (D-25). Sí se ejecutan en `pnpm run parte1` | Pedir placas reservadas con vigencias antiguas y próximas a vencer |
| R8 / R1: placa con formato inválido en `POST /api/reclamaciones` | Validación del campo `placa` al radicar | Se probó en `GET /api/polizas` (400) y en la normalización a mayúsculas; prioricé las reglas de fechas | Agregar a CP-04 la fila `placa: "AB123"` → 400 con `detalles` |
| Esp. 3: cuerpo mal formado o con tipos incorrectos → 400 en POST y PATCH | Solo se probó en `POST /api/sesiones` | Prioridad menor que las reglas de negocio | `valor_estimado_reparacion: "abc"` y JSON roto → 400 sin detalles internos |
| Esp. 3: "ningún error expone detalles internos" | Revisión sistemática | Los mensajes observados son de negocio y no muestran trazas, pero no se forzaron errores internos | Enviar valores extremos (números enormes, strings muy largos) y revisar respuestas |
| PATCH con número inexistente → 404 | Sin caso | Prioridad baja | `PATCH /api/reclamaciones/RC-999999/estado` → 404 |
| R9: APROBADA → OBJETADA o DESISTIDA, y EN_ANALISIS → RADICADA | No todas las transiciones inválidas | Se eligieron las de mayor riesgo (pagar sin aprobar, reabrir finales) (D-05) | Tabla completa estado × destino |
| R10: combinatoria completa rol × transición | Solo las combinaciones de mayor riesgo | Tiempo (D-05) | Tabla 3 roles × 5 transiciones |
| WCAG 2.2 AA completo | Solo chequeos puntuales con Playwright; Lighthouse pendiente de ejecución manual | Se decidió no instalar axe-core (D-16) | Lighthouse en Chrome sobre las 3 pantallas, o axe-core si se acepta la dependencia |
| Radicación por interfaz en Edge y Firefox | UI-01 solo corre en Chromium | D-30 | Agregar proyectos `msedge` y `firefox` con placas KLP308-KLP310 |
| Seguridad avanzada | Inyección, fuerza bruta, manipulación de tokens | Fuera del alcance según el enunciado | — |
| Festivos en R6 | — | La especificación dice que el sistema no los considera | — |
