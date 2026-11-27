import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ImageOff } from 'lucide-react';
import { apiFetch, assetUrl } from '../../config/api.js';
import { TituloRutaProductos } from '../Products/TituloRutaProductos.jsx';

const AZUL = '#1a4789';
const LIMITE_SIMILARES = 4;

const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function fechaBlog(valor) {
  if (!valor) return '';
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  return `${MESES_ES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function minutosLectura(texto = '') {
  const palabras = String(texto).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(palabras / 200));
}

function portadaPost(item) {
  if (item?.imagen) return item.imagen;
  if (Array.isArray(item?.imagenes) && item.imagenes[0]) return item.imagenes[0];
  return '';
}

function rutaPost(item) {
  return `/blog/${item.slug || item._id}`;
}

function ordenarPorFecha(lista) {
  return [...lista].sort((a, b) => {
    const fa = new Date(a.fechaPublicacion || a.createdAt || 0).getTime();
    const fb = new Date(b.fechaPublicacion || b.createdAt || 0).getTime();
    return fb - fa;
  });
}

/** Tarjeta de nota similar (diseño Figma: imagen, badge, título, resumen, fecha). */
function TarjetaSimilar({ post }) {
  const minutos = minutosLectura(post.contenido || post.resumen);
  const fecha = fechaBlog(post.fechaPublicacion || post.createdAt);
  const portada = portadaPost(post);

  return (
    <Link
      to={rutaPost(post)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#e5e8ee] transition-shadow hover:shadow-md"
    >
      <div className="overflow-hidden p-3 pb-0">
        {portada ? (
          <img
            src={assetUrl(portada)}
            alt={post.titulo}
            loading="lazy"
            decoding="async"
            className="aspect-[16/10] w-full rounded-xl object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex aspect-[16/10] w-full items-center justify-center rounded-xl bg-[#e8eaee] text-[#7a8494]">
            <ImageOff size={28} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-4 pt-3 pb-4 sm:px-5 sm:pb-5">
        <span
          className="inline-flex w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold text-white sm:text-xs"
          style={{ backgroundColor: AZUL }}
        >
          {minutos} minutos de lectura
        </span>

        <h3 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-[#1a1f2b] transition-colors group-hover:text-[#1a4789] sm:text-lg">
          {post.titulo}
        </h3>

        {post.resumen ? (
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[#667085]">
            {post.resumen}
          </p>
        ) : null}

        {fecha ? (
          <p className="mt-4 text-xs text-[#8694a9] sm:text-sm">{fecha}</p>
        ) : null}
      </div>
    </Link>
  );
}

/**
 * Detalle de un artículo del blog + notas similares (más reciente → más antigua).
 */
function BlogPostPage() {
  const { slugOrId } = useParams();
  const navegar = useNavigate();
  const [post, setPost] = useState(null);
  const [todos, setTodos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vivo = true;
    (async () => {
      setCargando(true);
      setError('');
      try {
        const [data, lista] = await Promise.all([
          apiFetch(`/api/posts/${encodeURIComponent(slugOrId)}`),
          apiFetch('/api/posts'),
        ]);
        if (!vivo) return;

        if (!data?.publicado) {
          setError('Esta publicación no está disponible.');
          setPost(null);
          setTodos([]);
        } else {
          setPost(data);
          setTodos(Array.isArray(lista) ? lista : []);
        }
      } catch (err) {
        if (!vivo) return;
        setError(err.message || 'No se encontró la publicación.');
        setPost(null);
        setTodos([]);
      } finally {
        if (vivo) setCargando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [slugOrId]);

  const similares = useMemo(() => {
    if (!post) return [];
    return ordenarPorFecha(todos)
      .filter((item) => item._id !== post._id)
      .slice(0, LIMITE_SIMILARES);
  }, [post, todos]);

  const portada = post?.imagen || post?.imagenes?.[0] || '';
  const galeria = Array.isArray(post?.imagenes)
    ? post.imagenes.filter((url) => url && url !== portada)
    : [];
  const fecha = post ? fechaBlog(post.fechaPublicacion || post.createdAt) : '';
  const minutos = post ? minutosLectura(post.contenido || post.resumen) : 1;

  return (
    <section className="relative bg-[#f3f4f6] pb-12 pt-6 sm:pt-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-5 sm:mb-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => navegar('/blog')}
              aria-label="Regresar al blog"
              className="-ml-1 flex h-10 w-10 shrink-0 items-center justify-center text-[#1a4789] transition-opacity hover:opacity-70 sm:-ml-2"
            >
              <ChevronLeft size={32} strokeWidth={1.75} />
            </button>
            <div className="min-w-0 flex-1">
              <TituloRutaProductos
                segmentos={[
                  { label: 'Blog', to: '/blog' },
                  { label: post?.titulo ? 'Artículo' : 'Cargando…' },
                ]}
              />
            </div>
          </div>
        </div>

        {cargando ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center text-sm text-[#666] shadow-sm">
            Cargando artículo…
          </div>
        ) : error || !post ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-[#e5e8ee]">
            <p className="text-lg font-semibold text-[#1a4789]">{error || 'No encontrado'}</p>
            <Link
              to="/blog"
              className="mt-4 inline-flex font-medium text-[#1a4789] underline underline-offset-2"
            >
              Volver al blog
            </Link>
          </div>
        ) : (
          <>
            <article className="mx-auto max-w-4xl overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#e5e8ee]">
              {portada ? (
                <img
                  src={assetUrl(portada)}
                  alt={post.titulo}
                  className="aspect-[16/9] w-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center bg-[#e8eaee] text-[#7a8494]">
                  <ImageOff size={40} />
                </div>
              )}

              <div className="px-5 py-6 sm:px-8 sm:py-8">
                <div className="flex flex-wrap gap-2">
                  <span
                    className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold text-white"
                    style={{ backgroundColor: AZUL }}
                  >
                    {minutos} minutos de lectura
                  </span>
                  {fecha ? (
                    <span
                      className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold text-white"
                      style={{ backgroundColor: AZUL }}
                    >
                      {fecha}
                    </span>
                  ) : null}
                </div>

                <h1 className="mt-4 text-2xl font-bold leading-tight text-[#1a1f2b] sm:text-3xl lg:text-4xl">
                  {post.titulo}
                </h1>

                {post.autor ? (
                  <p className="mt-2 text-sm text-[#667085]">Por {post.autor}</p>
                ) : null}

                {post.resumen ? (
                  <p className="mt-4 text-base leading-relaxed text-[#555] sm:text-lg">
                    {post.resumen}
                  </p>
                ) : null}

                {post.contenido ? (
                  <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-[#333] sm:text-base">
                    {post.contenido}
                  </div>
                ) : null}

                {galeria.length > 0 ? (
                  <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {galeria.map((url) => (
                      <img
                        key={url}
                        src={assetUrl(url)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="aspect-[4/3] w-full rounded-xl object-cover"
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </article>

            {similares.length > 0 ? (
              <div className="mt-10 sm:mt-12">
                <h2 className="mb-4 text-lg font-bold text-[#1a4789] sm:mb-5 sm:text-xl">
                  Notas similares
                </h2>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                  {similares.map((item) => (
                    <TarjetaSimilar key={item._id} post={item} />
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}

export default BlogPostPage;
