# Prueba técnica — Analista / Ingeniero de Calidad de Software — QA-20261120-8j5w

## 1. Antes de empezar

- Tienes 120 minutos desde que abres este documento. Registra en DECISIONES.md la hora de inicio, la hora en que terminaste la Parte 1 y la hora de fin.
- Antes de abrir este documento debiste completar preparacion-previa.md. Si no lo hiciste, detente y avisa a quien te envió la prueba.
- Lee todo el enunciado antes de empezar. Las tres partes son obligatorias.
- Tiempo sugerido: Parte 1 30 min · Parte 2 25 min · Parte 3 20 min · DECISIONES.md 12 min.
- Si el tiempo no alcanza, trabaja en este orden: Parte 1, Parte 2, Parte 3. Entrega lo que tengas y explica en DECISIONES.md qué faltó y cómo lo resolverías.
- No se espera: modificar el sistema bajo prueba; pruebas de seguridad avanzadas; más casos automatizados de los indicados.
- Herramientas obligatorias: Playwright para la interfaz web; Playwright para la API; JMeter para el rendimiento.
- Si algo es ambiguo, no preguntes: decide, documenta el supuesto en DECISIONES.md y sigue.
- Se valora la solución más adecuada para el contexto descrito: rendimiento, seguridad, mantenibilidad y buenas prácticas. Que funcione no basta.

## 2. Contexto de negocio

Ruta Segura Seguros, una aseguradora ficticia, protege 48.000 vehículos en Colombia: carros particulares, motos y flotas de empresas de transporte con pólizas colectivas. Su área de indemnizaciones atiende los avisos de siniestro en SIRA, el sistema de reclamaciones de autos: los asesores radican el aviso, los analistas lo estudian y liquidan la indemnización u objetan la reclamación, y control interno consulta.

La versión 4.2 de SIRA cambia la radicación del aviso, la liquidación y la búsqueda de la bandeja. En 2025, el 62 % de las quejas del ramo de autos ante el Defensor del Consumidor Financiero fueron por reclamaciones negadas por trámite (fechas, plazos o vigencia) y no por falta de cobertura; cada queja que prospera obliga a pagar la indemnización con intereses de mora. Las empresas de transporte con pólizas colectivas generan el 30 % de las consultas a la bandeja en hora pico, porque sus coordinadores revisan los casos de toda la flota por número de póliza.

## 3. Objetivo

Eres el analista de calidad asignado a la versión 4.2. Antes de liberarla, el líder de calidad necesita tu dictamen independiente: qué riesgos tiene la versión y en qué orden los atacaste, qué defectos encontraste con evidencia reproducible, si la búsqueda de la bandeja soporta la hora pico y una base de automatización que el equipo pueda ejecutar en cada entrega sin preparar datos a mano. Prueba el sistema tal como está.

## 4. Datos iniciales y glosario

Estos son los únicos insumos de la prueba. No necesitas buscar información externa.

### 4.1 Datos de ejemplo

Los usuarios, sus claves, las pantallas, la API completa y las reglas de negocio están en ESPECIFICACION-SISTEMA.md. Resumen de los datos con los que arranca el sistema:

| Placa | Póliza | Valor asegurado | Situación al arrancar |
|---|---|---|---|
| ABC123 | POL-AU-10001 | $85.000.000 | Vigente; una reclamación OBJETADA |
| MOT45E | POL-MO-20017 (motocicleta) | $12.500.000 | Vigente |
| DFG456 | POL-AU-10044 | $48.000.000 | Vencida recientemente |
| HJK789 | POL-AU-10102 | $230.000.000 | Vigente desde hace un mes |
| LMN234 | POL-AU-09310 | $40.000.000 | Vencida hace más de un año |
| QRS567 | POL-AU-10120 | $38.000.000 | Vigente; una reclamación RADICADA |
| TUV890 | POL-AU-10133 | $72.000.000 | Vigente; una reclamación EN_ANALISIS |
| KLP301 a KLP310 | POL-AU-10201 a 10210 | $60.000.000 c/u | Vigentes, sin reclamaciones; el equipo las reservó para pruebas automatizadas |
| TDV001 a TDV060 | POL-FL-2290 (colectiva, Transportes del Valle S.A.S.) | $180.000.000 c/u | Vigente; 1.500 reclamaciones históricas, 25 por vehículo |

Las fechas de vigencia se calculan a partir del día en que arrancó el contenedor; consúltalas con GET /api/polizas/{placa}.

Volumen: el sistema arranca con cerca de 1.890 reclamaciones (producción tiene 180.000).

