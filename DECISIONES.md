# Registro de decisiones — QA-20261120-8j5w
Inicio: 12:30 · Fin de la Parte 1: 13:19 · Fin: <pendiente>

## Notas de preparación
- Hora de recepción del correo: 11:06.
- Instalación de aplicaciones: se gastó tiempo en la instalación de JMeter (errores con winget). Se instalaron Docker, WSL y Playwright.
- Hora de inicio de la prueba: 12:30.

## Supuestos
| # | Supuesto | Por qué lo asumí | Qué cambiaría si es falso |
|---|---|---|---|
| S-01 | "Hoy" es la fecha del sistema al ejecutar (2026-12-03, jueves) y todas las fechas de los casos se calculan respecto a ese día. | Las vigencias se calculan desde el arranque del contenedor, así que las fechas fijas dejarían de servir otro día. | Si el servidor usa otra zona horaria o fecha, los límites de R3, R5 y R6 se corren un día y habría que recalcularlos con la fecha del servidor. |
| S-02 | Las violaciones de R3, R4 y R5 (fechas) responden **422** (regla de negocio) y las de formato o longitud de campos (R8, R11) responden **400** con `detalles`. | La especificación dice 422 explícitamente para R5 y 400 para "datos inválidos". Separé las reglas que dependen de fechas o estado de las de formato. | Si R3 o R11 responden con el otro código, lo registro como observación de contrato y no como defecto grave, porque el aviso igual se rechaza. |
| S-03 | En R6, los días hábiles se cuentan **después** del día del siniestro hasta el día de radicación, incluido este. Siniestro el lunes y radicación el jueves = 3 días = no extemporáneo. | Coincide con los datos semilla: RC-001883, siniestro martes 2026-11-17 y radicación viernes 2026-11-20, tiene `extemporaneo: false`. | Si se cuenta también el día del siniestro, el límite se mueve un día y cambian los datos de CP-03. |
| S-04 | Un siniestro en sábado o domingo empieza a contar desde el lunes siguiente. | R6 solo cuenta lunes a viernes. | Cambiaría la fila del sábado de CP-03. |
| S-05 | Las 1.887 reclamaciones del arranque equivalen a las "cerca de 1.890" de la especificación. | La diferencia es pequeña y el enunciado dice "cerca de". | Ninguno relevante. |
| S-06 | Los valores de la liquidación se manejan en pesos enteros. Por eso elegí valores que no generan decimales (por ejemplo, 53.999.000 y no 53.999.999). | La especificación no define redondeo. | Si hubiera una regla de redondeo, agregaría un caso con decimales. |

## Decisiones

### D-01 Escala de la matriz de riesgo de 1 a 3
- **Tema:** pruebas
- **Contexto:** la matriz debe calificar probabilidad e impacto de 6 funcionalidades.
- **Alternativas consideradas:**
  - Escala 1-3 (nivel 1-9): simple, fácil de justificar con el negocio y suficiente para ordenar 6 funcionalidades. Contra: menos granularidad.
  - Escala 1-5 (nivel 1-25): más fina. Contra: con solo 6 funcionalidades la diferencia entre un 3 y un 4 es difícil de defender con datos.
- **Decisión:** escala 1-3, nivel = P × I (1-2 bajo, 3-4 medio, 6-9 alto).
- **Por qué:** cada calificación se puede defender con un dato del enunciado (62 % de quejas, 30 % de consultas de flotas, funcionalidades cambiadas en v4.2).
- **Consecuencias y trade-offs:** F1 y F2 quedan empatadas en 9. El orden entre ellas lo defino con el dato del 62 % de quejas por fechas, que pone primero a F1.
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 2.

### D-02 Criterios de probabilidad e impacto
- **Tema:** pruebas
- **Contexto:** hay que justificar las calificaciones con el negocio.
- **Alternativas consideradas:**
  - Probabilidad por "lo que cambió en v4.2" más la complejidad de la regla, e impacto por consecuencia económica o legal: usa los datos del enunciado. Contra: depende de mi criterio.
  - Calificar todas por igual y probar en el orden de la especificación: fácil. Contra: no es basado en riesgo.
- **Decisión:** probabilidad alta (3) para lo que cambia en v4.2 (radicación, liquidación, bandeja). Impacto alto (3) para lo que genera pagos con intereses de mora, pagos erróneos o bloqueo total (radicación, liquidación, inicio de sesión).
- **Por qué:** el enunciado dice qué cambia en v4.2 y que el 62 % de las quejas son por trámite.
- **Consecuencias y trade-offs:** la bandeja queda con impacto 2 porque su fallo retrasa el trabajo pero no paga ni niega mal. Inicio de sesión queda en nivel 3 aunque su impacto es 3, porque no cambia en v4.2 y la exploración no mostró fallos.
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 2.

### D-03 15 casos en total, 2 de ellos no funcionales
- **Tema:** pruebas
- **Contexto:** el enunciado pide 15 casos e incluir no funcionales donde el riesgo lo justifique.
- **Alternativas consideradas:**
  - 15 en total (13 funcionales + 2 no funcionales): cumple al pie de la letra. Contra: obliga a agrupar valores en cada caso.
  - 15 funcionales + no funcionales aparte: más cobertura. Contra: se sale del número pedido y del tiempo.
- **Decisión:** 15 en total. Los no funcionales son rendimiento (CP-14) y accesibilidad/navegadores (CP-15).
- **Por qué:** rendimiento es un requisito explícito con umbral (p95 ≤ 800 ms) y la exploración mostró ~760 ms sin carga. WCAG 2.2 AA y los 3 navegadores también son requisitos explícitos.
- **Consecuencias y trade-offs:** para que quepa todo, cada caso agrupa los valores de una misma regla y técnica (por ejemplo, CP-01 junta R3 y R5 porque los dos son límites de `fecha_siniestro`).
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 4.

