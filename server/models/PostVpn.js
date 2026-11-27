import mongoose from 'mongoose';
import { getBlogVpnConnection } from '../db/blogVpn.js';

/** Mismo esquema que Post, pero en la conexión VPN (solo lectura pública). */
const postVpnSchema = new mongoose.Schema(
  {
    titulo: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, sparse: true },
    resumen: { type: String, default: '' },
    contenido: { type: String, default: '' },
    imagen: { type: String, default: '' },
    imagenes: { type: [String], default: [] },
    autor: { type: String, default: 'Aceros Ocotlán' },
    fechaPublicacion: { type: Date, default: null },
    publicado: { type: Boolean, default: false },
  },
  {
    collection: process.env.BLOG_MONGODB_COLLECTION || 'DatsWeb',
    timestamps: true,
    strict: false,
  }
);

/**
 * @returns {import('mongoose').Model | null}
 */
export function getPostVpnModel() {
  const conn = getBlogVpnConnection();
  if (!conn) return null;
  return conn.models.PostVpn || conn.model('PostVpn', postVpnSchema);
}
