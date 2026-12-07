import {
  Button,
  Card,
  Description,
  Input,
  Label,
  Link,
  ListBox,
  Select,
  Spinner,
  Surface,
  TextArea,
  TextField,
} from '@heroui/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { FeedbackAlert } from '../../components/FeedbackAlert.jsx';
import { TituloRuta } from '../../components/TituloRuta.jsx';
import { listContainer, listItem } from '../../lib/motion.js';

const BOLSA_PUBLICA = String(import.meta.env.VITE_PUBLIC_BOLSA_URL || '').replace(/\/$/, '');

const UBICACIONES = [
  'Jalisco',
  'Michoacán',
  'Nayarit',
  'Yucatán',
  'Nuevo León',
  'Baja California',
  'Coahuila',
];

const PUESTOS = [
  'Ventas',
  'Almacén',
  'Chofer / Operador',
  'Administración',
  'Recursos Humanos',
  'Atención a clientes',
  'Sistemas',
  'Operaciones',
  'Compras',
  'Otro',
];

const FORM_VACIO = {
  titulo: '',
  puesto: '',
  ubicacion: '',
  sueldo: '',
  descripcion: '',
};

const STORAGE_KEY = 'aceros-editor-bolsa-vacantes';

function leerVacantesGuardadas() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function formatearSueldo(valor) {
  if (!valor) return '—';
  const n = Number(String(valor).replace(/[^\d.]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return String(valor);
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Editor de bolsa de trabajo: título, puesto, ubicación, sueldo y descripción.
 */
function EditorPageJob() {
  const [vacantes, setVacantes] = useState(() => leerVacantesGuardadas());
  const [formulario, setFormulario] = useState(FORM_VACIO);
  const [idActivo, setIdActivo] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vacantes));
    } catch {
      /* ignore quota */
    }
  }, [vacantes]);

  const actualizarCampo = (campo, valor) => {
    setFormulario((prev) => ({ ...prev, [campo]: valor }));
  };

  const limpiarFormulario = () => {
    setIdActivo(null);
    setFormulario(FORM_VACIO);
    setMensaje('');
    setError('');
  };

  const seleccionarVacante = (vacante) => {
    setIdActivo(vacante.id);
    setFormulario({
      titulo: vacante.titulo ?? '',
      puesto: vacante.puesto ?? '',
      ubicacion: vacante.ubicacion ?? '',
      sueldo: vacante.sueldo ?? '',
      descripcion: vacante.descripcion ?? '',
    });
    setMensaje('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const guardar = (evento) => {
    evento.preventDefault();
    setError('');
    setMensaje('');

    const titulo = formulario.titulo.trim();
    const puesto = formulario.puesto.trim();
    const ubicacion = formulario.ubicacion.trim();
    const descripcion = formulario.descripcion.trim();

    if (!titulo || !puesto || !ubicacion || !descripcion) {
      setError('Completa título, puesto, ubicación y descripción.');
      return;
    }

    setGuardando(true);
    try {
      const registro = {
        id: idActivo || `vac-${Date.now()}`,
        titulo,
        puesto,
        ubicacion,
        sueldo: formulario.sueldo.trim(),
        descripcion,
        actualizadoEn: new Date().toISOString(),
      };

      setVacantes((prev) => {
        if (idActivo) {
          return prev.map((v) => (v.id === idActivo ? { ...v, ...registro } : v));
        }
        return [registro, ...prev];
      });

      setIdActivo(registro.id);
      setMensaje(idActivo ? 'Vacante actualizada.' : 'Vacante creada.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = () => {
    if (!idActivo) return;
    const ok = window.confirm('¿Eliminar esta vacante?');
    if (!ok) return;

    setVacantes((prev) => prev.filter((v) => v.id !== idActivo));
    limpiarFormulario();
    setMensaje('Vacante eliminada.');
  };

  return (
    <section className="relative pb-10 pt-6 sm:pt-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6">
          <TituloRuta
            segmentos={[
              { label: 'Bolsa de trabajo', href: BOLSA_PUBLICA || undefined },
              { label: 'Editor' },
            ]}
          />
          <p className="mt-3 max-w-6xl text-left text-sm leading-relaxed text-muted sm:text-base">
            Panel interno para registrar vacantes: título, puesto, ubicación, sueldo y descripción.
          </p>
        </div>

        <FeedbackAlert error={error} mensaje={mensaje} />

        <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:gap-6">
          <Surface className="rounded-2xl px-4 py-5 sm:px-5 sm:py-6" variant="secondary">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-accent sm:text-lg">Vacantes</h2>
              <Button size="sm" onPress={limpiarFormulario}>
                <Plus size={16} />
                Nueva
              </Button>
            </div>

            {vacantes.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">
                Aún no hay vacantes. Crea la primera con el formulario.
              </p>
            ) : (
              <motion.ul
                className="flex flex-col gap-3"
                variants={listContainer}
                initial="initial"
                animate="animate"
              >
                {vacantes.map((vacante) => {
                  const activo = vacante.id === idActivo;
                  return (
                    <motion.li key={vacante.id} variants={listItem} layout>
                      <button
                        type="button"
                        onClick={() => seleccionarVacante(vacante)}
                        className={`w-full rounded-xl p-3 text-left transition-all duration-200 sm:p-3.5 ${
                          activo
                            ? 'bg-surface shadow-md ring-2 ring-accent/40'
                            : 'bg-surface-tertiary hover:bg-surface/90'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                            {vacante.titulo}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {vacante.puesto}
                            {vacante.ubicacion ? ` · ${vacante.ubicacion}` : ''}
                            {vacante.sueldo ? ` · ${formatearSueldo(vacante.sueldo)}` : ''}
                          </p>
                          {vacante.descripcion ? (
                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                              {vacante.descripcion}
                            </p>
                          ) : null}
                          <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent">
                            <Pencil size={12} />
                            Editar
                          </span>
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
                  {idActivo ? 'Actualizar vacante' : 'Nueva vacante'}
                </Card.Title>
              </Card.Header>

              <Card.Content className="flex flex-col gap-4 p-0">
                <TextField name="titulo" isRequired className="w-full">
                  <Label>Título *</Label>
                  <Input
                    fullWidth
                    value={formulario.titulo}
                    onChange={(e) => actualizarCampo('titulo', e.target.value)}
                    required
                    placeholder="Ej. Ejecutivo de ventas — Guadalajara"
                  />
                </TextField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    className="w-full"
                    placeholder="Selecciona…"
                    value={formulario.puesto || null}
                    onChange={(value) => actualizarCampo('puesto', value ? String(value) : '')}
                    isRequired
                  >
                    <Label>Puesto *</Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {PUESTOS.map((nombre) => (
                          <ListBox.Item key={nombre} id={nombre} textValue={nombre}>
                            {nombre}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>

                  <Select
                    className="w-full"
                    placeholder="Selecciona…"
                    value={formulario.ubicacion || null}
                    onChange={(value) => actualizarCampo('ubicacion', value ? String(value) : '')}
                    isRequired
                  >
                    <Label>Ubicación *</Label>
                    <Select.Trigger>
                      <Select.Value />
                      <Select.Indicator />
                    </Select.Trigger>
                    <Select.Popover>
                      <ListBox>
                        {UBICACIONES.map((nombre) => (
                          <ListBox.Item key={nombre} id={nombre} textValue={nombre}>
                            {nombre}
                            <ListBox.ItemIndicator />
                          </ListBox.Item>
                        ))}
                      </ListBox>
                    </Select.Popover>
                  </Select>
                </div>

                <TextField name="sueldo" className="w-full">
                  <Label>Sueldo</Label>
                  <Input
                    fullWidth
                    inputMode="decimal"
                    value={formulario.sueldo}
                    onChange={(e) => actualizarCampo('sueldo', e.target.value)}
                    placeholder="Ej. 18000 o $18,000 MXN"
                  />
                </TextField>

                <TextField name="descripcion" isRequired className="w-full">
                  <Label>Descripción *</Label>
                  <TextArea
                    fullWidth
                    value={formulario.descripcion}
                    onChange={(e) => actualizarCampo('descripcion', e.target.value)}
                    rows={6}
                    required
                    className="min-h-[160px] resize-y"
                    placeholder="Responsabilidades, requisitos y beneficios del puesto"
                  />
                  <Description>Incluye responsabilidades y requisitos clave.</Description>
                </TextField>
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

        {BOLSA_PUBLICA ? (
          <p className="mt-5 text-center text-sm text-muted sm:text-left">
            ¿Ver la bolsa pública?{' '}
            <Link
              href={BOLSA_PUBLICA}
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

export default EditorPageJob;
