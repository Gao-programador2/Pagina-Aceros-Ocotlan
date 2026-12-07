import { Router } from 'express';
import Post from '../models/Post.js';
import { borrarImagenLocal, borrarImagenesLocales } from './uploads.js';
import { adminSoloIp, adminSiListaTodo, ipEsAdmin } from '../middleware/ipAllowlist.js';

const router = Router();

function listaImagenes(post) {
  const galeria = Array.isArray(post.imagenes) ? post.imagenes.filter(Boolean) : [];
  if (!galeria.length && post.imagen) return [post.imagen];
  return galeria;
}

// Lista posts. ?all=1 incluye borradores (solo para IPs admin autorizadas).
router.get('/', adminSiListaTodo, async (req, res) => {
  try {
    const filter = req.query.all === '1' ? {} : { publicado: true };
    const posts = await Post.find(filter).sort({
      fechaPublicacion: -1,
      createdAt: -1,
    });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:idOrSlug', async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const byId = mongooseIsObjectId(idOrSlug)
      ? await Post.findById(idOrSlug)
      : null;
    const post = byId ?? (await Post.findOne({ slug: idOrSlug }));

    if (!post) {
      return res.status(404).json({ error: 'Post no encontrado' });
    }

    // Los borradores solo son visibles para IPs admin; al público le parece inexistente.
    if (!post.publicado && !ipEsAdmin(req)) {
      return res.status(404).json({ error: 'Post no encontrado' });
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', adminSoloIp, async (req, res) => {
  try {
    const post = await Post.create(req.body);
    res.status(201).json(post);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', adminSoloIp, async (req, res) => {
  try {
    const anterior = await Post.findById(req.params.id);
    if (!anterior) {
      return res.status(404).json({ error: 'Post no encontrado' });
    }

    const post = await Post.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    const antes = new Set(listaImagenes(anterior));
    const despues = new Set(listaImagenes(post));
    for (const ruta of antes) {
      if (!despues.has(ruta)) borrarImagenLocal(ruta);
    }

    res.json(post);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', adminSoloIp, async (req, res) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post no encontrado' });
    }

    borrarImagenesLocales(listaImagenes(post));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function mongooseIsObjectId(value) {
  return /^[a-f\d]{24}$/i.test(value);
}

export default router;