### D-04 Un caso agrupa varios valores de la misma regla y técnica
- **Tema:** diseño
- **Contexto:** con 15 casos no hay uno por cada valor límite.
- **Alternativas consideradas:**
  - Un caso = un valor: muy trazable. Contra: harían falta más de 60 casos.
  - Un caso = una regla y una técnica con tabla de datos: trazable por fila. Contra: un caso puede pasar parcialmente.
- **Decisión:** un caso por regla y técnica, con una tabla de datos. Si una fila falla, el caso falla y el defecto indica la fila.
- **Por qué:** así es como se aplican las técnicas (los valores límite siempre vienen en pares, el valor justo dentro y el justo fuera).
- **Consecuencias y trade-offs:** el resultado se registra por fila para no perder detalle.
- **Dónde se ve:** PLAN-PRUEBAS.md, casos CP-01 a CP-12.

### D-05 Técnica elegida para cada regla
- **Tema:** pruebas
- **Contexto:** cada caso debe declarar su técnica.
- **Alternativas consideradas:** para cada regla, usar siempre particiones de equivalencia (más simple) o elegir la técnica según la forma de la regla.
- **Decisión:** según la forma de la regla:
  - Límites numéricos o de fecha (R3, R4, R5, R6, R8 longitudes, R11, R12): **valores límite**.
  - Combinación de condiciones (rol × estado de la placa en R2/R7, rol × transición en R10): **tabla de decisión**.
  - Ciclo de vida (R9): **transición de estados**, con un camino válido (CP-06) y transiciones inválidas (CP-07).
  - Formatos y filtros (R1, R13, bandeja, inicio de sesión): **particiones de equivalencia**.
- **Por qué:** los defectos más comunes en fechas son errores por un día ("off-by-one"), y los valores límite son la técnica que los encuentra.
- **Consecuencias y trade-offs:** no hago combinatoria completa (todas las transiciones × todos los roles). Elegí las combinaciones de mayor riesgo.
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 4.

### D-06 Orden de ataque de los riesgos
- **Tema:** pruebas
- **Contexto:** el tiempo es limitado (30 minutos para la Parte 1).
- **Alternativas consideradas:** seguir el orden de la especificación (sesión → póliza → radicación…) o seguir el nivel de riesgo.
- **Decisión:** radicación (fechas) → estados y liquidación → bandeja y rendimiento → póliza e interfaz → inicio de sesión.
- **Por qué:** si el tiempo se acaba, lo que quede sin probar es lo de menor riesgo.
- **Consecuencias y trade-offs:** el inicio de sesión solo tiene un caso propio (CP-13), más el chequeo de 401 dentro de CP-05 y CP-12.
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 2, "Orden de ataque".

### D-07 Separación de datos de prueba: KLP301-KLP310 solo para la automatización
- **Tema:** datos
- **Contexto:** las reclamaciones no se borran y una placa solo admite una reclamación abierta (R7). Si las pruebas manuales y las automáticas usan las mismas placas, chocan.
- **Alternativas consideradas:**
  - Usar las KLP también en la exploración manual: más simple. Contra: puede dejar reclamaciones abiertas que rompan la suite.
  - KLP solo para la automatización y las demás placas para lo manual: sin choques. Contra: las placas manuales ya tienen historial.
- **Decisión:** las KLP quedan reservadas para la suite (como dice el enunciado). Los casos manuales usan ABC123, MOT45E, DFG456, HJK789, LMN234, QRS567, TUV890 y las placas individuales semilla (FGH417, JKL602, FGH403, GZB430, VWX845, MNP145, MNP142).
- **Por qué:** el enunciado dice que el equipo reservó las KLP para pruebas automatizadas.
- **Consecuencias y trade-offs:** las placas manuales quedan con historial de pruebas en el contenedor. No afecta, porque se cierran.
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 3 y columna de datos de cada caso.

### D-08 Cerrar cada reclamación de prueba
- **Tema:** datos
- **Contexto:** no se pueden borrar reclamaciones ni reiniciar datos por API.
- **Alternativas consideradas:**
  - Reiniciar el contenedor entre ejecuciones: deja todo limpio. Contra: el enunciado pide probar contra un contenedor ya usado y sin reiniciarlo.
  - Cerrar cada reclamación al terminar (DESISTIDA, OBJETADA o PAGADA): la placa queda libre. Contra: agrega pasos a cada caso.
- **Decisión:** cerrar cada reclamación creada.
- **Por qué:** es la única forma, dentro de las reglas, de volver a usar una placa (R7).
- **Consecuencias y trade-offs:** el total de la bandeja crece con cada ejecución, así que ningún caso debe validar un total exacto que cambie (salvo POL-FL-2290, donde las pruebas no radican).
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 3.

### D-09 Fechas relativas a "hoy" en lugar de fechas fijas
- **Tema:** datos
- **Contexto:** las vigencias se calculan desde el arranque del contenedor.
- **Alternativas consideradas:** fechas fijas (fáciles de leer, pero dejan de servir otro día) o fechas relativas con su valor de ejemplo.
- **Decisión:** relativas (por ejemplo, "hoy − 2 años") con el valor concreto para el 2026-12-03 entre paréntesis.
- **Por qué:** el plan debe seguir siendo válido si se ejecuta otro día o en otro contenedor.
- **Consecuencias y trade-offs:** para DFG456 y HJK789 hay que leer la vigencia real con GET /api/polizas antes de ejecutar.
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 1 y casos CP-01 a CP-03.

