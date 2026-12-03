import { existsSync } from 'node:fs';
import path from 'node:path';

// Carga .env si existe (Node 20.12+). En CI las variables llegan como secretos del entorno.
const archivoEnv = path.resolve(__dirname, '..', '.env');
if (existsSync(archivoEnv)) process.loadEnvFile(archivoEnv);

export type Usuario = 'asesor1' | 'asesor2' | 'analista1' | 'auditor1';

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}. Revisa .env.example.`);
  return valor;
}

export const BASE_URL = process.env.SIRA_BASE_URL ?? 'http://localhost:8080';

export function credenciales(usuario: Usuario): { usuario: string; clave: string } {
  const prefijo = `SIRA_${usuario.toUpperCase()}`;
  return { usuario: requerida(`${prefijo}_USUARIO`), clave: requerida(`${prefijo}_CLAVE`) };
}
