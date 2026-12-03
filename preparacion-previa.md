# Preparación previa del reto — Analista de Calidad de Software

Completa esta preparación **antes** de abrir el enunciado. No forma parte del tiempo de la prueba y no debe tomarte más de 30 minutos. Si algo falla, avisa a quien te envió la prueba antes de empezar.

**Equipo:** Windows 10 u 11 con al menos 8 GB de memoria RAM y 5 GB libres en disco.

**Dónde se escriben los comandos:** todos los comandos `docker` de esta guía se ejecutan en la **terminal de Windows** (PowerShell), no dentro de Docker Desktop. Para abrirla, presiona la tecla Windows, escribe `powershell` y ábrela. Deja esa ventana abierta durante toda la preparación.

**Qué recibiste:** el sistema que vas a probar viene como una imagen de Docker ya construida, en el archivo `sbp-qa-20261120-8j5w.tar.gz`. No necesitas compilar nada. Su funcionamiento esperado está descrito en `ESPECIFICACION-SISTEMA.md`.

## Paso 1. Instala Docker Desktop

1. Descarga Docker Desktop desde https://www.docker.com/products/docker-desktop/ e instálalo.
2. Si el instalador pide activar **WSL 2**, acéptalo y reinicia el equipo cuando te lo indique. Si necesitas instalar o revisar WSL, sigue la guía oficial de Microsoft (https://learn.microsoft.com/en-us/windows/wsl/install) o este video de ayuda (https://www.youtube.com/watch?v=zGPzBGdHULA).
3. Abre Docker Desktop y espera a que indique que Docker está en ejecución.

## Paso 2. Ubícate en la carpeta del reto

Descomprime el .zip que recibiste. En la **terminal de Windows**, entra a esa carpeta (cambia la ruta por la tuya):

```
cd "C:\Users\<tu_usuario>\Downloads\Reto_Oscar_David_Ramirez_Pachon"
```

Para comprobar que estás en el lugar correcto, ejecuta `dir`: debe aparecer el archivo `sbp-qa-20261120-8j5w.tar.gz`.

## Paso 3. Carga la imagen del sistema en Docker

En la **terminal de Windows**, ejecuta:

```
docker load -i sbp-qa-20261120-8j5w.tar.gz
```

Al terminar debe aparecer el mensaje `Loaded image: sbp-qa-20261120-8j5w:1.0`.

## Paso 4. Levanta el sistema en un contenedor

En la **terminal de Windows**, ejecuta:

```
docker run --name sbp -d -p 8080:8080 sbp-qa-20261120-8j5w:1.0
```

Si aparece el error `Conflict. The container name "/sbp" is already in use`, ya lo habías creado. Elimínalo con `docker rm -f sbp` y vuelve a ejecutar el comando de este paso.

Si aparece un error de puerto ocupado (`port is already allocated`), cierra la aplicación que use el puerto 8080 y repite el comando.

## Paso 5. Verifica que todo quedó bien montado

1. En la **terminal de Windows**, ejecuta `docker ps`. Debe aparecer el contenedor `sbp` con estado `Up`.
2. Abre en el navegador http://localhost:8080/api/health. Debe responder `{"status":"ok"}` o un mensaje equivalente de estado correcto.
3. Abre en el navegador http://localhost:8080/. Debe cargar la pantalla inicial del sistema.

Si el paso 2 o el 3 fallan, espera 30 segundos y vuelve a intentar. Si siguen fallando, ejecuta `docker logs sbp` en la terminal y envía el resultado a quien te envió la prueba.

**No explores el sistema más allá de esta verificación.** El análisis y las pruebas se hacen durante la prueba, después de abrir el enunciado.

## Paso 6. Prepara tus herramientas de prueba

Instala y deja funcionando las herramientas que usarás en la prueba: Playwright para la interfaz web; Playwright para la API; JMeter para el rendimiento. Comprueba que cada una abre o responde a su comando de versión antes de continuar.

## Paso 7. Lista de verificación

Marca cada punto antes de abrir el enunciado:

- [ ] Docker Desktop está en ejecución.
- [ ] En la terminal de Windows, `docker ps` muestra el contenedor `sbp` en estado `Up`.
- [ ] http://localhost:8080/api/health responde que el sistema está bien.
- [ ] http://localhost:8080/ muestra la pantalla inicial.
- [ ] Tus herramientas de prueba están instaladas y funcionan.

**Para detener o reanudar el sistema** durante la prueba, usa en la terminal `docker stop sbp` y `docker start sbp`. No borres el contenedor.

## Cuando termines la preparación

Anota la hora en que terminaste esta preparación y luego abre el enunciado. El tiempo de la prueba empieza cuando abras el enunciado, no antes.