### D-10 Explorar el sistema antes de escribir la matriz
- **Tema:** proceso
- **Contexto:** el enunciado pide partir de la especificación **y** del sistema en ejecución.
- **Alternativas consideradas:** hacer la matriz solo con la especificación (más rápido) o hacer primero una exploración de solo lectura (consultas GET y login).
- **Decisión:** exploración de solo lectura antes de calificar.
- **Por qué:** dio datos reales: vigencias concretas, la búsqueda por póliza colectiva de ~760 ms (subió la probabilidad de F3) y la observación OBS-01 sobre el historial de las reclamaciones semilla.
- **Consecuencias y trade-offs:** usé unos minutos de la Parte 1, pero la matriz quedó basada en evidencia.
- **Dónde se ve:** PLAN-PRUEBAS.md, CP-11, CP-12 y sección 5.

### D-11 Playwright con TypeScript
- **Tema:** stack
- **Contexto:** Playwright es obligatorio para la interfaz y la API. Hay que elegir el lenguaje.
- **Alternativas consideradas:**
  - TypeScript: ya está instalado y configurado (`@playwright/test` 1.65.2 con pnpm), tiene tipado y es el lenguaje principal de Playwright.
  - Python o Java: posibles, pero requieren instalar otro entorno y no aportan nada aquí.
- **Decisión:** TypeScript con `@playwright/test` y pnpm.
- **Por qué:** ya está listo en el repositorio, y el mismo runner sirve para interfaz y API.
- **Consecuencias y trade-offs:** ninguno relevante.
- **Dónde se ve:** package.json, playwright.config.ts.

### D-12 JMeter desde el zip oficial de Apache en lugar de winget
- **Tema:** operación
- **Contexto:** JMeter no se distribuye por npm/pnpm, y winget quedó bloqueado por otra instalación en curso.
- **Alternativas consideradas:**
  - winget `DEVCOM.JMeter`: instalación automática. Contra: estaba bloqueado y además instala OpenJDK 21 aunque ya hay Java 17.
  - Zip oficial 5.6.3 de archive.apache.org: no depende de instaladores y usa el Java 17 existente. Contra: hay que agregarlo al PATH o llamarlo por ruta.
- **Decisión:** zip oficial, descomprimido en `%USERPROFILE%\tools\apache-jmeter-5.6.3`.
- **Por qué:** desbloqueó la preparación sin cerrar procesos ajenos.
- **Consecuencias y trade-offs:** el README debe indicar la ruta o la variable de entorno de JMeter.
- **Dónde se ve:** README.md (Parte 2/3).

### D-13 No modificar el sistema bajo prueba ni hacer seguridad avanzada
- **Tema:** pruebas
- **Contexto:** el enunciado dice que no se espera modificar el sistema ni hacer pruebas de seguridad avanzadas.
- **Alternativas consideradas:** probar inyección o fuerza bruta (fuera de alcance) o limitarse a autenticación (401) y autorización (403) por rol.
- **Decisión:** solo 401 sin token y 403 por rol (CP-05, CP-08, CP-12).
- **Por qué:** cubre el riesgo de control de acceso que menciona la especificación sin salirse del alcance.
- **Consecuencias y trade-offs:** queda como riesgo residual en PLAN-PRUEBAS.md, sección 2, "Qué queda fuera".
- **Dónde se ve:** PLAN-PRUEBAS.md.

### D-14 Observación sobre el historial de las reclamaciones semilla (OBS-01)
- **Tema:** pruebas
- **Contexto:** las 1.151 reclamaciones PAGADA semilla saltan de EN_ANALISIS a PAGADA sin pasar por APROBADA.
- **Alternativas consideradas:** reportarlo ya como defecto o registrarlo como observación y confirmar con CP-07 si la API permite esa transición.
- **Decisión:** observación por ahora. Se confirma con la fila EN_ANALISIS → PAGADA de CP-07.
- **Por qué:** puede ser solo un problema de los datos semilla y no de la regla en la API. Necesito evidencia antes de reportar.
- **Consecuencias y trade-offs:** si la API acepta EN_ANALISIS → PAGADA, se reporta como defecto de severidad alta (permite pagar sin liquidar).
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 5 y CP-07.

### D-15 Ejecutar los casos de la Parte 1 con Playwright, separados de la suite de la Parte 2
- **Tema:** pruebas
- **Contexto:** hay que ejecutar los casos y dejar evidencia reproducible. El enunciado pide exactamente 4 casos de interfaz y 4 de API en la suite (Parte 2) y dice que no se esperan más automatizados.
- **Alternativas consideradas:**
  - Manual con Postman o curl: no requiere código. Contra: la evidencia son capturas sueltas y repetir la prueba cuesta lo mismo cada vez.
  - Script de Node con `fetch`: rápido. Contra: es otra herramienta además de Playwright y no deja reporte.
  - Playwright en la suite principal: un solo lugar. Contra: supera los 4 + 4 casos pedidos y estos casos usan placas no reservadas.
  - **Playwright en una carpeta aparte (`exploracion/`) con su propio comando:** reutiliza la herramienta obligatoria, deja un reporte HTML con cada petición y respuesta, y no se mezcla con la suite.
- **Decisión:** la última. Comando `pnpm run parte1`, configuración `exploracion/playwright.config.ts`.
- **Por qué:** la evidencia queda reproducible para DEFECTOS.md, y las utilidades (`lib/`) se reutilizan en la Parte 2.
- **Consecuencias y trade-offs:** hay dos configuraciones de Playwright. La de la Parte 1 no forma parte de la integración continua.
- **Dónde se ve:** `exploracion/`, `package.json` (script `parte1`), `evidencias/parte1/`.

