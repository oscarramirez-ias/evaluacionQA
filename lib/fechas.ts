// Utilidades de fechas en formato AAAA-MM-DD. Se calcula en UTC para evitar
// corrimientos por zona horaria; "hoy" se toma de la fecha local del equipo.

const DIA_MS = 24 * 60 * 60 * 1000;

function aFecha(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function aIso(f: Date): string {
  return f.toISOString().slice(0, 10);
}

export function hoy(): string {
  const f = new Date();
  return aIso(new Date(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate())));
}

export function sumarDias(iso: string, dias: number): string {
  return aIso(new Date(aFecha(iso).getTime() + dias * DIA_MS));
}

export function sumarAnios(iso: string, anios: number): string {
  const f = aFecha(iso);
  f.setUTCFullYear(f.getUTCFullYear() + anios);
  return aIso(f);
}

export function esFinDeSemana(iso: string): boolean {
  const dia = aFecha(iso).getUTCDay();
  return dia === 0 || dia === 6;
}

/** Días hábiles (lunes a viernes) después de `desde` y hasta `hasta`, incluido (supuesto S-03). */
export function diasHabilesEntre(desde: string, hasta: string): number {
  let cuenta = 0;
  for (let d = sumarDias(desde, 1); d <= hasta; d = sumarDias(d, 1)) {
    if (!esFinDeSemana(d)) cuenta++;
  }
  return cuenta;
}

/** Día hábil más reciente tal que entre él y `referencia` hay exactamente `n` días hábiles. */
export function diaHabilAntes(referencia: string, n: number): string {
  let d = referencia;
  let cuenta = 0;
  while (cuenta < n) {
    if (!esFinDeSemana(d)) cuenta++;
    d = sumarDias(d, -1);
  }
  while (esFinDeSemana(d)) d = sumarDias(d, -1);
  return d;
}

/** Sábado más reciente antes de `referencia`. */
export function sabadoAnterior(referencia: string): string {
  let d = sumarDias(referencia, -1);
  while (aFecha(d).getUTCDay() !== 6) d = sumarDias(d, -1);
  return d;
}
