import type { APIRequestContext } from '@playwright/test';
import { credenciales, type Usuario } from './config';
import { hoy } from './fechas';

export type Estado = 'RADICADA' | 'EN_ANALISIS' | 'APROBADA' | 'OBJETADA' | 'PAGADA' | 'DESISTIDA';
export const ESTADOS_ABIERTOS: Estado[] = ['RADICADA', 'EN_ANALISIS', 'APROBADA'];

export interface Respuesta<T = any> {
  status: number;
  body: T;
}

/** Cada petición queda registrada para adjuntarla como evidencia al reporte. */
export interface Registro {
  metodo: string;
  ruta: string;
  usuario: Usuario | 'sin token';
  cuerpo?: unknown;
  status: number;
  respuesta: unknown;
  ms: number;
}

export interface Aviso {
  placa: string;
  fecha_siniestro: string;
  tipo_evento: string;
  ciudad: string;
  descripcion: string;
  telefono_contacto: string;
}

export const AVISO_BASE: Omit<Aviso, 'placa' | 'fecha_siniestro'> = {
  tipo_evento: 'CHOQUE',
  ciudad: 'Bogotá',
  descripcion: 'Choque leve en semáforo, daño en bómper.',
  telefono_contacto: '3001234567',
};

const MOTIVO_CIERRE = 'Cierre de datos de prueba automatizada.';

/** Evita que claves o tokens queden en la evidencia adjunta al reporte. */
function ocultar(valor: unknown, campo: string): unknown {
  if (valor && typeof valor === 'object' && campo in valor) return { ...valor, [campo]: '***' };
  return valor;
}

/** Cliente de la API de SIRA. Guarda los tokens por usuario y registra cada llamada. */
export class SiraApi {
  private tokens = new Map<Usuario, string>();
  readonly registro: Registro[] = [];

  constructor(private readonly request: APIRequestContext) {}

  async iniciarSesion(cuerpo: unknown): Promise<Respuesta> {
    return this.llamar('POST', '/api/sesiones', 'sin token', cuerpo);
  }

  async token(usuario: Usuario): Promise<string> {
    const enCache = this.tokens.get(usuario);
    if (enCache) return enCache;
    const r = await this.iniciarSesion(credenciales(usuario));
    if (r.status !== 200) throw new Error(`No se pudo iniciar sesión con ${usuario}: ${r.status}`);
    this.tokens.set(usuario, r.body.token);
    return r.body.token;
  }

  async llamar(metodo: string, ruta: string, usuario: Usuario | 'sin token', cuerpo?: unknown): Promise<Respuesta> {
    const headers: Record<string, string> = {};
    if (usuario !== 'sin token') headers.Authorization = `Bearer ${await this.token(usuario)}`;
    const inicio = Date.now();
    const r = await this.request.fetch(ruta, { method: metodo, headers, data: cuerpo });
    const texto = await r.text();
    let body: unknown = texto;
    try { body = JSON.parse(texto); } catch { /* respuesta no JSON: se deja el texto */ }
    this.registro.push({
      metodo, ruta, usuario,
      cuerpo: ocultar(cuerpo, 'clave'),
      status: r.status(),
      respuesta: ocultar(body, 'token'),
      ms: Date.now() - inicio,
    });
    return { status: r.status(), body };
  }

  poliza(placa: string, usuario: Usuario | 'sin token' = 'asesor1') {
    return this.llamar('GET', `/api/polizas/${encodeURIComponent(placa)}`, usuario);
  }

  buscar(filtros: Record<string, string | number>, usuario: Usuario = 'auditor1') {
    const q = new URLSearchParams(Object.entries(filtros).map(([k, v]) => [k, String(v)]));
    return this.llamar('GET', `/api/reclamaciones?${q}`, usuario);
  }

  radicar(aviso: Partial<Aviso> & { placa: string }, usuario: Usuario | 'sin token' = 'asesor1') {
    return this.llamar('POST', '/api/reclamaciones', usuario, { ...AVISO_BASE, fecha_siniestro: hoy(), ...aviso });
  }

  cambiarEstado(numero: string, cuerpo: Record<string, unknown>, usuario: Usuario = 'analista1') {
    return this.llamar('PATCH', `/api/reclamaciones/${encodeURIComponent(numero)}/estado`, usuario, cuerpo);
  }

  async reclamacionesAbiertas(placa: string): Promise<any[]> {
    const abiertas: any[] = [];
    for (const estado of ESTADOS_ABIERTOS) {
      const r = await this.buscar({ placa, estado, tamano: 50 });
      abiertas.push(...r.body.items);
    }
    return abiertas;
  }

  /** Cierra las reclamaciones abiertas de la placa para que se pueda volver a radicar (R7). */
  async liberarPlaca(placa: string): Promise<void> {
    for (const c of await this.reclamacionesAbiertas(placa)) {
      const cierre: Record<Estado, Record<string, unknown> | undefined> = {
        RADICADA: { estado: 'DESISTIDA' },
        EN_ANALISIS: { estado: 'OBJETADA', motivo: MOTIVO_CIERRE },
        APROBADA: { estado: 'PAGADA' },
        OBJETADA: undefined, PAGADA: undefined, DESISTIDA: undefined,
      };
      const cuerpo = cierre[c.estado as Estado];
      if (cuerpo) await this.cambiarEstado(c.numero, cuerpo);
    }
  }

  /**
   * Devuelve una reclamación de la placa en el estado pedido. Reutiliza la abierta si ya está
   * en ese estado; si no, cierra lo abierto, radica una nueva con fecha de hoy y la avanza.
   */
  async prepararReclamacion(placa: string, estado: 'RADICADA' | 'EN_ANALISIS' | 'APROBADA' | 'PAGADA'): Promise<any> {
    const abiertas = await this.reclamacionesAbiertas(placa);
    const existente = abiertas.find((c) => c.estado === estado);
    if (existente) return existente;
    await this.liberarPlaca(placa);

    const radicada = await this.radicar({ placa });
    if (radicada.status !== 201) throw new Error(`No se pudo radicar ${placa}: ${radicada.status} ${JSON.stringify(radicada.body)}`);
    let actual = radicada.body;
    const camino: Record<string, unknown>[] = [
      { estado: 'EN_ANALISIS' },
      { estado: 'APROBADA', valor_estimado_reparacion: 8_000_000 },
      { estado: 'PAGADA' },
    ];
    for (const paso of camino) {
      if (actual.estado === estado) break;
      const r = await this.cambiarEstado(actual.numero, paso);
      if (r.status !== 200) throw new Error(`No se pudo pasar ${actual.numero} a ${paso.estado}: ${r.status}`);
      actual = r.body;
    }
    return actual;
  }
}