### D-16 Accesibilidad sin axe-core: chequeos con Playwright + Lighthouse manual
- **Tema:** pruebas
- **Contexto:** CP-15 debe verificar WCAG 2.2 AA. La opción habitual es `@axe-core/playwright`, que agrega una dependencia.
- **Alternativas consideradas:**
  - axe-core: revisa decenas de reglas de forma automática. Contra: una dependencia nueva; decidí no instalarla.
  - Chequeos propios con Playwright (`getByLabel`, `getByRole`, `toBeFocused`, atributos `role`/`aria-live`, contraste calculado): sin dependencias y corre en los 3 navegadores. Contra: cubre menos reglas que axe.
  - Lighthouse en Chrome (F12): viene en el navegador e incluye contraste. Contra: es manual.
  - Solo lista de chequeo manual: la más lenta y con menos evidencia.
- **Decisión:** chequeos con Playwright más Lighthouse manual.
- **Por qué:** no agrega dependencias y aun así encontró DEF-06 y DEF-07.
- **Consecuencias y trade-offs:** el contraste automático solo se mide en 3 elementos (`lib/accesibilidad.ts`); el resto depende de Lighthouse. Las reglas que solo cubre axe quedan sin revisar.
- **Dónde se ve:** `exploracion/casos/ui-interfaz.spec.ts` (CP-15), `lib/accesibilidad.ts`.

### D-17 Credenciales en variables de entorno (.env local, secretos en CI)
- **Tema:** seguridad
- **Contexto:** el enunciado prohíbe escribir credenciales dentro de las pruebas.
- **Alternativas consideradas:**
  - Un JSON de datos con usuarios y claves: simple. Contra: queda en el repositorio.
  - Variables de entorno con `.env` local ignorado por Git y `.env.example` como plantilla: estándar, sirve en CI con secretos. Contra: hay que crear el `.env` a mano la primera vez.
  - Paquete `dotenv`: conocido. Contra: es una dependencia; Node 22 ya trae `process.loadEnvFile`.
- **Decisión:** variables de entorno cargadas con `process.loadEnvFile` (sin dependencias).
- **Por qué:** cumple la regla y funciona igual en local y en CI.
- **Consecuencias y trade-offs:** los valores deben ir entre comillas, porque las claves de la especificación contienen `#`, y el `#` inicia un comentario en `.env`. Ese error me hizo fallar todas las sesiones en la primera corrida; lo dejé documentado en `.env.example`.
- **Dónde se ve:** `lib/config.ts`, `.env.example`, `.gitignore`.

### D-18 No guardar claves ni tokens en la evidencia
- **Tema:** seguridad
- **Contexto:** cada petición se adjunta al reporte; el login lleva la clave y la respuesta trae el token.
- **Alternativas consideradas:** no registrar el login (se pierde evidencia) o registrarlo ocultando `clave` y `token`.
- **Decisión:** se registran todas las peticiones; `clave` y `token` se reemplazan por `***`.
- **Por qué:** el reporte se comparte con el equipo y puede publicarse como artefacto de CI.
- **Consecuencias y trade-offs:** ninguno relevante.
- **Dónde se ve:** `lib/sira-api.ts`, función `ocultar`.

### D-19 Datos que se preparan y se limpian solos
- **Tema:** datos
- **Contexto:** los casos deben poder repetirse en un contenedor ya usado; las reclamaciones no se borran y una placa admite una sola abierta.
- **Alternativas consideradas:**
  - Usar los números de reclamación semilla (RC-001887, RC-001854): fácil de leer. Contra: después de la primera ejecución cambian de estado y el caso ya no sirve.
  - Funciones que dejan la placa en el estado necesario: `liberarPlaca` cierra lo abierto y `prepararReclamacion` reutiliza o crea una reclamación y la lleva al estado pedido.
- **Decisión:** la segunda. Solo se usa una reclamación semilla fija cuando está en un estado final (RC-001165 OBJETADA).
- **Por qué:** se ejecutó dos veces seguidas contra el mismo contenedor con los mismos resultados.
- **Consecuencias y trade-offs:** cada ejecución agrega reclamaciones cerradas a la bandeja; ningún caso valida el total general.
- **Dónde se ve:** `lib/sira-api.ts`.

### D-20 Placas distintas por caso para poder correr en paralelo
- **Tema:** datos
- **Contexto:** con 3 trabajadores en paralelo, dos casos que usen la misma placa se interfieren (R7).
- **Alternativas consideradas:** un solo trabajador (más lento, oculta el problema) o una placa por caso.
- **Decisión:** cada caso tiene sus placas en `exploracion/datos/parte1.json`; por eso CP-07 usa HYC111 en lugar de QRS567, que ya usa CP-05.
- **Por qué:** evita fallos que dependan del orden de ejecución.
- **Consecuencias y trade-offs:** el plan referencia placas y no números de reclamación.
- **Dónde se ve:** `exploracion/datos/parte1.json`.

### D-21 Una fila por paso con `expect.soft`
- **Tema:** pruebas
- **Contexto:** cada caso tiene varias filas (D-04); con `expect` normal la primera falla detiene el resto.
- **Alternativas consideradas:** un test por fila (más tests de los 15) o un test por caso con `test.step` por fila y `expect.soft`.
- **Decisión:** la segunda.
- **Por qué:** el reporte muestra qué fila falló y las demás se siguen ejecutando; así CP-09 mostró 4 fallos de 6.
- **Consecuencias y trade-offs:** cuando una fila cambia el estado por un defecto, la siguiente puede heredar el efecto. En CP-08 lo resolví preparando una reclamación nueva por fila.
- **Dónde se ve:** `exploracion/casos/*.spec.ts`.

