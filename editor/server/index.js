import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import postsRouter from './routes/posts.js';
import uploadsRouter, { UPLOADS_DIR } from './routes/uploads.js';
import { adminSoloIp, configurarTrustProxy } from './middleware/ipAllowlist.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://192.168.0.190:27017/BlogAcerosDB';

// Solo acepta saltos numéricos (1–5). Nunca TRUST_PROXY=true (permite spoof).
const trustProxy = configurarTrustProxy(app);

// Orígenes permitidos (CORS): sitio público y editor, separados por coma.
const CORS_ORIGINS = (
  process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({ origin: CORS_ORIGINS }));
app.use(express.json({ limit: '2mb' }));

// Las imágenes ya publicadas deben poder verse desde el blog público.
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/', (_req, res) => {
  const db =
    mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

  res.json({
    name: 'Aceros Ocotlán — Blog API',
    status: 'ok',
    db,
    database: 'BlogAcerosDB',
    collection: 'BlogDats',
    endpoints: {
      health: 'GET /api/health',
      listPublished: 'GET /api/posts',
      listAll: 'GET /api/posts?all=1  (solo IP admin)',
      getOne: 'GET /api/posts/:idOrSlug',
      create: 'POST /api/posts  (solo IP admin)',
      update: 'PUT /api/posts/:id  (solo IP admin)',
      remove: 'DELETE /api/posts/:id  (solo IP admin)',
      upload: 'POST /api/uploads  (solo IP admin)',
    },
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Subir imágenes es una acción administrativa: restringida por IP.
app.use('/api/uploads', adminSoloIp, uploadsRouter);
app.use('/api/posts', postsRouter);

try {
  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB conectado → BlogAcerosDB / BlogDats');
  console.log(`Imágenes en ${path.resolve(__dirname, 'uploads')}`);
  console.log(
    `IPs admin autorizadas: ${process.env.ADMIN_IPS || '(ninguna — solo localhost en dev)'}`,
  );
  console.log(
    trustProxy.activo
      ? `Trust proxy: ${trustProxy.hops} salto(s); peers proxy: ${process.env.PROXY_IPS || '127.0.0.1 (default)'}`
      : 'Trust proxy: desactivado (solo IP del socket)',
  );

  app.listen(PORT, () => {
    console.log(`API en http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('No se pudo conectar a MongoDB:', error.message);
  process.exit(1);
}
