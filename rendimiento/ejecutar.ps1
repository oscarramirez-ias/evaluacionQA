# Ejecuta el escenario de hora pico con JMeter en modo consola y genera el resumen.
# Uso (desde la raíz del repositorio):  .\rendimiento\ejecutar.ps1
# Requiere JMeter 5.6+ (variable JMETER_HOME o ruta por defecto) y el archivo .env con las credenciales.
# Parámetros opcionales del .jmx (con -J): usuarios (25), rampa (30), duracion (210), busquedas_por_minuto (6).
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$dir = $PSScriptRoot

$jmeterHome = if ($env:JMETER_HOME) { $env:JMETER_HOME } else { "$env:USERPROFILE\tools\apache-jmeter-5.6.3" }
$jmeter = Join-Path $jmeterHome 'bin\jmeter.bat'
if (-not (Test-Path $jmeter)) { throw "No se encontró JMeter en $jmeter. Define JMETER_HOME." }

# Credenciales desde .env (no se escriben en el .jmx ni en este script).
$envArchivo = Join-Path $raiz '.env'
if (-not (Test-Path $envArchivo)) { throw 'Falta .env. Copia .env.example y complétalo.' }
$vars = @{}
foreach ($l in Get-Content $envArchivo) {
  if ($l -match '^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$') { $vars[$Matches[1]] = $Matches[2] }
}
$uri = [Uri]($(if ($vars.SIRA_BASE_URL) { $vars.SIRA_BASE_URL } else { 'http://localhost:8080' }))

$resultados = Join-Path $dir 'resultados'
if (Test-Path $resultados) { Remove-Item $resultados -Recurse -Force }
New-Item -ItemType Directory $resultados | Out-Null

# Las credenciales van por variables de entorno del proceso: con -J quedarían escritas en jmeter.log.
$env:SIRA_ASESOR1_USUARIO = $vars.SIRA_ASESOR1_USUARIO
$env:SIRA_ASESOR1_CLAVE = $vars.SIRA_ASESOR1_CLAVE
try {
  & $jmeter -n -t (Join-Path $dir 'hora-pico-bandeja.jmx') `
    -l (Join-Path $resultados 'resultados.jtl') `
    -j (Join-Path $resultados 'jmeter.log') `
    -e -o (Join-Path $resultados 'reporte-html') `
    "-Jhost=$($uri.Host)" "-Jpuerto=$($uri.Port)"
  if ($LASTEXITCODE -ne 0) { throw "JMeter terminó con código $LASTEXITCODE" }
} finally {
  Remove-Item Env:SIRA_ASESOR1_CLAVE, Env:SIRA_ASESOR1_USUARIO -ErrorAction SilentlyContinue
}

node (Join-Path $dir 'resumen.mjs')
