/**
 * Base URL del backend del editor.
 * En desarrollo: vacío + proxy de Vite (puerto 3001).
 * En producción: VITE_API_URL=https://api.tu-dominio.com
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
 * @param {string} path  ej. /api/posts
 * @param {RequestInit} [options]
 */
export async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  let respuesta;
  try {
    respuesta = await fetch(url, options);
  } catch {
    throw new Error(
      'No se pudo conectar con la API. ¿Está corriendo el server del editor en el puerto 3001?',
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
      if (respuesta.status === 403) {
        throw new Error(
          'Acceso restringido (403): tu IP no está autorizada para administrar el blog.',
        );
      }
      if (respuesta.status === 404) {
        throw new Error('Ruta no encontrada (404). Reinicia el API del editor (puerto 3001).');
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
    throw new Error(texto);
  }
  return data;
}
