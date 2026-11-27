import mongoose from 'mongoose';
import { buildVpnUri } from './vpnMongo.js';

/**
 * Conexión VPN de solo lectura para el blog público (BlogPage / BlogPostPage).
 * Se abre bajo demanda en GET /api/posts. El editor escribe al Mongo local.
 */
let blogConnection = null;
let connectPromise = null;

export function getBlogVpnConnection() {
  return blogConnection;
}

export function isBlogVpnReady() {
  return Boolean(blogConnection && blogConnection.readyState === 1);
}

export async function ensureBlogVpnConnection() {
  if (isBlogVpnReady()) return blogConnection;
  if (connectPromise) return connectPromise;

  const uri = buildVpnUri({
    db: 'AcerosStaticPage',
    uriEnv: 'BLOG_MONGODB_URI',
    dbEnv: 'BLOG_MONGODB_DB',
  });

  if (!uri) {
    console.warn(
      'Blog VPN: sin host (VPN_MONGODB_HOST / BOLSA_MONGODB_HOST) — lectura local'
    );
    return null;
  }

  connectPromise = (async () => {
    try {
      blogConnection = await mongoose.createConnection(uri).asPromise();
      const dbName = blogConnection.name || process.env.BLOG_MONGODB_DB || 'AcerosStaticPage';
      console.log(`MongoDB blog VPN (lectura) → ${dbName}`);
      return blogConnection;
    } catch (error) {
      console.error('Blog VPN: no se pudo conectar:', error.message);
      blogConnection = null;
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}