### D-22 Navegadores: Chrome y Edge instalados, y Firefox de Playwright
- **Tema:** pruebas
- **Contexto:** el requisito exige Chrome, Edge y Firefox. La configuración inicial traía Chromium, Firefox y WebKit.
- **Alternativas consideradas:** Chromium genérico (no es exactamente Chrome ni Edge) o los canales `chrome` y `msedge` de los navegadores instalados.
- **Decisión:** `channel: 'chrome'`, `channel: 'msedge'` y Firefox de Playwright. WebKit queda fuera.
- **Por qué:** prueba los navegadores que usan los asesores.
- **Consecuencias y trade-offs:** el equipo o el agente de CI necesita Chrome y Edge instalados.
- **Dónde se ve:** `exploracion/playwright.config.ts`.

### D-23 Severidad inicial de los defectos
- **Tema:** pruebas
- **Contexto:** hay que ordenar los defectos para el dictamen.
- **Alternativas consideradas:** severidad técnica (qué tan roto está) o severidad por impacto de negocio.
- **Decisión:** por impacto de negocio. Críticos: DEF-03 (el auditor cambia estados: control interno) y DEF-04 (paga de más en todos los parciales menores de 15.000.000). Altos: DEF-01, DEF-02 (niegan por trámite) y DEF-05 (paga de menos en el límite). DEF-01 subió a crítico en la Parte 2 (D-32). Medios: DEF-06, DEF-07 (accesibilidad).
- **Por qué:** el enunciado mide el riesgo con quejas, intereses de mora y pagos.
- **Consecuencias y trade-offs:** se refinará con la prioridad en DEFECTOS.md (Parte 3).
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 6.

---
## Parte 2: Automatización y datos de prueba

### D-24 Qué 8 casos automatizar
- **Tema:** pruebas
- **Contexto:** el enunciado pide 4 casos de interfaz y 4 de API, los de mayor riesgo del plan.
- **Alternativas consideradas:**
  - Automatizar los casos que pasan (suite verde, buena impresión). Contra: no protege donde está el riesgo.
  - Automatizar los de nivel 9 (F1 radicación y F2 estados/liquidación) más la bandeja (F3, nivel 6).
- **Decisión:**
  - API: API-01 liquidación (CP-09), API-02 permisos por rol (CP-08), API-03 límites de fecha R3/R4/R5 (CP-01/02) y API-04 extemporáneo R6 (CP-03).
  - Interfaz: UI-01 radicar aviso, UI-02 aprobar y liquidar, UI-03 búsqueda en la bandeja y UI-04 el auditor solo consulta.
- **Por qué:** la API cubre las reglas de negocio con muchas combinaciones, que en API son rápidas y estables. La interfaz cubre los flujos de punta a punta de cada rol. Los 4 de API están en F1/F2 (nivel 9), que se relacionan con el 62 % de las quejas y con los pagos. UI-03 cubre la búsqueda por póliza colectiva, que genera el 30 % de las consultas en hora pico.
- **Consecuencias y trade-offs:** CP-02 fin de vigencia (DEF-02) y la prescripción exacta de 2 años no entran, porque las placas KLP no tienen una vigencia que lo permita (D-25). Siguen cubiertos por `pnpm run parte1`.
- **Dónde se ve:** `tests/api/`, `tests/ui/`, PLAN-PRUEBAS.md (sección 6).

### D-25 Solo placas KLP301-KLP310, una por prueba
- **Tema:** datos
- **Contexto:** la suite debe correr dos veces seguidas, en paralelo y en cualquier orden. R7 permite una sola reclamación abierta por placa.
- **Alternativas consideradas:**
  - Compartir placas entre pruebas: pocas placas. Contra: dos pruebas en paralelo chocan (409).
  - Usar también placas no reservadas (LMN234, DFG456) para cubrir R4 fin y R5 2 años. Contra: chocan con pruebas manuales; el enunciado dice que el equipo reservó las KLP para automatización.
  - Una placa KLP por prueba.
- **Decisión:** una placa KLP por prueba (KLP301-KLP307), en `datos/suite.json`. UI-03 solo lee la póliza colectiva. KLP308-KLP310 quedan libres.
- **Por qué:** sin placas compartidas no hay dependencia de orden ni de número de trabajadores.
- **Consecuencias y trade-offs:** las KLP son vigentes desde el 2026-08-05, así que no hay forma de probar el fin de vigencia (está en el futuro) ni un siniestro de hace 2 años (antes de la vigencia).
- **Dónde se ve:** `datos/suite.json`.

### D-26 Los defectos conocidos hacen fallar la suite (en rojo) con anotación
- **Tema:** pruebas
- **Contexto:** 3 de las 8 pruebas fallan por defectos reales.
- **Alternativas consideradas:**
  - `test.fail()`: la suite sale verde mientras el defecto exista y avisa cuando se corrija. Contra: un reporte verde con defectos críticos abiertos confunde y puede llevar a liberar.
  - `test.skip()`: oculta el defecto. Contra: se pierde la regresión.
  - Fallar en rojo y anotar el defecto (`anotarDefecto`).
- **Decisión:** fallar en rojo con una anotación `defecto: DEF-xx` en cada fila afectada.
- **Por qué:** el dictamen es "no liberar" mientras existan DEF-01, DEF-03 y DEF-04. La suite debe decirlo.
- **Consecuencias y trade-offs:** la ejecución en CI queda en rojo hasta que se corrijan. Para distinguir un fallo nuevo de uno conocido hay que leer las anotaciones del reporte.
- **Dónde se ve:** `tests/apoyo/defectos.ts`, columna `defecto` de `datos/suite.json`.

