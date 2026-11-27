import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const router = Router();

/** API público: sin subidas. La administración va en Aceros-Ocotlan-Editor. */
router.all('/', (_req, res) => {
  res.status(403).json({
    error:
      'Subida deshabilitada en este API. Usa Aceros-Ocotlan-Editor para administrar archivos.',
  });
});

/** Borra un archivo local de /uploads si la ruta apunta ahí. */
export function borrarImagenLocal(imagenPath) {
  if (!imagenPath || typeof imagenPath !== 'string') return;
  if (!imagenPath.startsWith('/uploads/')) return;

  const nombre = path.basename(imagenPath);
  if (!nombre || nombre.includes('..')) return;

  const absoluto = path.join(UPLOADS_DIR, nombre);
  fs.promises.unlink(absoluto).catch(() => {});
}

export function borrarImagenesLocales(paths) {
  if (!Array.isArray(paths)) return;
  for (const p of paths) borrarImagenLocal(p);
}

export default router;
