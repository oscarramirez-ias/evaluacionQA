import { expect, type Page } from '@playwright/test';
import { credenciales, type Usuario } from '../../../lib/config';

/** Pantalla de inicio de sesión (/). */
export class LoginPage {
  constructor(private readonly page: Page) {}

  async ingresar(usuario: Usuario) {
    const c = credenciales(usuario);
    await this.page.goto('/');
    await this.page.getByLabel('Usuario').fill(c.usuario);
    await this.page.getByLabel('Contraseña').fill(c.clave);
    await this.page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(this.page).toHaveURL(/\/reclamaciones$/);
  }
}
