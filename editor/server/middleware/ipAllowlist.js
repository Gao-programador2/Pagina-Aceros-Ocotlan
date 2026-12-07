/**
 * Control de acceso por IP para las rutas de administración del blog.
 *
 * Las lecturas públicas (blog publicado) quedan abiertas a internet.
 * Crear / editar / borrar / subir imágenes SOLO se permite desde las IPs
 * públicas de confianza definidas en la variable de entorno `ADMIN_IPS`
 * (separadas por coma). Ejemplo:
 *
 *   ADMIN_IPS=187.190.10.20,201.150.33.5
 *
 * En desarrollo se permite localhost automáticamente (salvo que se ponga
 * ADMIN_ALLOW_LOCALHOST=0). En producción, si `ADMIN_IPS` está vacío, se
 * bloquea toda escritura por seguridad.
 *
 * Proxy inverso (nginx):
 *   TRUST_PROXY=1          → solo número de saltos (1–5). Nunca "true".
 *   PROXY_IPS=127.0.0.1    → IPs del peer TCP (nginx) a las que se confía
 *                            para leer X-Forwarded-For / req.ip.
 *   Si TRUST_PROXY está activo y PROXY_IPS vacío, solo se confía en peers
 *   locales (127.0.0.1), típico de nginx → Node en la misma máquina.
 *   Si el peer no es un proxy de confianza, se ignora cualquier cabecera
 *   reenviada y se usa la IP del socket (anti-spoof).
 */

/** Saltos de proxy validados (0 = no confiar en cabeceras). */
let trustProxyHops = 0;

/**
 * Configura Express `trust proxy` de forma segura.
 * Solo acepta enteros 1–5. Rechaza `true`, `*`, etc. (permiten spoof).
 * @param {import('express').Application} app
 * @returns {{ hops: number, activo: boolean }}
 */
export function configurarTrustProxy(app) {
  const raw = String(process.env.TRUST_PROXY || '').trim();
  if (!raw) {
    trustProxyHops = 0;
    return { hops: 0, activo: false };
  }

  if (/^(true|\*|all)$/i.test(raw)) {
    console.warn(
      '[seguridad] TRUST_PROXY=true/* permite falsificar la IP. Usa un número de saltos (ej. 1). Se ignora.',
    );
    trustProxyHops = 0;
    return { hops: 0, activo: false };
  }

  const hops = Number(raw);
  if (!Number.isInteger(hops) || hops < 1 || hops > 5) {
    console.warn(
      `[seguridad] TRUST_PROXY inválido ("${raw}"). Usa un entero 1–5. Se ignora.`,
    );
    trustProxyHops = 0;
    return { hops: 0, activo: false };
  }

  app.set('trust proxy', hops);
  trustProxyHops = hops;
  return { hops, activo: true };
}

/** Normaliza una IP: quita el prefijo IPv4-mapeada y unifica localhost. */
function normalizarIp(ip) {
  if (!ip) return '';
  let v = String(ip).trim().toLowerCase();
  if (v.startsWith('::ffff:')) v = v.slice(7); // IPv4 mapeada en IPv6
  if (v === '::1') v = '127.0.0.1'; // localhost IPv6
  return v;
}

/** Lee y normaliza la lista blanca desde el entorno en cada consulta. */
function ipsPermitidas() {
  return (process.env.ADMIN_IPS || '')
    .split(',')
    .map((s) => normalizarIp(s))
    .filter(Boolean);
}

function esLocal(ip) {
  return ip === '127.0.0.1' || ip === 'localhost';
}

/** Peers TCP (nginx) autorizados a reenviar la IP del cliente. */
function proxiesDeConfianza() {
  const desdeEnv = (process.env.PROXY_IPS || '')
    .split(',')
    .map((s) => normalizarIp(s))
    .filter(Boolean);

  if (desdeEnv.length) return desdeEnv;
  // Sin PROXY_IPS: solo localhost (nginx en la misma máquina).
  return ['127.0.0.1'];
}

function peerTcp(req) {
  return normalizarIp(req.socket?.remoteAddress || '');
}

/**
 * IP del cliente para la lista blanca.
 * Solo usa req.ip / cabeceras reenviadas si hay TRUST_PROXY numérico y el
 * peer TCP es un proxy de confianza; si no, usa el socket (anti-spoof).
 */
function ipDeLaPeticion(req) {
  const peer = peerTcp(req);

  if (trustProxyHops < 1) {
    return peer || normalizarIp(req.ip);
  }

  if (!proxiesDeConfianza().includes(peer)) {
    // Alguien habla directo al Node (o proxy desconocido): no confiar en XFF.
    return peer;
  }

  return normalizarIp(req.ip || peer);
}

/** ¿La IP de la petición está autorizada para administrar? (booleano) */
export function ipEsAdmin(req) {
  const ip = ipDeLaPeticion(req);
  const permitirLocalDev =
    process.env.NODE_ENV !== 'production' &&
    process.env.ADMIN_ALLOW_LOCALHOST !== '0';

  if (permitirLocalDev && esLocal(ip)) return true;
  return ipsPermitidas().includes(ip);
}

/** Middleware: corta con 403 si la IP no está en la lista blanca. */
export function adminSoloIp(req, res, next) {
  if (ipEsAdmin(req)) return next();
  return res.status(403).json({
    error: 'Acceso restringido: tu IP no está autorizada para administrar el blog.',
  });
}

/** Guard para el listado: exige IP admin solo cuando se piden borradores (?all=1). */
export function adminSiListaTodo(req, res, next) {
  if (req.query.all === '1') return adminSoloIp(req, res, next);
  return next();
}
