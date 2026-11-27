import { Router } from 'express';
import {
  ensureBolsaConnection,
  getBolsaLastError,
  getBolsaStatus,
  isBolsaReady,
} from '../db/bolsa.js';
import { getVacanteModel } from '../models/Vacante.js';

const router = Router();
const TAG = '[Bolsa API]';

/** Campos públicos de vacante (evita filtrar PII si la colección tiene extras). */
const CAMPOS_PUBLICOS =
  '_id titulo puesto ubicacion sueldo descripcion updatedAt createdAt';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function filtroPublicadas() {
  return {
    $and: [
      { $or: [{ publicada: { $ne: false } }, { publicada: { $exists: false } }] },
      { $or: [{ activo: { $ne: false } }, { activo: { $exists: false } }] },
    ],
  };
}

/** Respuesta segura al cliente (sin host/user/creds/hints internos). */
function bolsaUnavailablePublic() {
  return {
    error: 'Servicio de bolsa no disponible temporalmente. Intenta más tarde.',
    code: 'BOLSA_UNAVAILABLE',
  };
}

function logBolsaUnavailable() {
  const status = getBolsaStatus();
  const err = getBolsaLastError();
  console.error(
    `${TAG} ${new Date().toISOString()}`,
    '503 bolsa no disponible',
    `code=${err?.code || 'BOLSA_UNAVAILABLE'}`,
    `host=${status.target?.host || '?'}:${status.target?.port || '?'}`,
    `user=${status.target?.user || '?'}`,
    `causa=${err?.hint || '-'}`,
    `detalle=${err?.message || '-'}`,
  );
}

/** Solo estas rutas tocan la VPN; el resto del API no. */
async function requireBolsa(req, res, next) {
  console.log(
    `${TAG} ${new Date().toISOString()}`,
    `${req.method} ${req.originalUrl}`,
    '→ ensureBolsaConnection()',
  );

  await ensureBolsaConnection();

  if (!isBolsaReady() || !getVacanteModel()) {
    logBolsaUnavailable();
    return res.status(503).json(bolsaUnavailablePublic());
  }

  next();
}

router.get('/health', async (_req, res) => {
  await ensureBolsaConnection();
  if (!isBolsaReady()) {
    logBolsaUnavailable();
  }
  res.json({
    ok: isBolsaReady(),
    db: isBolsaReady() ? 'connected' : 'disconnected',
  });
});

/**
 * Lista vacantes (solo lectura VPN).
 * Query: ?ubicacion=&puesto=&q=
 */
router.get('/vacantes', requireBolsa, async (req, res) => {
  try {
    const Vacante = getVacanteModel();
    const filter = { ...filtroPublicadas() };
    const { ubicacion, puesto, q } = req.query;

    if (ubicacion) {
      filter.ubicacion = new RegExp(escapeRegex(ubicacion), 'i');
    }
    if (puesto) {
      filter.puesto = new RegExp(escapeRegex(puesto), 'i');
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { titulo: rx },
        { puesto: rx },
        { ubicacion: rx },
        { descripcion: rx },
      ];
    }

    const vacantes = await Vacante.find(filter)
      .select(CAMPOS_PUBLICOS)
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    console.log(
      `${TAG} ${new Date().toISOString()}`,
      `GET /vacantes ok count=${vacantes.length}`,
      `filtros ubicacion=${ubicacion || '-'} puesto=${puesto || '-'}`,
    );

    res.json(vacantes);
  } catch (error) {
    console.error(
      `${TAG} ${new Date().toISOString()}`,
      'GET /vacantes query error:',
      error.message,
    );
    res.status(500).json({ error: 'No se pudieron cargar las vacantes.' });
  }
});

router.get('/vacantes/:id', requireBolsa, async (req, res) => {
  try {
    const Vacante = getVacanteModel();
    const vacante = await Vacante.findOne({
      _id: req.params.id,
      ...filtroPublicadas(),
    })
      .select(CAMPOS_PUBLICOS)
      .lean();

    if (!vacante) {
      return res.status(404).json({ error: 'Vacante no encontrada' });
    }
    res.json(vacante);
  } catch (error) {
    console.error(
      `${TAG} ${new Date().toISOString()}`,
      'GET /vacantes/:id error:',
      error.message,
    );
    res.status(500).json({ error: 'No se pudo cargar la vacante.' });
  }
});

export default router;
