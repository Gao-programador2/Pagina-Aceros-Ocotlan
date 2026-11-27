import mongoose from 'mongoose';
import { buildVpnUri, getVpnTarget } from './vpnMongo.js';

/**
 * Conexión VPN exclusiva de Bolsa de Trabajo (solo lectura).
 * Se abre solo cuando alguien llama a /api/bolsa/* (BolsaTrabajoPage).
 */
let bolsaConnection = null;
let connectPromise = null;
/** @type {{ at: string, code: string, message: string, host: string, port: string, db: string, user: string, authSource: string, hint: string } | null} */
let lastError = null;

const TAG = '[Bolsa VPN]';

function classifyMongoError(error) {
  const msg = String(error?.message || error || '');
  const name = String(error?.name || '');
  const lower = msg.toLowerCase();

  if (!msg && !name) {
    return {
      code: 'UNKNOWN',
      hint: 'Error sin mensaje. Revisa logs del proceso Node.',
    };
  }
  if (lower.includes('etimedout') || lower.includes('timed out')) {
    return {
      code: 'ETIMEDOUT',
      hint: 'Timeout: el host no responde en 27017. VPN caída, firewall (Hit Count 0) o IP incorrecta.',
    };
  }
  if (lower.includes('econnrefused')) {
    return {
      code: 'ECONNREFUSED',
      hint: 'Conexión rechazada: Mongo no escucha en ese puerto o el firewall bloquea.',
    };
  }
  if (lower.includes('enotfound') || lower.includes('getaddrinfo')) {
    return {
      code: 'ENOTFOUND',
      hint: 'Host no resuelve DNS / IP inválida.',
    };
  }
  if (lower.includes('ehostunreach') || lower.includes('enetunreach')) {
    return {
      code: 'EHOSTUNREACH',
      hint: 'Host inalcanzable: sin ruta de red (VPN no conectada o mala zona).',
    };
  }
  if (
    lower.includes('authentication failed') ||
    lower.includes('auth failed') ||
    lower.includes('bad auth')
  ) {
    return {
      code: 'AUTH_FAILED',
      hint: 'Usuario/password o authSource incorrectos (debe ser admin).',
    };
  }
  if (lower.includes('not authorized') || lower.includes('unauthorized')) {
    return {
      code: 'UNAUTHORIZED',
      hint: 'Usuario autenticó pero no tiene permiso de lectura en la DB/colección.',
    };
  }
  if (lower.includes('server selection timed out')) {
    return {
      code: 'SERVER_SELECTION_TIMEOUT',
      hint: 'MongoDriver no pudo elegir servidor a tiempo (red/VPN/firewall).',
    };
  }
  if (lower.includes('topology was destroyed') || lower.includes('connection closed')) {
    return {
      code: 'CONNECTION_CLOSED',
      hint: 'La conexión se cerró en medio del intento.',
    };
  }

  return {
    code: name || 'MONGO_ERROR',
    hint: 'Fallo de conexión Mongo. Revisa mensaje crudo abajo.',
  };
}

function logLine(level, ...args) {
  const stamp = new Date().toISOString();
  const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  fn(`${TAG} ${stamp}`, ...args);
}

function attachConnectionMonitors(conn) {
  if (!conn) return;

  conn.on('connected', () => {
    lastError = null;
    logLine('info', `evento connected → db=${conn.name}`);
  });

  conn.on('disconnected', () => {
    logLine('warn', `evento disconnected → db=${conn.name || '?'}`);
  });

  conn.on('reconnected', () => {
    lastError = null;
    logLine('info', `evento reconnected → db=${conn.name}`);
  });

  conn.on('error', (err) => {
    const target = getVpnTarget({ db: 'AcerosStaticPage', dbEnv: 'BOLSA_MONGODB_DB' });
    const classified = classifyMongoError(err);
    lastError = {
      at: new Date().toISOString(),
      code: classified.code,
      message: err?.message || String(err),
      host: target?.host || '',
      port: target?.port || '',
      db: target?.db || '',
      user: target?.user || '',
      authSource: target?.authSource || '',
      hint: classified.hint,
    };
    logLine(
      'error',
      `evento error code=${classified.code}`,
      `host=${lastError.host}:${lastError.port}`,
      `db=${lastError.db}`,
      `msg=${lastError.message}`,
      `hint=${classified.hint}`
    );
  });
}

export function getBolsaConnection() {
  return bolsaConnection;
}

export function isBolsaReady() {
  return Boolean(bolsaConnection && bolsaConnection.readyState === 1);
}

export function getBolsaLastError() {
  return lastError;
}

export function getBolsaStatus() {
  const target = getVpnTarget({ db: 'AcerosStaticPage', dbEnv: 'BOLSA_MONGODB_DB' });
  return {
    ready: isBolsaReady(),
    readyState: bolsaConnection?.readyState ?? 0,
    target,
    lastError,
  };
}

/**
 * Conecta bajo demanda (solo rutas /api/bolsa).
 * @returns {Promise<import('mongoose').Connection | null>}
 */
export async function ensureBolsaConnection() {
  if (isBolsaReady()) return bolsaConnection;
  if (connectPromise) return connectPromise;

  const target = getVpnTarget({ db: 'AcerosStaticPage', dbEnv: 'BOLSA_MONGODB_DB' });
  const uri = buildVpnUri({
    db: 'AcerosStaticPage',
    uriEnv: 'BOLSA_MONGODB_URI',
    dbEnv: 'BOLSA_MONGODB_DB',
  });

  if (!uri || !target) {
    lastError = {
      at: new Date().toISOString(),
      code: 'MISSING_CONFIG',
      message: 'Falta VPN_MONGODB_HOST / BOLSA_MONGODB_HOST en .env',
      host: '',
      port: '',
      db: process.env.BOLSA_MONGODB_DB || 'AcerosStaticPage',
      user: process.env.VPN_MONGODB_USER || 'appsgao',
      authSource: process.env.VPN_MONGODB_AUTH_SOURCE || 'admin',
      hint: 'Define VPN_MONGODB_HOST en server/.env y reinicia la API.',
    };
    logLine('warn', `config incompleta code=${lastError.code}`, lastError.message);
    return null;
  }

  logLine(
    'info',
    `intentando conectar host=${target.host}:${target.port}`,
    `db=${target.db}`,
    `user=${target.user}`,
    `authSource=${target.authSource}`
  );

  connectPromise = (async () => {
    const started = Date.now();
    try {
      bolsaConnection = await mongoose
        .createConnection(uri, {
          serverSelectionTimeoutMS: 8000,
          connectTimeoutMS: 8000,
        })
        .asPromise();

      attachConnectionMonitors(bolsaConnection);
      lastError = null;
      const ms = Date.now() - started;
      logLine(
        'info',
        `OK conectado en ${ms}ms → db=${bolsaConnection.name}`,
        `host=${target.host}:${target.port}`
      );
      return bolsaConnection;
    } catch (error) {
      const classified = classifyMongoError(error);
      const ms = Date.now() - started;
      lastError = {
        at: new Date().toISOString(),
        code: classified.code,
        message: error?.message || String(error),
        host: target.host,
        port: target.port,
        db: target.db,
        user: target.user,
        authSource: target.authSource,
        hint: classified.hint,
      };
      bolsaConnection = null;
      logLine(
        'error',
        `FALLÓ en ${ms}ms code=${classified.code}`,
        `host=${target.host}:${target.port}`,
        `db=${target.db}`,
        `user=${target.user}`,
        `authSource=${target.authSource}`,
        `msg=${lastError.message}`,
        `hint=${classified.hint}`
      );
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}
