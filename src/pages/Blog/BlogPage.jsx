import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ImageOff } from 'lucide-react';
import { apiFetch, assetUrl } from '../../config/api.js';
import bannerBlog from '../../assets/aceron_blog.png';

const AZUL = '#1a4789';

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

function portadaPost(post) {
  if (post?.imagen) return post.imagen;
  if (Array.isArray(post?.imagenes) && post.imagenes[0]) return post.imagenes[0];
  return '';
}

function rutaPost(post) {
  return `/blog/${post.slug || post._id}`;
}

function ordenarPorFecha(lista) {
  return [...lista].sort((a, b) => {
    const fa = new Date(a.fechaPublicacion || a.createdAt || 0).getTime();
    const fb = new Date(b.fechaPublicacion || b.createdAt || 0).getTime();
    return fb - fa;
  });
}

function firmaPosts(lista) {
  return lista
    .map(
      (p) =>
        `${p._id}:${p.fechaPublicacion || p.createdAt || ''}:${p.publicado ? 1 : 0}:${p.updatedAt || ''}`,
    )
    .join('|');
}

function Badge({ children }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white sm:text-xs"
      style={{ backgroundColor: AZUL }}
    >
      {children}
    </span>
  );
}

function ImagenPortada({ src, alt, className }) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[#e8eaee] text-[#7a8494] ${className}`}
      >
        <ImageOff size={28} />
      </div>
    );
  }

  return (
    <img
      src={assetUrl(src)}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`object-cover ${className}`}
    />
  );
}

/** Envuelve cada tarjeta: entra en orden de fecha (más reciente primero). */
function EntradaAnimada({ indice, children, className = '' }) {
  return (
    <div
      className={`blog-entrada ${className}`}
      style={{ '--blog-delay': `${indice * 90}ms` }}
    >
      {children}
    </div>
  );
}

