/**
 * Credenciales VPN compartidas (solo lectura).
 * Usadas por BlogPage y BolsaTrabajoPage; no por el resto del sitio.
 */

function resolveVpnParts({ db, dbEnv }) {
  const host =
    process.env.VPN_MONGODB_HOST?.trim() ||
    process.env.BOLSA_MONGODB_HOST?.trim() ||
    process.env.BLOG_MONGODB_HOST?.trim();
  if (!host) return null;

  const user =
    process.env.VPN_MONGODB_USER ||
    process.env.BOLSA_MONGODB_USER ||
    process.env.BLOG_MONGODB_USER ||
    'appsgao';
  const password =
    process.env.VPN_MONGODB_PASSWORD ||
    process.env.BOLSA_MONGODB_PASSWORD ||
    process.env.BLOG_MONGODB_PASSWORD ||
    '';
  const port =
    process.env.VPN_MONGODB_PORT ||
    process.env.BOLSA_MONGODB_PORT ||
    process.env.BLOG_MONGODB_PORT ||
    '27017';
  const database = process.env[dbEnv] || db;
  const authSource =
    process.env.VPN_MONGODB_AUTH_SOURCE ||
    process.env.BOLSA_MONGODB_AUTH_SOURCE ||
    process.env.BLOG_MONGODB_AUTH_SOURCE ||
    'admin';

  return { host, user, password, port, db: database, authSource };
}

/** Datos de destino sin password (para logs / health). */
export function getVpnTarget({ db, dbEnv }) {
  const parts = resolveVpnParts({ db, dbEnv });
  if (!parts) return null;
  return {
    host: parts.host,
    port: parts.port,
    db: parts.db,
    user: parts.user,
    authSource: parts.authSource,
  };
}

export function buildVpnUri({ db, uriEnv, dbEnv }) {
  if (process.env[uriEnv]?.trim()) {
    return process.env[uriEnv].trim();
  }

  const parts = resolveVpnParts({ db, dbEnv });
  if (!parts) return null;

  const user = encodeURIComponent(parts.user);
  const pass = encodeURIComponent(parts.password);

  return `mongodb://${user}:${pass}@${parts.host}:${parts.port}/${parts.db}?authSource=${encodeURIComponent(parts.authSource)}`;
}
