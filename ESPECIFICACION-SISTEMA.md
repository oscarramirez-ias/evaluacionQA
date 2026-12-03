# SIRA — Sistema de Reclamaciones de Autos · Especificación funcional v4.2

Ruta Segura Seguros (compañía ficticia). Todos los datos del sistema son sintéticos.

SIRA permite radicar avisos de siniestro de vehículos asegurados, estudiarlos, liquidar la indemnización u objetarlos, y consultar la bandeja de reclamaciones. El sistema corre en `http://localhost:8080` y guarda los datos en memoria: se conservan mientras el contenedor esté en ejecución y vuelven a los datos semilla cada vez que el contenedor se detiene, se reinicia o se crea de nuevo.

## 1. Roles y usuarios

| Usuario | Clave | Nombre | Rol | Puede |
|---|---|---|---|---|
| asesor1 | Asesor#2026 | Laura Gómez | ASESOR | Consultar pólizas y bandeja, radicar avisos, registrar desistimientos |
| asesor2 | Asesor#2026 | Julián Prieto | ASESOR | Igual que asesor1 |
| analista1 | Analista#2026 | Mónica Salazar | ANALISTA | Consultar, iniciar análisis, aprobar y liquidar, objetar, pagar, registrar desistimientos |
| auditor1 | Auditor#2026 | Camilo Restrepo | AUDITOR | Solo consultar (control interno) |

## 2. Pantallas

| Ruta | Pantalla | Descripción |
|---|---|---|
| `/` | Inicio de sesión | Usuario y contraseña. Con credenciales válidas lleva a la bandeja; con inválidas muestra el mensaje de error. |
| `/reclamaciones` | Bandeja de reclamaciones | Filtros por placa, número de póliza y estado; tabla paginada de 20 filas, ordenada de la más reciente a la más antigua. El botón «Ver» abre el detalle y, según el rol y el estado, el formulario para cambiar de estado. El enlace «Nuevo aviso» solo aparece para el rol ASESOR. |
| `/reclamaciones/nueva` | Aviso de siniestro | Solo ASESOR. Consulta de la póliza por placa y formulario del aviso. Al radicar muestra el número asignado y si el aviso quedó extemporáneo. |

La interfaz debe cumplir WCAG 2.2 AA y funcionar en Chrome, Edge y Firefox.

## 3. API REST

Todas las respuestas son JSON. Salvo `POST /api/sesiones` y `GET /api/health`, todas exigen el encabezado `Authorization: Bearer <token>`; sin token válido responden 401.

Formato de error: `{"error": "mensaje"}` y, cuando hay errores de campos, `"detalles": [{"campo": "...", "mensaje": "..."}]`. Un cuerpo mal formado o con tipos incorrectos responde 400 con este formato. Ningún error expone detalles internos de la implementación.

| # | Método y ruta | Roles | Respuestas |
|---|---|---|---|
| 1 | `POST /api/sesiones` | Público | 200 `{token, usuario, nombre, rol}` · 400 faltan datos · 401 credenciales inválidas |
| 2 | `GET /api/polizas/{placa}` | Todos | 200 póliza · 400 formato de placa · 404 sin póliza |
| 3 | `GET /api/reclamaciones` | Todos | 200 página de resultados · 400 parámetros inválidos |
| 4 | `POST /api/reclamaciones` | ASESOR | 201 reclamación creada · 400 datos inválidos · 403 rol · 404 sin póliza · 409 reclamación abierta · 422 regla de negocio |
| 5 | `PATCH /api/reclamaciones/{numero}/estado` | Según la transición (R10) | 200 reclamación actualizada · 400 datos inválidos · 403 rol · 404 no existe · 409 transición no permitida · 422 regla de negocio |

`GET /api/health` responde `{"status":"ok"}` (verificación técnica, no es funcionalidad de negocio).

### 3.1 Cuerpos y parámetros

`POST /api/sesiones`
```json
{"usuario": "asesor1", "clave": "Asesor#2026"}
```

`GET /api/reclamaciones?placa=&poliza=&estado=&pagina=1&tamano=20` — filtros exactos y combinables. `pagina` ≥ 1; `tamano` entre 1 y 50 (por defecto 20). Respuesta:
```json
{"total": 1891, "pagina": 1, "tamano": 20, "total_paginas": 95, "items": [ { "...": "reclamación" } ]}
```

`POST /api/reclamaciones`
```json
{"placa": "ABC123", "fecha_siniestro": "AAAA-MM-DD", "tipo_evento": "CHOQUE", "ciudad": "Bogotá",
 "descripcion": "Texto de 20 a 500 caracteres", "telefono_contacto": "3001234567"}
```

`PATCH /api/reclamaciones/{numero}/estado`
```json
{"estado": "APROBADA", "valor_estimado_reparacion": 8000000}
{"estado": "OBJETADA", "motivo": "Texto de al menos 20 caracteres"}
{"estado": "EN_ANALISIS" | "PAGADA" | "DESISTIDA"}
```

