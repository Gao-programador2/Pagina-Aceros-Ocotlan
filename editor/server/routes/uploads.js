import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import multer from 'multer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Sin .svg: puede ejecutar script si se abre directo en el origen del API.
const EXTENSIONES = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.bmp',
  '.avif',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
  '.ico',
  '.jfif',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
    const base = path
      .basename(file.originalname || 'imagen', ext)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40) || 'imagen';
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

function archivoPermitido(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimeOk =
    !file.mimetype ||
    file.mimetype.startsWith('image/') ||
    file.mimetype === 'application/octet-stream';

  if (mimeOk && (!ext || EXTENSIONES.has(ext))) {
    cb(null, true);
    return;
  }

  cb(new Error('Formato de imagen no permitido'));
}

const upload = multer({
  storage,
  fileFilter: archivoPermitido,
  limits: { fileSize: 12 * 1024 * 1024, files: 20 },
});

const router = Router();

function respuestaArchivo(file) {
  return {
    filename: file.filename,
    url: `/uploads/${file.filename}`,
    originalName: file.originalname,
    size: file.size,
    mimetype: file.mimetype,
  };
}

router.post('/', (req, res) => {
  upload.any()(req, res, (err) => {
    if (err) {
      const mensaje =
        err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
          ? 'Una imagen supera el límite de 12 MB'
          : err instanceof multer.MulterError && err.code === 'LIMIT_FILE_COUNT'
            ? 'Máximo 20 imágenes por carga'
            : err.message || 'No se pudo subir la imagen';
      return res.status(400).json({ error: mensaje });
    }

    const files = (req.files || []).filter(
      (f) => f.fieldname === 'imagenes' || f.fieldname === 'imagen'
    );

    if (!files.length) {
      return res.status(400).json({ error: 'No se recibió ningún archivo' });
    }

    const archivos = files.map(respuestaArchivo);
    res.status(201).json({
      ok: true,
      ...archivos[0],
      archivos,
    });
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
