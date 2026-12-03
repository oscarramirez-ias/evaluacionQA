import { test, expect } from '../../lib/fixtures';
import { datos } from '../apoyo/datos';
import { LoginPage } from './paginas/LoginPage';
import { BandejaPage } from './paginas/BandejaPage';

const caso = datos.ui.UI03_bandeja;

// Solo lectura sobre la póliza colectiva: ninguna prueba radica en TDV001-TDV060,
// así que los totales son estables entre ejecuciones.
test.describe('UI-03 Búsqueda en la bandeja (filtros y paginación) — CP-11', () => {
  test('filtra por póliza colectiva y por placa, y pagina de a 20 filas', async ({ page }) => {
    await new LoginPage(page).ingresar('asesor1');
    const bandeja = new BandejaPage(page);
    const paginas = Math.ceil(caso.total_poliza / caso.filas_por_pagina);

    await test.step(`póliza ${caso.poliza_colectiva}: ${caso.total_poliza} resultados, página 1`, async () => {
      await bandeja.buscar({ poliza: caso.poliza_colectiva });
      await expect(bandeja.resumen).toHaveText(`${caso.total_poliza} reclamaciones encontradas`);
      await expect(bandeja.filas).toHaveCount(caso.filas_por_pagina);
      await expect(bandeja.etiquetaPagina).toHaveText(`Página 1 de ${paginas}`);
      expect(new Set(await bandeja.columna(3))).toEqual(new Set([caso.poliza_colectiva]));
    });

    await test.step('la página 2 trae otras reclamaciones', async () => {
      const numerosPagina1 = await bandeja.columna(1);
      await bandeja.paginaSiguiente();
      await expect(bandeja.etiquetaPagina).toHaveText(`Página 2 de ${paginas}`);
      const numerosPagina2 = await bandeja.columna(1);
      expect(numerosPagina2.filter((n) => numerosPagina1.includes(n))).toEqual([]);
    });

    await test.step(`placa ${caso.placa_flota} (en minúsculas): solo esa placa`, async () => {
      await bandeja.buscar({ placa: caso.placa_flota.toLowerCase() });
      await expect(bandeja.resumen).toHaveText(`${caso.total_placa} reclamaciones encontradas`);
      expect(new Set(await bandeja.columna(2))).toEqual(new Set([caso.placa_flota]));
    });
  });
});
