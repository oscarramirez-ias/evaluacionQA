import datos from '../datos/parte1.json';

/** "@N" en los datos significa "texto de N caracteres" (para valores límite de longitud). */
export function expandir(valor: string): string {
  const m = /^@(\d+)$/.exec(valor);
  return m ? 'a'.repeat(Number(m[1])) : valor;
}

export function expandirObjeto<T extends Record<string, unknown>>(o: T): T {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? expandir(v) : v])) as T;
}

export { datos };