Hora pico medida en producción (octubre de 2026): 25 usuarios usan la bandeja al mismo tiempo (asesores, analistas y coordinadores de flota); cada uno hace en promedio una búsqueda cada 10 segundos; el 70 % de las búsquedas son por placa individual y el 30 % por número de póliza colectiva. En este ambiente, la póliza colectiva es POL-FL-2290.

### 4.2 Contrato de API o sistema bajo prueba

Interfaz: / (inicio de sesión), /reclamaciones (bandeja) y /reclamaciones/nueva (aviso de siniestro).

| Operación | Uso |
|---|---|
| POST /api/sesiones | Inicio de sesión; devuelve el token Bearer |
| GET /api/polizas/{placa} | Consulta de la póliza de una placa |
| GET /api/reclamaciones | Bandeja: filtros placa, poliza y estado; paginación pagina y tamano (máximo 50) |
| POST /api/reclamaciones | Radicación del aviso de siniestro (rol ASESOR) |
| PATCH /api/reclamaciones/{numero}/estado | Cambio de estado y liquidación |

Las pólizas solo existen como datos semilla: la API no permite crearlas, modificarlas ni borrarlas, ni reiniciar los datos. Las reclamaciones no se borran; se cierran como DESISTIDA (desde RADICADA, por un asesor o un analista), OBJETADA o PAGADA. Una placa admite una sola reclamación abierta (RADICADA, EN_ANALISIS o APROBADA). Los datos viven en memoria: vuelven a los datos semilla si el contenedor se detiene o se reinicia.

### 4.3 Glosario del dominio

- Aviso de siniestro: comunicación con la que el asegurado informa a la aseguradora que ocurrió el siniestro. El Código de Comercio (art. 1075) le da 3 días hábiles para darlo; si avisa después, la aseguradora no puede negar la reclamación por esa causa: solo puede descontar el perjuicio que la demora le haya causado.
- Extemporáneo: marca que SIRA pone al aviso radicado después de esos 3 días hábiles.
- Prescripción: la acción del asegurado prescribe a los 2 años desde que conoció el siniestro (art. 1081); pasado ese plazo, la reclamación se rechaza.
- Vigencia: periodo de cobertura de la póliza, del día de inicio al día de fin, ambos incluidos.
- Pérdida parcial y pérdida total por daños: según el valor estimado de reparación frente al valor asegurado; el umbral es el 75 %.
- Deducible: parte de la pérdida que asume el asegurado.
- SMMLV de referencia: $1.500.000, valor fijo del ambiente de pruebas.
- Objeción: respuesta negativa y motivada de la aseguradora a una reclamación.
- Póliza colectiva: una sola póliza que ampara todos los vehículos de una flota.
- Defensor del Consumidor Financiero: instancia que tramita las quejas de los asegurados contra la aseguradora.


## 5. Lo que debes resolver

### 5.1 Parte 1: Plan de pruebas basado en riesgo (30 min)

Levantar el sistema bajo prueba, analizar su especificación, construir la matriz de riesgo y diseñar 15 casos con técnicas de diseño de pruebas.

Parte de ESPECIFICACION-SISTEMA.md y del sistema en ejecución. La matriz califica probabilidad e impacto de cada funcionalidad (inicio de sesión, consulta de póliza, radicación del aviso, cambios de estado y liquidación, búsqueda de la bandeja e interfaz) y justifica el impacto con el negocio descrito en este enunciado. Cada caso indica la regla que cubre, la técnica (particiones de equivalencia, valores límite, tabla de decisión o transición de estados), los datos concretos y el resultado esperado. Incluye pruebas no funcionales donde el riesgo lo justifique. Registra el resultado de cada caso que ejecutes.

Entregables de esta parte: PLAN-PRUEBAS.md.

### 5.2 Parte 2: Automatización y datos de prueba (25 min)

Automatizar 4 casos de interfaz y 4 de API con las herramientas indicadas, con datos de prueba aislados y ejecución con un solo comando.

Usa Playwright, en el lenguaje que prefieras. Automatiza los casos de mayor riesgo de tu plan y explica en DECISIONES.md por qué esos. La suite debe poder ejecutarse dos veces seguidas contra el mismo contenedor, sin reiniciarlo, sin pasos manuales y sin depender del orden de ejecución ni del número de trabajadores en paralelo. Las credenciales no se escriben dentro de las pruebas y los datos de prueba van separados del código.

Entregables de esta parte: suite automatizada, datos de prueba, README.md.

### 5.3 Parte 3: Defectos, rendimiento y trazabilidad (20 min)

Reportar de forma reproducible los defectos que encuentres, ejecutar el escenario de rendimiento indicado y construir la trazabilidad requisito → caso → resultado → defecto.

