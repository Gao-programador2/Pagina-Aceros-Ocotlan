/**
 * Base URL del backend.
 * Vacío en desarrollo (proxy Vite) y en producción (same-origin detrás de IIS+ARR).
 * No apuntar el browser a 192.168.0.190: el visitante no tiene VPN.
 * Ver deploy/iis/README.md
 */
export const API_BASE = String(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/**
 * Resuelve rutas relativas del servidor (ej. /uploads/foto.jpg).
 * @param {string} [path]
 */
export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * @param {string} path  ej. /api/contacto
 * @param {RequestInit} [options]
 */
export async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  let respuesta;
  try {
    respuesta = await fetch(url, options);
  } catch {
    throw new Error(
      'No se pudo conectar con la API. ¿Está corriendo el server en el puerto 3001?',
    );
  }

  const contentType = respuesta.headers.get('content-type') || '';
  let data = null;

  if (contentType.includes('application/json')) {
    try {
      data = await respuesta.json();
    } catch {
      data = null;
    }
  } else {
    const texto = await respuesta.text().catch(() => '');
    if (!respuesta.ok) {
      if (respuesta.status === 404) {
        throw new Error(
          'Ruta no encontrada (404). Reinicia el API de webs2/server (pnpm run dev en el puerto 3001).',
        );
      }
      throw new Error(texto.replace(/<[^>]+>/g, ' ').trim() || `Error ${respuesta.status}`);
    }
  }

  if (!respuesta.ok) {
    const detalle =
      (data && (data.detail || data.error || data.mensaje || data.message)) ||
      `Error ${respuesta.status}`;
    const texto = Array.isArray(detalle)
      ? detalle.map((d) => d.msg || JSON.stringify(d)).join(', ')
      : String(detalle);
    const partes = [texto];
    if (data?.code) partes.push(`[${data.code}]`);
    if (data?.causa) partes.push(data.causa);
    if (data?.detalle) partes.push(data.detalle);
    if (data?.target?.host) {
      partes.push(`host=${data.target.host}:${data.target.port || '27017'}`);
    }
    const mensaje = partes.filter(Boolean).join(' — ');
    if (path.includes('/api/bolsa')) {
      console.error('[BolsaTrabajo API]', data || mensaje);
    }
    const err = new Error(mensaje);
    err.payload = data;
    throw err;
  }
  return data;
}
