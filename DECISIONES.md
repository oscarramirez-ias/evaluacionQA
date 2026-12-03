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
- **Decisión:** por impacto de negocio. Críticos: DEF-03 (el auditor cambia estados: control interno) y DEF-04 (paga de más en todos los parciales menores de 15.000.000). Altos: DEF-01, DEF-02 (niegan por trámite) y DEF-05 (paga de menos en el límite). Medios: DEF-06, DEF-07 (accesibilidad).
- **Por qué:** el enunciado mide el riesgo con quejas, intereses de mora y pagos.
- **Consecuencias y trade-offs:** se refinará con la prioridad en DEFECTOS.md (Parte 3).
- **Dónde se ve:** PLAN-PRUEBAS.md, sección 6.

## Lo que dejé fuera y por qué
- Concurrencia en R7 (dos avisos simultáneos de la misma placa): requiere una prueba de carrera que no cabe en el tiempo.
- Festivos en R6: la especificación dice que el sistema no los considera.
- Safari/WebKit y móviles: no son requisito.
- Seguridad avanzada: fuera de alcance según el enunciado.

## Si tuviera más tiempo
- Probar la concurrencia de R7 con varias peticiones simultáneas sobre la misma placa.
- Combinatoria completa rol × transición (R10) en lugar de las combinaciones de mayor riesgo.