Reclamación (respuesta):
```json
{"numero": "RC-001892", "placa": "ABC123", "poliza": "POL-AU-10001", "fecha_siniestro": "...", "fecha_radicacion": "...",
 "tipo_evento": "CHOQUE", "ciudad": "Bogotá", "descripcion": "...", "telefono_contacto": "3001234567",
 "estado": "RADICADA", "extemporaneo": false, "valor_estimado_reparacion": null, "tipo_perdida": null,
 "deducible": null, "indemnizacion": null, "motivo_objecion": null, "radicada_por": "asesor1",
 "historial": [{"estado": "RADICADA", "usuario": "asesor1", "fecha": "..."}]}
```

Póliza (respuesta): `numero`, `placa`, `tipo_vehiculo`, `marca`, `linea`, `modelo`, `valor_asegurado`, `vigencia_inicio`, `vigencia_fin`, `tomador`, `documento_tomador` (enmascarado) y `colectiva`.

## 4. Reglas de negocio

| Id | Regla |
|---|---|
| R1 | Placa: `ABC123` (vehículo) o `ABC12D` (motocicleta). Se normaliza a mayúsculas. |
| R2 | Solo el rol ASESOR radica avisos. |
| R3 | La fecha del siniestro no puede ser futura. |
| R4 | La póliza debe estar vigente en la fecha del siniestro. La vigencia incluye el día de inicio y el día de fin. |
| R5 | Si la fecha del siniestro es anterior a la fecha de hoy menos 2 años, el aviso se rechaza por prescripción (422). Un siniestro de hace exactamente 2 años se acepta. |
| R6 | `extemporaneo` es `true` cuando entre la fecha del siniestro y la de radicación hay más de 3 días hábiles (lunes a viernes; el sistema no considera festivos). Un aviso extemporáneo se radica normalmente. |
| R7 | Una placa solo puede tener una reclamación abierta (RADICADA, EN_ANALISIS o APROBADA). Un segundo aviso responde 409. |
| R8 | `tipo_evento`: CHOQUE, VOLCAMIENTO, INUNDACION, INCENDIO u OTRO. `ciudad`: 2 a 60 caracteres. `descripcion`: 20 a 500. `telefono_contacto`: celular de 10 dígitos que empieza por 3. |
| R9 | Transiciones permitidas: RADICADA → EN_ANALISIS o DESISTIDA; EN_ANALISIS → APROBADA u OBJETADA; APROBADA → PAGADA. OBJETADA, PAGADA y DESISTIDA son estados finales. Cualquier otra transición responde 409. |
| R10 | ANALISTA ejecuta todas las transiciones. ASESOR solo registra DESISTIDA. AUDITOR no cambia estados (403). |
| R11 | Toda objeción lleva un motivo de al menos 20 caracteres. |
| R12 | Al aprobar se liquida la indemnización con el valor estimado de reparación (sección 5). |
| R13 | El documento del tomador nunca se muestra completo. |

## 5. Liquidación

- SMMLV de referencia del sistema: $1.500.000.
- Pérdida total por daños: el valor estimado de reparación es igual o superior al 75 % del valor asegurado. Deducible: 10 % del valor asegurado. Indemnización: valor asegurado menos deducible.
- Pérdida parcial por daños: el valor estimado es inferior al 75 % del valor asegurado. Deducible: el mayor entre el 10 % del valor estimado y 1 SMMLV. Indemnización: valor estimado menos deducible.
- Si en una pérdida parcial el valor estimado no supera el deducible, la aprobación responde 422 y la reclamación debe objetarse.

## 6. Datos semilla

Las fechas de vigencia se calculan a partir del día en que arranca el contenedor. Consulta las fechas reales con `GET /api/polizas/{placa}`.

| Placa | Póliza | Vehículo | Valor asegurado | Situación al arrancar |
|---|---|---|---|---|
| ABC123 | POL-AU-10001 | Mazda 3 2022 | $85.000.000 | Vigente; tiene una reclamación OBJETADA |
| MOT45E | POL-MO-20017 | Yamaha NMAX 2024 (motocicleta) | $12.500.000 | Vigente |
| DFG456 | POL-AU-10044 | Renault Duster 2020 | $48.000.000 | Vencida recientemente |
| HJK789 | POL-AU-10102 | Toyota Prado 2025 | $230.000.000 | Vigente desde hace un mes |
| LMN234 | POL-AU-09310 | Chevrolet Onix 2019 | $40.000.000 | Vencida hace más de un año |
| QRS567 | POL-AU-10120 | Kia Picanto 2021 | $38.000.000 | Vigente; tiene una reclamación RADICADA |
| TUV890 | POL-AU-10133 | Nissan Kicks 2023 | $72.000.000 | Vigente; tiene una reclamación EN_ANALISIS |
| KLP301 a KLP310 | POL-AU-10201 a POL-AU-10210 | Suzuki Swift 2023 | $60.000.000 c/u | Vigentes, sin reclamaciones |
| TDV001 a TDV060 | POL-FL-2290 (colectiva) | Busetas Chevrolet NPR | $180.000.000 c/u | Vigente; Transportes del Valle S.A.S. |

Además hay unas 40 pólizas individuales de otros asegurados. En total, el sistema arranca con cerca de 1.890 reclamaciones; 1.500 son de la póliza colectiva POL-FL-2290 (25 por vehículo).

La API no tiene operaciones para crear, modificar ni borrar pólizas.