### D-27 Preparar los datos por API y probar la pantalla por interfaz
- **Tema:** patrón
- **Contexto:** UI-02 necesita una reclamación EN_ANALISIS y UI-04 una RADICADA.
- **Alternativas consideradas:** preparar todo desde la interfaz (más lento y frágil; si falla la radicación, falla una prueba que no la estaba probando) o preparar por API y probar solo la pantalla objetivo.
- **Decisión:** preparación y limpieza por API (`prepararReclamacion`, `liberarPlaca`); la acción bajo prueba se hace en la interfaz.
- **Por qué:** cada prueba de interfaz falla solo por lo que quiere probar.
- **Consecuencias y trade-offs:** la radicación por interfaz solo se prueba en UI-01.
- **Dónde se ve:** `tests/ui/aprobar-reclamacion.spec.ts`, `tests/ui/auditor-solo-consulta.spec.ts`.

### D-28 Page Objects simples
- **Tema:** patrón
- **Contexto:** 4 pruebas de interfaz sobre 3 pantallas.
- **Alternativas consideradas:** selectores dentro de cada prueba (menos archivos, pero los cambios de pantalla se repiten en varias pruebas) o un Page Object por pantalla.
- **Decisión:** `LoginPage`, `BandejaPage` y `AvisoPage`, con localizadores por rol y etiqueta (`getByRole`, `getByLabel`). `AvisoPage` usa ids porque los campos no tienen etiqueta (DEF-06); el comentario indica que se cambien cuando se corrija.
- **Por qué:** si cambia una pantalla se corrige un solo archivo, y los localizadores por rol también verifican la accesibilidad.
- **Consecuencias y trade-offs:** un nivel más de archivos; es poco para 3 pantallas.
- **Dónde se ve:** `tests/ui/paginas/`.

### D-29 Sin reintentos
- **Tema:** pruebas
- **Contexto:** la configuración inicial de Playwright tenía 2 reintentos en CI.
- **Alternativas consideradas:** reintentos (ocultan fallos intermitentes y triplican el tiempo de las pruebas que fallan por defectos) o 0 reintentos.
- **Decisión:** `retries: 0`.
- **Por qué:** las pruebas no dependen de tiempos ni de datos compartidos. Si alguna fallara de forma intermitente, sería un hallazgo y no algo que ocultar.
- **Consecuencias y trade-offs:** una falla de red puntual en CI deja la corrida en rojo.
- **Dónde se ve:** `playwright.config.ts`.

### D-30 Solo Chromium en la suite
- **Tema:** pruebas
- **Contexto:** el requisito es Chrome, Edge y Firefox, pero la suite corre en cada entrega.
- **Alternativas consideradas:** los 3 navegadores en la suite (cubre el requisito, pero necesita 2 placas por navegador y Edge en el agente de CI) o solo Chromium.
- **Decisión:** solo Chromium. La compatibilidad con los 3 navegadores se verificó en la Parte 1 (CP-13 y CP-15 corren en Chrome, Edge y Firefox).
- **Por qué:** suite más rápida y simple; quedan 3 placas libres.
- **Consecuencias y trade-offs:** un fallo que solo ocurra en Edge o Firefox no se detecta en cada entrega. Se mitiga con `pnpm run parte1` antes de cada liberación.
- **Dónde se ve:** `playwright.config.ts`.

### D-31 Workflow de CI con ejecución manual
- **Tema:** operación
- **Contexto:** la suite debe poder correr en CI contra un contenedor nuevo y uno usado. La imagen del sistema no está en el repositorio ni en un registro.
- **Alternativas consideradas:**
  - Dejar el workflow que creó Playwright: corre en cada push sin contenedor, así que cada commit queda con ✘ roja.
  - Borrarlo: no rompe nada, pero el requisito de CI queda sin evidencia.
  - Workflow con `workflow_dispatch`: levanta el contenedor desde una imagen configurable, espera `/api/health`, corre la suite dos veces seguidas y publica los reportes.
- **Decisión:** la tercera. Las credenciales llegan como secretos y la imagen como variable `SIRA_IMAGEN`.
- **Por qué:** muestra cómo se cumple el requisito sin generar fallos falsos en cada commit.
- **Consecuencias y trade-offs:** no se ha ejecutado en GitHub porque falta publicar la imagen. Cuando esté publicada se puede activar en `pull_request`.
- **Dónde se ve:** `.github/workflows/playwright.yml`.

### D-32 Revisar el hallazgo de DEF-01 en lugar de forzar la prueba a pasar
- **Tema:** pruebas
- **Contexto:** API-03 falló en el día de inicio de vigencia de KLP303 (hace 4 meses) con "Aviso fuera de plazo", que es el mensaje de la prescripción.
- **Alternativas consideradas:** cambiar la fecha de la prueba para que pase o buscar el límite real.
- **Decisión:** buscar el límite con una búsqueda binaria de fechas sobre MNP145 (placa no reservada, cerrando cada reclamación creada). El sistema acepta 30 días y rechaza 31.
- **Por qué:** cambia la causa probable de DEF-01. No es un error de un día en el límite de 2 años: el sistema aplica un plazo de 30 días. La severidad sube a crítica.
- **Consecuencias y trade-offs:** agregué a API-03 la fila "hace 31 días" para que la regresión detecte este defecto. Corregí CP-01 y CP-02 en el plan: la fila "2 años − 1 día" pasó por una razón equivocada.
- **Dónde se ve:** `tests/api/fechas-radicacion.spec.ts`, PLAN-PRUEBAS.md (CP-01, CP-02, sección 6).

