// Reproduce DEF-01 a DEF-05 contra el sistema y guarda petición/respuesta en evidencias/defectos/DEF-xx.json.
// Uso: node evidencias/defectos/reproducir.mjs   (requiere .env; usa KLP308, KLP309 y DFG456 y las deja libres)
import { writeFileSync, existsSync } from 'node:fs';

const raiz = new URL('../../', import.meta.url);
if (existsSync(new URL('.env', raiz))) process.loadEnvFile(new URL('.env', raiz));
const BASE = process.env.SIRA_BASE_URL ?? 'http://localhost:8080';
const tokens = {};

async function token(u) {
  if (!tokens[u]) {
    const p = `SIRA_${u.toUpperCase()}`;
    const r = await fetch(`${BASE}/api/sesiones`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: process.env[`${p}_USUARIO`], clave: process.env[`${p}_CLAVE`] }) });
    tokens[u] = (await r.json()).token;
  }
  return tokens[u];
}
async function llamar(metodo, ruta, usuario, cuerpo) {
  const r = await fetch(BASE + ruta, { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token(usuario)}` }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const texto = await r.text();
  return { peticion: `${metodo} ${ruta}  (Authorization: Bearer <token de ${usuario}>)`, cuerpo, status: r.status, respuesta: JSON.parse(texto) };
}
const hoy = () => { const f = new Date(); return new Date(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate())).toISOString().slice(0, 10); };
const sumarDias = (iso, d) => new Date(new Date(iso + 'T00:00:00Z').getTime() + d * 864e5).toISOString().slice(0, 10);
const aviso = (placa, fecha) => ({ placa, fecha_siniestro: fecha, tipo_evento: 'CHOQUE', ciudad: 'Bogotá', descripcion: 'Choque leve en semáforo, daño en bómper.', telefono_contacto: '3001234567' });

async function liberar(placa) {
  for (const estado of ['RADICADA', 'EN_ANALISIS', 'APROBADA']) {
    const r = await llamar('GET', `/api/reclamaciones?placa=${placa}&estado=${estado}`, 'analista1');
    for (const c of r.respuesta.items) {
      const cuerpo = { RADICADA: { estado: 'DESISTIDA' }, EN_ANALISIS: { estado: 'OBJETADA', motivo: 'Cierre de datos de evidencia de defectos.' }, APROBADA: { estado: 'PAGADA' } }[estado];
      await llamar('PATCH', `/api/reclamaciones/${c.numero}/estado`, 'analista1', cuerpo);
    }
  }
}
async function enAnalisis(placa) {
  await liberar(placa);
  const r = await llamar('POST', '/api/reclamaciones', 'asesor1', aviso(placa, hoy()));
  await llamar('PATCH', `/api/reclamaciones/${r.respuesta.numero}/estado`, 'analista1', { estado: 'EN_ANALISIS' });
  return r.respuesta.numero;
}
const guardar = (id, pasos) => { writeFileSync(new URL(`${id}.json`, import.meta.url), JSON.stringify({ fecha_ejecucion: new Date().toISOString(), base: BASE, pasos }, null, 2)); console.log(id, pasos.map((p) => p.status).join(' ')); };

// DEF-01: aviso de hace 30 días se acepta y de hace 31 días se rechaza (R5 dice 2 años).
await liberar('KLP308');
const d30 = await llamar('POST', '/api/reclamaciones', 'asesor1', aviso('KLP308', sumarDias(hoy(), -30)));
await liberar('KLP308');
const d31 = await llamar('POST', '/api/reclamaciones', 'asesor1', aviso('KLP308', sumarDias(hoy(), -31)));
await liberar('KLP308');
guardar('DEF-01', [d30, d31]);

// DEF-02: siniestro el día de fin de vigencia se rechaza.
const poliza = await llamar('GET', '/api/polizas/DFG456', 'asesor1');
await liberar('DFG456');
const fin = await llamar('POST', '/api/reclamaciones', 'asesor1', aviso('DFG456', poliza.respuesta.vigencia_fin));
await liberar('DFG456');
guardar('DEF-02', [poliza, fin]);

// DEF-03: el auditor desiste una reclamación RADICADA.
await liberar('KLP308');
const rad = await llamar('POST', '/api/reclamaciones', 'asesor1', aviso('KLP308', hoy()));
const aud = await llamar('PATCH', `/api/reclamaciones/${rad.respuesta.numero}/estado`, 'auditor1', { estado: 'DESISTIDA' });
await liberar('KLP308');
guardar('DEF-03', [rad, aud]);

// DEF-04: pérdida parcial con estimado 10.000.000 (deducible debe ser 1 SMMLV) y con 1.500.000 (debe ser 422).
const n1 = await enAnalisis('KLP309');
const a1 = await llamar('PATCH', `/api/reclamaciones/${n1}/estado`, 'analista1', { estado: 'APROBADA', valor_estimado_reparacion: 10000000 });
const n2 = await enAnalisis('KLP309');
const a2 = await llamar('PATCH', `/api/reclamaciones/${n2}/estado`, 'analista1', { estado: 'APROBADA', valor_estimado_reparacion: 1500000 });
await liberar('KLP309');
guardar('DEF-04', [a1, a2]);

// DEF-05: estimado igual al 75 % del valor asegurado (60.000.000 → 45.000.000) se liquida como parcial.
const n3 = await enAnalisis('KLP309');
const a3 = await llamar('PATCH', `/api/reclamaciones/${n3}/estado`, 'analista1', { estado: 'APROBADA', valor_estimado_reparacion: 45000000 });
await liberar('KLP309');
guardar('DEF-05', [a3]);
