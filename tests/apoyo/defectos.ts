import { test } from '@playwright/test';

/**
 * Deja en el reporte qué defecto conocido explica un fallo esperado (decisión D-26).
 * La prueba sigue fallando en rojo mientras el defecto exista.
 */
export function anotarDefecto(defecto: string | undefined, detalle: string) {
  if (defecto) test.info().annotations.push({ type: 'defecto', description: `${defecto}: ${detalle}` });
}
