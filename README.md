# Pruebas de SIRA v4.2 — QA-20261120-8j5w

Pruebas de la versión 4.2 de SIRA (Sistema de Reclamaciones de Autos de Ruta Segura Seguros, compañía ficticia).

| Entregable | Contenido |
|---|---|
| [PLAN-PRUEBAS.md](PLAN-PRUEBAS.md) | Matriz de riesgo, orden de ataque, 15 casos y sus resultados (Parte 1) |
| Suite automatizada (`tests/`, `datos/`) | 4 casos de API y 4 de interfaz con Playwright (Parte 2) |
| [DEFECTOS.md](DEFECTOS.md) | Defectos reproducibles (Parte 3) |
| [TRAZABILIDAD.md](TRAZABILIDAD.md) | Regla → caso → resultado → defecto (Parte 3) |
| `rendimiento/` | Escenario de hora pico con JMeter y resultados (Parte 3) |
| [DECISIONES.md](DECISIONES.md) | Supuestos y decisiones |

## Requisitos

- Node.js 20.12 o superior (probado con 22) y pnpm 10.
- Docker Desktop.
- JMeter 5.6 o superior con Java 17 (solo para el escenario de rendimiento).

## 1. Levantar el sistema bajo prueba

```powershell
docker load -i sbp-qa-20261120-8j5w.tar.gz
docker run --name sbp -d -p 8080:8080 sbp-qa-20261120-8j5w:1.0
curl http://localhost:8080/api/health    # {"status":"ok"}
```

## 2. Instalar

```powershell
pnpm install
pnpm exec playwright install chromium
Copy-Item .env.example .env
```

Completa `.env` con los usuarios y claves de `ESPECIFICACION-SISTEMA.md`, **entre comillas dobles**, porque el `#` de las claves inicia un comentario en archivos `.env`. El archivo `.env` no se sube al repositorio. En integración continua las mismas variables llegan como secretos.

## 3. Ejecutar la suite (un solo comando)

```powershell
pnpm test
```

| Comando | Qué hace |
|---|---|
| `pnpm test` | Los 8 casos: 4 de API (proyecto `api`) y 4 de interfaz en Chromium (proyecto `chromium`) |
| `pnpm test:api` / `pnpm test:ui` | Solo API o solo interfaz |
| `pnpm reporte` | Abre el último reporte HTML (`playwright-report/`) |
| `pnpm run parte1` | Ejecuta los 15 casos del plan (Parte 1), separados de la suite; evidencia en `evidencias/parte1/` |

### Qué esperar hoy

La suite termina con **3 pruebas fallidas y 5 exitosas**. Los fallos corresponden a defectos reales del sistema y cada fila fallida lleva en el reporte una anotación `defecto` con su identificador:

| Prueba | Defecto |
|---|---|
| API-01 Liquidación | DEF-04, DEF-05 |
| API-02 Permisos por rol | DEF-03 |
| API-03 Límites de fecha | DEF-01 |

Cuando se corrija un defecto, su prueba pasa a verde sin cambiar nada.

### Garantías de la suite

- **Repetible sin reiniciar el contenedor:** cada prueba cierra las reclamaciones abiertas de su placa antes y después de ejecutarse (`liberarPlaca`), y prepara por API el estado que necesita (`prepararReclamacion`).
- **Independiente del orden y del número de trabajadores:** cada prueba usa su propia placa reservada (KLP301-KLP307, en `datos/suite.json`). Se verificó con 3 ejecuciones seguidas contra el mismo contenedor, con el número de trabajadores por defecto, con `--workers=4` y con `--workers=1`.
- **Sin credenciales en el código:** se leen de variables de entorno (`lib/config.ts`). La evidencia adjunta al reporte oculta claves y tokens.
- **Datos separados del código:** `datos/suite.json` (suite) y `exploracion/datos/parte1.json` (Parte 1).

## 4. Escenario de rendimiento (JMeter)

```powershell
$env:JMETER_HOME = "$env:USERPROFILE\tools\apache-jmeter-5.6.3"   # si JMeter está en otra ruta
.\rendimiento\ejecutar.ps1
```

- **Plan:** `rendimiento/hora-pico-bandeja.jmx`. Simula 25 usuarios, cada uno con una búsqueda cada 10 s (*Constant Throughput Timer*), 70 % por placa y 30 % por `POL-FL-2290`. Tiene 30 s de rampa y 180 s sostenidos, unos 4 minutos en total.
- **Datos:** `rendimiento/datos/placas.csv`, con 42 placas individuales.
- **Credenciales:** se toman de `.env` y llegan a JMeter como variables de entorno, así no quedan en el `.jmx` ni en `jmeter.log`.
- **Resultados:** `rendimiento/resultados/` contiene `resumen.md` (p95 por tipo y total), `reporte-html/index.html` (reporte de JMeter), `resultados.jtl` y `jmeter.log`. Para regenerar solo el resumen: `node rendimiento/resumen.mjs`.
- **Conclusión del 2026-12-03:** **no cumple**. El p95 sostenido fue de 1.129 ms contra un límite de 800 ms, sin errores (ver DEF-08).

## 5. Reproducir los defectos

```powershell
node evidencias/defectos/reproducir.mjs
```

Reproduce DEF-01 a DEF-05 y guarda la petición y la respuesta de cada uno en `evidencias/defectos/DEF-xx.json`. Usa las placas KLP308 y KLP309 y DFG456, y las deja libres.

## 6. Integración continua

`.github/workflows/playwright.yml` se ejecuta a mano (Actions → *Suite SIRA* → *Run workflow*). Levanta un contenedor recién creado, corre la suite dos veces seguidas contra él y publica los dos reportes. Necesita:

- La variable `SIRA_IMAGEN`, con la imagen publicada en un registro (pendiente; ver DECISIONES.md).
- Los 8 secretos `SIRA_*_USUARIO` y `SIRA_*_CLAVE`.

## 7. Estructura

```
datos/suite.json            Datos de la suite (placas KLP, valores, resultados esperados)
lib/                        Código compartido: cliente de API, fechas, credenciales, contraste
tests/api/                  API-01 a API-04
tests/ui/                   UI-01 a UI-04
tests/ui/paginas/           Page Objects: LoginPage, BandejaPage, AvisoPage
tests/apoyo/                Carga de datos y anotación de defectos
exploracion/                Ejecución de los 15 casos de la Parte 1
evidencias/parte1/          Reporte HTML y resultados de la Parte 1
evidencias/defectos/        Script de reproducción y evidencia JSON de DEF-01 a DEF-05
rendimiento/                Plan JMeter, datos, script de ejecución, resumen y resultados
```
