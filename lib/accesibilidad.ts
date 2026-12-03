import type { Locator } from '@playwright/test';

/**
 * Calcula la razón de contraste WCAG (criterio 1.4.3) entre el color del texto del elemento
 * y el primer fondo no transparente de sus ancestros. Sustituye a axe-core para el contraste (D-16).
 */
export async function contraste(elemento: Locator): Promise<number> {
  return elemento.evaluate((el) => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const luminancia = ([r, g, b]: number[]) => {
      const canal = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
    };
    let fondo = 'rgb(255, 255, 255)';
    for (let n: Element | null = el; n; n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const partes = rgb(c);
      if (partes.length === 3 || (partes.length === 4 && partes[3] > 0)) { fondo = c; break; }
    }
    const l1 = luminancia(rgb(getComputedStyle(el).color));
    const l2 = luminancia(rgb(fondo));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  });
}