### D-33 Un reporte JSON además del HTML
- **Tema:** pruebas
- **Contexto:** hay que leer los resultados en la terminal y en DEFECTOS.md/TRAZABILIDAD.md.
- **Alternativas consideradas:** solo HTML (hay que abrir el navegador) o HTML más JSON (`test-results/resultados.json`).
- **Decisión:** HTML más JSON, más `list` en la consola.
- **Por qué:** el JSON se puede procesar para la trazabilidad.
- **Consecuencias y trade-offs:** ninguno relevante.
- **Dónde se ve:** `playwright.config.ts`.

---
## Parte 3: Defectos, rendimiento y trazabilidad

### D-34 Duración del escenario: 30 s de rampa y 180 s sostenidos
- **Tema:** rendimiento
- **Contexto:** el requisito exige la hora pico "sostenida durante al menos 2 minutos".
- **Alternativas consideradas:** exactamente 2 minutos (más rápido, pero sin margen: si la rampa se cuenta dentro, no se cumple el mínimo) o 3 minutos sostenidos después de la rampa.
- **Decisión:** 30 s de rampa y 180 s sostenidos (210 s en total). El p95 del requisito se calcula solo sobre el tramo sostenido.
- **Por qué:** supera el mínimo con margen y la rampa no distorsiona el p95.
- **Consecuencias y trade-offs:** cada corrida tarda unos 4 minutos. Los valores se pueden cambiar con `-Jduracion` y `-Jrampa`.
- **Dónde se ve:** `rendimiento/hora-pico-bandeja.jmx`, `rendimiento/resumen.mjs`.

### D-35 Ritmo con Constant Throughput Timer
- **Tema:** rendimiento
- **Contexto:** "cada uno hace en promedio una búsqueda cada 10 segundos".
- **Alternativas consideradas:**
  - Pausa fija de 10 s después de cada respuesta: si el sistema se pone lento, la carga baja y el resultado se ve mejor de lo que es.
  - *Constant Throughput Timer* de 6 búsquedas por minuto por usuario: mantiene la carga en 2,5/s aunque las respuestas se demoren.
- **Decisión:** *Constant Throughput Timer*, 6/min, "solo este hilo".
- **Por qué:** reproduce la carga real de la hora pico (2,5 búsquedas/s).
- **Consecuencias y trade-offs:** con la rampa la tasa medida es de 2,39/s; en el tramo sostenido, de 2,5/s.
- **Dónde se ve:** `rendimiento/hora-pico-bandeja.jmx`.

### D-36 Mezcla 70/30 con Switch Controller aleatorio
- **Tema:** rendimiento
- **Contexto:** el 70 % de las búsquedas son por placa y el 30 % por póliza colectiva.
- **Alternativas consideradas:**
  - Dos *Throughput Controller* (70 % y 30 %): son independientes, así que una iteración puede ejecutar dos búsquedas o ninguna, y eso altera el ritmo.
  - Un *Switch Controller* con un número aleatorio: exactamente una búsqueda por iteración.
- **Decisión:** *Switch Controller* con `__groovy(new Random().nextInt(100) < 70 ? 0 : 1)`.
- **Por qué:** mantiene la mezcla y el ritmo a la vez.
- **Consecuencias y trade-offs:** la mezcla es aleatoria (71 % en la corrida final, 75 % en la anterior); el resumen la informa.
- **Dónde se ve:** `rendimiento/hora-pico-bandeja.jmx`.

### D-37 Datos del escenario: placas individuales y póliza colectiva con tamano=20
- **Tema:** datos
- **Contexto:** las búsquedas por placa necesitan placas reales y no deben interferir con la suite.
- **Alternativas consideradas:** una sola placa (sin variedad), las placas KLP (se mezclan con la suite) o las 42 placas individuales semilla.
- **Decisión:** CSV con las 42 placas individuales. Las búsquedas usan `tamano=20`, igual que la pantalla de la bandeja.
- **Por qué:** la prueba solo lee, y usa los mismos parámetros que la interfaz en producción.
- **Consecuencias y trade-offs:** no incluye búsquedas combinadas por estado. No se probó la flota por placa (TDV001…), que responde igual de rápido que las placas individuales (CP-11, ~9 ms).
- **Dónde se ve:** `rendimiento/datos/placas.csv`.

### D-38 Un solo inicio de sesión compartido y credenciales por variables de entorno
- **Tema:** seguridad
- **Contexto:** todas las búsquedas exigen un token.
- **Alternativas consideradas:**
  - Que cada usuario inicie sesión: más realista, pero el login no es parte del requisito y suma carga ajena a la bandeja.
  - Un `setUp Thread Group` que inicia sesión una vez y comparte el token.
  - Para las credenciales: `-Jusuario`/`-Jclave` (simple) o variables de entorno leídas con `__groovy(System.getenv(...))`.
- **Decisión:** un login en el setUp; credenciales por variables de entorno que `ejecutar.ps1` toma del `.env` y borra al terminar.
- **Por qué:** en la primera corrida comprobé que `-J` escribe la clave en `jmeter.log` ("Setting JMeter property: clave=…"). Con variables de entorno no queda registrada. Repetí la corrida para que la evidencia del repositorio no tenga la clave.
- **Consecuencias y trade-offs:** las 25 sesiones comparten el token de asesor1. Si el sistema limitara peticiones por token, el escenario no lo mostraría.
- **Dónde se ve:** `rendimiento/hora-pico-bandeja.jmx`, `rendimiento/ejecutar.ps1`.

