// Resume evidencias/parte1/resultados.json: estado de cada caso y de cada paso (fila).
// Uso: node exploracion/resumen.mjs
import { readFileSync } from 'node:fs';

const r = JSON.parse(readFileSync(new URL('../evidencias/parte1/resultados.json', import.meta.url), 'utf8'));
const limpiar = (s = '') => s.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 4).join(' | ');

function recorrer(suite) {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const res = t.results.at(-1);
      console.log(`\n[${t.projectName}] ${spec.title} => ${res.status.toUpperCase()}`);
      const pasos = (s, nivel) => {
        for (const p of s ?? []) {
          if (p.title.startsWith('expect') || p.title.startsWith('Fixture') || p.title.includes('Hooks')) continue;
          console.log(`${'  '.repeat(nivel)}${p.error ? 'FALLA' : 'ok   '} ${p.title}`);
          pasos(p.steps, nivel + 1);
        }
      };
      pasos(res.steps, 1);
      for (const e of res.errors ?? []) console.log('   ERROR:', limpiar(e.message));
    }
  }
  for (const s of suite.suites ?? []) recorrer(s);
}
for (const s of r.suites) recorrer(s);
console.log('\nTotales:', JSON.stringify(r.stats));
