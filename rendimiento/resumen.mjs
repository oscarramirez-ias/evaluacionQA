// Resume resultados/resultados.jtl: muestras, errores, promedio y percentiles por tipo de búsqueda,
// y compara el p95 total con el requisito (≤ 800 ms). Escribe resultados/resumen.md.
// Uso: node rendimiento/resumen.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const UMBRAL_P95_MS = 800;
const dir = new URL('./resultados/', import.meta.url);
const [cabecera, ...lineas] = readFileSync(new URL('resultados.jtl', dir), 'utf8').trim().split(/\r?\n/);
const col = Object.fromEntries(cabecera.split(',').map((c, i) => [c, i]));

// Solo las búsquedas de la bandeja (se excluye el inicio de sesión del setUp).
const muestras = lineas
  .map((l) => l.split(','))
  .filter((c) => c[col.label].startsWith('Bandeja'))
  .map((c) => ({ label: c[col.label], ms: Number(c[col.elapsed]), ok: c[col.success] === 'true', t: Number(c[col.timeStamp]) }));

const percentil = (valores, p) => {
  const v = [...valores].sort((a, b) => a - b);
  return v[Math.max(0, Math.ceil((p / 100) * v.length) - 1)];
};
function fila(nombre, lista) {
  const ms = lista.map((m) => m.ms);
  const errores = lista.filter((m) => !m.ok).length;
  return {
    nombre, n: lista.length, errores: `${errores} (${((100 * errores) / lista.length).toFixed(1)} %)`,
    promedio: Math.round(ms.reduce((a, b) => a + b, 0) / ms.length),
    p50: percentil(ms, 50), p90: percentil(ms, 90), p95: percentil(ms, 95), p99: percentil(ms, 99), max: Math.max(...ms),
  };
}
const RAMPA_S = Number(process.env.RAMPA_S ?? 30);
const inicio = Math.min(...muestras.map((m) => m.t));
const sostenido = muestras.filter((m) => m.t >= inicio + RAMPA_S * 1000);
const etiquetas = [...new Set(muestras.map((m) => m.label))].sort();
const filas = [
  ...etiquetas.map((e) => fila(e, muestras.filter((m) => m.label === e))),
  fila('TOTAL bandeja', muestras),
  fila(`TOTAL tramo sostenido (sin los primeros ${RAMPA_S} s)`, sostenido),
];
const total = filas.at(-1);
const segundos = (Math.max(...muestras.map((m) => m.t)) - Math.min(...muestras.map((m) => m.t))) / 1000;
const cumple = total.p95 <= UMBRAL_P95_MS;

const md = [
  '# Resumen de rendimiento — hora pico de la bandeja',
  '',
  `- Muestras de la bandeja: ${muestras.length} en ${segundos.toFixed(0)} s (${(muestras.length / segundos).toFixed(2)} búsquedas/s con rampa; objetivo 2,5/s sostenido).`,
  `- Mezcla obtenida: ${((100 * muestras.filter((m) => m.label.includes('placa')).length) / muestras.length).toFixed(0)} % por placa (objetivo 70 %).`,
  `- Requisito: p95 ≤ ${UMBRAL_P95_MS} ms sostenido. **Obtenido en el tramo sostenido (${((Math.max(...sostenido.map((m) => m.t)) - inicio) / 1000 - RAMPA_S).toFixed(0)} s con 25 usuarios): p95 = ${total.p95} ms → ${cumple ? 'CUMPLE' : 'NO CUMPLE'}.**`,
  '',
  '| Búsqueda | Muestras | Errores | Promedio | p50 | p90 | p95 | p99 | Máx. |',
  '|---|---|---|---|---|---|---|---|---|',
  ...filas.map((f) => `| ${f.nombre} | ${f.n} | ${f.errores} | ${f.promedio} | ${f.p50} | ${f.p90} | ${f.p95} | ${f.p99} | ${f.max} |`),
  '',
  'Tiempos en milisegundos. Reporte completo: `resultados/reporte-html/index.html`.',
  '',
].join('\n');
writeFileSync(new URL('resumen.md', dir), md);
console.log(md);