### D-39 Resumen propio además del reporte HTML de JMeter
- **Tema:** rendimiento
- **Contexto:** el requisito se mide sobre la bandeja en el tramo sostenido; el reporte de JMeter mezcla el login y la rampa.
- **Alternativas consideradas:** solo el reporte HTML de JMeter o un script que calcule el p95 sin la rampa y sin el login.
- **Decisión:** los dos. `resumen.mjs` escribe `resumen.md` con el p95 por tipo de búsqueda, el total y el tramo sostenido.
- **Por qué:** la conclusión queda trazable a un número que se puede explicar. Los dos dan casi lo mismo (1.129 ms y 1.125,6 ms).
- **Consecuencias y trade-offs:** un script más para mantener.
- **Dónde se ve:** `rendimiento/resumen.mjs`, `rendimiento/resultados/resumen.md`.

### D-40 Evidencia de defectos con un script reproducible
- **Tema:** pruebas
- **Contexto:** cada defecto necesita la petición y la respuesta como evidencia.
- **Alternativas consideradas:** copiar a mano trozos del reporte de Playwright (rápido, pero difícil de repetir) o un script que reproduce cada defecto y guarda JSON.
- **Decisión:** `evidencias/defectos/reproducir.mjs`. Usa KLP308-KLP309 (libres) y DFG456, y libera las placas al terminar.
- **Por qué:** el equipo de desarrollo puede reproducir cada defecto con un solo comando y verificar la corrección.
- **Consecuencias y trade-offs:** el script usa `fetch` directo y no la librería TypeScript de `lib/`, para correr con `node` sin compilar.
- **Dónde se ve:** `evidencias/defectos/`.

### D-41 Severidad y prioridad por separado
- **Tema:** pruebas
- **Contexto:** el enunciado pide severidad y prioridad.
- **Alternativas consideradas:** un solo valor (más simple, pero mezcla impacto y urgencia) o dos escalas.
- **Decisión:** severidad = impacto en el negocio; prioridad = urgencia antes de liberar (P1 bloquea). Por ejemplo, DEF-02 y DEF-05 son de severidad alta pero P2, porque afectan un solo valor límite. DEF-08 es de severidad alta (no hay errores) pero P1, porque incumple un requisito explícito de la versión.
- **Por qué:** el dictamen debe decir qué bloquea la liberación.
- **Consecuencias y trade-offs:** las dos escalas deben explicarse en la sustentación.
- **Dónde se ve:** DEFECTOS.md.

### D-42 Inferir la causa con pruebas de control
- **Tema:** pruebas
- **Contexto:** el enunciado pide la causa probable cuando el comportamiento permita inferirla.
- **Alternativas consideradas:** suponer la causa solo con el resultado o agregar pruebas de control.
- **Decisión:** pruebas de control para cada defecto de límite: 45.000.001 ya da pérdida total (DEF-05: `>` en lugar de `>=`), fin + 1 se rechaza y el inicio se acepta (DEF-02: fin exclusivo), 30 frente a 31 días (DEF-01: plazo de 30 días), y búsqueda por póliza lenta con un solo usuario (DEF-08: costo propio de la consulta, no solo de la carga).
- **Por qué:** una causa respaldada por un control es defendible y ahorra tiempo de diagnóstico al equipo.
- **Consecuencias y trade-offs:** son inferencias desde fuera (caja negra); sin el código no son certezas.
- **Dónde se ve:** DEFECTOS.md (secciones "Causa probable").

## Qué probé y qué no (sección 7 del enunciado)
- **Probé:** las 13 reglas de negocio y la liquidación (las 13 reglas tienen al menos un caso), inicio de sesión, pantallas por rol, filtros y paginación de la bandeja, rendimiento de la hora pico con JMeter, accesibilidad básica y los 3 navegadores. Resultado: 8 defectos y 1 observación (DEFECTOS.md).
- **No probé:** la concurrencia de R7, una placa inválida al radicar, el cuerpo mal formado en POST y PATCH, el 404 en PATCH, todas las combinaciones de R9 y R10, el análisis completo de WCAG (Lighthouse pendiente) y la seguridad avanzada. El motivo y cómo lo probaría están en TRAZABILIDAD.md, sección 4.

## Lo que dejé fuera y por qué
- Concurrencia en R7 (dos avisos simultáneos de la misma placa): requiere una prueba de carrera que no cabe en el tiempo.
- Festivos en R6: la especificación dice que el sistema no los considera.
- Safari/WebKit y móviles: no son requisito.
- Seguridad avanzada: fuera de alcance según el enunciado.

- En la suite (Parte 2): R4 fin de vigencia y R5 límite exacto de 2 años, porque las placas reservadas no lo permiten (D-25); Edge y Firefox (D-30).

- En rendimiento: pruebas de estrés por encima de la hora pico y una prueba de duración larga. El requisito solo define la hora pico.
- Lighthouse quedó pendiente de ejecución manual (D-16).

## Si tuviera más tiempo
- Repetir el escenario de rendimiento con el volumen de producción (180.000 reclamaciones). Si una búsqueda por póliza tarda 760 ms con 1.890, es probable que con 100 veces más datos empeore mucho. No se puede hacer porque la API no permite cargar datos masivos.
- Medir la búsqueda por póliza con distintos `tamano` y con filtro de estado, para separar el costo de filtrar del costo de paginar.
- Pedir al equipo de desarrollo placas reservadas con vigencias antiguas y próximas a vencer para automatizar R4 fin y R5 2 años.
- Publicar la imagen en un registro y activar el workflow en `pull_request`.
- Probar la concurrencia de R7 con varias peticiones simultáneas sobre la misma placa.
- Combinatoria completa rol × transición (R10) en lugar de las combinaciones de mayor riesgo.
