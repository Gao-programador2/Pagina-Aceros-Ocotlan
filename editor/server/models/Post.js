import mongoose from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    titulo: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    resumen: {
      type: String,
      default: '',
    },
    contenido: {
      type: String,
      default: '',
    },
    /** Portada: la que se muestra en el listado del blog. */
    imagen: {
      type: String,
      default: '',
    },
    /** Galería completa del artículo (incluye la portada). */
    imagenes: {
      type: [String],
      default: [],
    },
    autor: {
      type: String,
      default: 'Aceros Ocotlán',
    },
    /** Fecha de publicación visible en el blog (editable). */
    fechaPublicacion: {
      type: Date,
      default: null,
    },
    publicado: {
      type: Boolean,
      default: false,
    },
  },
  {
    collection: 'BlogDats',
    timestamps: true,
  }
);

postSchema.pre('validate', function syncPortadaYGaleria() {
  if (!this.slug && this.titulo) {
    this.slug = this.titulo
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  // Si se marca publicado y no hay fecha, usar ahora
  if (this.publicado && !this.fechaPublicacion) {
    this.fechaPublicacion = new Date();
  }

  const galeria = Array.isArray(this.imagenes)
    ? this.imagenes.filter(Boolean)
    : [];

  // Compatibilidad: posts viejos solo con `imagen`
  if (!galeria.length && this.imagen) {
    galeria.push(this.imagen);
  }

  if (this.imagen && !galeria.includes(this.imagen)) {
    galeria.unshift(this.imagen);
  }

  if (!this.imagen && galeria.length) {
    this.imagen = galeria[0];
  }

  // Si la portada ya no está en la galería, usar la primera
  if (this.imagen && galeria.length && !galeria.includes(this.imagen)) {
    this.imagen = galeria[0];
  }

  this.imagenes = galeria;
});

export default mongoose.model('Post', postSchema);
