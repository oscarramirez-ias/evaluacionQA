import type { Locator, Page } from '@playwright/test';
import type { Aviso } from '../../../lib/sira-api';

/**
 * Aviso de siniestro (/reclamaciones/nueva).
 * Los campos se ubican por id porque no tienen etiqueta asociada (DEF-06). Cuando se corrija,
 * conviene cambiarlos por getByLabel, que es más estable y además verifica la accesibilidad.
 */
export class AvisoPage {
  readonly resultado: Locator;

  constructor(private readonly page: Page) {
    this.resultado = page.locator('#resultado');
  }

  async abrirDesdeBandeja() {
    await this.page.getByRole('link', { name: 'Nuevo aviso' }).click();
    await this.page.waitForURL(/\/reclamaciones\/nueva$/);
  }

  async radicar(aviso: Aviso) {
    await this.page.locator('#placa').fill(aviso.placa);
    await this.page.locator('#fecha').fill(aviso.fecha_siniestro);
    await this.page.locator('#evento').selectOption(aviso.tipo_evento);
    await this.page.locator('#ciudad').fill(aviso.ciudad);
    await this.page.locator('#descripcion').fill(aviso.descripcion);
    await this.page.locator('#telefono').fill(aviso.telefono_contacto);
    const respuesta = this.page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/api/reclamaciones'));
    await this.page.getByRole('button', { name: 'Radicar aviso' }).click();
    return (await respuesta).json();
  }
}
