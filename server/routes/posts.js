import { Router } from 'express';
import Post from '../models/Post.js';
import { getPostVpnModel } from '../models/PostVpn.js';
import { ensureBlogVpnConnection } from '../db/blogVpn.js';

const router = Router();

/**
 * API pública de blog: solo lectura de posts publicados.
 * Crear / editar / borrar / ?all=1 viven en Aceros-Ocotlan-Editor (protegido por IP).
 */
async function modeloLectura() {
  await ensureBlogVpnConnection();
  return getPostVpnModel() || Post;
}

router.get('/', async (_req, res) => {
  try {
    const Model = await modeloLectura();
    const posts = await Model.find({ publicado: true }).sort({
      fechaPublicacion: -1,
      createdAt: -1,
    });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: 'No se pudieron listar las publicaciones.' });
  }
});

router.get('/:idOrSlug', async (req, res) => {
  try {
    const Model = await modeloLectura();
    const { idOrSlug } = req.params;
    const byId = mongooseIsObjectId(idOrSlug)
      ? await Model.findOne({ _id: idOrSlug, publicado: true })
      : null;
    const post =
      byId ?? (await Model.findOne({ slug: idOrSlug, publicado: true }));

    if (!post) {
      return res.status(404).json({ error: 'Post no encontrado' });
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ error: 'No se pudo cargar la publicación.' });
  }
});

/** Escritura deshabilitada en el API público. */
function escrituraDeshabilitada(_req, res) {
  return res.status(403).json({
    error:
      'Escritura deshabilitada en este API. Usa Aceros-Ocotlan-Editor para administrar el blog.',
  });
}

router.post('/', escrituraDeshabilitada);
router.put('/:id', escrituraDeshabilitada);
router.patch('/:id', escrituraDeshabilitada);
router.delete('/:id', escrituraDeshabilitada);

function mongooseIsObjectId(value) {
  return /^[a-f\d]{24}$/i.test(value);
}

export default router;