/** Nota destacada (la más reciente). */
function TarjetaDestacada({ post }) {
  const minutos = minutosLectura(post.contenido || post.resumen);
  const fecha = fechaBlog(post.fechaPublicacion || post.createdAt);

  return (
    <Link
      to={rutaPost(post)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#e5e8ee] transition-shadow hover:shadow-md"
    >
      <div className="overflow-hidden">
        <ImagenPortada
          src={portadaPost(post)}
          alt={post.titulo}
          className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.02] sm:aspect-[5/4]"
        />
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          <Badge>{minutos} minutos de lectura</Badge>
          {fecha ? <Badge>{fecha}</Badge> : null}
        </div>
        <h2 className="mt-4 text-2xl font-bold leading-tight text-[#1a1f2b] transition-colors group-hover:text-[#1a4789] sm:text-3xl">
          {post.titulo}
        </h2>
        {post.resumen ? (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#667085] sm:text-base">
            {post.resumen}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

/** Notas laterales (siguientes 3 más recientes). */
function TarjetaLateral({ post }) {
  const minutos = minutosLectura(post.contenido || post.resumen);
  const fecha = fechaBlog(post.fechaPublicacion || post.createdAt);

  return (
    <Link
      to={rutaPost(post)}
      className="group flex gap-3 overflow-hidden rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#e5e8ee] transition-shadow hover:shadow-md sm:gap-4 sm:p-3.5"
    >
      <ImagenPortada
        src={portadaPost(post)}
        alt={post.titulo}
        className="h-24 w-28 shrink-0 rounded-xl sm:h-28 sm:w-32"
      />
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex flex-wrap gap-1.5">
          <Badge>{minutos} min</Badge>
          {fecha ? <Badge>{fecha}</Badge> : null}
        </div>
        <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-[#1a1f2b] transition-colors group-hover:text-[#1a4789] sm:text-base">
          {post.titulo}
        </h3>
        {post.resumen ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#667085] sm:text-sm">
            {post.resumen}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

/** Notas antiguas (segunda fila / grid). */
function TarjetaAntigua({ post }) {
  const minutos = minutosLectura(post.contenido || post.resumen);
  const fecha = fechaBlog(post.fechaPublicacion || post.createdAt);

  return (
    <Link
      to={rutaPost(post)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#e5e8ee] transition-shadow hover:shadow-md"
    >
      <div className="overflow-hidden p-3 pb-0">
        <ImagenPortada
          src={portadaPost(post)}
          alt={post.titulo}
          className="aspect-[16/10] w-full rounded-xl transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col px-4 pt-3 pb-4 sm:px-5 sm:pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
          {fecha ? <span>{fecha}</span> : null}
          {fecha ? <span aria-hidden="true">·</span> : null}
          <span
            className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
            style={{ backgroundColor: AZUL }}
          >
            {minutos} min lectura
          </span>
        </div>
        <h3 className="mt-2.5 line-clamp-2 text-base font-bold leading-snug text-[#1a1f2b] transition-colors group-hover:text-[#1a4789] sm:text-lg">
          {post.titulo}
        </h3>
        {post.resumen ? (
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[#667085]">
            {post.resumen}
          </p>
        ) : null}
        {post.autor ? (
          <p className="mt-3 text-xs font-medium text-[#8694a9]">{post.autor}</p>
        ) : null}
      </div>
    </Link>
  );
}

/**
 * Blog público: nota más reciente destacada, luego laterales, luego grid de antiguas.
 * Al publicar / actualizar, las entradas se reordenan por fecha con animación.
 */
function BlogPage() {
  const navegar = useNavigate();
  const firmaPrevia = useRef('');
  const [posts, setPosts] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [animKey, setAnimKey] = useState(0);
  const [mostrarAviso, setMostrarAviso] = useState(false);

  const aplicarLista = useCallback((lista, { animarSiCambia = true } = {}) => {
    const ordenada = ordenarPorFecha(lista);
    const firma = firmaPosts(ordenada);
    const cambio = firma !== firmaPrevia.current && firmaPrevia.current !== '';

    if (firma !== firmaPrevia.current) {
      firmaPrevia.current = firma;
      setPosts(ordenada);
      if (animarSiCambia) {
        setAnimKey((k) => k + 1);
        if (cambio) {
          setMostrarAviso(true);
        }
      }
    } else {
      setPosts(ordenada);
    }
  }, []);

  const cargarPosts = useCallback(
    async ({ silencioso = false } = {}) => {
      if (!silencioso) {
        setCargando(true);
        setError('');
      }
      try {
        const data = await apiFetch('/api/posts');
        const lista = Array.isArray(data) ? data : [];
        aplicarLista(lista, { animarSiCambia: true });
      } catch (err) {
        if (!silencioso) {
          setError(err.message || 'No se pudo cargar el blog.');
          setPosts([]);
        }
      } finally {
        if (!silencioso) setCargando(false);
      }
    },
    [aplicarLista],
  );

  useEffect(() => {
    cargarPosts();
  }, [cargarPosts]);

  // Al volver a la pestaña (p. ej. después de publicar en el editor), reordena con animación
  useEffect(() => {
    const alVisibilizar = () => {
      if (document.visibilityState === 'visible') {
        cargarPosts({ silencioso: true });
      }
    };
    const alEnfocar = () => cargarPosts({ silencioso: true });

    document.addEventListener('visibilitychange', alVisibilizar);
    window.addEventListener('focus', alEnfocar);
    return () => {
      document.removeEventListener('visibilitychange', alVisibilizar);
      window.removeEventListener('focus', alEnfocar);
    };
  }, [cargarPosts]);

  // Revisión periódica suave por si publican en otra ventana
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        cargarPosts({ silencioso: true });
      }
    }, 20000);
    return () => window.clearInterval(id);
  }, [cargarPosts]);

  useEffect(() => {
    if (!mostrarAviso) return undefined;
    const t = window.setTimeout(() => setMostrarAviso(false), 2200);
    return () => window.clearTimeout(t);
  }, [mostrarAviso]);

  const { destacada, laterales, antiguas } = useMemo(() => {
    const [primera, ...resto] = posts;
    return {
      destacada: primera || null,
      laterales: resto.slice(0, 3),
      antiguas: resto.slice(3),
    };
  }, [posts]);

  return (
    <>
      <section className="relative -mt-[7.5rem] flex min-h-[70svh] items-center overflow-hidden text-white md:-mt-32 md:min-h-[60vh]">
        <img
          src={bannerBlog}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-steel-950/25" aria-hidden="true" />



        {/*<button
          type="button"
          onClick={() => navegar('/')}
          aria-label="Regresar al inicio"
          className="absolute left-3 top-[7.75rem] z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25 sm:left-5 sm:top-36 md:left-6 md:top-40"
        >
          <ChevronLeft size={28} strokeWidth={1.75} />
        </button>*/}

        <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center px-4 pb-12 pt-[8.5rem] text-center sm:pb-14 sm:pt-44 md:pt-52 lg:pb-16 lg:pt-56">
          <p className="text-sm font-medium tracking-wide text-white/95 sm:text-base lg:text-lg">
            Blog Aceros Ocotlán
          </p>
          <h1 className="mt-2 max-w-3xl text-2xl font-bold leading-tight text-white drop-shadow-md sm:mt-3 sm:text-3xl lg:text-4xl xl:text-5xl">
            Mantente al día con las noticias y tendencias de la industria
          </h1>
        </div>
      </section>

      <section className="relative bg-[#f3f4f6] pb-12 pt-6 sm:pt-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {error ? (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {mostrarAviso ? (
          <div
            className="blog-ordenar-aviso mb-4 inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm"
            style={{ backgroundColor: AZUL }}
            aria-live="polite"
          >
            Organizando publicaciones por fecha…
          </div>
        ) : null}

        {cargando ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center text-sm text-[#666] shadow-sm">
            Cargando publicaciones…
          </div>
        ) : !destacada ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-[#e5e8ee]">
            <p className="text-lg font-semibold text-[#1a4789]">Pronto habrá novedades</p>
            <p className="mt-2 text-sm text-[#667085]">
              Aún no hay artículos publicados. Vuelve más tarde.
            </p>
          </div>
        ) : (
          <div key={animKey}>
            {/* Fila 1: destacada + laterales (orden por fecha) */}
            <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:gap-6">
              <EntradaAnimada indice={0} className="h-full">
                <TarjetaDestacada post={destacada} />
              </EntradaAnimada>
              <div className="flex flex-col gap-4">
                {laterales.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-2xl bg-white px-4 py-10 text-center text-sm text-[#667085] shadow-sm ring-1 ring-[#e5e8ee]">
                    Más notas aparecerán aquí conforme se publiquen.
                  </div>
                ) : (
                  laterales.map((post, i) => (
                    <EntradaAnimada key={post._id} indice={i + 1}>
                      <TarjetaLateral post={post} />
                    </EntradaAnimada>
                  ))
                )}
              </div>
            </div>

            {/* Fila 2+: notas más antiguas */}
            {antiguas.length > 0 ? (
              <div className="mt-8 sm:mt-10">
                <h2 className="mb-4 text-lg font-bold text-[#1a4789] sm:mb-5 sm:text-xl">
                  Más publicaciones
                </h2>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
                  {antiguas.map((post, i) => (
                    <EntradaAnimada key={post._id} indice={i + 1 + laterales.length} className="h-full">
                      <TarjetaAntigua post={post} />
                    </EntradaAnimada>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
    </>
  );
}

export default BlogPage;
