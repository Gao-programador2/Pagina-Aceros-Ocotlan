import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import bolsaRouter from './routes/bolsa.js';
import postsRouter from './routes/posts.js';
import { UPLOADS_DIR } from './routes/uploads.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/BlogAcerosDB';

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  }),
);
app.use(express.json({ limit: '2mb' }));

// Solo servir imágenes ya publicadas (sin endpoint de subida en este API).
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/', (_req, res) => {
  const db =
    mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';

  res.json({
    name: 'Aceros Ocotlán — API pública (solo lectura)',
    status: 'ok',
    db,
    endpoints: {
      health: 'GET /api/health',
      listPublished: 'GET /api/posts',
      getOne: 'GET /api/posts/:idOrSlug',
      bolsaVacantes: 'GET /api/bolsa/vacantes',
      bolsaHealth: 'GET /api/bolsa/health',
    },
    note: 'Escritura y uploads: Aceros-Ocotlan-Editor (protegido por IP).',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Upload deshabilitado en el sitio público.
app.use('/api/uploads', (_req, res) => {
  res.status(403).json({
    error:
      'Subida deshabilitada en este API. Usa Aceros-Ocotlan-Editor para administrar archivos.',
  });
});

app.use('/api/posts', postsRouter);
app.use('/api/bolsa', bolsaRouter);

try {
  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB local (fallback lectura) → BlogAcerosDB / BlogDats');
  console.log(`Imágenes estáticas en ${path.resolve(__dirname, 'uploads')}`);
  console.log('API pública: solo lectura (posts publicados + bolsa)');

  app.listen(PORT, () => {
    console.log(`API en http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('No se pudo conectar a MongoDB:', error.message);
  process.exit(1);
}
