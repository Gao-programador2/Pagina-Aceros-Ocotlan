import {
  Button,
  Card,
  Checkbox,
  Chip,
  Description,
  Input,
  Label,
  Link,
  Spinner,
  Surface,
  TextArea,
  TextField,
} from '@heroui/react';
import { ChevronLeft, ImagePlus, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FeedbackAlert } from '../../components/FeedbackAlert.jsx';
import { TituloRuta } from '../../components/TituloRuta.jsx';
import { apiFetch, assetUrl } from '../../config/api.js';
import { listContainer, listItem } from '../../lib/motion.js';

/** URL del blog público (opcional) para los enlaces "ver blog". */
const BLOG_PUBLICO = String(import.meta.env.VITE_PUBLIC_BLOG_URL || '').replace(/\/$/, '');

const FORM_VACIO = {
  titulo: '',
  slug: '',
  resumen: '',
  contenido: '',
  autor: 'Aceros Ocotlán',
  fechaPublicacion: '',
  publicado: false,
};

let claveGaleriaSeq = 0;
function nuevaClaveGaleria() {
  claveGaleriaSeq += 1;
  return `img-${Date.now()}-${claveGaleriaSeq}`;
}

/** Convierte Date/ISO a valor de <input type="datetime-local"> */
function aDatetimeLocal(valor) {
  if (!valor) return '';
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Fecha de hoy/ahora para el input datetime-local */
function ahoraDatetimeLocal() {
  return aDatetimeLocal(new Date());
}

function galeriaDesdePost(post) {
  const rutas =
    Array.isArray(post.imagenes) && post.imagenes.length
      ? post.imagenes.filter(Boolean)
      : post.imagen
        ? [post.imagen]
        : [];

  const items = rutas.map((url) => ({
    key: nuevaClaveGaleria(),
    url,
    file: null,
    preview: assetUrl(url),
  }));

  const portadaUrl = post.imagen && rutas.includes(post.imagen) ? post.imagen : rutas[0] || '';
  const portadaKey = items.find((i) => i.url === portadaUrl)?.key || items[0]?.key || '';

  return { items, portadaKey };
}

function formatearFecha(valor) {
  if (!valor) return '—';
  try {
    return new Date(valor).toLocaleString('es-MX', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

function portadaDePost(post) {
  if (post.imagen) return post.imagen;
  if (Array.isArray(post.imagenes) && post.imagenes[0]) return post.imagenes[0];
  return '';
}

/**
 * Editor del blog: crear, actualizar y eliminar posts en BlogAcerosDB / BlogDats.
 * Varias imágenes por artículo; se elige cuál es la portada del listado.
 */
function EditorPage() {
  const inputImagenRef = useRef(null);
  const galeriaRef = useRef([]);

  const [posts, setPosts] = useState([]);
  const [formulario, setFormulario] = useState(() => ({
    ...FORM_VACIO,
    fechaPublicacion: ahoraDatetimeLocal(),
  }));
  const [galeria, setGaleria] = useState([]);
  const [portadaKey, setPortadaKey] = useState('');
  const [idActivo, setIdActivo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const liberarPreviewsLocales = (items) => {
    for (const item of items) {
      if (item.file && item.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(item.preview);
      }
    }
  };

  const cargarPosts = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const data = await apiFetch('/api/posts?all=1');
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los posts.');
      setPosts([]);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPosts();
  }, [cargarPosts]);

  useEffect(() => {
    galeriaRef.current = galeria;
  }, [galeria]);

  useEffect(() => {
    return () => liberarPreviewsLocales(galeriaRef.current);
  }, []);

  const actualizarCampo = (campo, valor) => {
    setFormulario((prev) => ({ ...prev, [campo]: valor }));
  };

  const limpiarFormulario = () => {
    liberarPreviewsLocales(galeria);
    setIdActivo(null);
    setFormulario({ ...FORM_VACIO, fechaPublicacion: ahoraDatetimeLocal() });
    setGaleria([]);
    setPortadaKey('');
    if (inputImagenRef.current) inputImagenRef.current.value = '';
    setMensaje('');
    setError('');
  };

  const seleccionarPost = (post) => {
    liberarPreviewsLocales(galeria);
    const { items, portadaKey: key } = galeriaDesdePost(post);
    setIdActivo(post._id);
    setFormulario({
      titulo: post.titulo ?? '',
      slug: post.slug ?? '',
      resumen: post.resumen ?? '',
      contenido: post.contenido ?? '',
      autor: post.autor ?? 'Aceros Ocotlán',
      fechaPublicacion: aDatetimeLocal(
        post.fechaPublicacion || post.createdAt || new Date(),
      ),
      publicado: Boolean(post.publicado),
    });
    setGaleria(items);
    setPortadaKey(key);
    if (inputImagenRef.current) inputImagenRef.current.value = '';
    setMensaje('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const alElegirImagenes = (evento) => {
    const archivos = Array.from(evento.target.files || []);
    if (!archivos.length) return;

    const nuevos = archivos.map((file) => {
      const preview = URL.createObjectURL(file);
      return {
        key: nuevaClaveGaleria(),
        url: '',
        file,
        preview,
      };
    });

    setGaleria((prev) => {
      const siguiente = [...prev, ...nuevos];
      if (!portadaKey && siguiente.length) {
        setPortadaKey(siguiente[0].key);
      }
      return siguiente;
    });

    if (inputImagenRef.current) inputImagenRef.current.value = '';
    setError('');
  };

  const quitarDeGaleria = (key) => {
    setGaleria((prev) => {
      const item = prev.find((i) => i.key === key);
      if (item?.file && item.preview?.startsWith('blob:')) {
        URL.revokeObjectURL(item.preview);
      }
      const siguiente = prev.filter((i) => i.key !== key);
      if (portadaKey === key) {
        setPortadaKey(siguiente[0]?.key || '');
      }
      return siguiente;
    });
  };

  const marcarPortada = (key) => {
    setPortadaKey(key);
  };

  const subirArchivos = async (archivos) => {
    if (!archivos.length) return [];
    const formData = new FormData();
    for (const archivo of archivos) {
      formData.append('imagenes', archivo);
    }
    const data = await apiFetch('/api/uploads', {
      method: 'POST',
      body: formData,
    });
    return Array.isArray(data.archivos) ? data.archivos.map((a) => a.url) : data.url ? [data.url] : [];
  };

  const guardar = async (evento) => {
    evento.preventDefault();
    if (!formulario.titulo.trim()) {
      setError('El título es obligatorio.');
      return;
    }

    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      const pendientes = galeria.filter((i) => i.file);
      const urlsNuevas = await subirArchivos(pendientes.map((i) => i.file));

      let idxNuevo = 0;
      const galeriaResuelta = galeria.map((item) => {
        if (item.file) {
          const url = urlsNuevas[idxNuevo++] || '';
          return { ...item, url, file: null, preview: assetUrl(url) };
        }
        return item;
      });

      const imagenes = galeriaResuelta.map((i) => i.url).filter(Boolean);
      const portadaItem =
        galeriaResuelta.find((i) => i.key === portadaKey) || galeriaResuelta[0];
      const imagen = portadaItem?.url || imagenes[0] || '';

      const cuerpo = {
        titulo: formulario.titulo.trim(),
        slug: formulario.slug.trim()
          ? formulario.slug
              .trim()
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '')
          : undefined,
        resumen: formulario.resumen.trim(),
        contenido: formulario.contenido.trim(),
        imagen,
        imagenes,
        autor: formulario.autor.trim() || 'Aceros Ocotlán',
        fechaPublicacion: formulario.fechaPublicacion
          ? new Date(formulario.fechaPublicacion).toISOString()
          : formulario.publicado
            ? new Date().toISOString()
            : null,
        publicado: Boolean(formulario.publicado),
      };

      if (idActivo) {
        await apiFetch(`/api/posts/${idActivo}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cuerpo),
        });
        setMensaje('Post actualizado correctamente.');
      } else {
        const creado = await apiFetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cuerpo),
        });
        setIdActivo(creado._id);
        if (creado.slug) {
          setFormulario((prev) => ({ ...prev, slug: creado.slug }));
        }
        setMensaje('Post creado correctamente.');
      }

      liberarPreviewsLocales(galeria.filter((i) => i.file));
      const { items, portadaKey: key } = galeriaDesdePost({ imagen, imagenes });
      setGaleria(items);
      setPortadaKey(key);
      await cargarPosts();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el post.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!idActivo) return;
    const ok = window.confirm('¿Eliminar este post de forma permanente?');
    if (!ok) return;

    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      await apiFetch(`/api/posts/${idActivo}`, { method: 'DELETE' });
      limpiarFormulario();
      setMensaje('Post eliminado.');
      await cargarPosts();
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el post.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="relative pb-10 pt-6 sm:pt-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-5 sm:mb-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            {BLOG_PUBLICO ? (
              <Button
                isIconOnly
                variant="ghost"
                aria-label="Ver el blog público"
                className="-ml-1 sm:-ml-2"
                onPress={() => window.open(BLOG_PUBLICO, '_blank', 'noopener,noreferrer')}
              >
                <ChevronLeft size={28} strokeWidth={1.75} />
              </Button>
            ) : null}
            <div className="min-w-0 flex-1">
              <TituloRuta
                segmentos={[
                  { label: 'Blog', href: BLOG_PUBLICO || undefined },
                  { label: 'Editor' },
                ]}
              />
            </div>
          </div>
          <p className="mt-3 max-w-6xl text-left text-sm leading-relaxed text-muted sm:text-base">
            Bienvenido al modo editor del sitio. Herramienta interna para crear, editar o eliminar
            una publicación. Puedes subir varias imágenes y elegir cuál será la portada del blog.
          </p>
        </div>

        <FeedbackAlert error={error} mensaje={mensaje} />

        <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:gap-6">
          <Surface className="rounded-2xl px-4 py-5 sm:px-5 sm:py-6" variant="secondary">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-accent sm:text-lg">Entradas</h2>
              <Button size="sm" onPress={limpiarFormulario}>
                <Plus size={16} />
                Nuevo
              </Button>
            </div>

            {cargando ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10">
                <Spinner size="md" />
                <p className="text-sm text-muted">Cargando posts…</p>
              </div>
            ) : posts.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">
                Aún no hay entradas. Crea la primera con el formulario.
              </p>
            ) : (
              <motion.ul
                className="flex flex-col gap-3"
                variants={listContainer}
                initial="initial"
                animate="animate"
              >
                {posts.map((post) => {
                  const activo = post._id === idActivo;
                  const portada = portadaDePost(post);
                  return (
                    <motion.li key={post._id} variants={listItem} layout>
                      <button
                        type="button"
                        onClick={() => seleccionarPost(post)}
                        className={`w-full rounded-xl p-3 text-left transition-all duration-200 sm:p-3.5 ${
                          activo
                            ? 'bg-surface shadow-md ring-2 ring-accent/40'
                            : 'bg-surface-tertiary hover:bg-surface/90'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {portada ? (
                            <img
                              src={assetUrl(portada)}
                              alt=""
                              className="h-14 w-14 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-default text-muted">
                              <ImagePlus size={20} />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                                  {post.titulo}
                                </p>
                                <p className="mt-1 text-xs text-muted">
                                  {formatearFecha(
                                    post.fechaPublicacion || post.updatedAt || post.createdAt,
                                  )}
                                  {Array.isArray(post.imagenes) && post.imagenes.length > 1
                                    ? ` · ${post.imagenes.length} imágenes`
                                    : ''}
                                </p>
                              </div>
                              <Chip
                                size="sm"
                                color={post.publicado ? 'success' : 'warning'}
                                variant="soft"
                              >
                                {post.publicado ? 'Publicado' : 'Borrador'}
                              </Chip>
                            </div>
                            {post.resumen ? (
                              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                                {post.resumen}
                              </p>
                            ) : null}
                            <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent">
                              <Pencil size={12} />
                              Editar
                            </span>
                          </div>
                        </div>
                      </button>
                    </motion.li>
                  );
                })}
              </motion.ul>
            )}
          </Surface>

          <Card className="rounded-2xl p-0 shadow-sm">
            <form onSubmit={guardar} className="px-4 py-5 sm:px-6 sm:py-6">
              <Card.Header className="mb-4 p-0">
                <Card.Title className="text-base font-bold text-accent sm:text-lg">
                  {idActivo ? 'Actualizar entrada' : 'Nueva entrada'}
                </Card.Title>
              </Card.Header>

              <Card.Content className="flex flex-col gap-4 p-0">
                <TextField name="titulo" isRequired className="w-full">
                  <Label>Título *</Label>
                  <Input
                    fullWidth
                    value={formulario.titulo}
                    onChange={(e) => actualizarCampo('titulo', e.target.value)}
                    placeholder="Título del artículo"
                    required
                  />
                </TextField>

                <TextField name="slug" className="w-full">
                  <Label>Slug</Label>
                  <Input
                    fullWidth
                    value={formulario.slug}
                    onChange={(e) => actualizarCampo('slug', e.target.value)}
                    placeholder="mi-articulo"
                  />
                  <Description>Opcional; se genera solo si lo dejas vacío.</Description>
                </TextField>

                <TextField name="resumen" className="w-full">
                  <Label>Resumen</Label>
                  <TextArea
                    fullWidth
                    value={formulario.resumen}
                    onChange={(e) => actualizarCampo('resumen', e.target.value)}
                    rows={2}
                    className="min-h-[72px] resize-y"
                    placeholder="Breve descripción para el listado"
                  />
                </TextField>

                <TextField name="contenido" className="w-full">
                  <Label>Contenido</Label>
                  <TextArea
                    fullWidth
                    value={formulario.contenido}
                    onChange={(e) => actualizarCampo('contenido', e.target.value)}
                    rows={8}
                    className="min-h-[180px] resize-y"
                    placeholder="Texto completo del artículo"
                  />
                </TextField>

                <div>
                  <Label className="mb-1.5">Imágenes del artículo</Label>
                  <div className="rounded-xl border border-dashed border-border bg-surface-secondary/60 p-4">
                    <input
                      ref={inputImagenRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={alElegirImagenes}
                      className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-4 file:py-2 file:text-sm file:font-semibold file:text-accent-foreground hover:file:opacity-90"
                    />
                    <p className="mt-2 text-xs text-muted">
                      Puedes elegir varias. Marca una como <strong>portada</strong> para el listado
                      del blog. Máx. 12 MB c/u.
                    </p>

                    {galeria.length === 0 ? (
                      <div className="mt-3 flex aspect-[16/9] flex-col items-center justify-center gap-2 rounded-xl bg-surface-tertiary text-muted">
                        <ImagePlus size={28} />
                        <span className="text-xs">Sin imágenes</span>
                      </div>
                    ) : (
                      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <AnimatePresence mode="popLayout">
                          {galeria.map((item) => {
                            const esPortada = item.key === portadaKey;
                            return (
                              <motion.li
                                key={item.key}
                                layout
                                initial={{ opacity: 0, scale: 0.92 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className={`relative overflow-hidden rounded-xl bg-surface-tertiary ${
                                  esPortada ? 'ring-2 ring-accent ring-offset-2' : ''
                                }`}
                              >
                                <img
                                  src={item.preview}
                                  alt=""
                                  className="aspect-square w-full object-cover"
                                />
                                {esPortada ? (
                                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-accent px-2 py-1 text-[10px] font-bold tracking-wide text-accent-foreground uppercase">
                                    <Star size={10} fill="currentColor" />
                                    Portada
                                  </span>
                                ) : null}
                                <div className="absolute inset-x-0 bottom-0 flex gap-1 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6">
                                  {!esPortada ? (
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      className="h-auto flex-1 px-2 py-1 text-[11px]"
                                      onPress={() => marcarPortada(item.key)}
                                    >
                                      Usar portada
                                    </Button>
                                  ) : (
                                    <span className="flex-1 rounded-md bg-accent/90 px-2 py-1 text-center text-[11px] font-semibold text-accent-foreground">
                                      Portada activa
                                    </span>
                                  )}
                                  <Button
                                    isIconOnly
                                    size="sm"
                                    variant="secondary"
                                    aria-label="Quitar imagen"
                                    className="h-auto min-w-0 p-1.5"
                                    onPress={() => quitarDeGaleria(item.key)}
                                  >
                                    <X size={14} />
                                  </Button>
                                </div>
                              </motion.li>
                            );
                          })}
                        </AnimatePresence>
                      </ul>
                    )}
                  </div>
                </div>

                <TextField name="autor" className="w-full">
                  <Label>Autor</Label>
                  <Input
                    fullWidth
                    value={formulario.autor}
                    onChange={(e) => actualizarCampo('autor', e.target.value)}
                  />
                </TextField>

                <TextField name="fechaPublicacion" className="w-full">
                  <Label>Fecha de publicación</Label>
                  <Input
                    fullWidth
                    type="datetime-local"
                    value={formulario.fechaPublicacion}
                    onChange={(e) => actualizarCampo('fechaPublicacion', e.target.value)}
                  />
                  <Description>
                    Esta fecha es la que se mostrará en el blog. Si publicas sin fecha, se usa la
                    actual.
                  </Description>
                </TextField>

                <Checkbox
                  isSelected={formulario.publicado}
                  onChange={(checked) => {
                    setFormulario((prev) => ({
                      ...prev,
                      publicado: checked,
                      fechaPublicacion:
                        checked && !prev.fechaPublicacion
                          ? ahoraDatetimeLocal()
                          : prev.fechaPublicacion,
                    }));
                  }}
                  className="rounded-lg border border-border bg-surface-secondary/50 px-3 py-3"
                >
                  <Checkbox.Content>
                    <Checkbox.Control>
                      <Checkbox.Indicator />
                    </Checkbox.Control>
                    Publicado (visible en el blog público)
                  </Checkbox.Content>
                </Checkbox>
              </Card.Content>

              <Card.Footer className="mt-6 flex flex-col gap-3 p-0 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" isPending={guardando} isDisabled={guardando}>
                    {({ isPending }) => (
                      <>
                        {isPending ? <Spinner color="current" size="sm" /> : null}
                        {isPending ? 'Guardando…' : idActivo ? 'Actualizar' : 'Crear'}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    isDisabled={guardando}
                    onPress={limpiarFormulario}
                  >
                    Limpiar
                  </Button>
                </div>

                {idActivo ? (
                  <Button
                    type="button"
                    variant="danger-soft"
                    isDisabled={guardando}
                    onPress={eliminar}
                    className="self-end sm:self-auto"
                  >
                    <Trash2 size={16} />
                    Eliminar
                  </Button>
                ) : null}
              </Card.Footer>
            </form>
          </Card>
        </div>

        {BLOG_PUBLICO ? (
          <p className="mt-5 text-center text-sm text-muted sm:text-left">
            ¿Ver el blog público?{' '}
            <Link
              href={BLOG_PUBLICO}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-accent"
            >
              Ir
              <Link.Icon />
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}

export default EditorPage;
