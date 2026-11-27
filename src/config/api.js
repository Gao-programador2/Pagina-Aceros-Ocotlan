/**
 * Base URL del backend.
 * Vacío en desarrollo (proxy Vite) y en producción (same-origin detrás de IIS+ARR).
 * No apuntar el browser a 192.168.0.190: el visitante no tiene VPN.
 * Ver deploy/iis/README.md
 */
export const API_BASE = String(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/**
 * Resuelve rutas de imagen del blog.
 * Solo permite /uploads/... (mismo origen) o blob: de previews locales.
 * Bloquea http(s) externos, data: y javascript: para evitar contenido no controlado.
 * @param {string} [path]
 */
export function assetUrl(path) {
  if (!path) return '';
  const valor = String(path).trim();
  if (!valor) return '';

  if (valor.startsWith('blob:')) return valor;

  // Rutas relativas del API de imágenes
  if (valor.startsWith('/uploads/')) {
    return `${API_BASE}${valor}`;
  }

  // URL absoluta solo si apunta a /uploads/ en nuestro origen (o API_BASE)
  try {
    if (/^https?:\/\//i.test(valor)) {
      const u = new URL(valor);
      if (u.pathname.startsWith('/uploads/')) {
        if (!API_BASE) return `${u.pathname}${u.search}`;
        const origen =
          typeof window !== 'undefined' && window.location?.origin
            ? window.location.origin
            : 'http://localhost';
        const base = new URL(API_BASE, origen);
        if (u.origin === base.origin) return valor;
      }
      return '';
    }
  } catch {
    return '';
  }

  // Relativa sin slash inicial → asumir uploads
  if (!valor.includes('://') && !valor.startsWith('data:')) {
    const limpia = valor.startsWith('/') ? valor : `/${valor}`;
    if (limpia.startsWith('/uploads/')) return `${API_BASE}${limpia}`;
  }

  return '';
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
      (data && (data.error || data.mensaje || data.message)) ||
      `Error ${respuesta.status}`;
    const texto = Array.isArray(detalle)
      ? detalle.map((d) => d.msg || JSON.stringify(d)).join(', ')
      : String(detalle);
    // No filtrar host/creds/causas internas al mensaje visible.
    if (path.includes('/api/bolsa')) {
      console.error('[BolsaTrabajo API]', data?.code || respuesta.status, texto);
    }
    const err = new Error(texto);
    err.payload = data;
    throw err;
  }
  return data;
}