En DEFECTOS.md, cada defecto lleva identificador, regla afectada, pasos, datos, resultado esperado y obtenido, evidencia (petición y respuesta, captura o salida de la herramienta), severidad y prioridad, y la causa probable cuando el comportamiento permita inferirla. Con JMeter, ejecuta el escenario de hora pico de la sección 6 y deja en el repositorio el plan (.jmx), sus datos y el resumen de resultados, con tu conclusión sobre el requisito. TRAZABILIDAD.md relaciona regla → caso → resultado → defecto e incluye las reglas que no probaste y por qué.

Entregables de esta parte: DEFECTOS.md, TRAZABILIDAD.md, escenario de rendimiento.


## 6. Requisitos no funcionales y restricciones

- Búsqueda de la bandeja (GET /api/reclamaciones): percentil 95 del tiempo de respuesta menor o igual a 800 ms en la hora pico descrita en 4.1, sostenida durante al menos 2 minutos.
- La interfaz cumple WCAG 2.2 AA y funciona en Chrome, Edge y Firefox.
- Los datos de personas y placas son sintéticos.
- La suite automatizada debe poder correr en integración continua, tanto contra un contenedor recién creado como contra uno que ya se usó.

## 7. Verificación y calidad

Tu entrega debe incluir pruebas automatizadas que se ejecuten con un solo comando documentado en el README, y al menos una verificación no funcional: el escenario de rendimiento de la Parte 3. Indica en DECISIONES.md qué probaste, qué no y por qué.

## 8. Registro de decisiones

DECISIONES.md es obligatorio y se evalúa tanto como la solución. Registra cada decisión que tomes, no solo las grandes: tecnología, arquitectura, patrones, diseño, datos, seguridad, rendimiento, pruebas y lo que decidiste no hacer. Para cada una explica qué alternativas consideraste y por qué elegiste la tuya en este contexto. En la sustentación tendrás que defender cada decisión registrada.

```markdown
# Registro de decisiones — QA-20261120-8j5w
Inicio: <hora> · Fin de la Parte 1: <hora> · Fin: <hora>

## Supuestos
| # | Supuesto | Por qué lo asumí | Qué cambiaría si es falso |
|---|---|---|---|

## Decisiones
### D-01 <Título corto>
- **Tema:** stack | arquitectura | patrón | diseño | datos | seguridad | rendimiento | pruebas | operación | proceso | otro
- **Contexto:** qué problema o restricción obliga a decidir.
- **Alternativas consideradas:** al menos dos, con pros y contras en este contexto.
- **Decisión:** qué elegí.
- **Por qué:** la razón determinante, con datos del enunciado si aplica.
- **Consecuencias y trade-offs:** qué gano, qué sacrifico, qué deuda acepto.
- **Dónde se ve:** archivo, componente, commit o artefacto.

(Una entrada por cada decisión: no solo las grandes. Incluye lo que decidiste no hacer.)

## Lo que dejé fuera y por qué

## Si tuviera más tiempo
```

## 9. Uso de IA

Puedes usar asistentes de IA durante la prueba. No necesitas entregar tus conversaciones con la IA.
Ten presente que la evaluación no termina con la entrega. En una sustentación de 30 minutos, sin asistencia de IA, tendrás que:
- explicar tu solución de memoria y recorrerla sin ayuda;
- defender cada decisión de DECISIONES.md y las alternativas que descartaste;
- adaptar tu solución en vivo a un cambio que se te planteará;
- responder por cualquier parte de lo que entregaste.

Lo que no puedas explicar o defender en la sustentación no cuenta como evidencia, aunque esté en la entrega. Usa la IA como apoyo, pero toma tú cada decisión y asegúrate de entender todo lo que entregas.

## 10. Criterio de completitud

Tu prueba está completa cuando se cumple todo lo siguiente:
- Parte 1: PLAN-PRUEBAS.md tiene la matriz de riesgo, explica qué se prueba primero y qué queda fuera, y contiene los 15 casos.
- Parte 2: Los 4 casos de interfaz y los 4 de API se ejecutan con un solo comando y son independientes entre sí.
- Parte 3: Cada defecto tiene pasos, evidencia, severidad y prioridad; el escenario de rendimiento se ejecuta y TRAZABILIDAD.md está completa.
- DECISIONES.md registra cada decisión con sus alternativas y las tres horas.

Una parte incompleta se evalúa por lo que muestra; lo que no alcanzaste a hacer se explorará en la sustentación.

## 11. Entrega

Entrega un repositorio Git con commits pequeños y descriptivos (la historia de commits se revisa) y un README con los comandos para instalar, ejecutar y probar.

Archivos obligatorios:
- `README.md`
- `DECISIONES.md`
- `PLAN-PRUEBAS.md`
- `DEFECTOS.md`
- `TRAZABILIDAD.md`
