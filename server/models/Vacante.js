import mongoose from 'mongoose';
import { getBolsaConnection } from '../db/bolsa.js';

const vacanteSchema = new mongoose.Schema(
  {
    titulo: { type: String, default: '', trim: true },
    puesto: { type: String, default: '', trim: true },
    ubicacion: { type: String, default: '', trim: true },
    sueldo: { type: String, default: '', trim: true },
    descripcion: { type: String, default: '' },
    /** Si existe en la colección remota; por defecto se listan todas. */
    publicada: { type: Boolean, default: true },
    activo: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: process.env.BOLSA_MONGODB_COLLECTION || 'DatsWeb',
    // Las rutas proyectan campos públicos; strict evita persistir basura si alguien escribe.
    strict: true,
  }
);

/**
 * Modelo atado a la conexión de bolsa (no al blog).
 * @returns {import('mongoose').Model | null}
 */
export function getVacanteModel() {
  const conn = getBolsaConnection();
  if (!conn) return null;
  return conn.models.Vacante || conn.model('Vacante', vacanteSchema);
}
