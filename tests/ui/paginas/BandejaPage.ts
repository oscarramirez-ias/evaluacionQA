import { expect, type Locator, type Page } from '@playwright/test';

/** Bandeja de reclamaciones (/reclamaciones): filtros, tabla paginada y detalle. */
export class BandejaPage {
  readonly resumen: Locator;
  readonly filas: Locator;
  readonly etiquetaPagina: Locator;
  readonly enlaceNuevoAviso: Locator;
  readonly detalle: Locator;
  readonly formularioEstado: Locator;

  constructor(private readonly page: Page) {
    this.resumen = page.locator('#resumen');
    this.filas = page.getByRole('table', { name: 'Reclamaciones' }).locator('tbody tr');
    this.etiquetaPagina = page.locator('#lbl-pagina');
    this.enlaceNuevoAviso = page.getByRole('link', { name: 'Nuevo aviso' });
    this.detalle = page.getByRole('complementary', { name: 'Detalle de la reclamación' });
    this.formularioEstado = page.locator('#form-estado');
  }

  async buscar(filtros: { placa?: string; poliza?: string; estado?: string }) {
    await this.page.getByLabel('Placa', { exact: true }).fill(filtros.placa ?? '');
    await this.page.getByLabel('Número de póliza').fill(filtros.poliza ?? '');
    await this.page.getByLabel('Estado', { exact: true }).selectOption(filtros.estado ?? '');
    const respuesta = this.page.waitForResponse((r) => r.url().includes('/api/reclamaciones?'));
    await this.page.getByRole('button', { name: 'Buscar' }).click();
    await respuesta;
  }

  async paginaSiguiente() {
    const respuesta = this.page.waitForResponse((r) => r.url().includes('/api/reclamaciones?'));
    await this.page.getByRole('button', { name: 'Siguiente' }).click();
    await respuesta;
  }

  /** Valores de una columna de la tabla (1 = Número, 2 = Placa, 3 = Póliza, 6 = Estado). */
  columna(indice: number): Promise<string[]> {
    return this.filas.locator(`td:nth-child(${indice})`).allTextContents();
  }

  async ver(numero: string) {
    await this.page.getByRole('button', { name: `Ver ${numero}` }).click();
    await expect(this.detalle).toBeVisible();
  }

  /** Valor de un campo del detalle (lista dt/dd), por ejemplo «Indemnización». */
  valorDetalle(campo: string): Locator {
    return this.detalle.locator(`xpath=.//dt[normalize-space()="${campo}"]/following-sibling::dd[1]`);
  }

  async cambiarEstado(estado: string, opciones: { valor?: number; motivo?: string } = {}) {
    await this.page.getByLabel('Nuevo estado').selectOption(estado);
    if (opciones.valor !== undefined) await this.page.getByLabel('Valor estimado de reparación (COP)').fill(String(opciones.valor));
    if (opciones.motivo !== undefined) await this.page.getByLabel('Motivo de la objeción').fill(opciones.motivo);
    const respuesta = this.page.waitForResponse((r) => r.request().method() === 'PATCH');
    await this.page.getByRole('button', { name: 'Aplicar' }).click();
    await respuesta;
  }
}
